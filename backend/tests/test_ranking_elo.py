import pytest
from uuid import uuid4
from datetime import datetime, timedelta
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.team import Team
from app.models.team_member import TeamMember
from app.models.ranking import Ranking
from app.models.match import Match
from app.models.season import Season
from app.models.season_ranking import SeasonRanking

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    # Make sure tables are created
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_elo_recalculation_and_decay_workflow(db_session):
    # 1. Create unique test users
    u1_id = uuid4()
    u2_id = uuid4()
    
    user1 = User(id=u1_id, username=f"player1_{uuid4().hex[:6]}", email=f"p1_{uuid4().hex[:6]}@test.com", password_hash="hash", role="player")
    user2 = User(id=u2_id, username=f"player2_{uuid4().hex[:6]}", email=f"p2_{uuid4().hex[:6]}@test.com", password_hash="hash", role="player")
    
    db_session.add_all([user1, user2])
    db_session.commit()
    
    # Initialize rankings
    r1 = Ranking(user_id=u1_id, mmr=1100, wins=5, losses=2, region="EU", country="DE", last_active=datetime.utcnow())
    r2 = Ranking(user_id=u2_id, mmr=900, wins=3, losses=4, region="NA", country="US", last_active=datetime.utcnow())
    
    db_session.add_all([r1, r2])
    db_session.commit()
    
    # 2. Create teams
    t1_id = uuid4()
    t2_id = uuid4()
    
    team1 = Team(id=t1_id, team_name=f"Team Alpha_{uuid4().hex[:4]}", captain_id=u1_id)
    team2 = Team(id=t2_id, team_name=f"Team Beta_{uuid4().hex[:4]}", captain_id=u2_id)
    
    db_session.add_all([team1, team2])
    db_session.commit()
    
    # Add members to teams
    m1 = TeamMember(team_id=t1_id, user_id=u1_id, role="owner")
    m2 = TeamMember(team_id=t2_id, user_id=u2_id, role="owner")
    
    db_session.add_all([m1, m2])
    db_session.commit()
    
    # 3. Create a Match
    match_id = uuid4()
    match = Match(
        id=match_id,
        tournament_id=uuid4(),
        team1_id=t1_id,
        team2_id=t2_id,
        round="Finals",
        status="scheduled"
    )
    db_session.add(match)
    db_session.commit()
    
    # 4. Submit match result: Team Alpha (t1) wins
    # Expect Team Alpha's player (r1, starting MMR 1100) to win against Team Beta's player (r2, starting MMR 900)
    # Expected outcome for T1 = 1 / (1 + 10^((900-1100)/400)) = 1 / (1 + 10^(-0.5)) = 1 / (1 + 0.316) = 0.76
    # ELO delta for T1 = 32 * (1 - 0.76) = 32 * 0.24 = 7.68 -> ~7-8 points.
    
    response = client.post("/api/matches/result", json={
        "match_id": str(match_id),
        "winner_team_id": str(t1_id)
    })
    
    assert response.status_code == 200
    data = response.json()
    assert "team1_delta" in data
    assert "team2_delta" in data
    
    # Reload and assert rankings
    db_session.refresh(r1)
    db_session.refresh(r2)
    
    assert r1.wins == 6
    assert r2.losses == 5
    assert r1.mmr > 1100
    assert r2.mmr < 900
    
    # 5. Test regional filtering
    resp_eu = client.get("/api/rankings/?region=EU")
    assert resp_eu.status_code == 200
    eu_data = resp_eu.json()
    assert any(x["user_id"] == str(u1_id) for x in eu_data)
    assert not any(x["user_id"] == str(u2_id) for x in eu_data)
    
    # 6. Test Rank Decay System
    # Artificially set user 1's last active to 10 days ago
    r1.last_active = datetime.utcnow() - timedelta(days=10)
    db_session.commit()

    decay_resp = client.post("/api/rankings/decay")
    assert decay_resp.status_code == 200
    decay_data = decay_resp.json()
    assert decay_data["decayed_count"] >= 1

    db_session.refresh(r1)
    assert r1.decayed_mmr > 0
    
    # 7. Test Seasonal reset
    # Create an active season with a unique name
    season_id = uuid4()
    s_name_1 = f"Test Season 1_{uuid4().hex[:6]}"
    s_name_2 = f"Test Season 2_{uuid4().hex[:6]}"
    season = Season(id=season_id, name=s_name_1, status="active")
    db_session.add(season)
    db_session.commit()

    pre_reset_mmr = r1.mmr

    reset_resp = client.post(f"/api/rankings/season-reset?active_season_id={season_id}&new_season_name={s_name_2}")
    assert reset_resp.status_code == 200
    
    # Assert season ranking backup was created
    season_ranking = db_session.query(SeasonRanking).filter(
        SeasonRanking.season_id == season_id,
        SeasonRanking.user_id == u1_id
    ).first()
    assert season_ranking is not None
    assert season_ranking.points == pre_reset_mmr # points match the pre-reset MMR
    
    # Assert MMR is soft reset
    db_session.refresh(r1)
    assert r1.wins == 0
    assert r1.losses == 0
    assert r1.decayed_mmr == 0

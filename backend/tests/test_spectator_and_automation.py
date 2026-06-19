import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.team import Team
from app.models.team_member import TeamMember
from app.models.tournament import Tournament
from app.models.tournament_registration import TournamentRegistration
from app.models.match import Match
from app.models.poll import Poll
from app.models.mvp_vote import MVPVote
from app.models.match_prediction import MatchPrediction
from app.models.fantasy_roster import FantasyRoster
from app.models.wallet import Wallet
from app.models.transaction import Transaction

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_spectator_polls_predictions_and_mvp(db_session):
    # 1. Create a test match
    t1_id = uuid4()
    t2_id = uuid4()
    match_id = uuid4()
    
    # Insert users with unique usernames and emails
    v1_id = uuid4()
    v_uid = uuid4().hex[:6]
    p_uid = uuid4().hex[:6]
    voter = User(id=v1_id, username=f"voter_spec_{v_uid}", email=f"voter_{v_uid}@spec.com", password_hash="hash", role="player")
    nominee = User(id=uuid4(), username=f"pro_player_{p_uid}", email=f"pro_{p_uid}@spec.com", password_hash="hash", role="player")
    db_session.add_all([voter, nominee])
    db_session.commit()

    match = Match(
        id=match_id,
        tournament_id=uuid4(),
        team1_id=t1_id,
        team2_id=t2_id,
        round="Quarter Final",
        status="scheduled"
    )
    db_session.add(match)
    db_session.commit()

    # 2. Test Live Polls API
    poll_resp = client.post("/api/spectator/polls/create", json={
        "question": f"What is the best map?_{uuid4().hex[:6]}",
        "options": ["Map A", "Map B"]
    })
    assert poll_resp.status_code == 200
    poll_data = poll_resp.json()
    poll_id = poll_data["poll_id"]

    # Cast vote
    vote_resp = client.post("/api/spectator/polls/vote", json={
        "poll_id": poll_id,
        "voter_id": str(v1_id),
        "option_index": 0
    })
    assert vote_resp.status_code == 200
    assert vote_resp.json()["tally"]["0"] == 1

    # Double vote should fail
    vote_dup = client.post("/api/spectator/polls/vote", json={
        "poll_id": poll_id,
        "voter_id": str(v1_id),
        "option_index": 0
    })
    assert vote_dup.status_code == 400

    # Get active polls
    active_resp = client.get("/api/spectator/polls/active")
    assert active_resp.status_code == 200
    assert len(active_resp.json()) >= 1

    # 3. Test Predictions API
    pred_resp = client.post("/api/spectator/predict", json={
        "match_id": str(match_id),
        "voter_id": str(v1_id),
        "predicted_winner_team_id": str(t1_id)
    })
    assert pred_resp.status_code == 200

    stats_resp = client.get(f"/api/spectator/predict/{match_id}")
    assert stats_resp.status_code == 200
    stats = stats_resp.json()
    assert stats["team1_votes"] == 1
    assert stats["team1_percentage"] == 100.0

    # 4. Test MVP Voting API
    mvp_resp = client.post("/api/spectator/mvp/vote", json={
        "match_id": str(match_id),
        "voter_id": str(v1_id),
        "nominee_id": str(nominee.id)
    })
    assert mvp_resp.status_code == 200

    mvp_standings = client.get(f"/api/spectator/mvp/{match_id}")
    assert mvp_standings.status_code == 200
    assert len(mvp_standings.json()) == 1
    assert mvp_standings.json()[0]["nominee_id"] == str(nominee.id)


def test_bracket_progression_prize_payout_and_fantasy(db_session):
    # 1. Create a tournament
    tourney_id = uuid4()
    prize_pool = 12000
    tournament = Tournament(
        id=tourney_id,
        name=f"Automation Pro Arena_{uuid4().hex[:6]}",
        game="Valorant",
        max_teams=8,
        prize_pool=prize_pool,
        status="active"
    )
    db_session.add(tournament)
    db_session.commit()

    # 2. Create 8 teams and captains
    captains = []
    teams = []
    members = []
    
    for i in range(8):
        cap_id = uuid4()
        c_uid = uuid4().hex[:6]
        captain = User(id=cap_id, username=f"cap_{i}_{c_uid}", email=f"cap_{i}_{c_uid}@t.com", password_hash="hash", role="player")
        db_session.add(captain)
        captains.append(captain)
        db_session.commit()

        team_id = uuid4()
        team = Team(id=team_id, team_name=f"Automation Team {i}_{c_uid}", captain_id=cap_id)
        db_session.add(team)
        teams.append(team)
        db_session.commit()

        # Add member record
        member = TeamMember(team_id=team_id, user_id=cap_id, role="owner")
        db_session.add(member)
        members.append(member)
        
        # Register for tournament
        reg = TournamentRegistration(tournament_id=tourney_id, team_id=team_id)
        db_session.add(reg)
        db_session.commit()

    # Create a fantasy manager user
    manager_id = uuid4()
    m_uid = uuid4().hex[:6]
    fantasy_manager = User(id=manager_id, username=f"f_manager_{m_uid}", email=f"f_manager_{m_uid}@spec.com", password_hash="hash", role="player")
    db_session.add(fantasy_manager)
    db_session.commit()

    # Create fantasy roster selecting captain 0, 1, and 2
    fantasy_resp = client.post("/api/spectator/fantasy/create", json={
        "tournament_id": str(tourney_id),
        "user_id": str(manager_id),
        "player1_id": str(captains[0].id),
        "player2_id": str(captains[1].id),
        "player3_id": str(captains[2].id)
    })
    assert fantasy_resp.status_code == 200

    # 3. Generate initial Quarter Final matches (expects 4 matches)
    gen_resp = client.post("/api/matches/generate", json={"tournament_id": str(tourney_id)})
    assert gen_resp.status_code == 200
    initial_matches = gen_resp.json()["matches"]
    assert len(initial_matches) == 4

    # 4. Submit Quarter Final results
    # Each match completed triggers automated check. 
    # Once the 4th Quarter Final match is submitted, it should generate 2 Semi Final matches.
    for idx, m in enumerate(initial_matches):
        winner_id = m["team1_id"] # Team 1 wins
        res = client.post("/api/matches/result", json={
            "match_id": m["match_id"],
            "winner_team_id": winner_id
        })
        assert res.status_code == 200

    # Verify Semi Finals are generated
    semi_matches = db_session.query(Match).filter(
        Match.tournament_id == tourney_id,
        Match.round == "Semi Final"
    ).all()
    assert len(semi_matches) == 2

    # 5. Submit Semi Final results
    for m in semi_matches:
        res = client.post("/api/matches/result", json={
            "match_id": str(m.id),
            "winner_team_id": str(m.team1_id)
        })
        assert res.status_code == 200

    # Verify Finals match is generated
    finals_match = db_session.query(Match).filter(
        Match.tournament_id == tourney_id,
        Match.round == "Finals"
    ).first()
    assert finals_match is not None

    # 6. Submit Finals result (winning team is team1 of the finals)
    final_winner_team_id = finals_match.team1_id
    final_res = client.post("/api/matches/result", json={
        "match_id": str(finals_match.id),
        "winner_team_id": str(final_winner_team_id)
    })
    assert final_res.status_code == 200

    # Verify Tournament status is completed
    db_session.refresh(tournament)
    assert tournament.status == "completed"

    # Identify final winner team captain
    winning_team = db_session.query(Team).filter(Team.id == final_winner_team_id).first()
    assert winning_team is not None
    captain_id = winning_team.captain_id

    # Verify captain wallet is credited with the tournament's prize pool
    wallet = db_session.query(Wallet).filter(Wallet.user_id == captain_id).first()
    assert wallet is not None
    assert wallet.balance == prize_pool

    # Verify transaction payout entry exists
    tx = db_session.query(Transaction).filter(
        Transaction.user_id == captain_id,
        Transaction.transaction_type == "prize_payout"
    ).first()
    assert tx is not None
    assert tx.amount == prize_pool

    # Verify fantasy points were distributed (should have more than 0 points)
    fantasy_roster = db_session.query(FantasyRoster).filter(
        FantasyRoster.user_id == manager_id,
        FantasyRoster.tournament_id == tourney_id
    ).first()
    assert fantasy_roster is not None
    assert fantasy_roster.points > 0

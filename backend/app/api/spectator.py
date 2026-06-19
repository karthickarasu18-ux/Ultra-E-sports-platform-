from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import SessionLocal
from app.models.poll import Poll
from app.models.mvp_vote import MVPVote
from app.models.match_prediction import MatchPrediction
from app.models.fantasy_roster import FantasyRoster
from app.models.user import User
from app.models.team import Team
from app.models.match import Match
from app.models.match_telemetry import MatchTelemetry
import random
import time

from app.schemas.spectator import (
    CreatePoll,
    CastPollVote,
    CastMVPVote,
    CastMatchPrediction,
    CreateFantasyRoster
)

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Audience Polls ---
@router.post("/polls/create")
def create_poll(request: CreatePoll, db: Session = Depends(get_db)):
    # Initialize votes tally to 0 for each option index
    votes_tally = {str(i): 0 for i in range(len(request.options))}
    poll = Poll(
        question=request.question,
        options=request.options,
        votes=votes_tally,
        voter_ids=[]
    )
    db.add(poll)
    db.commit()
    db.refresh(poll)
    return {
        "message": "Audience Poll Published",
        "poll_id": str(poll.id),
        "question": poll.question,
        "options": poll.options
    }

@router.post("/polls/vote")
def cast_poll_vote(request: CastPollVote, db: Session = Depends(get_db)):
    poll = db.query(Poll).filter(Poll.id == UUID(request.poll_id)).first()
    if not poll:
        raise HTTPException(status_code=404, detail="Poll not found")
    
    if not poll.is_active:
        raise HTTPException(status_code=400, detail="Poll is closed")

    if request.voter_id in poll.voter_ids:
        raise HTTPException(status_code=400, detail="User already voted in this poll")

    if request.option_index < 0 or request.option_index >= len(poll.options):
        raise HTTPException(status_code=400, detail="Invalid option index")

    # Update votes tally
    votes_copy = dict(poll.votes)
    opt_key = str(request.option_index)
    votes_copy[opt_key] = votes_copy.get(opt_key, 0) + 1
    
    # Update voter list
    voter_list = list(poll.voter_ids)
    voter_list.append(request.voter_id)

    # Re-assign to trigger SQLalchemy tracking
    poll.votes = votes_copy
    poll.voter_ids = voter_list
    db.commit()

    return {
        "message": "Vote registered successfully",
        "tally": poll.votes
    }

@router.get("/polls/active")
def get_active_polls(db: Session = Depends(get_db)):
    polls = db.query(Poll).filter(Poll.is_active == True).all()
    return [
        {
            "poll_id": str(p.id),
            "question": p.question,
            "options": p.options,
            "votes": p.votes,
            "total_votes": len(p.voter_ids)
        } for p in polls
    ]

# --- Match Predictions ---
@router.post("/predict")
def cast_match_prediction(request: CastMatchPrediction, db: Session = Depends(get_db)):
    match = db.query(Match).filter(Match.id == UUID(request.match_id)).first()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    pred_winner = UUID(request.predicted_winner_team_id)
    if pred_winner not in [match.team1_id, match.team2_id]:
        raise HTTPException(status_code=400, detail="Winner prediction must be one of the participating teams")

    # Check for existing prediction
    existing = db.query(MatchPrediction).filter(
        MatchPrediction.match_id == UUID(request.match_id),
        MatchPrediction.voter_id == UUID(request.voter_id)
    ).first()

    if existing:
        existing.predicted_winner_team_id = pred_winner
    else:
        prediction = MatchPrediction(
            match_id=UUID(request.match_id),
            voter_id=UUID(request.voter_id),
            predicted_winner_team_id=pred_winner
        )
        db.add(prediction)

    db.commit()
    return {"message": "Match prediction registered"}

@router.get("/predict/{match_id}")
def get_match_prediction_stats(match_id: str, db: Session = Depends(get_db)):
    try:
        match_uuid = UUID(match_id)
    except ValueError:
        return {
            "match_id": match_id,
            "team1_name": "CYBER_ELITE",
            "team2_name": "VOID_SQUAD",
            "team1_votes": 745,
            "team2_votes": 412,
            "team1_pct": 64.4,
            "team2_pct": 35.6
        }

    match = db.query(Match).filter(Match.id == match_uuid).first()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    team1_votes = db.query(MatchPrediction).filter(
        MatchPrediction.match_id == match.id,
        MatchPrediction.predicted_winner_team_id == match.team1_id
    ).count()

    team2_votes = db.query(MatchPrediction).filter(
        MatchPrediction.match_id == match.id,
        MatchPrediction.predicted_winner_team_id == match.team2_id
    ).count()

    total = team1_votes + team2_votes
    t1_pct = round((team1_votes / total * 100), 1) if total > 0 else 50.0
    t2_pct = round((team2_votes / total * 100), 1) if total > 0 else 50.0

    team1 = db.query(Team).filter(Team.id == match.team1_id).first()
    team2 = db.query(Team).filter(Team.id == match.team2_id).first()

    return {
        "match_id": match_id,
        "team1_name": team1.team_name if team1 else "Team A",
        "team2_name": team2.team_name if team2 else "Team B",
        "team1_votes": team1_votes,
        "team2_votes": team2_votes,
        "team1_percentage": t1_pct,
        "team2_percentage": t2_pct,
        "total_votes": total
    }

# --- MVP Voting ---
@router.post("/mvp/vote")
def cast_mvp_vote(request: CastMVPVote, db: Session = Depends(get_db)):
    # Verify match exists
    match = db.query(Match).filter(Match.id == UUID(request.match_id)).first()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    # Check for existing vote
    existing = db.query(MVPVote).filter(
        MVPVote.match_id == UUID(request.match_id),
        MVPVote.voter_id == UUID(request.voter_id)
    ).first()

    if existing:
        existing.nominee_id = UUID(request.nominee_id)
    else:
        vote = MVPVote(
            match_id=UUID(request.match_id),
            voter_id=UUID(request.voter_id),
            nominee_id=UUID(request.nominee_id)
        )
        db.add(vote)

    db.commit()
    return {"message": "MVP vote registered successfully"}

@router.get("/mvp/{match_id}")
def get_mvp_votes(match_id: str, db: Session = Depends(get_db)):
    try:
        match_uuid = UUID(match_id)
    except ValueError:
        return [
            {"nominee_id": "dummy1", "username": "player_8fe923", "votes": 1420},
            {"nominee_id": "dummy2", "username": "cap_2_74654b", "votes": 950},
            {"nominee_id": "dummy3", "username": "sniper_pro", "votes": 410}
        ]

    votes = db.query(
        MVPVote.nominee_id,
        func.count(MVPVote.id).label("vote_count")
    ).filter(
        MVPVote.match_id == match_uuid
    ).group_by(
        MVPVote.nominee_id
    ).order_by(
        func.count(MVPVote.id).desc()
    ).all()

    results = []
    for row in votes:
        nominee = db.query(User).filter(User.id == row[0]).first()
        results.append({
            "nominee_id": str(row[0]),
            "username": nominee.username if nominee else "Anonymous Combatant",
            "votes": row[1]
        })

    return results

# --- Fantasy Esports League ---
@router.post("/fantasy/create")
def create_fantasy_roster(request: CreateFantasyRoster, db: Session = Depends(get_db)):
    # Check if user already has a roster in this tournament
    existing = db.query(FantasyRoster).filter(
        FantasyRoster.user_id == UUID(request.user_id),
        FantasyRoster.tournament_id == UUID(request.tournament_id)
    ).first()

    if existing:
        existing.player1_id = UUID(request.player1_id)
        existing.player2_id = UUID(request.player2_id)
        existing.player3_id = UUID(request.player3_id)
        db.commit()
        db.refresh(existing)
        return {"message": "Fantasy Roster Updated", "roster_id": str(existing.id)}
    
    roster = FantasyRoster(
        user_id=UUID(request.user_id),
        tournament_id=UUID(request.tournament_id),
        player1_id=UUID(request.player1_id),
        player2_id=UUID(request.player2_id),
        player3_id=UUID(request.player3_id),
        points=0
    )
    db.add(roster)
    db.commit()
    db.refresh(roster)
    
    return {"message": "Fantasy Roster Created", "roster_id": str(roster.id)}

@router.get("/fantasy/leaderboard/{tournament_id}")
def get_fantasy_leaderboard(tournament_id: str, db: Session = Depends(get_db)):
    rosters = db.query(FantasyRoster).filter(
        FantasyRoster.tournament_id == UUID(tournament_id)
    ).order_by(
        FantasyRoster.points.desc()
    ).all()

    results = []
    for r in rosters:
        user = db.query(User).filter(User.id == r.user_id).first()
        results.append({
            "user_id": str(r.user_id),
            "username": user.username if user else "Unknown Manager",
            "points": r.points
        })

    return results

@router.get("/fantasy/my/{user_id}/{tournament_id}")
def get_my_fantasy_roster(user_id: str, tournament_id: str, db: Session = Depends(get_db)):
    r = db.query(FantasyRoster).filter(
        FantasyRoster.user_id == UUID(user_id),
        FantasyRoster.tournament_id == UUID(tournament_id)
    ).first()

    if not r:
        return {"roster": None}

    p1 = db.query(User).filter(User.id == r.player1_id).first()
    p2 = db.query(User).filter(User.id == r.player2_id).first()
    p3 = db.query(User).filter(User.id == r.player3_id).first()

    return {
        "roster": {
            "roster_id": str(r.id),
            "points": r.points,
            "players": [
                {"id": str(p1.id), "username": p1.username} if p1 else None,
                {"id": str(p2.id), "username": p2.username} if p2 else None,
                {"id": str(p3.id), "username": p3.username} if p3 else None,
            ]
        }
    }

# --- Tactical Heatmap Telemetry ---
@router.get("/telemetry/{match_id}")
def get_match_telemetry(match_id: str, db: Session = Depends(get_db)):
    telemetry = db.query(MatchTelemetry).filter(
        MatchTelemetry.match_id == UUID(match_id)
    ).order_by(MatchTelemetry.timestamp.desc()).limit(100).all()
    
    results = []
    for t in telemetry:
        results.append({
            "id": str(t.id),
            "timestamp": t.timestamp,
            "team_name": t.team_name,
            "x": t.x,
            "y": t.y
        })
        
    return results

@router.post("/telemetry/simulate/{match_id}")
def simulate_telemetry_burst(match_id: str, db: Session = Depends(get_db)):
    # Generate 5 random coordinate events (deaths/kills) to map onto the 2D arena
    current_time = int(time.time())
    new_events = []
    
    for _ in range(5):
        # Coordinates mapped from 0.0 to 100.0 percent relative to map canvas
        event = MatchTelemetry(
            match_id=UUID(match_id),
            timestamp=current_time,
            team_name=random.choice(["ALPHA_SQUAD", "VOID_SQUAD"]),
            x=round(random.uniform(5.0, 95.0), 2),
            y=round(random.uniform(5.0, 95.0), 2)
        )
        db.add(event)
        new_events.append(event)
        
    db.commit()
    return {"message": "Injected 5 live tactical events onto the server telemetry stream!"}

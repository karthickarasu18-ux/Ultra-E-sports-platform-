import json
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.websocket_manager import manager

from app.models.battle_royale_match import BattleRoyaleMatch
from app.models.battle_royale_participant import BattleRoyaleParticipant
from app.models.kill_feed_event import KillFeedEvent
from app.models.match_telemetry import MatchTelemetry
from app.models.leaderboard import Leaderboard
from app.models.team import Team

from app.schemas.battle_royale import (
    CreateBRMatch,
    JoinBRMatch,
    IngestTelemetry,
    IngestKill,
    EndBRMatch
)

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/create")
def create_br_match(
    request: CreateBRMatch,
    db: Session = Depends(get_db)
):
    match = BattleRoyaleMatch(
        tournament_id=UUID(request.tournament_id),
        room_code=request.room_code,
        room_password=request.room_password,
        region=request.region,
        status="lobby"
    )
    db.add(match)
    db.commit()
    db.refresh(match)

    return {
        "message": "Battle Royale Room Created",
        "match_id": str(match.id),
        "room_code": match.room_code
    }


@router.post("/{match_id}/join")
def join_br_match(
    match_id: str,
    request: JoinBRMatch,
    db: Session = Depends(get_db)
):
    match = db.query(BattleRoyaleMatch).filter(
        BattleRoyaleMatch.id == UUID(match_id)
    ).first()

    if not match:
        raise HTTPException(status_code=404, detail="BR Match not found")

    if match.status != "lobby":
        raise HTTPException(status_code=400, detail="Match is already in progress or completed")

    # Check duplicate join
    existing = db.query(BattleRoyaleParticipant).filter(
        BattleRoyaleParticipant.match_id == UUID(match_id),
        BattleRoyaleParticipant.team_id == UUID(request.team_id)
    ).first()

    if existing:
        return {"message": "Team already in room", "participant_id": str(existing.id)}

    participant = BattleRoyaleParticipant(
        match_id=UUID(match_id),
        team_id=UUID(request.team_id),
        status="alive"
    )
    db.add(participant)
    db.commit()
    db.refresh(participant)

    return {
        "message": "Joined Battle Royale Room",
        "participant_id": str(participant.id)
    }


@router.post("/{match_id}/telemetry")
async def ingest_telemetry(
    match_id: str,
    request: IngestTelemetry,
    db: Session = Depends(get_db)
):
    # Log movement
    telemetry = MatchTelemetry(
        match_id=UUID(match_id),
        timestamp=request.timestamp,
        team_name=request.team_name,
        x=request.x,
        y=request.y
    )
    db.add(telemetry)
    db.commit()

    # Broadcast movement real-time over WebSocket
    payload = {
        "type": "telemetry",
        "match_id": match_id,
        "timestamp": request.timestamp,
        "team_name": request.team_name,
        "x": request.x,
        "y": request.y
    }
    
    try:
        await manager.broadcast(json.dumps(payload))
    except Exception:
        pass

    return {"status": "ok"}


@router.post("/{match_id}/kill")
async def ingest_kill(
    match_id: str,
    request: IngestKill,
    db: Session = Depends(get_db)
):
    # Log kill feed event
    event = KillFeedEvent(
        match_id=UUID(match_id),
        killer_name=request.killer_name,
        victim_name=request.victim_name,
        weapon=request.weapon,
        timestamp=request.timestamp
    )
    db.add(event)

    # Find killer participant and increment kill count
    # Let's search by team mapping or mock update
    # In real world, killer_name is associated with a player who belongs to a team
    # For simplicity, we search for the participant where team matches the team name or similar
    # We can try to match killer_name to team name to update stats
    killer_team = db.query(Team).filter(Team.team_name == request.killer_name).first()
    if killer_team:
        p = db.query(BattleRoyaleParticipant).filter(
            BattleRoyaleParticipant.match_id == UUID(match_id),
            BattleRoyaleParticipant.team_id == killer_team.id
        ).first()
        if p:
            p.kills += 1

    # Eliminate victim team
    victim_team = db.query(Team).filter(Team.team_name == request.victim_name).first()
    if victim_team:
        p_victim = db.query(BattleRoyaleParticipant).filter(
            BattleRoyaleParticipant.match_id == UUID(match_id),
            BattleRoyaleParticipant.team_id == victim_team.id
        ).first()
        if p_victim:
            p_victim.status = "eliminated"
            p_victim.eliminated_by = request.killer_name
            p_victim.survival_duration = request.timestamp

    db.commit()

    # Broadcast event real-time over WebSocket
    payload = {
        "type": "kill",
        "match_id": match_id,
        "killer_name": request.killer_name,
        "victim_name": request.victim_name,
        "weapon": request.weapon,
        "timestamp": request.timestamp
    }
    
    try:
        await manager.broadcast(json.dumps(payload))
    except Exception:
        pass

    return {"status": "ok"}


@router.post("/{match_id}/end")
def end_br_match(
    match_id: str,
    request: EndBRMatch,
    db: Session = Depends(get_db)
):
    match = db.query(BattleRoyaleMatch).filter(
        BattleRoyaleMatch.id == UUID(match_id)
    ).first()

    if not match:
        raise HTTPException(status_code=404, detail="BR Match not found")

    match.status = "completed"

    # Score allocation weights
    placement_scores = {
        1: 15,
        2: 12,
        3: 10,
        4: 8,
        5: 6,
        6: 4, 7: 4, 8: 4, 9: 4, 10: 4,
        11: 2, 12: 2, 13: 2, 14: 2, 15: 2
    }

    processed_participants = []

    for res in request.standings:
        p = db.query(BattleRoyaleParticipant).filter(
            BattleRoyaleParticipant.match_id == UUID(match_id),
            BattleRoyaleParticipant.team_id == UUID(res.team_id)
        ).first()

        if not p:
            # Create participant entry if missing
            p = BattleRoyaleParticipant(
                match_id=UUID(match_id),
                team_id=UUID(res.team_id)
            )
            db.add(p)

        p.placement = res.placement
        p.kills = res.kills
        p.survival_duration = res.survival_duration
        p.status = "eliminated" if res.placement > 1 else "alive"

        # Calculate scores
        placement_pts = placement_scores.get(res.placement, 0)
        kill_pts = res.kills * 1
        survival_pts = int((res.survival_duration / 60.0) * 0.1) # 0.1 point per minute
        
        p.score = placement_pts + kill_pts + survival_pts

        # Sync with general tournament team Leaderboard
        team_leaderboard = db.query(Leaderboard).filter(
            Leaderboard.team_id == UUID(res.team_id)
        ).first()

        if not team_leaderboard:
            team_leaderboard = Leaderboard(
                team_id=UUID(res.team_id),
                wins=1 if res.placement == 1 else 0,
                losses=0 if res.placement == 1 else 1,
                points=p.score
            )
            db.add(team_leaderboard)
        else:
            if res.placement == 1:
                team_leaderboard.wins += 1
            else:
                team_leaderboard.losses += 1
            team_leaderboard.points += p.score

        processed_participants.append({
            "team_id": str(p.team_id),
            "placement": p.placement,
            "kills": p.kills,
            "score": p.score
        })

    db.commit()

    return {
        "message": "Battle Royale Match Ended and scores synchronized",
        "match_id": match_id,
        "results": processed_participants
    }


@router.get("/{match_id}/replay")
def get_match_replay(
    match_id: str,
    db: Session = Depends(get_db)
):
    telemetries = db.query(MatchTelemetry).filter(
        MatchTelemetry.match_id == UUID(match_id)
    ).order_by(MatchTelemetry.timestamp.asc()).all()

    kill_feed = db.query(KillFeedEvent).filter(
        KillFeedEvent.match_id == UUID(match_id)
    ).order_by(KillFeedEvent.timestamp.asc()).all()

    participants = db.query(BattleRoyaleParticipant).filter(
        BattleRoyaleParticipant.match_id == UUID(match_id)
    ).all()

    results = []
    for p in participants:
        team = db.query(Team).filter(Team.id == p.team_id).first()
        results.append({
            "team_id": str(p.team_id),
            "team_name": team.team_name if team else "Unknown",
            "placement": p.placement,
            "kills": p.kills,
            "score": p.score,
            "status": p.status,
            "eliminated_by": p.eliminated_by
        })

    # Sort results by placement
    results.sort(key=lambda x: (x["placement"] if x["placement"] > 0 else 999))

    return {
        "match_id": match_id,
        "telemetries": [
            {
                "timestamp": t.timestamp,
                "team_name": t.team_name,
                "x": t.x,
                "y": t.y
            } for t in telemetries
        ],
        "kill_feed": [
            {
                "timestamp": k.timestamp,
                "killer": k.killer_name,
                "victim": k.victim_name,
                "weapon": k.weapon
            } for k in kill_feed
        ],
        "scoreboard": results
    }

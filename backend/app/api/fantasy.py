from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import random

from app.core.database import SessionLocal
from app.models.fantasy_roster import FantasyRoster
from app.schemas.fantasy import FantasyRosterCreate, FantasyRosterResponse

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Mock list of pro players that users can draft
PRO_PLAYERS = [
    {"id": "p1", "name": "TENZ", "role": "Duelist", "cost": 95, "avg_points": 24},
    {"id": "p2", "name": "S1MPLE", "role": "Sniper", "cost": 100, "avg_points": 28},
    {"id": "p3", "name": "FAKER", "role": "Mid Lane", "cost": 98, "avg_points": 26},
    {"id": "p4", "name": "SHOWMAKER", "role": "Mid Lane", "cost": 85, "avg_points": 21},
    {"id": "p5", "name": "BOASTER", "role": "IGL", "cost": 70, "avg_points": 14},
    {"id": "p6", "name": "ZYWOO", "role": "Sniper", "cost": 96, "avg_points": 27},
    {"id": "p7", "name": "SHROUD", "role": "Flex", "cost": 90, "avg_points": 22},
    {"id": "p8", "name": "MONESY", "role": "Sniper", "cost": 92, "avg_points": 25},
]

@router.get("/players")
def get_available_players():
    return PRO_PLAYERS

@router.post("/roster")
def save_roster(roster_in: FantasyRosterCreate, db: Session = Depends(get_db)):
    # Check if a roster already exists for this user in this tournament
    existing = db.query(FantasyRoster).filter(
        FantasyRoster.user_id == UUID(roster_in.user_id),
        FantasyRoster.tournament_id == UUID(roster_in.tournament_id)
    ).first()
    
    if existing:
        # Update existing
        existing.player1_id = UUID(roster_in.player1_id) if len(roster_in.player1_id) == 36 else roster_in.player1_id
        existing.player2_id = UUID(roster_in.player2_id) if len(roster_in.player2_id) == 36 else roster_in.player2_id
        existing.player3_id = UUID(roster_in.player3_id) if len(roster_in.player3_id) == 36 else roster_in.player3_id
        db.commit()
        db.refresh(existing)
        return {"message": "Roster updated successfully", "roster_id": str(existing.id)}
    
    # Create new roster
    # In real app these IDs should be UUIDs, but for the mock players we use short strings
    # We will hash the short strings to valid UUIDs for PostgreSQL storage compatibility
    import hashlib
    def to_uuid(pid):
        return UUID(hashlib.md5(pid.encode()).hexdigest())

    new_roster = FantasyRoster(
        user_id=UUID(roster_in.user_id),
        tournament_id=UUID(roster_in.tournament_id),
        player1_id=to_uuid(roster_in.player1_id),
        player2_id=to_uuid(roster_in.player2_id),
        player3_id=to_uuid(roster_in.player3_id),
        points=0
    )
    db.add(new_roster)
    db.commit()
    db.refresh(new_roster)
    
    return {"message": "Roster locked in successfully", "roster_id": str(new_roster.id)}

@router.get("/roster/{user_id}/{tournament_id}")
def get_roster(user_id: str, tournament_id: str, db: Session = Depends(get_db)):
    roster = db.query(FantasyRoster).filter(
        FantasyRoster.user_id == UUID(user_id),
        FantasyRoster.tournament_id == UUID(tournament_id)
    ).first()
    
    if not roster:
        return {"status": "none"}
        
    return {
        "status": "exists",
        "roster": {
            "id": str(roster.id),
            "points": roster.points
            # Normally we would join to get player metadata here
        }
    }

@router.post("/score/{tournament_id}")
def simulate_live_scoring(tournament_id: str, db: Session = Depends(get_db)):
    # Simulates live telemetry updating the fantasy roster points
    rosters = db.query(FantasyRoster).filter(FantasyRoster.tournament_id == UUID(tournament_id)).all()
    count = 0
    for r in rosters:
        # Simulate fantasy points from live kills, assists, mvps
        r.points += random.randint(5, 35)
        count += 1
        
    db.commit()
    return {"message": f"Successfully simulated live fantasy point telemetry for {count} rosters in tournament {tournament_id}"}

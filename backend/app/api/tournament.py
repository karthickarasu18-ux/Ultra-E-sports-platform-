from uuid import UUID
import uuid
import random
from fastapi_mail import FastMail, MessageSchema
from app.core.email_config import conf

from fastapi import APIRouter
from fastapi import Depends
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.tournament import Tournament
from app.models.team import Team
from app.models.team_member import TeamMember
from app.models.tournament_registration import TournamentRegistration
from app.models.live_stream import LiveStream

from app.schemas.tournament import TournamentCreate
from app.schemas.tournament_registration import TournamentRegister

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


@router.post("/create")
def create_tournament(
    tournament: TournamentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    new_tournament = Tournament(
        name=tournament.name,
        game=tournament.game,
        max_teams=tournament.max_teams,
        prize_pool=tournament.prize_pool,
        banner_url=tournament.banner_url,
        format=tournament.format,
        registration_start_date=tournament.registration_start_date,
        registration_end_date=tournament.registration_end_date,
        match_date=tournament.match_date
    )

    db.add(new_tournament)
    db.commit()
    db.refresh(new_tournament)

    if tournament.stream_url:
        new_stream = LiveStream(
            tournament_id=new_tournament.id,
            title=f"{tournament.name} Live Stream",
            stream_url=tournament.stream_url,
            status="live"
        )
        db.add(new_stream)
        db.commit()

    return {
        "message": "Tournament Created",
        "id": str(new_tournament.id)
    }


@router.get("/")
def get_tournaments(
    db: Session = Depends(get_db)
):
    tournaments = db.query(
        Tournament
    ).all()

    result = []

    for t in tournaments:
        result.append(
            {
                "id": str(t.id),
                "name": t.name,
                "game": t.game,
                "max_teams": t.max_teams,
                "prize_pool": t.prize_pool,
                "status": t.status,
                "banner_url": t.banner_url,
                "format": t.format,
                "registration_start_date": t.registration_start_date,
                "registration_end_date": t.registration_end_date,
                "match_date": t.match_date
            }
        )

    return result


@router.post("/register")
def register_tournament(
    request: TournamentRegister,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    tournament = db.query(Tournament).filter(Tournament.id == UUID(request.tournament_id)).first()
    if not tournament:
        raise HTTPException(status_code=404, detail="Tournament not found")

    member = db.query(
        TeamMember
    ).filter(
        TeamMember.user_id == UUID(
            current_user["sub"]
        )
    ).first()

    if not member:
        if tournament.format == "solo":
            user = db.query(User).filter(User.id == UUID(current_user["sub"])).first()
            new_team = Team(team_name=f"{user.username} (Solo)", captain_id=user.id)
            db.add(new_team)
            db.commit()
            db.refresh(new_team)

            new_member = TeamMember(team_id=new_team.id, user_id=user.id, role="leader")
            db.add(new_member)
            db.commit()

            member = new_member
        else:
            raise HTTPException(
                status_code=400,
                detail="You are not part of any team"
            )

    existing = db.query(
        TournamentRegistration
    ).filter(
        TournamentRegistration.tournament_id == UUID(
            request.tournament_id
        ),
        TournamentRegistration.team_id == member.team_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Team already registered"
        )
        
    current_registrations = db.query(TournamentRegistration).filter(
        TournamentRegistration.tournament_id == UUID(request.tournament_id)
    ).count()
    
    if tournament.max_teams and current_registrations >= tournament.max_teams:
        raise HTTPException(
            status_code=400,
            detail="SLOT_FULL"
        )

    # Wallet Deduction (Joining Fee)
    from app.models.wallet import Wallet
    from app.models.transaction import Transaction
    
    user_id_uuid = UUID(current_user["sub"])
    wallet = db.query(Wallet).filter(Wallet.user_id == user_id_uuid).first()
    
    if not wallet:
        wallet = Wallet(user_id=user_id_uuid, balance=1000) # Give 1000 initial balance for test users if no wallet
        db.add(wallet)
        db.commit()
        db.refresh(wallet)
        
    join_fee = 50
    if wallet.balance < join_fee:
        raise HTTPException(status_code=400, detail=f"Insufficient balance. Registration requires {join_fee} INR.")
        
    wallet.balance -= join_fee
    
    tx = Transaction(
        user_id=user_id_uuid,
        amount=join_fee,
        transaction_type="entry_fee"
    )
    db.add(tx)

    registration = TournamentRegistration(
        tournament_id=UUID(
            request.tournament_id
        ),
        team_id=member.team_id
    )

    db.add(registration)
    db.commit()

    return {
        "message": "Tournament Registration Successful"
    }


class AdminRegisterTeam(BaseModel):
    tournament_id: str
    team_id: str

@router.post("/admin-register")
def admin_register_team(
    request: AdminRegisterTeam,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    tournament = db.query(Tournament).filter(Tournament.id == UUID(request.tournament_id)).first()
    if not tournament:
        raise HTTPException(status_code=404, detail="Tournament not found")
        
    existing = db.query(TournamentRegistration).filter(
        TournamentRegistration.tournament_id == UUID(request.tournament_id),
        TournamentRegistration.team_id == UUID(request.team_id)
    ).first()
    
    if not existing:
        reg = TournamentRegistration(
            tournament_id=UUID(request.tournament_id),
            team_id=UUID(request.team_id),
            status="approved"
        )
        db.add(reg)
        db.commit()
    return {"message": "Team registered successfully"}

@router.get("/{tournament_id}/participants")
def tournament_participants(
    tournament_id: str,
    db: Session = Depends(get_db)
):

    registrations = db.query(
        TournamentRegistration
    ).filter(
        TournamentRegistration.tournament_id == UUID(
            tournament_id
        )
    ).all()

    result = []

    for reg in registrations:

        team = db.query(
            Team
        ).filter(
            Team.id == reg.team_id
        ).first()

        team_members = db.query(TeamMember).filter(TeamMember.team_id == team.id).all()
        players = []
        for tm in team_members:
            user = db.query(User).filter(User.id == tm.user_id).first()
            if user:
                players.append({
                    "user_id": str(user.id),
                    "username": user.username,
                    "role": tm.role
                })

        result.append(
            {
                "team_id": str(team.id),
                "team_name": team.team_name,
                "players": players
            }
        )

    return result

@router.delete("/{tournament_id}")
def delete_tournament(
    tournament_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    tournament = db.query(Tournament).filter(Tournament.id == UUID(tournament_id)).first()
    if not tournament:
        raise HTTPException(status_code=404, detail="Tournament not found")
    
    db.delete(tournament)
    db.commit()
    return {"message": "Tournament deleted successfully"}
@router.post("/{tournament_id}/simulate_registration")
def simulate_registration(
    tournament_id: str,
    db: Session = Depends(get_db)
):
    from app.models.team import Team
    import random
    
    tournament = db.query(Tournament).filter(Tournament.id == UUID(tournament_id)).first()
    if not tournament:
        raise HTTPException(status_code=404, detail="Tournament not found")
        
    current_count = db.query(TournamentRegistration).filter(
        TournamentRegistration.tournament_id == UUID(tournament_id)
    ).count()
    
    num_to_add = (tournament.max_teams or 8) - current_count
    
    if num_to_add <= 0:
        return {"message": "Tournament is already full."}
    for i in range(num_to_add):
        team_id = uuid.uuid4()
        dummy_team = Team(
            id=team_id,
            team_name=f"AI Bot Squad {random.randint(1000, 9999)}",
            captain_id=uuid.uuid4()
        )
        db.add(dummy_team)
        
        reg = TournamentRegistration(
            tournament_id=UUID(tournament_id),
            team_id=team_id,
            status="approved"
        )
        db.add(reg)
        
    db.commit()
    return {"message": f"{num_to_add} AI squads registered successfully."}


@router.post("/{tournament_id}/simulate")
async def simulate_tournament(
    tournament_id: str,
    db: Session = Depends(get_db)
):
    from app.models.match import Match
    from app.models.user import User
    
    tournament = db.query(Tournament).filter(Tournament.id == UUID(tournament_id)).first()
    if not tournament:
        raise HTTPException(status_code=404, detail="Tournament not found")
        
    registrations = db.query(TournamentRegistration).filter(TournamentRegistration.tournament_id == UUID(tournament_id)).all()
    # Find existing scheduled matches instead of just creating a new one
    scheduled_matches = db.query(Match).filter(
        Match.tournament_id == tournament.id,
        Match.status == "scheduled"
    ).all()
    
    if not scheduled_matches:
        raise HTTPException(status_code=400, detail="No scheduled matches to simulate")
        
    for match in scheduled_matches:
        winner_team_id = random.choice([match.team1_id, match.team2_id])
        match.status = "completed"
        match.winner_team_id = winner_team_id
        
        loser_team_id = match.team2_id if winner_team_id == match.team1_id else match.team1_id
        
        # --- Leaderboard & Ranking Updates ---
        from app.models.leaderboard import Leaderboard
        from app.models.ranking import Ranking
        from datetime import datetime
        
        # Update Winner Team Leaderboard
        w_leader = db.query(Leaderboard).filter(Leaderboard.team_id == winner_team_id).first()
        if not w_leader:
            db.add(Leaderboard(team_id=winner_team_id, wins=1, losses=0, points=10))
        else:
            w_leader.wins += 1
            w_leader.points += 10
            
        # Update Loser Team Leaderboard
        l_leader = db.query(Leaderboard).filter(Leaderboard.team_id == loser_team_id).first()
        if not l_leader:
            db.add(Leaderboard(team_id=loser_team_id, wins=0, losses=1, points=0))
        else:
            l_leader.losses += 1
            
        # Update User Rankings
        processed_winners = set()
        for member in db.query(TeamMember).filter(TeamMember.team_id == winner_team_id).all():
            if member.user_id in processed_winners:
                continue
            processed_winners.add(member.user_id)
            
            r = db.query(Ranking).filter(Ranking.user_id == member.user_id).first()
            if not r:
                r = Ranking(user_id=member.user_id, mmr=1025, wins=1, losses=0)
                db.add(r)
            else:
                r.mmr += 25
                r.wins += 1
                r.last_active = datetime.utcnow()
                
        processed_losers = set()
        for member in db.query(TeamMember).filter(TeamMember.team_id == loser_team_id).all():
            if member.user_id in processed_losers:
                continue
            processed_losers.add(member.user_id)
            
            r = db.query(Ranking).filter(Ranking.user_id == member.user_id).first()
            if not r:
                r = Ranking(user_id=member.user_id, mmr=985, wins=0, losses=1)
                db.add(r)
            else:
                r.mmr -= 15
                r.losses += 1
                r.last_active = datetime.utcnow()

    tournament.status = "completed"
    db.commit()
    
    # Send email notification
    emails = []
    team_ids = [reg.team_id for reg in registrations]
    for t_id in team_ids:
        members = db.query(TeamMember).filter(TeamMember.team_id == t_id).all()
        for tm in members:
            user = db.query(User).filter(User.id == tm.user_id).first()
            if user and user.email:
                emails.append(user.email)
                
    # Pick the winner from the final match, or default to the last simulated match's winner
    overall_winner_id = scheduled_matches[-1].winner_team_id if scheduled_matches else None
    winner_team = db.query(Team).filter(Team.id == overall_winner_id).first() if overall_winner_id else None
    winner_name = winner_team.team_name if winner_team else "Unknown"
                
    if emails:
        html_content = f"""
        <div style="background-color: #0c0c16; color: #e5e7eb; padding: 30px; font-family: Arial, sans-serif; border: 1px solid #00f3ff; border-radius: 8px;">
            <h1 style="color: #00f3ff;">Tournament {tournament.name} Concluded!</h1>
            <p style="font-size: 16px;">The AI Simulation has finished running the bracket.</p>
            <h2 style="color: #ff005b;">🏆 Ultimate Winner: {winner_name}</h2>
            <p style="font-size: 14px; color: #a1a1aa;">Check your dashboard for updates.</p>
        </div>
        """
        message = MessageSchema(
            subject=f"Results: {tournament.name} Simulation",
            recipients=emails,
            body=html_content,
            subtype="html"
        )
        fm = FastMail(conf)
        try:
            await fm.send_message(message)
        except Exception:
            pass

    return {"message": f"{len(scheduled_matches)} Match(es) simulated successfully!", "winner": winner_name}
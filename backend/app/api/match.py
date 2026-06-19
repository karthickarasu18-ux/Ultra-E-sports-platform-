from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.match import Match
from app.models.team import Team
from app.models.tournament_registration import TournamentRegistration
from app.models.leaderboard import Leaderboard

from app.schemas.match import (
    GenerateMatches,
    MatchResult
)

from app.core.websocket_manager import manager

import asyncio

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


@router.post("/generate")
def generate_matches(
    request: GenerateMatches,
    db: Session = Depends(get_db)
):

    registrations = db.query(
        TournamentRegistration
    ).all()

    tournament_teams = []

    for reg in registrations:

        if str(reg.tournament_id) == request.tournament_id:

            tournament_teams.append(reg)

    if len(tournament_teams) < 2:
        raise HTTPException(
            status_code=400,
            detail="Not enough teams to generate matches"
        )
        
    # Clear existing matches for this tournament to avoid duplicates
    db.query(Match).filter(Match.tournament_id == UUID(request.tournament_id)).delete()
    db.commit()

    created_matches = []

    # Determine round name based on total teams
    num_teams = len(tournament_teams)
    round_name = "Quarter Final"
    if num_teams <= 2:
        round_name = "Final"
    elif num_teams <= 4:
        round_name = "Semi Final"

    for i in range(0, num_teams, 2):

        if i + 1 >= num_teams:
            break

        match = Match(
            tournament_id=UUID(
                request.tournament_id
            ),
            team1_id=tournament_teams[i].team_id,
            team2_id=tournament_teams[i + 1].team_id,
            round=round_name,
            status="scheduled"
        )

        db.add(match)
        db.commit()
        db.refresh(match)

        created_matches.append(
            {
                "match_id": str(match.id),
                "team1_id": str(match.team1_id),
                "team2_id": str(match.team2_id)
            }
        )

    return {
        "message": "Matches Generated Successfully",
        "matches": created_matches
    }


@router.get("/tournament/{tournament_id}")
def get_matches(
    tournament_id: str,
    db: Session = Depends(get_db)
):

    matches = db.query(
        Match
    ).filter(
        Match.tournament_id == UUID(
            tournament_id
        )
    ).all()

    result = []

    for match in matches:

        team1 = db.query(
            Team
        ).filter(
            Team.id == match.team1_id
        ).first()

        team2 = db.query(
            Team
        ).filter(
            Team.id == match.team2_id
        ).first()

        result.append(
            {
                "match_id": str(match.id),
                "team1_id": str(match.team1_id),
                "team2_id": str(match.team2_id),
                "team1": team1.team_name if team1 else "Unknown",
                "team2": team2.team_name if team2 else "Unknown",
                "round": match.round,
                "status": match.status,
                "winner_team_id":
                    str(match.winner_team_id)
                    if match.winner_team_id
                    else None
            }
        )

    return result


@router.post("/result")
def submit_result(
    request: MatchResult,
    db: Session = Depends(get_db)
):
    from app.models.team_member import TeamMember
    from app.models.ranking import Ranking
    from app.api.ranking import calculate_rank
    from datetime import datetime

    match = db.query(
        Match
    ).filter(
        Match.id == UUID(
            request.match_id
        )
    ).first()

    if not match:
        raise HTTPException(
            status_code=404,
            detail="Match not found"
        )

    winner_id = UUID(request.winner_team_id)
    if winner_id not in [match.team1_id, match.team2_id]:
        raise HTTPException(
            status_code=400,
            detail="Winner must be one of the participating teams"
        )

    match.winner_team_id = winner_id
    match.status = "completed"

    # Update team leaderboards
    winner = db.query(
        Leaderboard
    ).filter(
        Leaderboard.team_id == winner_id
    ).first()

    if not winner:
        winner = Leaderboard(
            team_id=winner_id,
            wins=1,
            losses=0,
            points=10
        )
        db.add(winner)
    else:
        winner.wins += 1
        winner.points += 10

    # Fetch team members for ELO calculation
    team1_members = db.query(TeamMember).filter(TeamMember.team_id == match.team1_id).all()
    team2_members = db.query(TeamMember).filter(TeamMember.team_id == match.team2_id).all()

    # Load ranking profiles or create defaults
    t1_rankings = []
    for m in team1_members:
        r = db.query(Ranking).filter(Ranking.user_id == m.user_id).first()
        if not r:
            r = Ranking(user_id=m.user_id, mmr=1000, rank="Silver", wins=0, losses=0)
            db.add(r)
        t1_rankings.append(r)

    t2_rankings = []
    for m in team2_members:
        r = db.query(Ranking).filter(Ranking.user_id == m.user_id).first()
        if not r:
            r = Ranking(user_id=m.user_id, mmr=1000, rank="Silver", wins=0, losses=0)
            db.add(r)
        t2_rankings.append(r)

    # Calculate average MMR
    avg_t1_mmr = sum(r.mmr for r in t1_rankings) / len(t1_rankings) if t1_rankings else 1000.0
    avg_t2_mmr = sum(r.mmr for r in t2_rankings) / len(t2_rankings) if t2_rankings else 1000.0

    # Expected outcomes
    expected_t1 = 1.0 / (1.0 + 10.0 ** ((avg_t2_mmr - avg_t1_mmr) / 400.0))
    expected_t2 = 1.0 / (1.0 + 10.0 ** ((avg_t1_mmr - avg_t2_mmr) / 400.0))

    # K-Factor
    K = 32

    if winner_id == match.team1_id:
        t1_outcome = 1.0
        t2_outcome = 0.0
    else:
        t1_outcome = 0.0
        t2_outcome = 1.0

    # Compute deltas
    t1_delta = int(K * (t1_outcome - expected_t1))
    t2_delta = int(K * (t2_outcome - expected_t2))

    # Ensure minimal win increase and loss decrease
    if t1_outcome == 1.0:
        t1_delta = max(5, t1_delta)
        t2_delta = min(-2, t2_delta)
    else:
        t2_delta = max(5, t2_delta)
        t1_delta = min(-2, t1_delta)

    # Update Team 1 rankings
    for r in t1_rankings:
        r.mmr = max(100, r.mmr + t1_delta)
        if t1_outcome == 1.0:
            r.wins += 1
        else:
            r.losses += 1
        r.rank = calculate_rank(r.mmr)
        r.last_active = datetime.utcnow()

    # Update Team 2 rankings
    for r in t2_rankings:
        r.mmr = max(100, r.mmr + t2_delta)
        if t2_outcome == 1.0:
            r.wins += 1
        else:
            r.losses += 1
        r.rank = calculate_rank(r.mmr)
        r.last_active = datetime.utcnow()

    # --- Bracket Progression & Prize Payout Automation ---
    current_round = match.round
    t_id = match.tournament_id
    
    # Check if all matches in the current round are completed
    round_matches = db.query(Match).filter(
        Match.tournament_id == t_id,
        Match.round == current_round
    ).all()
    
    all_completed = all(m.status == "completed" for m in round_matches)
    
    if all_completed:
        # Collect winners
        winners = [m.winner_team_id for m in round_matches if m.winner_team_id]
        
        # Determine next round
        next_round = None
        if current_round == "Quarter Final":
            next_round = "Semi Final"
        elif current_round == "Semi Final":
            next_round = "Finals"
        
        if next_round and len(winners) >= 2:
            # Pair winners up for the next round
            for i in range(0, len(winners), 2):
                if i + 1 < len(winners):
                    next_match = Match(
                        tournament_id=t_id,
                        team1_id=winners[i],
                        team2_id=winners[i+1],
                        round=next_round,
                        status="scheduled"
                    )
                    db.add(next_match)
        elif current_round == "Finals":
            # Tournament is over! Trigger prize payout.
            from app.models.tournament import Tournament
            from app.models.wallet import Wallet
            from app.models.transaction import Transaction
            from app.models.audit_log import AuditLog
            
            tournament = db.query(Tournament).filter(Tournament.id == t_id).first()
            if tournament:
                tournament.status = "completed"
                # Get winning team captain
                winning_team = db.query(Team).filter(Team.id == winner_id).first()
                if winning_team:
                    captain_id = winning_team.captain_id
                    # Retrieve or create captain wallet
                    wallet = db.query(Wallet).filter(Wallet.user_id == captain_id).first()
                    if not wallet:
                        wallet = Wallet(user_id=captain_id, balance=0)
                        db.add(wallet)
                        db.flush()
                    
                    wallet.balance += int(tournament.prize_pool)
                    
                    # Create transaction entry
                    tx = Transaction(
                        user_id=captain_id,
                        amount=int(tournament.prize_pool),
                        transaction_type="prize_payout"
                    )
                    db.add(tx)
                    
                    # Log to audit logs
                    log = AuditLog(
                        action="PRIZE_PAYOUT",
                        details=f"Tournament {tournament.name} completed. Captain {captain_id} of winning team {winning_team.team_name} paid ₹{tournament.prize_pool}."
                    )
                    db.add(log)

    # --- Fantasy Points Payout ---
    from app.models.fantasy_roster import FantasyRoster
    all_players = team1_members + team2_members
    for member in all_players:
        is_winner = (member.team_id == winner_id)
        # Calculate simulated points: 50 points for win, 10 for participation, plus 20 points per kill
        import random
        kills = random.randint(2, 6) if is_winner else random.randint(0, 3)
        player_points = (50 if is_winner else 10) + (kills * 10)
        
        # Check if anyone rostered this player in their fantasy team for this tournament
        fantasy_teams = db.query(FantasyRoster).filter(
            FantasyRoster.tournament_id == t_id,
            (FantasyRoster.player1_id == member.user_id) |
            (FantasyRoster.player2_id == member.user_id) |
            (FantasyRoster.player3_id == member.user_id)
        ).all()
        
        for roster in fantasy_teams:
            roster.points += player_points

    # --- Match Outcome Notifications ---
    from app.api.notification import dispatch_external_notification
    for member in team1_members:
        if member.team_id == winner_id:
            dispatch_external_notification(db, member.user_id, None, None, f"CYBER ARENA ALERT: VICTORY! Your team won the match in {match.round}. ELO Delta: +{t1_delta}")
        else:
            dispatch_external_notification(db, member.user_id, None, None, f"CYBER ARENA ALERT: DEFEAT! Your team lost the match in {match.round}. ELO Delta: {t1_delta}")

    for member in team2_members:
        if member.team_id == winner_id:
            dispatch_external_notification(db, member.user_id, None, None, f"CYBER ARENA ALERT: VICTORY! Your team won the match in {match.round}. ELO Delta: +{t2_delta}")
        else:
            dispatch_external_notification(db, member.user_id, None, None, f"CYBER ARENA ALERT: DEFEAT! Your team lost the match in {match.round}. ELO Delta: {t2_delta}")

    db.commit()

    try:
        asyncio.create_task(
            manager.broadcast(
                f"Match Completed | Match ID: {request.match_id}"
            )
        )
    except Exception:
        pass

    return {
        "message": "Result Submitted Successfully",
        "team1_delta": t1_delta,
        "team2_delta": t2_delta
    }
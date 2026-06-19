from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.bracket import Bracket
from app.models.team import Team
from app.models.tournament_registration import TournamentRegistration

from app.schemas.bracket import (
    GenerateBracket,
    BracketResult
)

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/generate")
def generate_bracket(
    request: GenerateBracket,
    db: Session = Depends(get_db)
):

    registrations = db.query(
        TournamentRegistration
    ).filter(
        TournamentRegistration.tournament_id ==
        UUID(request.tournament_id)
    ).all()

    if len(registrations) < 2:
        raise HTTPException(
            status_code=400,
            detail="Minimum 2 teams required"
        )

    created = []

    for i in range(0, len(registrations), 2):

        if i + 1 >= len(registrations):
            break

        bracket = Bracket(
            tournament_id=UUID(
                request.tournament_id
            ),
            round_name="Quarter Final",
            team1_id=registrations[i].team_id,
            team2_id=registrations[i + 1].team_id
        )

        db.add(bracket)
        db.commit()
        db.refresh(bracket)

        created.append(
            {
                "bracket_id": str(bracket.id)
            }
        )

    return {
        "message": "Bracket Generated",
        "matches": created
    }


@router.get("/{tournament_id}")
def get_brackets(
    tournament_id: str,
    db: Session = Depends(get_db)
):

    brackets = db.query(
        Bracket
    ).filter(
        Bracket.tournament_id ==
        UUID(tournament_id)
    ).all()

    result = []

    for row in brackets:

        team1 = db.query(Team).filter(
            Team.id == row.team1_id
        ).first()

        team2 = db.query(Team).filter(
            Team.id == row.team2_id
        ).first()

        result.append(
            {
                "bracket_id": str(row.id),
                "round": row.round_name,
                "team1": team1.team_name,
                "team2": team2.team_name,
                "status": row.status
            }
        )

    return result


@router.post("/result")
def bracket_result(
    request: BracketResult,
    db: Session = Depends(get_db)
):

    bracket = db.query(
        Bracket
    ).filter(
        Bracket.id ==
        UUID(request.bracket_id)
    ).first()

    if not bracket:
        raise HTTPException(
            status_code=404,
            detail="Bracket not found"
        )

    bracket.winner_team_id = UUID(
        request.winner_team_id
    )

    bracket.status = "completed"

    db.commit()

    return {
        "message": "Winner Saved"
    }
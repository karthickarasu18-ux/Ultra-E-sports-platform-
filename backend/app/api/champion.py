from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.champion import Champion
from app.models.team import Team
from app.models.tournament import Tournament
from app.models.match import Match

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/declare/{tournament_id}")
def declare_champion(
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

    if not matches:
        raise HTTPException(
            status_code=404,
            detail="No matches found"
        )

    winner_team_id = matches[-1].winner_team_id

    champion = Champion(
        tournament_id=UUID(
            tournament_id
        ),
        team_id=winner_team_id
    )

    db.add(champion)

    tournament = db.query(
        Tournament
    ).filter(
        Tournament.id == UUID(
            tournament_id
        )
    ).first()

    tournament.status = "completed"

    db.commit()

    team = db.query(
        Team
    ).filter(
        Team.id == winner_team_id
    ).first()

    return {
        "message": "Champion Declared",
        "champion": team.team_name
    }


@router.get("/")
def get_champions(
    db: Session = Depends(get_db)
):

    champions = db.query(
        Champion
    ).all()

    result = []

    for row in champions:

        team = db.query(
            Team
        ).filter(
            Team.id == row.team_id
        ).first()

        result.append(
            {
                "tournament_id": str(
                    row.tournament_id
                ),
                "champion": team.team_name
            }
        )

    return result
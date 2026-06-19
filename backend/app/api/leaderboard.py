from fastapi import APIRouter
from fastapi import Depends

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.leaderboard import Leaderboard
from app.models.team import Team

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


@router.get("/")
def get_leaderboard(
    db: Session = Depends(get_db)
):

    rows = db.query(
        Leaderboard
    ).order_by(
        Leaderboard.points.desc()
    ).all()

    result = []

    rank = 1

    for row in rows:

        team = db.query(
            Team
        ).filter(
            Team.id == row.team_id
        ).first()

        result.append(
            {
                "rank": rank,
                "team_name": team.team_name,
                "wins": row.wins,
                "losses": row.losses,
                "points": row.points
            }
        )

        rank += 1

    return result
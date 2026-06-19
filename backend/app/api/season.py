from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.season import Season
from app.models.season_ranking import SeasonRanking

from app.schemas.season import (
    CreateSeason,
    AddSeasonPoints
)

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


@router.post("/create")
def create_season(
    request: CreateSeason,
    db: Session = Depends(get_db)
):

    season = Season(
        name=request.name
    )

    db.add(season)
    db.commit()
    db.refresh(season)

    return {
        "message": "Season Created",
        "season_id": str(season.id)
    }


@router.post("/add-points")
def add_points(
    request: AddSeasonPoints,
    db: Session = Depends(get_db)
):

    ranking = db.query(
        SeasonRanking
    ).filter(
        SeasonRanking.season_id ==
        UUID(request.season_id),

        SeasonRanking.user_id ==
        UUID(request.user_id)
    ).first()

    if not ranking:

        ranking = SeasonRanking(
            season_id=UUID(
                request.season_id
            ),
            user_id=UUID(
                request.user_id
            ),
            points=request.points
        )

        db.add(ranking)

    else:

        ranking.points += request.points

    db.commit()

    return {
        "message": "Points Added"
    }


@router.get("/{season_id}")
def get_season_leaderboard(
    season_id: str,
    db: Session = Depends(get_db)
):

    rankings = db.query(
        SeasonRanking
    ).filter(
        SeasonRanking.season_id ==
        UUID(season_id)
    ).order_by(
        SeasonRanking.points.desc()
    ).all()

    return rankings
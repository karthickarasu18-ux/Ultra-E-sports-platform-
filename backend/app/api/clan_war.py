from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.clan import Clan
from app.models.clan_war import ClanWar

from app.schemas.clan_war import (
    CreateClanWar,
    SubmitClanWarResult
)

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/create")
def create_clan_war(
    request: CreateClanWar,
    db: Session = Depends(get_db)
):

    war = ClanWar(
        clan1_id=UUID(request.clan1_id),
        clan2_id=UUID(request.clan2_id)
    )

    db.add(war)
    db.commit()
    db.refresh(war)

    return {
        "message": "Clan War Created",
        "war_id": str(war.id)
    }


@router.post("/result")
def submit_result(
    request: SubmitClanWarResult,
    db: Session = Depends(get_db)
):

    war = db.query(
        ClanWar
    ).filter(
        ClanWar.id == UUID(request.war_id)
    ).first()

    if not war:
        raise HTTPException(
            status_code=404,
            detail="War not found"
        )

    war.winner_clan_id = UUID(
        request.winner_clan_id
    )

    war.status = "completed"

    winner = db.query(
        Clan
    ).filter(
        Clan.id == UUID(
            request.winner_clan_id
        )
    ).first()

    winner.clan_xp += 100

    db.commit()

    return {
        "message": "Clan War Result Saved"
    }


@router.get("/")
def get_clan_wars(
    db: Session = Depends(get_db)
):

    wars = db.query(
        ClanWar
    ).all()

    return wars
from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.ranking import Ranking
from app.models.user import User

from app.schemas.ranking import RankingUpdate

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


def calculate_rank(mmr: int):

    if mmr >= 3000:
        return "Immortal"

    if mmr >= 2500:
        return "Diamond"

    if mmr >= 2000:
        return "Platinum"

    if mmr >= 1500:
        return "Gold"

    if mmr >= 1000:
        return "Silver"

    return "Bronze"


@router.post("/update")
def update_ranking(
    request: RankingUpdate,
    db: Session = Depends(get_db)
):

    ranking = db.query(
        Ranking
    ).filter(
        Ranking.user_id == UUID(
            request.user_id
        )
    ).first()

    if not ranking:

        ranking = Ranking(
            user_id=UUID(
                request.user_id
            )
        )

        db.add(ranking)
        db.commit()
        db.refresh(ranking)

    if request.region:
        ranking.region = request.region

    if request.country:
        ranking.country = request.country

    if request.result == "win":
        ranking.wins += 1
        ranking.mmr += 25
    elif request.result == "loss":
        ranking.losses += 1
        ranking.mmr -= 10

    ranking.rank = calculate_rank(
        ranking.mmr
    )

    db.commit()

    return {
        "user_id": str(ranking.user_id),
        "mmr": ranking.mmr,
        "rank": ranking.rank,
        "wins": ranking.wins,
        "losses": ranking.losses,
        "region": ranking.region,
        "country": ranking.country
    }


@router.get("/")
def global_rankings(
    region: str = None,
    country: str = None,
    db: Session = Depends(get_db)
):

    query = db.query(Ranking)

    if region:
        query = query.filter(Ranking.region == region)

    if country:
        query = query.filter(Ranking.country == country)

    rankings = query.order_by(
        Ranking.mmr.desc()
    ).all()

    result = []

    position = 1

    for row in rankings:

        user = db.query(
            User
        ).filter(
            User.id == row.user_id
        ).first()

        result.append(
            {
                "position": position,
                "user_id": str(row.user_id),
                "username": user.username if user else "Unknown",
                "rank": row.rank,
                "mmr": row.mmr,
                "wins": row.wins,
                "losses": row.losses,
                "region": row.region,
                "country": row.country
            }
        )

        position += 1

    return result


@router.get("/{user_id}")
def player_ranking(
    user_id: str,
    db: Session = Depends(get_db)
):

    ranking = db.query(
        Ranking
    ).filter(
        Ranking.user_id == UUID(
            user_id
        )
    ).first()

    if not ranking:
        raise HTTPException(
            status_code=404,
            detail="Ranking not found"
        )

    return {
        "user_id": str(
            ranking.user_id
        ),
        "rank": ranking.rank,
        "mmr": ranking.mmr,
        "wins": ranking.wins,
        "losses": ranking.losses,
        "region": ranking.region,
        "country": ranking.country
    }


@router.post("/decay")
def apply_decay(
    db: Session = Depends(get_db)
):
    from datetime import datetime, timedelta

    # Threshold for inactivity is 7 days
    threshold_date = datetime.utcnow() - timedelta(days=7)

    inactive_rankings = db.query(Ranking).filter(
        Ranking.last_active < threshold_date
    ).all()

    decayed_players = []

    for r in inactive_rankings:
        # Calculate days of inactivity
        inactivity_delta = datetime.utcnow() - r.last_active
        inactivity_days = inactivity_delta.days

        # 10 MMR lost per day of inactivity after the first 7 days
        decay_amount = (inactivity_days - 7) * 10
        if decay_amount <= 0:
            continue

        old_mmr = r.mmr
        r.mmr = max(1000, r.mmr - decay_amount)  # Floor decay at 1000 MMR
        actual_decayed = old_mmr - r.mmr
        r.decayed_mmr += actual_decayed
        r.rank = calculate_rank(r.mmr)

        if actual_decayed > 0:
            decayed_players.append({
                "user_id": str(r.user_id),
                "old_mmr": old_mmr,
                "new_mmr": r.mmr,
                "decayed_by": actual_decayed
            })

    db.commit()

    return {
        "message": "Decay processed successfully",
        "decayed_count": len(decayed_players),
        "details": decayed_players
    }


@router.post("/season-reset")
def season_reset(
    active_season_id: str,
    new_season_name: str,
    db: Session = Depends(get_db)
):
    from app.models.season import Season
    from app.models.season_ranking import SeasonRanking

    # 1. Verify the current active season exists
    current_season = db.query(Season).filter(
        Season.id == UUID(active_season_id)
    ).first()

    if not current_season:
        raise HTTPException(
            status_code=404,
            detail="Active season not found"
        )

    # 2. Archive all current user MMR/wins/points in SeasonRanking
    all_rankings = db.query(Ranking).all()
    for r in all_rankings:
        hist = db.query(SeasonRanking).filter(
            SeasonRanking.season_id == current_season.id,
            SeasonRanking.user_id == r.user_id
        ).first()

        if not hist:
            hist = SeasonRanking(
                season_id=current_season.id,
                user_id=r.user_id,
                points=r.mmr
            )
            db.add(hist)
        else:
            hist.points = r.mmr

    # Mark current season as completed
    current_season.status = "completed"

    # 3. Create the new active season
    new_season = Season(
        name=new_season_name,
        status="active"
    )
    db.add(new_season)

    # 4. Soft reset player rankings: MMR compressed towards 1000 baseline
    reset_details = []
    for r in all_rankings:
        old_mmr = r.mmr
        new_mmr = int(1000 + (r.mmr - 1000) * 0.5)
        r.mmr = max(100, new_mmr)
        r.wins = 0
        r.losses = 0
        r.decayed_mmr = 0
        r.rank = calculate_rank(r.mmr)

        reset_details.append({
            "user_id": str(r.user_id),
            "old_mmr": old_mmr,
            "new_mmr": r.mmr,
            "new_rank": r.rank
        })

    db.commit()

    return {
        "message": "Season reset completed successfully",
        "archived_season": current_season.name,
        "new_season": new_season.name,
        "reset_count": len(reset_details),
        "details": reset_details
    }
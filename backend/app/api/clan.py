from uuid import UUID
from datetime import date

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.clan import Clan
from app.models.clan_member import ClanMember
from app.models.clan_application import ClanApplication
from app.models.clan_achievement import ClanAchievement
from app.models.clan_checkin import ClanCheckIn
from app.models.user import User

from app.schemas.clan import (
    ClanCreate,
    JoinClan,
    ApplyClan,
    RespondApplication,
    RoleUpdate
)

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_clan_achievements(clan, db: Session):
    # 1. Level milestones
    level = int(clan.clan_xp / 1000) + 1
    if level >= 2:
        existing = db.query(ClanAchievement).filter(
            ClanAchievement.clan_id == clan.id,
            ClanAchievement.title == "Rising Force"
        ).first()
        if not existing:
            db.add(ClanAchievement(
                clan_id=clan.id,
                title="Rising Force",
                description="Reach Clan Level 2 (1,000+ XP)"
            ))

    if level >= 5:
        existing = db.query(ClanAchievement).filter(
            ClanAchievement.clan_id == clan.id,
            ClanAchievement.title == "Elite Alliance"
        ).first()
        if not existing:
            db.add(ClanAchievement(
                clan_id=clan.id,
                title="Elite Alliance",
                description="Reach Clan Level 5 (4,000+ XP)"
            ))

    # 2. Member milestones
    member_count = db.query(ClanMember).filter(
        ClanMember.clan_id == clan.id
    ).count()
    if member_count >= 5:
        existing = db.query(ClanAchievement).filter(
            ClanAchievement.clan_id == clan.id,
            ClanAchievement.title == "Growing Ranks"
        ).first()
        if not existing:
            db.add(ClanAchievement(
                clan_id=clan.id,
                title="Growing Ranks",
                description="Recruit 5 or more members"
            ))


@router.post("/create")
def create_clan(
    request: ClanCreate,
    db: Session = Depends(get_db)
):

    clan = Clan(
        name=request.name,
        description=request.description,
        owner_id=UUID(request.owner_id),
        banner_url=request.banner_url
    )

    db.add(clan)
    db.commit()
    db.refresh(clan)

    owner = ClanMember(
        clan_id=clan.id,
        user_id=UUID(request.owner_id),
        role="owner"
    )

    db.add(owner)
    
    # Initialize achievement milestone check
    check_clan_achievements(clan, db)
    db.commit()

    return {
        "message": "Clan Created",
        "clan_id": str(clan.id)
    }


@router.post("/join")
def join_clan(
    request: JoinClan,
    db: Session = Depends(get_db)
):
    # Backward compatible instant-join for backwards systems/tests
    existing = db.query(ClanMember).filter(
        ClanMember.clan_id == UUID(request.clan_id),
        ClanMember.user_id == UUID(request.user_id)
    ).first()
    
    if existing:
        return {"message": "Already a member"}

    member = ClanMember(
        clan_id=UUID(request.clan_id),
        user_id=UUID(request.user_id),
        role="member"
    )

    db.add(member)
    
    # Update achievements on member count
    clan = db.query(Clan).filter(Clan.id == UUID(request.clan_id)).first()
    if clan:
        check_clan_achievements(clan, db)
        
    db.commit()

    return {
        "message": "Joined Clan Successfully"
    }


@router.get("/")
def list_clans(
    db: Session = Depends(get_db)
):

    clans = db.query(
        Clan
    ).order_by(
        Clan.clan_xp.desc()
    ).all()

    result = []

    for clan in clans:

        members = db.query(
            ClanMember
        ).filter(
            ClanMember.clan_id == clan.id
        ).count()

        result.append(
            {
                "clan_id": str(clan.id),
                "name": clan.name,
                "description": clan.description,
                "banner_url": clan.banner_url,
                "xp": clan.clan_xp,
                "level": int(clan.clan_xp / 1000) + 1,
                "members": members
            }
        )

    return result


@router.get("/{clan_id}")
def get_clan_details(
    clan_id: str,
    db: Session = Depends(get_db)
):
    clan = db.query(Clan).filter(Clan.id == UUID(clan_id)).first()
    if not clan:
        raise HTTPException(status_code=404, detail="Clan not found")

    members = db.query(ClanMember).filter(
        ClanMember.clan_id == UUID(clan_id)
    ).all()

    roster = []
    for m in members:
        user = db.query(User).filter(User.id == m.user_id).first()
        roster.append({
            "user_id": str(m.user_id),
            "username": user.username if user else "Unknown",
            "role": m.role
        })

    return {
        "clan_id": str(clan.id),
        "name": clan.name,
        "description": clan.description,
        "banner_url": clan.banner_url,
        "xp": clan.clan_xp,
        "level": int(clan.clan_xp / 1000) + 1,
        "members": roster
    }


@router.get("/user/{user_id}")
def get_user_clan(
    user_id: str,
    db: Session = Depends(get_db)
):
    member = db.query(ClanMember).filter(
        ClanMember.user_id == UUID(user_id)
    ).first()
    if not member:
        raise HTTPException(status_code=404, detail="User is not in any clan")

    clan = db.query(Clan).filter(Clan.id == member.clan_id).first()
    if not clan:
        raise HTTPException(status_code=404, detail="Clan not found")

    members = db.query(ClanMember).filter(
        ClanMember.clan_id == clan.id
    ).all()

    roster = []
    for m in members:
        user = db.query(User).filter(User.id == m.user_id).first()
        roster.append({
            "user_id": str(m.user_id),
            "username": user.username if user else "Unknown",
            "role": m.role
        })

    return {
        "clan_id": str(clan.id),
        "name": clan.name,
        "description": clan.description,
        "banner_url": clan.banner_url,
        "xp": clan.clan_xp,
        "level": int(clan.clan_xp / 1000) + 1,
        "role": member.role,
        "members": roster
    }

@router.post("/{clan_id}/apply")
def apply_to_clan(
    clan_id: str,
    request: ApplyClan,
    db: Session = Depends(get_db)
):
    clan = db.query(Clan).filter(Clan.id == UUID(clan_id)).first()
    if not clan:
        raise HTTPException(status_code=404, detail="Clan not found")

    existing_member = db.query(ClanMember).filter(
        ClanMember.clan_id == UUID(clan_id),
        ClanMember.user_id == UUID(request.user_id)
    ).first()
    if existing_member:
        raise HTTPException(status_code=400, detail="User is already a member")

    pending = db.query(ClanApplication).filter(
        ClanApplication.clan_id == UUID(clan_id),
        ClanApplication.user_id == UUID(request.user_id),
        ClanApplication.status == "pending"
    ).first()
    if pending:
        return {"message": "Application already pending", "application_id": str(pending.id)}

    application = ClanApplication(
        clan_id=UUID(clan_id),
        user_id=UUID(request.user_id),
        message=request.message,
        status="pending"
    )
    db.add(application)
    db.commit()
    db.refresh(application)

    return {
        "message": "Application submitted successfully",
        "application_id": str(application.id)
    }


@router.get("/{clan_id}/applications")
def list_applications(
    clan_id: str,
    db: Session = Depends(get_db)
):
    apps = db.query(ClanApplication).filter(
        ClanApplication.clan_id == UUID(clan_id),
        ClanApplication.status == "pending"
    ).all()

    result = []
    for app in apps:
        user = db.query(User).filter(User.id == app.user_id).first()
        result.append({
            "application_id": str(app.id),
            "user_id": str(app.user_id),
            "username": user.username if user else "Unknown",
            "message": app.message,
            "created_at": app.created_at
        })

    return result


@router.post("/applications/{app_id}/respond")
def respond_application(
    app_id: str,
    request: RespondApplication,
    db: Session = Depends(get_db)
):
    application = db.query(ClanApplication).filter(
        ClanApplication.id == UUID(app_id)
    ).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    if request.response == "approved":
        application.status = "approved"

        existing = db.query(ClanMember).filter(
            ClanMember.clan_id == application.clan_id,
            ClanMember.user_id == application.user_id
        ).first()

        if not existing:
            member = ClanMember(
                clan_id=application.clan_id,
                user_id=application.user_id,
                role="member"
            )
            db.add(member)

            # Award 50 XP
            clan = db.query(Clan).filter(Clan.id == application.clan_id).first()
            if clan:
                clan.clan_xp += 50
                check_clan_achievements(clan, db)
    else:
        application.status = "rejected"

    db.commit()
    return {"message": f"Application status updated to: {request.response}"}


@router.post("/{clan_id}/check-in")
def daily_checkin(
    clan_id: str,
    user_id: str,
    db: Session = Depends(get_db)
):
    # Verify membership
    member = db.query(ClanMember).filter(
        ClanMember.clan_id == UUID(clan_id),
        ClanMember.user_id == UUID(user_id)
    ).first()

    if not member:
        raise HTTPException(status_code=400, detail="You are not a member of this clan")

    today = date.today()
    existing = db.query(ClanCheckIn).filter(
        ClanCheckIn.clan_id == UUID(clan_id),
        ClanCheckIn.user_id == UUID(user_id),
        ClanCheckIn.checkin_date == today
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="You have already checked in today")

    checkin = ClanCheckIn(
        clan_id=UUID(clan_id),
        user_id=UUID(user_id),
        checkin_date=today
    )
    db.add(checkin)

    # Award 10 XP
    clan = db.query(Clan).filter(Clan.id == UUID(clan_id)).first()
    if clan:
        clan.clan_xp += 10
        check_clan_achievements(clan, db)

    db.commit()

    return {
        "message": "Check-in successful! +10 XP awarded.",
        "clan_xp": clan.clan_xp if clan else 0
    }


@router.get("/{clan_id}/achievements")
def list_achievements(
    clan_id: str,
    db: Session = Depends(get_db)
):
    medals = db.query(ClanAchievement).filter(
        ClanAchievement.clan_id == UUID(clan_id)
    ).all()
    return medals


@router.post("/{clan_id}/members/{user_id}/role")
def update_member_role(
    clan_id: str,
    user_id: str,
    request: RoleUpdate,
    db: Session = Depends(get_db)
):
    member = db.query(ClanMember).filter(
        ClanMember.clan_id == UUID(clan_id),
        ClanMember.user_id == UUID(user_id)
    ).first()

    if not member:
        raise HTTPException(status_code=404, detail="Clan member not found")

    if request.role == "kick":
        if member.role == "owner":
            raise HTTPException(status_code=400, detail="Cannot kick the owner")
        db.delete(member)
        db.commit()
        return {"message": "Member kicked successfully"}

    if member.role == "owner" and request.role != "owner":
        raise HTTPException(status_code=400, detail="Owner must transfer ownership first")

    member.role = request.role
    db.commit()

    return {"message": f"Member role updated to: {request.role}"}

@router.post("/{clan_id}/leave")
def leave_clan(
    clan_id: str,
    request: JoinClan,
    db: Session = Depends(get_db)
):
    member = db.query(ClanMember).filter(
        ClanMember.clan_id == UUID(clan_id),
        ClanMember.user_id == UUID(request.user_id)
    ).first()

    if not member:
        raise HTTPException(status_code=404, detail="You are not in this clan")

    if member.role == "owner":
        # If owner leaves, delete the clan
        clan = db.query(Clan).filter(Clan.id == UUID(clan_id)).first()
        if clan:
            db.query(ClanMember).filter(ClanMember.clan_id == UUID(clan_id)).delete()
            db.delete(clan)
            db.commit()
            return {"message": "Clan disbanded successfully because the owner left."}

    # Otherwise just remove the member
    db.delete(member)
    db.commit()
    return {"message": "Successfully left the clan."}

from pydantic import BaseModel
class BannerUpdate(BaseModel):
    banner_url: str

@router.put("/{clan_id}/banner")
def update_clan_banner(
    clan_id: str,
    request: BannerUpdate,
    db: Session = Depends(get_db)
):
    clan = db.query(Clan).filter(Clan.id == UUID(clan_id)).first()
    if not clan:
        raise HTTPException(status_code=404, detail="Clan not found")
        
    clan.banner_url = request.banner_url
    db.commit()
    return {"message": "Banner updated successfully"}

@router.delete("/{clan_id}")
def delete_clan(
    clan_id: str,
    db: Session = Depends(get_db)
):
    clan = db.query(Clan).filter(Clan.id == UUID(clan_id)).first()
    if not clan:
        raise HTTPException(status_code=404, detail="Clan not found")
        
    db.query(ClanMember).filter(ClanMember.clan_id == UUID(clan_id)).delete()
    db.delete(clan)
    db.commit()
    
    return {"message": "Clan deleted successfully"}
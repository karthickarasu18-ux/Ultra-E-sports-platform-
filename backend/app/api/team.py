from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.dependencies import get_current_user

from app.models.team import Team
from app.models.team_member import TeamMember
from app.models.team_join_request import TeamJoinRequest

from app.schemas.team import TeamCreate
from app.schemas.team_request import (
    JoinTeamRequest,
    ApproveRequest
)

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


@router.post("/create")
def create_team(
    team: TeamCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    existing_team = db.query(
        Team
    ).filter(
        Team.team_name == team.team_name
    ).first()

    if existing_team:
        raise HTTPException(
            status_code=400,
            detail="Team already exists"
        )

    new_team = Team(
        team_name=team.team_name,
        logo_url=team.logo_url,
        captain_id=UUID(current_user["sub"])
    )

    db.add(new_team)
    db.commit()
    db.refresh(new_team)

    captain_member = TeamMember(
        team_id=new_team.id,
        user_id=UUID(current_user["sub"]),
        role="captain"
    )

    db.add(captain_member)
    db.commit()

    return {
        "message": "Team Created Successfully",
        "team_id": str(new_team.id)
    }


@router.get("/")
def get_teams(
    db: Session = Depends(get_db)
):
    teams = db.query(
        Team
    ).all()

    result = []

    for team in teams:
        result.append(
            {
                "id": str(team.id),
                "team_name": team.team_name,
                "logo_url": team.logo_url,
                "captain_id": str(team.captain_id)
            }
        )

    return result


@router.post("/join")
def join_team(
    request: JoinTeamRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    existing_request = db.query(
        TeamJoinRequest
    ).filter(
        TeamJoinRequest.team_id == UUID(request.team_id),
        TeamJoinRequest.user_id == UUID(current_user["sub"])
    ).first()

    if existing_request:
        raise HTTPException(
            status_code=400,
            detail="Join request already sent"
        )

    join_request = TeamJoinRequest(
        team_id=UUID(request.team_id),
        user_id=UUID(current_user["sub"])
    )

    db.add(join_request)
    db.commit()

    return {
        "message": "Join request sent successfully"
    }


@router.get("/requests")
def get_requests(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    teams = db.query(
        Team
    ).filter(
        Team.captain_id == UUID(current_user["sub"])
    ).all()

    team_ids = [team.id for team in teams]

    requests = db.query(
        TeamJoinRequest
    ).filter(
        TeamJoinRequest.team_id.in_(team_ids)
    ).all()

    result = []

    for req in requests:
        result.append(
            {
                "request_id": str(req.id),
                "team_id": str(req.team_id),
                "user_id": str(req.user_id),
                "status": req.status
            }
        )

    return result


@router.post("/approve")
def approve_request(
    request: ApproveRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    join_request = db.query(
        TeamJoinRequest
    ).filter(
        TeamJoinRequest.id == UUID(
            request.request_id
        )
    ).first()

    if not join_request:
        raise HTTPException(
            status_code=404,
            detail="Request not found"
        )

    team = db.query(
        Team
    ).filter(
        Team.id == join_request.team_id
    ).first()

    if str(team.captain_id) != current_user["sub"]:
        raise HTTPException(
            status_code=403,
            detail="Only captain can approve"
        )

    member = TeamMember(
        team_id=join_request.team_id,
        user_id=join_request.user_id,
        role="member"
    )

    db.add(member)

    join_request.status = "approved"

    db.commit()

    return {
        "message": "Player approved successfully"
    }


@router.get("/my-team")
def my_team(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    member = db.query(
        TeamMember
    ).filter(
        TeamMember.user_id == UUID(
            current_user["sub"]
        )
    ).first()

    if not member:
        return {
            "message": "No Team Found"
        }

    team = db.query(
        Team
    ).filter(
        Team.id == member.team_id
    ).first()

    return {
        "team_id": str(team.id),
        "team_name": team.team_name,
        "role": member.role
    }

from app.models.user import User

@router.get("/{team_id}/members")
def get_team_members(
    team_id: str,
    db: Session = Depends(get_db)
):
    members = db.query(TeamMember, User).join(
        User, TeamMember.user_id == User.id
    ).filter(
        TeamMember.team_id == UUID(team_id)
    ).all()
    
    result = []
    for team_mem, user in members:
        result.append({
            "user_id": str(user.id),
            "username": user.username,
            "role": team_mem.role
        })
    return result
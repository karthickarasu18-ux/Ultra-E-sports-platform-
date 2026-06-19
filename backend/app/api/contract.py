from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.player_contract import PlayerContract
from app.models.clan_member import ClanMember
from app.schemas.contract import ContractOfferRequest, ContractResponseRequest

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/offer")
def offer_contract(request: ContractOfferRequest, db: Session = Depends(get_db)):
    contract = PlayerContract(
        player_id=UUID(request.player_id),
        clan_id=UUID(request.clan_id),
        team_name=request.team_name,
        role=request.role,
        salary=request.salary,
        status="pending"
    )
    db.add(contract)
    db.commit()
    db.refresh(contract)
    return {"message": "Contract offer dispatched to player.", "contract_id": str(contract.id)}

@router.get("/player/{user_id}")
def get_player_contracts(user_id: str, db: Session = Depends(get_db)):
    contracts = db.query(PlayerContract).filter(PlayerContract.player_id == UUID(user_id)).order_by(PlayerContract.created_at.desc()).all()
    results = []
    for c in contracts:
        results.append({
            "id": str(c.id),
            "team": c.team_name,
            "role": c.role,
            "salary": c.salary,
            "status": c.status.upper(),
            "timestamp": c.created_at
        })
    return results

@router.post("/{contract_id}/respond")
def respond_contract(contract_id: str, request: ContractResponseRequest, db: Session = Depends(get_db)):
    contract = db.query(PlayerContract).filter(PlayerContract.id == UUID(contract_id)).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
        
    if contract.status != "pending":
        raise HTTPException(status_code=400, detail="Contract already processed")

    if request.response == "accepted":
        contract.status = "accepted"
        
        # Add to ClanMember
        member = ClanMember(
            clan_id=contract.clan_id,
            user_id=contract.player_id,
            role="member"
        )
        db.add(member)
        
        # Log to audit
        from app.models.audit_log import AuditLog
        log = AuditLog(
            action="CONTRACT_SIGNED",
            details=f"Player {contract.player_id} signed contract with {contract.team_name} for {contract.salary}"
        )
        db.add(log)
    else:
        contract.status = "rejected"

    db.commit()
    return {"message": f"Contract successfully {contract.status}"}

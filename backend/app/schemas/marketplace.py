from pydantic import BaseModel

class BuyStoreItem(BaseModel):
    user_id: str
    item_id: str

class CreateTradeOffer(BaseModel):
    sender_id: str
    receiver_id: str
    offered_inventory_id: str
    requested_inventory_id: str

class RespondTradeOffer(BaseModel):
    offer_id: str
    response: str # accepted, rejected

class RedeemReward(BaseModel):
    user_id: str
    reward_id: str

class SubscribePremium(BaseModel):
    user_id: str
    subscription_type: str # battle_pass, premium

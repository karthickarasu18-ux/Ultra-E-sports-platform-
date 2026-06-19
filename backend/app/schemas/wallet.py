from pydantic import BaseModel

class DepositRequest(BaseModel):
    user_id: str
    amount: float

class RazorpayOrderRequest(BaseModel):
    user_id: str
    amount: float

class RazorpayVerifyRequest(BaseModel):
    user_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    amount: float

class WithdrawalRequest(BaseModel):
    user_id: str
    amount: float
    upi_id: str
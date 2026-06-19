from pydantic import BaseModel
from typing import List

class CreatePoll(BaseModel):
    question: str
    options: List[str]

class CastPollVote(BaseModel):
    poll_id: str
    voter_id: str
    option_index: int

class CastMVPVote(BaseModel):
    match_id: str
    voter_id: str
    nominee_id: str

class CastMatchPrediction(BaseModel):
    match_id: str
    voter_id: str
    predicted_winner_team_id: str

class CreateFantasyRoster(BaseModel):
    tournament_id: str
    user_id: str
    player1_id: str
    player2_id: str
    player3_id: str

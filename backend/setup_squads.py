import sys
import uuid
import random
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.core.database import SessionLocal
from app.models.team import Team
from app.models.user import User
from app.models.team_member import TeamMember

db = SessionLocal()
try:
    users = db.query(User).all()
    admin_user = next((u for u in users if u.username == "testadmin"), None)
    
    db.execute(text("TRUNCATE TABLE teams CASCADE;"))
    db.commit()
    
    squad_names = ["Shadow Warriors", "Team Alpha", "Team Bravo", "Team Charlie", "Team Delta", "Team Echo", "Team Foxtrot"]
    
    available_users = [u for u in users if u.username != "testadmin"]
    random.shuffle(available_users)
    
    for i, name in enumerate(squad_names):
        squad_users = available_users[i*4 : (i+1)*4]
        if i == 0 and admin_user:
            squad_users[0] = admin_user
            
        captain = squad_users[0]
        
        new_team = Team(
            id=uuid.uuid4(),
            team_name=name,
            captain_id=captain.id
        )
        db.add(new_team)
        
        for j, u in enumerate(squad_users):
            role = "leader" if j == 0 else "member"
            member = TeamMember(
                id=uuid.uuid4(),
                team_id=new_team.id,
                user_id=u.id,
                role=role
            )
            db.add(member)
            
    db.commit()
    print("Successfully setup 7 squads with 4 players each.")
except Exception as e:
    import traceback
    traceback.print_exc()
finally:
    db.close()

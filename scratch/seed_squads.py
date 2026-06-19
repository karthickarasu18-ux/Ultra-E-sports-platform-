import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), '../backend'))

from app.core.database import SessionLocal
from app.models.user import User
from app.models.team import Team
from app.models.team_member import TeamMember

def seed_squads():
    db = SessionLocal()
    try:
        # Get 20 players to form 5 squads of 4
        users = db.query(User).filter(User.username.like("player%")).limit(20).all()
        
        if len(users) < 20:
            print(f"Not enough players found! Need 20, found {len(users)}. Run seed_players.py first.")
            return

        squad_names = [
            "Cyber Ninjas",
            "Neon Wolves",
            "Quantum Squad",
            "Void Runners",
            "Glitch Syndicate"
        ]

        user_index = 0
        for squad_name in squad_names:
            # Check if squad exists
            existing_team = db.query(Team).filter(Team.team_name == squad_name).first()
            if existing_team:
                print(f"Squad {squad_name} already exists. Skipping.")
                user_index += 4
                continue

            # 4 players for this squad
            squad_users = users[user_index:user_index + 4]
            captain = squad_users[0]
            members = squad_users[1:]

            # Create team
            new_team = Team(
                team_name=squad_name,
                captain_id=captain.id
            )
            db.add(new_team)
            db.commit()
            db.refresh(new_team)

            # Add captain
            db.add(TeamMember(
                team_id=new_team.id,
                user_id=captain.id,
                role="captain"
            ))

            # Add members
            for member in members:
                db.add(TeamMember(
                    team_id=new_team.id,
                    user_id=member.id,
                    role="member"
                ))
            
            db.commit()
            print(f"Successfully created squad '{squad_name}' with 4 players (Captain: {captain.username})")
            
            user_index += 4

    except Exception as e:
        print(f"Error seeding squads: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_squads()

import sys
import os

# Add backend directory to Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '../backend'))

from app.core.database import SessionLocal
from app.models.tournament import Tournament

tournaments = [
    {
        "name": "Neon Cyber Clash",
        "game": "Valorant",
        "max_teams": 8,
        "prize_pool": 10000,
        "banner_url": "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop"
    },
    {
        "name": "Galactic Showdown",
        "game": "CS:GO",
        "max_teams": 16,
        "prize_pool": 25000,
        "banner_url": "https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=2071&auto=format&fit=crop"
    },
    {
        "name": "Apex Legends Pro Circuit",
        "game": "Apex Legends",
        "max_teams": 20,
        "prize_pool": 50000,
        "banner_url": "https://images.unsplash.com/photo-1552820728-8b83bb6b773f?q=80&w=2070&auto=format&fit=crop"
    },
    {
        "name": "Rocket League Championship",
        "game": "Rocket League",
        "max_teams": 8,
        "prize_pool": 5000,
        "banner_url": "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?q=80&w=2071&auto=format&fit=crop"
    },
    {
        "name": "Dota 2 International Qualifier",
        "game": "Dota 2",
        "max_teams": 16,
        "prize_pool": 100000,
        "banner_url": "https://images.unsplash.com/photo-1542751110-97427bbecf20?q=80&w=1984&auto=format&fit=crop"
    }
]

def run():
    db = SessionLocal()
    try:
        for t in tournaments:
            tournament = Tournament(**t)
            db.add(tournament)
        db.commit()
        print("5 tournaments created successfully!")
    except Exception as e:
        print("Error:", e)
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    run()

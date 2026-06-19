from fastapi import FastAPI
from sqlalchemy import text

from app.core.config import DATABASE_URL
from app.core.database import Base, engine, SessionLocal

# Models
from app.models.user import User
from app.models.team import Team
from app.models.team_member import TeamMember
from app.models.team_join_request import TeamJoinRequest

from app.models.tournament import Tournament
from app.models.wallet import Wallet
from app.models.transaction import Transaction
from app.models.tournament_registration import TournamentRegistration

from app.models.match import Match
from app.models.leaderboard import Leaderboard
from app.models.champion import Champion
from app.models.ranking import Ranking
from app.models.bracket import Bracket
from app.models.notification import Notification
from app.api.wallet import router as wallet_router
from app.api.mfa import router as mfa_router
from app.api.payment import router as payment_router
from app.api.analytics import router as analytics_router
from app.models.clan import Clan
from app.models.clan_member import ClanMember
from app.models.clan_application import ClanApplication
from app.models.clan_achievement import ClanAchievement
from app.models.clan_checkin import ClanCheckIn
from app.api.clan import router as clan_router
from app.models.clan_war import ClanWar
from app.api.clan_war import router as clan_war_router
from app.models.chat import ChatMessage
from app.api.chat import router as chat_router
from app.models.friend import Friend
from app.models.friend_request import FriendRequest
from app.api.friend import router as friend_router
from app.models.player_profile import PlayerProfile
from app.api.player_profile import router as player_profile_router
from app.models.live_stream import LiveStream
from app.api.live_stream import router as live_stream_router
from app.models.badge import Badge
from app.models.user_badge import UserBadge
from app.api.badge import router as badge_router
from app.models.season import Season
from app.models.season_ranking import SeasonRanking
from app.api.season import router as season_router
from app.models.user_ban import UserBan
from app.models.audit_log import AuditLog
from app.api.moderation import router as moderation_router
from app.models.ai_prediction import AIPrediction
from app.models.poll import Poll
from app.models.mvp_vote import MVPVote
from app.models.match_prediction import MatchPrediction
from app.models.fantasy_roster import FantasyRoster
from app.models.notification_preference import NotificationPreference
from app.models.external_notification import ExternalNotification
from app.models.store_item import StoreItem
from app.models.user_inventory import UserInventory
from app.models.trade_offer import TradeOffer
from app.models.premium_subscription import PremiumSubscription
from app.models.push_token import PushToken
from app.models.session_fingerprint import SessionFingerprint
from app.models.ai_tournament_report import AITournamentReport
from app.models.ai_player_analysis import AIPlayerAnalysis
from app.api.spectator import router as spectator_router
from app.api.marketplace import router as marketplace_router
from app.api.super_chat import router as super_chat_router

from app.api.ai_assistant import (
    router as ai_router
)
from app.models.reward import Reward
from app.api.reward import router as reward_router
from app.api.email import router as email_router
from app.api.mfa import router as mfa_router

from app.models.battle_royale_match import BattleRoyaleMatch
from app.models.battle_royale_participant import BattleRoyaleParticipant
from app.models.kill_feed_event import KillFeedEvent
from app.models.match_telemetry import MatchTelemetry
from app.api.battle_royale import router as br_router
from app.models.ticket import Ticket
from app.models.user_ticket import UserTicket

from app.api.ticket import router as ticket_router
from app.models.player_contract import PlayerContract
from app.api.contract import router as contract_router
from app.api.fantasy import router as fantasy_router

# Routers
from app.api.auth import router as auth_router
from app.api.user import router as user_router
from app.api.admin import router as admin_router

from app.api.team import router as team_router
from app.api.tournament import router as tournament_router

from app.api.match import router as match_router
from app.api.leaderboard import router as leaderboard_router
from app.api.champion import router as champion_router
from app.api.ranking import router as ranking_router
from app.api.bracket import router as bracket_router
from app.api.notification import router as notification_router

from app.api.websocket import router as websocket_router

# Create all tables
Base.metadata.create_all(bind=engine)

def run_migrations():
    db = SessionLocal()
    try:
        db.execute(text("ALTER TABLE rankings ADD COLUMN IF NOT EXISTS region VARCHAR(50) DEFAULT 'NA'"))
        db.execute(text("ALTER TABLE rankings ADD COLUMN IF NOT EXISTS country VARCHAR(50) DEFAULT 'US'"))
        db.execute(text("ALTER TABLE rankings ADD COLUMN IF NOT EXISTS last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP"))
        db.execute(text("ALTER TABLE rankings ADD COLUMN IF NOT EXISTS decayed_mmr INTEGER DEFAULT 0"))
        db.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN DEFAULT FALSE"))
        db.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_secret VARCHAR(100) NULL"))
        db.execute(text("ALTER TABLE clans ADD COLUMN IF NOT EXISTS banner_url VARCHAR(255) NULL"))
        db.execute(text("ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS banner_url VARCHAR(255) NULL"))
        db.commit()
    except Exception as e:
        db.rollback()
        print("Migration failed:", e)
    finally:
        db.close()

run_migrations()

from fastapi.middleware.cors import CORSMiddleware
from app.core.cloudflare_middleware import CloudflareSecurityMiddleware

app = FastAPI(
    title="Cyber Arena eSports API",
    description="Backend services for competitive gaming platform",
    version="1.0.0"
)

# Add Cloudflare Security Middleware
app.add_middleware(CloudflareSecurityMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Authentication
app.include_router(
    auth_router,
    prefix="/api/auth",
    tags=["Authentication"]
)

# Users
app.include_router(
    user_router,
    prefix="/api/users",
    tags=["Users"]
)

# Admin
app.include_router(
    admin_router,
    prefix="/api/admin",
    tags=["Admin"]
)

# Teams
app.include_router(
    team_router,
    prefix="/api/teams",
    tags=["Teams"]
)

# Tournaments
app.include_router(
    tournament_router,
    prefix="/api/tournaments",
    tags=["Tournaments"]
)

# Matches
app.include_router(
    match_router,
    prefix="/api/matches",
    tags=["Matches"]
)

# Leaderboard
app.include_router(
    leaderboard_router,
    prefix="/api/leaderboard",
    tags=["Leaderboard"]
)

# Champions
app.include_router(
    champion_router,
    prefix="/api/champions",
    tags=["Champions"]
)

# Rankings
app.include_router(
    ranking_router,
    prefix="/api/rankings",
    tags=["Rankings"]
)

# Brackets
app.include_router(
    bracket_router,
    prefix="/api/brackets",
    tags=["Brackets"]
)
app.include_router(
    wallet_router,
    prefix="/api/wallet",
    tags=["Wallet"]

)
app.include_router(
    mfa_router,
    prefix="/api/mfa",
    tags=["MFA"]
)
app.include_router(
    payment_router,
    prefix="/api/payments",
    tags=["Payments"]

)    
app.include_router(
    analytics_router,
    prefix="/api/analytics",
    tags=["Analytics"]

)    
app.include_router(
    clan_router,
    prefix="/api/clans",
    tags=["Clans"] 

)
app.include_router(
    clan_war_router,
    prefix="/api/clan-wars",
    tags=["Clan Wars"]
)
app.include_router(
    chat_router,
    prefix="/api/chat",
    tags=["Chat"]
)    

app.include_router(
    friend_router,
    prefix="/api/friends",
    tags=["Friends"]
)

app.include_router(
    player_profile_router,
    prefix="/api/profile",
    tags=["Player Profile"]
)

app.include_router(
    live_stream_router,
    prefix="/api/streams",
    tags=["Live Streams"]
)

app.include_router(
    badge_router,
    prefix="/api/badges",
    tags=["Badges"]
)

app.include_router(
    season_router,
    prefix="/api/seasons",
    tags=["Seasons"]
)

app.include_router(
    moderation_router,
    prefix="/api/moderation",
    tags=["Moderation"]
)

app.include_router(
    ai_router,
    prefix="/api/ai",
    tags=["AI Assistant"]
)

app.include_router(
    reward_router,
    prefix="/api/rewards",
    tags=["Rewards"]
    
)
app.include_router(
    ticket_router,
    prefix="/api/tickets",
    tags=["Tickets"]
    
)

# Battle Royale
app.include_router(
    br_router,
    prefix="/api/br",
    tags=["Battle Royale"]
)

# Spectator Hub
app.include_router(
    spectator_router,
    prefix="/api/spectator",
    tags=["Spectator Hub"]
)

# Marketplace Store
app.include_router(
    marketplace_router,
    prefix="/api/marketplace",
    tags=["Marketplace"]
)

# Notifications
app.include_router(
    notification_router,
    prefix="/api/notifications",
    tags=["Notifications"]
    
)    
app.include_router(
    email_router,
    prefix="/api/email",
    tags=["Email"]
    
)

# WebSocket
app.include_router(
    websocket_router,
    tags=["WebSocket"]
)

# Super Chat
app.include_router(
    super_chat_router,
    prefix="/api/super-chat",
    tags=["Super Chat"]
)

app.include_router(
    contract_router,
    prefix="/api/contracts",
    tags=["Contracts"]
)

app.include_router(
    fantasy_router,
    prefix="/api/fantasy",
    tags=["Fantasy Esports"]
)


@app.get("/")
def root():
    return {
        "message": "Esports Platform Running Successfully 🚀"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


@app.get("/debug-db")
def debug_db():
    return {
        "database_url": DATABASE_URL
    }


@app.get("/debug-users")
def debug_users():
    db = SessionLocal()

    try:
        rows = db.execute(
            text(
                """
                SELECT
                    id,
                    username,
                    email,
                    role
                FROM users
                """
            )
        ).fetchall()

        return {
            "count": len(rows),
            "users": [
                {
                    "id": str(row[0]),
                    "username": row[1],
                    "email": row[2],
                    "role": row[3]
                }
                for row in rows
            ]
        }

    finally:
        db.close()


@app.get("/debug-notifications")
def debug_notifications():
    db = SessionLocal()

    try:
        rows = db.execute(
            text("SELECT * FROM notifications")
        ).fetchall()

        return {
            "count": len(rows),
            "notifications": [
                str(row)
                for row in rows
            ]
        }

    finally:
        db.close()
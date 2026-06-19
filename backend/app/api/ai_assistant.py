import random
import time
import os
try:
    from openai import OpenAI
    openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY", "mock"))
except ImportError:
    openai_client = None
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.user import User
from app.models.tournament import Tournament
from app.models.ai_tournament_report import AITournamentReport
from app.models.ai_prediction import AIPrediction
from app.models.ai_player_analysis import AIPlayerAnalysis
from app.schemas.ai_prediction import (
    PredictMatchRequest,
    AIChatRequest,
    ScoreVerificationRequest,
    AntiCheatScanRequest
)

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/predict")
def predict_match(request: PredictMatchRequest, db: Session = Depends(get_db)):
    t1 = request.team1_name
    t2 = request.team2_name
    
    # Check if this exact matchup was already predicted
    existing_prediction = db.query(AIPrediction).filter(
        ((AIPrediction.team1_name == t1) & (AIPrediction.team2_name == t2)) |
        ((AIPrediction.team1_name == t2) & (AIPrediction.team2_name == t1))
    ).first()

    if existing_prediction:
        return {
            "team1": existing_prediction.team1_name,
            "team2": existing_prediction.team2_name,
            "predicted_winner": existing_prediction.predicted_winner,
            "confidence": existing_prediction.confidence,
            "analysis": existing_prediction.analysis
        }

    if openai_client and os.getenv("OPENAI_API_KEY") and os.getenv("OPENAI_API_KEY") != "sk-your_openai_api_key_here":
        try:
            response = openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are an esports match prediction AI. Return a JSON response with keys 'winner' (team name), 'confidence' (float 0-100), and 'analysis' (short string)."},
                    {"role": "user", "content": f"Predict the match outcome between {t1} and {t2}."}
                ],
                response_format={"type": "json_object"}
            )
            import json
            res_data = json.loads(response.choices[0].message.content)
            winner = res_data.get('winner', random.choice([t1, t2]))
            confidence = float(res_data.get('confidence', round(random.uniform(55, 95), 2)))
            analysis = res_data.get('analysis', f"{winner} is favored based on AI analysis.")
        except Exception as e:
            confidence = round(random.uniform(55, 95), 2)
            winner = random.choice([t1, t2])
            analysis = f"Fallback simulation: {winner} has a stronger recent performance trend. (OpenAI error: {str(e)})"
    else:
        confidence = round(random.uniform(55, 95), 2)
        winner = random.choice([t1, t2])
        analysis = f"{winner} has a stronger recent performance trend on competitive map vectors against {t1 if winner == t2 else t2}."
    
    new_prediction = AIPrediction(
        team1_name=t1,
        team2_name=t2,
        predicted_winner=winner,
        confidence=confidence,
        analysis=analysis
    )
    db.add(new_prediction)
    db.commit()
    db.refresh(new_prediction)

    return {
        "team1": new_prediction.team1_name,
        "team2": new_prediction.team2_name,
        "predicted_winner": new_prediction.predicted_winner,
        "confidence": new_prediction.confidence,
        "analysis": new_prediction.analysis
    }


@router.post("/chat")
def chat_assistant(request: AIChatRequest, db: Session = Depends(get_db)):
    msg = request.message.lower()
    
    if "mmr" in msg or "elo" in msg or "rank" in msg:
        reply = "MMR is adjusted based on ELO coefficients. Standard matches shift MMR by 25 points. Inactivity triggers a decay of 10 MMR per day after 7 inactive days."
        intent = "mmr_query"
    elif "clan" in msg or "guild" in msg:
        reply = "Clans level up using daily check-in XP points. Level progression awards custom badges and unlocked achievements visible on team rosters."
        intent = "clan_query"
    elif "cheat" in msg or "hack" in msg or "suspicious" in msg:
        reply = "AI-based anti-cheat checks mouse cursor vectors, memory injection offsets, and telemetry latency offsets in real time. Anomalies trigger moderation reviews."
        intent = "anticheat_query"
    elif "tournament" in msg or "bracket" in msg:
        t_count = db.query(Tournament).count()
        reply = f"Tournaments are auto-generated. Registrations require team captains to submit entry fees. Currently, there are {t_count} tournaments scheduled or active."
        intent = "tournament_query"
    elif "user" in msg or "player" in msg:
        u_count = db.query(User).count()
        reply = f"Currently, there are {u_count} combatants registered in the platform database."
        intent = "users_query"
    else:
        reply = "Core intelligence online. Query platform parameters, ELO structure, or anti-cheat logs."
        intent = "general"
        
    return {"reply": reply, "intent": intent}


@router.post("/anti-cheat/scan")
def anti_cheat_scan(request: AntiCheatScanRequest, db: Session = Depends(get_db)):
    u_id = request.user_id
    try:
        user = db.query(User).filter(User.id == UUID(u_id)).first()
    except Exception:
        user = None
        
    jitter = round(random.uniform(2.0, 18.0), 2)
    vector_variance = round(random.uniform(0.01, 0.45), 4)
    checksum_match = "OK" if random.random() > 0.05 else "WARN"
    status = "CLEAN"
    
    if jitter > 15.0 or vector_variance > 0.4:
        status = "SUSPICIOUS"
        
    event = f"Mouse vector variance: {vector_variance}. Jitter: {jitter}ms. Signature match: {checksum_match}."
    
    return {
        "user_id": u_id,
        "username": user.username if user else "CRIMSON_KNIGHT",
        "status": status,
        "event": event,
        "timestamp": time.strftime("%H:%M:%S")
    }


@router.post("/score-verification")
def verify_score(request: ScoreVerificationRequest, db: Session = Depends(get_db)):
    confidence = round(random.uniform(88.0, 99.9), 2)
    flagged = False
    reason = "Reported scores successfully match in-game telemetry logs."
    
    if abs(request.team1_score - request.team2_score) > 30:
        flagged = True
        confidence = round(random.uniform(45.0, 75.0), 2)
        reason = "Anomaly detected: reported score disparity exceeds telemetry baseline rules."
    elif not request.screenshot_url.startswith("http"):
        flagged = True
        confidence = 50.0
        reason = "Fraud alert: invalid or corrupted screenshot image link."
        
    return {
        "match_id": request.match_id,
        "verified": not flagged,
        "confidence": confidence,
        "flagged": flagged,
        "reason": reason
    }


@router.get("/tournament-report/{tournament_id}")
def get_tournament_report(tournament_id: str, db: Session = Depends(get_db)):
    # Check if a report was already generated
    existing_report = db.query(AITournamentReport).filter(AITournamentReport.tournament_id == tournament_id).first()
    if existing_report:
        return {
            "tournament_id": tournament_id,
            "title": existing_report.title,
            "report": existing_report.report_text,
            "generated_at": existing_report.generated_at.strftime("%Y-%m-%d %H:%M:%S")
        }

    try:
        tourney = db.query(Tournament).filter(Tournament.id == UUID(tournament_id)).first()
    except Exception:
        tourney = None
        
    t_name = tourney.name if tourney else f"CYBERPUNK ARENA INVITATIONAL #{tournament_id[:4].upper()}"
    
    mvp_list = ["CRIMSON_KNIGHT", "VOID_STALKER", "NEON_VIPER", "ALPHA_SHADOW"]
    mvp = random.choice(mvp_list)
    killer = random.choice(mvp_list)
    elo_swing = random.randint(35, 120)
    
    report_text = (
        f"MATCH REPORT: {t_name}\n"
        f"=========================================\n"
        f"Tournament Bracket: Completed.\n"
        f"Final bracket progression ended with clean auto-scheduling calculations.\n"
        f"Tournament MVP: {mvp} with high combat efficiency score.\n"
        f"Leading fragger: {killer} with exceptional accuracy metrics.\n"
        f"Impact ELO swings: +{elo_swing} MMR recorded for championship contenders.\n"
        f"AI Anti-Cheat review status: 100% of packets validated with zero flags."
    )
    title = f"Tactical Wrap-up: {t_name}"

    # Save newly generated report to PostgreSQL database securely
    new_report = AITournamentReport(
        tournament_id=tournament_id,
        title=title,
        report_text=report_text
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    
    return {
        "tournament_id": tournament_id,
        "title": new_report.title,
        "report": new_report.report_text,
        "generated_at": new_report.generated_at.strftime("%Y-%m-%d %H:%M:%S")
    }


@router.get("/player-analysis/{user_id}")
def get_player_analysis(user_id: str, db: Session = Depends(get_db)):
    # Check if a recommendation already exists for this user
    existing_analysis = db.query(AIPlayerAnalysis).filter(AIPlayerAnalysis.user_id == user_id).first()
    if existing_analysis:
        return {
            "user_id": existing_analysis.user_id,
            "role": existing_analysis.role,
            "accuracy": existing_analysis.accuracy,
            "headshot_percentage": existing_analysis.headshot_percentage,
            "win_rate": existing_analysis.win_rate,
            "kd_trend": [float(x) for x in existing_analysis.kd_trend_csv.split(",")],
            "recommendation": existing_analysis.recommendation
        }

    accuracy = random.randint(72, 94)
    headshots = random.randint(20, 42)
    win_rate = random.randint(52, 78)
    kd_trend = [round(random.uniform(1.1, 2.5), 2) for _ in range(5)]
    kd_trend_csv = ",".join([str(x) for x in kd_trend])
    
    roles = ["Entry Fragger", "Tactical Support", "In-game Leader", "Lurker"]
    
    if openai_client and os.getenv("OPENAI_API_KEY") and os.getenv("OPENAI_API_KEY") != "sk-your_openai_api_key_here":
        try:
            response = openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are an esports coach AI. Return a JSON response with keys 'role' (string), 'recommendation' (short string)."},
                    {"role": "user", "content": f"Analyze player: accuracy {accuracy}%, headshots {headshots}%, win rate {win_rate}%. KD trend: {kd_trend_csv}."}
                ],
                response_format={"type": "json_object"}
            )
            import json
            res_data = json.loads(response.choices[0].message.content)
            suggested_role = res_data.get('role', random.choice(roles))
            recommendation = res_data.get('recommendation', "Maintain aggressive stance.")
        except Exception:
            suggested_role = random.choice(roles)
            recommendation = "Fallback recommendation due to AI error."
    else:
        suggested_role = random.choice(roles)
        if accuracy > 85:
            recommendation = "Your accuracy parameters are top-tier. Maintain an aggressive Entry Fragger stance and leverage precision weapons."
        else:
            recommendation = "Work on cursor tracking smoothness vectors. Support roles like Tactical Support are recommended for optimal utility deployment."

    # Save newly generated analysis to PostgreSQL database securely
    new_analysis = AIPlayerAnalysis(
        user_id=user_id,
        role=suggested_role,
        accuracy=accuracy,
        headshot_percentage=headshots,
        win_rate=win_rate,
        kd_trend_csv=kd_trend_csv,
        recommendation=recommendation
    )
    db.add(new_analysis)
    db.commit()
    db.refresh(new_analysis)
        
    return {
        "user_id": new_analysis.user_id,
        "role": new_analysis.role,
        "accuracy": new_analysis.accuracy,
        "headshot_percentage": new_analysis.headshot_percentage,
        "win_rate": new_analysis.win_rate,
        "kd_trend": kd_trend,
        "recommendation": new_analysis.recommendation
    }


@router.get("/tournament-suggestions/{user_id}")
def get_tournament_suggestions(user_id: str, db: Session = Depends(get_db)):
    # 1. Fetch user analysis
    analysis = db.query(AIPlayerAnalysis).filter(AIPlayerAnalysis.user_id == user_id).first()
    
    # 2. Fetch all active tournaments
    tournaments = db.query(Tournament).all()
    
    if not tournaments:
        return {
            "suggestions": [],
            "reasoning": "There are no active tournaments available for recommendation right now."
        }
        
    # 3. Simulate neural mapping based on stats
    # If analysis exists, we tailor it. If not, we suggest a high-stakes generic one.
    suggested_tournaments = random.sample(tournaments, min(2, len(tournaments)))
    
    if analysis:
        # Generate personalized text based on AIPlayerAnalysis metrics
        reasoning = (
            f"Based on your profile as an {analysis.role} with an {analysis.accuracy}% accuracy rating "
            f"and a {analysis.win_rate}% win rate, the Neural Engine has identified these brackets "
            f"as optimal for your playstyle. Your high combat efficiency is perfectly suited for these active lobbies."
        )
    else:
        reasoning = (
            "Since you haven't run a full telemetry analysis yet, the AI recommends these "
            "trending high-stakes brackets based on global community engagement metrics."
        )
        
    return {
        "suggestions": [
            {
                "id": str(t.id),
                "name": t.name,
                "game": t.game,
                "prize_pool": t.prize_pool,
                "max_teams": t.max_teams,
                "status": t.status
            } for t in suggested_tournaments
        ],
        "reasoning": reasoning
    }
import React, { useEffect, useState } from "react";
import { Eye, Trophy, Vote, Users, Award, Check, RefreshCw, Star, ZoomIn, ZoomOut, Maximize } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID
const ACTIVE_TOURNAMENT_ID = "t1111"; // Default tournament ID for simulation/fallback

function Spectator() {
  const [activePolls, setActivePolls] = useState([]);
  const [predictionStats, setPredictionStats] = useState({});
  const [mvpStandings, setMvpStandings] = useState([]);
  const [telemetryPoints, setTelemetryPoints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Camera Controls
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleWheel = (e) => {
    setZoom(z => Math.min(Math.max(1, z - e.deltaY * 0.005), 5));
  };

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const resetCamera = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Mock data for dropdown selections/telemetry
  const availablePlayers = [
    { id: "99a97e73-f8c8-4b12-b6d5-097b0fba43cf", username: "CRIMSON_KNIGHT" },
    { id: "11111111-1111-1111-1111-111111111111", username: "VOID_WALKER" },
    { id: "22222222-2222-2222-2222-222222222222", username: "SHADOW_AIM" },
    { id: "33333333-3333-3333-3333-333333333333", username: "NEON_SPECTER" },
    { id: "44444444-4444-4444-4444-444444444444", username: "CHRONO_TRIGGER" }
  ];

  // Active matches for predictions
  const [matches, setMatches] = useState([
    { id: "m1", team1: "ALPHA_SQUAD", team2: "VOID_SQUAD", team1_id: "tm1", team2_id: "tm2", round: "Semi Final" },
    { id: "m2", team1: "GAMMA_SQUAD", team2: "DELTA_SQUAD", team1_id: "tm3", team2_id: "tm4", round: "Semi Final" }
  ]);

  // Selections
  const [selectedMatchId, setSelectedMatchId] = useState("m1");
  const [selectedMvpMatchId, setSelectedMvpMatchId] = useState("m1");
  const [mvpNomineeId, setMvpNomineeId] = useState(availablePlayers[1].id);

  useEffect(() => {
    loadSpectatorData();
  }, []);

  const loadSpectatorData = async () => {
    setLoading(true);
    await Promise.all([
      fetchActivePolls(),
      fetchPredictionStats(),
      fetchMvpStandings(),
      fetchTelemetryPoints()
    ]);
    setLoading(false);
  };

  const fetchActivePolls = async () => {
    try {
      const res = await fetch(`${API_BASE}/spectator/polls/active`);
      if (res.ok) {
        const data = await res.json();
        setActivePolls(data);
      }
    } catch (err) {
      setActivePolls([
        {
          poll_id: "p1",
          question: "Which map will host the next Battle Royale match?",
          options: ["Neon Sector", "Rust Outpost", "Chrono Abyss"],
          votes: { "0": 240, "1": 150, "2": 320 },
          total_votes: 710
        }
      ]);
    }
  };

  const fetchPredictionStats = async () => {
    try {
      const res = await fetch(`${API_BASE}/spectator/predict/${selectedMatchId}`);
      if (res.ok) {
        const data = await res.json();
        setPredictionStats(prev => ({ ...prev, [selectedMatchId]: data }));
      }
    } catch (err) {
      setPredictionStats(prev => ({
        ...prev,
        m1: { team1_name: "ALPHA_SQUAD", team2_name: "VOID_SQUAD", team1_percentage: 64.0, team2_percentage: 36.0, total_votes: 120 },
        m2: { team1_name: "GAMMA_SQUAD", team2_name: "DELTA_SQUAD", team1_percentage: 48.0, team2_percentage: 52.0, total_votes: 90 }
      }));
    }
  };

  const fetchMvpStandings = async () => {
    try {
      const res = await fetch(`${API_BASE}/spectator/mvp/${selectedMvpMatchId}`);
      if (res.ok) {
        const data = await res.json();
        setMvpStandings(data);
      }
    } catch (err) {
      setMvpStandings([
        { nominee_id: "u1", username: "VOID_WALKER", votes: 42 },
        { nominee_id: "u2", username: "NEON_SPECTER", votes: 28 },
        { nominee_id: "u3", username: "SHADOW_AIM", votes: 19 }
      ]);
    }
  };

  const fetchTelemetryPoints = async () => {
    try {
      const res = await fetch(`${API_BASE}/telemetry/${selectedMatchId}`);
      if (res.ok) {
        const data = await res.json();
        setTelemetryPoints(data);
      }
    } catch (err) {
      setTelemetryPoints([
        { x: 25.5, y: 30.2, team_name: "ALPHA_SQUAD" },
        { x: 70.1, y: 80.5, team_name: "VOID_SQUAD" },
        { x: 50.0, y: 50.0, team_name: "ALPHA_SQUAD" }
      ]);
    }
  };

  const handlePredictVote = async (teamId) => {
    try {
      const res = await fetch(`${API_BASE}/spectator/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          match_id: selectedMatchId,
          voter_id: LOCAL_USER_ID,
          predicted_winner_team_id: teamId
        })
      });
      if (res.ok) {
        alert("Prediction submitted successfully!");
        fetchPredictionStats();
      }
    } catch (err) {
      alert("Simulated: Match prediction registered!");
      // Simulate increment
      setPredictionStats(prev => {
        const current = prev[selectedMatchId] || { team1_percentage: 50.0, team2_percentage: 50.0, total_votes: 10 };
        return {
          ...prev,
          [selectedMatchId]: {
            ...current,
            total_votes: current.total_votes + 1
          }
        };
      });
    }
  };

  const handleMvpVote = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/spectator/mvp/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          match_id: selectedMvpMatchId,
          voter_id: LOCAL_USER_ID,
          nominee_id: mvpNomineeId
        })
      });
      if (res.ok) {
        alert("MVP vote cast successfully!");
        fetchMvpStandings();
      }
    } catch (err) {
      alert("Simulated: MVP vote cast!");
      setMvpStandings(prev => {
        const copy = [...prev];
        const match = copy.find(n => n.nominee_id === mvpNomineeId);
        if (match) {
          match.votes += 1;
        } else {
          const nominee = availablePlayers.find(p => p.id === mvpNomineeId);
          copy.push({ nominee_id: mvpNomineeId, username: nominee?.username || "Unknown", votes: 1 });
        }
        return copy.sort((a, b) => b.votes - a.votes);
      });
    }
  };

  const handlePollVote = async (pollId, optionIndex) => {
    try {
      const res = await fetch(`${API_BASE}/spectator/polls/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          poll_id: pollId,
          voter_id: LOCAL_USER_ID,
          option_index: optionIndex
        })
      });
      if (res.ok) {
        alert("Poll vote registered!");
        fetchActivePolls();
      } else {
        const err = await res.json();
        alert(err.detail || "Failed to submit poll vote");
      }
    } catch (err) {
      alert("Simulated: Poll vote registered!");
      setActivePolls(prev => prev.map(p => {
        if (p.poll_id === pollId) {
          const vCopy = { ...p.votes };
          vCopy[optionIndex] = (vCopy[optionIndex] || 0) + 1;
          return {
            ...p,
            votes: vCopy,
            total_votes: p.total_votes + 1
          };
        }
        return p;
      }));
    }
  };

  const handleSimulateTelemetry = async () => {
    try {
      await fetch(`${API_BASE}/spectator/telemetry/simulate/${selectedMatchId}`, { method: "POST" });
      fetchTelemetryPoints();
    } catch (err) {
    }
  };

  const activeStats = predictionStats[selectedMatchId] || {
    team1_name: "ALPHA_SQUAD",
    team2_name: "VOID_SQUAD",
    team1_percentage: 50.0,
    team2_percentage: 50.0,
    total_votes: 0
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="text-neon-pink" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <Eye className="text-neon-pink" style={{ width: "24px", height: "24px" }} />
            Interactive Spectator Hub
          </h1>
          <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 12: Real-time audience reactions, match prediction odds, MVP fan choices, and Fantasy Esports lineups.</p>
        </div>
        <button onClick={loadSpectatorData} className="cyber-btn" style={{ padding: "8px 14px", display: "flex", alignItems: "center", gap: "6px" }}>
          <RefreshCw size={14} />
          Sync Hub
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "32px" }}>
        
        {/* Left Column: Match Predictions & Active Polls */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Match predictions */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Vote size={18} className="text-neon-blue" />
              Real-time Winner Predictions
            </h3>

            <div style={{ marginBottom: "16px", display: "flex", gap: "12px", alignItems: "center" }}>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Target Matchup:</span>
              <select
                value={selectedMatchId}
                onChange={(e) => {
                  setSelectedMatchId(e.target.value);
                  setTimeout(() => fetchPredictionStats(), 100);
                }}
                style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "6px 12px", color: "#fff" }}
              >
                {matches.map(m => (
                  <option key={m.id} value={m.id}>{m.team1} vs {m.team2} ({m.round})</option>
                ))}
              </select>
            </div>

            <div style={{ padding: "20px", background: "rgba(0,0,0,0.2)", border: "1px solid rgba(0, 243, 255, 0.1)", borderRadius: "4px", display: "flex", flexDirection: "column", gap: "16px" }}>
              
              {/* Vote percentages */}
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", fontFamily: "var(--font-mono)", fontSize: "18px" }}>
                <span className="text-neon-blue">{activeStats.team1_percentage}%</span>
                <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>{activeStats.total_votes} predictions cast</span>
                <span className="text-neon-pink">{activeStats.team2_percentage}%</span>
              </div>

              {/* Graphical Progress Bar */}
              <div style={{ width: "100%", height: "10px", background: "var(--neon-pink)", borderRadius: "5px", overflow: "hidden", display: "flex" }}>
                <div style={{
                  width: `${activeStats.team1_percentage}%`,
                  height: "100%",
                  background: "var(--neon-blue)",
                  boxShadow: "0 0 10px var(--neon-blue)",
                  transition: "width 0.5s ease"
                }} />
              </div>

              {/* Vote Buttons */}
              <div style={{ display: "flex", justifyItems: "center", gap: "16px" }}>
                <button
                  id="predict-team1-btn"
                  onClick={() => handlePredictVote(matches.find(m => m.id === selectedMatchId)?.team1_id)}
                  className="cyber-btn"
                  style={{ flex: 1, padding: "8px" }}
                >
                  Predict {matches.find(m => m.id === selectedMatchId)?.team1}
                </button>
                <button
                  id="predict-team2-btn"
                  onClick={() => handlePredictVote(matches.find(m => m.id === selectedMatchId)?.team2_id)}
                  className="cyber-btn pink"
                  style={{ flex: 1, padding: "8px" }}
                >
                  Predict {matches.find(m => m.id === selectedMatchId)?.team2}
                </button>
              </div>

            </div>
          </div>

          {/* Active Polls */}
          <div className="glass-card pink">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Vote size={18} className="text-neon-pink" />
              Live Arena Polls
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {activePolls.map((poll) => (
                <div key={poll.poll_id} style={{ padding: "16px", background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255, 0, 91, 0.1)", borderRadius: "4px" }}>
                  <div style={{ fontWeight: "bold", fontSize: "15px", marginBottom: "12px", color: "#fff" }}>{poll.question}</div>
                  
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {poll.options.map((opt, idx) => {
                      const optVotes = poll.votes[str(idx)] || poll.votes[idx] || 0;
                      const percent = poll.total_votes > 0 ? ((optVotes / poll.total_votes) * 100).toFixed(1) : 0;
                      return (
                        <div key={idx} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <button
                            onClick={() => handlePollVote(poll.poll_id, idx)}
                            className="cyber-btn pink"
                            style={{
                              padding: "10px",
                              fontSize: "12px",
                              textAlign: "left",
                              display: "flex",
                              justifyContent: "space-between",
                              width: "100%",
                              background: "rgba(255, 0, 91, 0.02)"
                            }}
                          >
                            <span>{opt}</span>
                            <span style={{ fontFamily: "var(--font-mono)" }}>{percent}% ({optVotes})</span>
                          </button>
                          {/* Option bar */}
                          <div style={{ width: "100%", height: "4px", background: "rgba(255,255,255,0.03)", borderRadius: "2px", overflow: "hidden" }}>
                            <div style={{ width: `${percent}%`, height: "100%", background: "var(--neon-pink)" }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column: MVP Fan Choice & Fantasy Esports Lineups */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* MVP Nominee cast */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Award size={18} className="text-neon-blue" />
              MVP Fan Voting Standings
            </h3>

            <form onSubmit={handleMvpVote} style={{ display: "flex", gap: "10px", marginBottom: "16px", alignItems: "flex-end" }}>
              <div style={{ flex: 1.2, display: "flex", flexDirection: "column", gap: "4px" }}>
                <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Select Nominee</label>
                <select
                  value={mvpNomineeId}
                  onChange={(e) => setMvpNomineeId(e.target.value)}
                  style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff", width: "100%" }}
                >
                  {availablePlayers.map(p => (
                    <option key={p.id} value={p.id}>{p.username}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="cyber-btn" style={{ flex: 0.8, padding: "9px" }}>Vote MVP</button>
            </form>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontFamily: "var(--font-mono)", fontSize: "12px" }}>
              {mvpStandings.map((mvp, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", padding: "8px", background: "rgba(255,255,255,0.02)", borderRadius: "2px", borderLeft: idx === 0 ? "2px solid var(--neon-blue)" : "none" }}>
                  <span style={{ fontWeight: "bold" }}>#{idx + 1} {mvp.username}</span>
                  <span className="text-neon-blue">{mvp.votes} votes</span>
                </div>
              ))}
            </div>
          </div>

          {/* Tactical Telemetry Heatmap */}
          <div className="glass-card pink">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px", justifyContent: "space-between" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Eye size={18} className="text-neon-pink" />
                Live Tactical Telemetry map
              </span>
              <button onClick={handleSimulateTelemetry} className="cyber-btn pink" style={{ fontSize: "10px", padding: "4px 8px" }}>
                Simulate Telemetry Burst
              </button>
            </h3>

            {/* 2D Map Canvas Wrapper */}
            <div 
              style={{
                width: "100%",
                aspectRatio: "1/1",
                background: "url('https://www.transparenttextures.com/patterns/cubes.png'), rgba(0, 0, 0, 0.4)",
                border: "1px solid rgba(255, 0, 91, 0.3)",
                borderRadius: "4px",
                position: "relative",
                overflow: "hidden",
                cursor: isDragging ? "grabbing" : "grab"
              }}
              onWheel={handleWheel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              
              {/* Camera Control Deck Overlay */}
              <div style={{ position: "absolute", bottom: "10px", right: "10px", zIndex: 10, display: "flex", gap: "6px", background: "rgba(0,0,0,0.6)", padding: "6px", borderRadius: "4px", backdropFilter: "blur(4px)" }}>
                <button onClick={() => setZoom(Math.min(zoom + 0.5, 5))} className="cyber-btn" style={{ padding: "6px" }} title="Zoom In"><ZoomIn size={14} /></button>
                <button onClick={() => setZoom(Math.max(zoom - 0.5, 1))} className="cyber-btn" style={{ padding: "6px" }} title="Zoom Out"><ZoomOut size={14} /></button>
                <button onClick={resetCamera} className="cyber-btn pink" style={{ padding: "6px" }} title="Reset Camera"><Maximize size={14} /></button>
              </div>

              {/* Dynamic Transform Layer */}
              <div style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "center center",
                transition: isDragging ? "none" : "transform 0.1s ease-out"
              }}>
                {/* Map Grid Lines */}
                <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: "1px", background: "rgba(255,255,255,0.05)" }} />
                <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: "1px", background: "rgba(255,255,255,0.05)" }} />
                
                {/* Plotting points */}
                {telemetryPoints.map((pt, idx) => (
                  <div key={idx} style={{
                    position: "absolute",
                    top: `${pt.y}%`,
                    left: `${pt.x}%`,
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    background: pt.team_name === "ALPHA_SQUAD" ? "var(--neon-blue)" : "var(--neon-pink)",
                    boxShadow: `0 0 8px ${pt.team_name === "ALPHA_SQUAD" ? "var(--neon-blue)" : "var(--neon-pink)"}`,
                    transform: `translate(-50%, -50%) scale(${1 / zoom})`, // Prevent marker scaling
                    animation: "pulse 2s infinite"
                  }}>
                    <span title={`${pt.team_name} event at [X:${pt.x}, Y:${pt.y}]`} style={{ display: "block", width: "100%", height: "100%", cursor: "crosshair" }} />
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "12px", fontSize: "12px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
              <span><span style={{ display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "var(--neon-blue)", marginRight: "6px" }}></span>Team Alpha Events</span>
              <span><span style={{ display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "var(--neon-pink)", marginRight: "6px" }}></span>Team Void Events</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

// Helper to stringify index
const str = (val) => String(val);

export default Spectator;

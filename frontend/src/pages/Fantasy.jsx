import React, { useState, useEffect } from "react";
import { Star, Trophy, Users, Plus, CheckCircle, Zap } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID
// Normally this would be dynamic based on the active tournament
const TOURNAMENT_ID = "c7777777-7777-7777-7777-777777777777"; 

function Fantasy() {
  const [dbStatus, setDbStatus] = useState("checking");
  const [availablePlayers, setAvailablePlayers] = useState([]);
  const [draftedRoster, setDraftedRoster] = useState([null, null, null]);
  const [lockedRoster, setLockedRoster] = useState(null);
  const [livePoints, setLivePoints] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const hResp = await fetch(`${API_BASE}/health`);
      if (!hResp.ok) throw new Error("Offline");
      setDbStatus("online");

      // Load available players
      const pResp = await fetch(`${API_BASE}/fantasy/players`);
      const pList = await pResp.json();
      setAvailablePlayers(pList);

      // Check if user already has a roster for this tournament
      const rResp = await fetch(`${API_BASE}/fantasy/roster/${LOCAL_USER_ID}/${TOURNAMENT_ID}`);
      const rData = await rResp.json();
      
      if (rData.status === "exists") {
        setLockedRoster(rData.roster.id);
        setLivePoints(rData.roster.points);
      }
      
    } catch (err) {
      setDbStatus("offline");
      // Fallback local data
      setAvailablePlayers([
        { id: "p1", name: "TENZ", role: "Duelist", cost: 95, avg_points: 24 },
        { id: "p2", name: "S1MPLE", role: "Sniper", cost: 100, avg_points: 28 },
        { id: "p3", name: "FAKER", role: "Mid Lane", cost: 98, avg_points: 26 },
        { id: "p5", name: "BOASTER", role: "IGL", cost: 70, avg_points: 14 }
      ]);
    }
  };

  const draftPlayer = (player) => {
    if (lockedRoster) return alert("Roster is already locked for this tournament!");
    
    // Check if player is already drafted
    if (draftedRoster.find(p => p && p.id === player.id)) {
      return alert("Player already drafted!");
    }

    // Find first empty slot
    const newRoster = [...draftedRoster];
    const emptyIdx = newRoster.findIndex(p => p === null);
    
    if (emptyIdx === -1) {
      return alert("Roster is full! Remove a player first.");
    }
    
    newRoster[emptyIdx] = player;
    setDraftedRoster(newRoster);
  };

  const removePlayer = (index) => {
    if (lockedRoster) return;
    const newRoster = [...draftedRoster];
    newRoster[index] = null;
    setDraftedRoster(newRoster);
  };

  const handleLockRoster = async () => {
    if (draftedRoster.some(p => p === null)) {
      return alert("You must draft exactly 3 players to lock in your roster!");
    }

    if (dbStatus === "online") {
      try {
        const payload = {
          user_id: LOCAL_USER_ID,
          tournament_id: TOURNAMENT_ID,
          player1_id: draftedRoster[0].id,
          player2_id: draftedRoster[1].id,
          player3_id: draftedRoster[2].id
        };
        const res = await fetch(`${API_BASE}/fantasy/roster`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        
        if (res.ok) {
          const data = await res.json();
          alert("Fantasy Roster officially locked in PostgreSQL!");
          setLockedRoster(data.roster_id);
        }
      } catch (err) {
        console.error(err);
        alert("Failed to sync roster.");
      }
    } else {
      setLockedRoster("local-mock-id");
      alert("Simulated: Roster locked!");
    }
  };

  const simulateMatchScoring = async () => {
    if (dbStatus === "online") {
      try {
        await fetch(`${API_BASE}/fantasy/score/${TOURNAMENT_ID}`, { method: "POST" });
        loadData(); // Re-fetch to get updated points
      } catch (err) {
        console.error(err);
      }
    } else {
      setLivePoints(prev => prev + Math.floor(Math.random() * 20) + 10);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="text-neon-yellow" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <Star className="text-neon-yellow" style={{ width: "24px", height: "24px" }} />
            Fantasy Esports League
          </h1>
          <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 15: Draft pro players and earn points from live K/D match telemetry.</p>
        </div>

        {/* Database Status */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {dbStatus === "online" ? (
            <div className="rank-badge diamond" style={{ fontSize: "12px" }}>
              FANTASY ENGINE ONLINE
            </div>
          ) : (
            <div className="rank-badge immortal" style={{ fontSize: "12px" }}>
              OFFLINE (SIMULATOR)
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "32px" }}>
        
        {/* Left Panel: Available Free Agents */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <h3 style={{ fontSize: "16px", display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
            <Users size={18} className="text-neon-blue" />
            Scouting Board
          </h3>
          <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Draft up to 3 players for the upcoming Major.</div>
          
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "500px", overflowY: "auto", paddingRight: "5px" }}>
            {availablePlayers.map((p, idx) => {
              const isDrafted = draftedRoster.some(dp => dp && dp.id === p.id);
              return (
                <div key={idx} style={{ 
                  display: "flex", justifyContent: "space-between", alignItems: "center", 
                  padding: "12px", background: "rgba(255,255,255,0.02)", 
                  border: isDrafted ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0, 243, 255, 0.15)", 
                  borderRadius: "4px", opacity: isDrafted ? 0.4 : 1 
                }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ fontWeight: "bold", fontSize: "14px" }}>{p.name}</span>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Role: {p.role} | Avg Pts: {p.avg_points}</span>
                  </div>
                  <button 
                    onClick={() => draftPlayer(p)} 
                    disabled={isDrafted || lockedRoster}
                    className="cyber-btn" 
                    style={{ padding: "6px 10px", fontSize: "11px" }}
                  >
                    <Plus size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Panel: Active Roster */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ fontSize: "16px", display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
              <Trophy size={18} className="text-neon-yellow" />
              Active Fantasy Roster
            </h3>
            {lockedRoster && (
              <span className="text-neon-green" style={{ fontSize: "12px", display: "flex", alignItems: "center", gap: "4px" }}>
                <CheckCircle size={14} />
                LOCKED
              </span>
            )}
          </div>

          {/* Live Points Tracker */}
          {lockedRoster && (
            <div style={{ background: "rgba(0,0,0,0.3)", border: "1px solid var(--neon-yellow)", padding: "20px", borderRadius: "4px", textAlign: "center" }}>
              <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>Live Tournament Points</div>
              <div className="text-neon-yellow" style={{ fontSize: "36px", fontWeight: "bold" }}>{livePoints}</div>
              <button onClick={simulateMatchScoring} className="cyber-btn" style={{ marginTop: "12px", fontSize: "11px", borderColor: "var(--neon-yellow)", color: "var(--neon-yellow)" }}>
                <Zap size={12} style={{ display: "inline", marginRight: "4px" }} /> Simulate Live Kills/Telemetry
              </button>
            </div>
          )}

          {/* Roster Slots */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "10px" }}>
            {[0, 1, 2].map((slotIdx) => {
              const p = draftedRoster[slotIdx];
              return (
                <div key={slotIdx} style={{
                  height: "80px",
                  border: p ? "1px solid var(--neon-purple)" : "1px dashed rgba(255,255,255,0.2)",
                  background: p ? "rgba(var(--neon-purple-rgb), 0.05)" : "transparent",
                  borderRadius: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: p ? "space-between" : "center",
                  padding: "0 20px"
                }}>
                  {p ? (
                    <>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <span className="text-neon-purple" style={{ fontWeight: "bold", fontSize: "16px" }}>{p.name}</span>
                        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{p.role}</span>
                      </div>
                      {!lockedRoster && (
                        <button onClick={() => removePlayer(slotIdx)} style={{ background: "transparent", border: "none", color: "var(--neon-pink)", cursor: "pointer", fontSize: "12px" }}>
                          Remove
                        </button>
                      )}
                    </>
                  ) : (
                    <span style={{ color: "var(--text-muted)", fontSize: "14px" }}>Empty Slot {slotIdx + 1}</span>
                  )}
                </div>
              );
            })}
          </div>

          {!lockedRoster && (
            <button onClick={handleLockRoster} className="cyber-btn pink" style={{ marginTop: "auto", padding: "16px", fontSize: "14px" }}>
              Lock Roster & Enter League
            </button>
          )}

        </div>
      </div>
    </div>
  );
}

export default Fantasy;

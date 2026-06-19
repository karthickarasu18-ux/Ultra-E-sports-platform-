import React, { useEffect, useState } from "react";
import { Activity, Shield, Users, Trophy, DollarSign, Bell, Cpu, Wifi, Zap, Terminal, Play, Loader2 } from "lucide-react";
import API from "../services/api";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID

// Web Audio API Synthesizer Chimes
const playBeep = (freq, duration, type = "sine", vol = 0.05) => {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    console.warn("Audio Context blocked or not supported:", e);
  }
};

const playMatchFoundSound = () => {
  playBeep(440, 0.1, "sawtooth");
  setTimeout(() => playBeep(554.37, 0.1, "sawtooth"), 100);
  setTimeout(() => playBeep(659.25, 0.1, "sawtooth"), 200);
  setTimeout(() => playBeep(880, 0.35, "sawtooth", 0.08), 300);
};

// Custom 3D Tilt Card Wrapper Component
function TiltCard({ children, className = "glass-card", style = {} }) {
  const [transform, setTransform] = useState("rotateX(0deg) rotateY(0deg) scale(1)");
  const [boxShadow, setBoxShadow] = useState("");

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    
    // Convert offsets into tilting degrees (max 10deg)
    const rotateX = -(y / (rect.height / 2)) * 10;
    const rotateY = (x / (rect.width / 2)) * 10;
    
    setTransform(`rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`);
    
    // Shift glow color dynamically depending on pink/purple styles
    const isPink = className.includes("pink");
    const color = isPink ? "255, 0, 91" : "0, 243, 255";
    setBoxShadow(`${x * -0.15}px ${y * -0.15}px 20px rgba(${color}, 0.25)`);
  };

  const handleMouseLeave = () => {
    setTransform("rotateX(0deg) rotateY(0deg) scale(1)");
    setBoxShadow("");
  };

  return (
    <div
      className={className}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        ...style,
        transform,
        boxShadow,
        transition: "transform 0.15s ease-out, box-shadow 0.15s ease-out, border-color 0.2s ease",
        perspective: "1000px",
        transformStyle: "preserve-3d"
      }}
    >
      <div style={{ transform: "translateZ(25px)", transformStyle: "preserve-3d" }}>
        {children}
      </div>
    </div>
  );
}

function Dashboard() {
  const [stats, setStats] = useState({
    total_users: 0,
    total_teams: 0,
    total_tournaments: 0,
    total_revenue: 0,
    total_matches: 0
  });
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Real-time network & match parameters
  const [ping, setPing] = useState(14);
  const [mmState, setMmState] = useState("idle"); // idle, searching, found
  const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = storedUser?.role === "admin";
  const [mmLogs, setMmLogs] = useState([]);
  const [searchTimer, setSearchTimer] = useState(0);

  useEffect(() => {
    loadDashboard();
    loadNotifications();

    // Ping Fluctuations
    const pingInterval = setInterval(() => {
      setPing(prev => {
        const delta = Math.floor(Math.random() * 5) - 2;
        const next = prev + delta;
        return next < 8 ? 8 : next > 25 ? 25 : next;
      });
    }, 2000);

    return () => clearInterval(pingInterval);
  }, []);

  // Matchmaking Timer
  useEffect(() => {
    let timer;
    if (mmState === "searching") {
      timer = setInterval(() => {
        setSearchTimer(prev => prev + 1);
      }, 1000);
    } else {
      setSearchTimer(0);
    }
    return () => clearInterval(timer);
  }, [mmState]);

  const loadDashboard = async () => {
    try {
      const res = await API.get("/api/analytics/dashboard");
      setStats(res.data);
    } catch (err) {
      setStats({
        total_users: 184,
        total_teams: 32,
        total_tournaments: 8,
        total_revenue: 14500,
        total_matches: 48
      });
    }
  };

  const loadNotifications = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications/my/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      setNotifications([
        { id: "n1", title: "ELO Match scheduled", message: "Your team is scheduled to play CYBER_ELITE in 2 hours.", is_read: false },
        { id: "n2", title: "Daily Check-in Reward", message: "Successfully logged daily check-in. +10 Clan XP awarded.", is_read: true }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notifId) => {
    try {
      const res = await fetch(`${API_BASE}/notifications/read/${notifId}`, { method: "PUT" });
      if (res.ok) {
        loadNotifications();
      }
    } catch (err) {
      setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, is_read: true } : n));
    }
  };

  // Matchmaker Simulation Triggers
  const startMatchmaking = () => {
    setMmState("searching");
    setMmLogs(["[SYS] Matchmaking queue requested.", "[SYS] Resolving ELO rating standard: 1350..."]);
    playBeep(330, 0.08, "triangle");

    setTimeout(() => {
      setMmLogs(prev => [...prev, "[SCANNER] Connecting node routers in NA/EU sectors..."]);
      playBeep(330, 0.08, "triangle");
    }, 1500);

    setTimeout(() => {
      setMmLogs(prev => [...prev, "[SCANNER] Filtering squads with ELO gap < 100..."]);
      playBeep(380, 0.08, "triangle");
    }, 3000);

    setTimeout(() => {
      setMmLogs(prev => [...prev, "[AI] Match match outcome correlation index calibrated: 52% win probability..."]);
      playBeep(420, 0.08, "triangle");
    }, 4500);

    setTimeout(() => {
      setMmLogs(prev => [...prev, "[SYS] Opponent locked: SQUAD_OMEGA // MMR: 1390."]);
      playBeep(520, 0.12, "sine");
    }, 6000);

    setTimeout(() => {
      setMmState("found");
      setMmLogs(prev => [...prev, "[LOBBY] Match Ready! Commencing neural bridge link."]);
      playMatchFoundSound();
    }, 7500);
  };

  const cancelMatchmaking = () => {
    setMmState("idle");
    setMmLogs([]);
    playBeep(220, 0.15, "sawtooth");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div>
        <h1 
          className="cyber-glitch-text text-neon-blue" 
          data-text="TACTICAL COMMAND CENTER"
          style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}
        >
          <Activity className="text-neon-blue text-flicker" style={{ width: "24px", height: "24px" }} />
          Tactical Command Center
        </h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>
          Module 18: Enhanced Cyberpunk HUD, 3D perspective tilts, canvas particles, and synthesized tactical sound grids.
        </p>
      </div>

      {/* Grid: 4 stats cards with 3D Tilt Wrapper */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "24px" }}>
        
        <TiltCard className="glass-card glow-pulse-blue">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "13px", color: "var(--text-muted)", textTransform: "uppercase" }}>Combatants Active</span>
            <Users size={18} className="text-neon-blue" />
          </div>
          <div className="text-neon-blue" style={{ fontSize: "32px", fontWeight: "900", fontFamily: "var(--font-mono)", marginTop: "12px" }}>
            {stats.total_users}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>+12 registrations past 24h</div>
        </TiltCard>

        <TiltCard className="glass-card pink">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "13px", color: "var(--text-muted)", textTransform: "uppercase" }}>Registered Squads</span>
            <Trophy size={18} className="text-neon-pink" />
          </div>
          <div className="text-neon-pink" style={{ fontSize: "32px", fontWeight: "900", fontFamily: "var(--font-mono)", marginTop: "12px" }}>
            {stats.total_teams}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>8 squads in active Battle Royale</div>
        </TiltCard>

        <TiltCard className="glass-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "13px", color: "var(--text-muted)", textTransform: "uppercase" }}>Live Tournaments</span>
            <Shield size={18} className="text-neon-purple" />
          </div>
          <div className="text-neon-purple" style={{ fontSize: "32px", fontWeight: "900", fontFamily: "var(--font-mono)", marginTop: "12px" }}>
            {stats.total_tournaments}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>Auto-scheduling cycles online</div>
        </TiltCard>

        {isAdmin && (
          <TiltCard className="glass-card pink">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "13px", color: "var(--text-muted)", textTransform: "uppercase" }}>Platform Revenue</span>
              <DollarSign size={18} className="text-neon-yellow" />
            </div>
            <div className="text-neon-yellow" style={{ fontSize: "32px", fontWeight: "900", fontFamily: "var(--font-mono)", marginTop: "12px" }}>
              ₹{stats.total_revenue}
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>Razorpay / UPI gateways active</div>
          </TiltCard>
        )}

      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "32px" }}>
        
        {/* Left Column: Matchmaking simulator & Network Widgets */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Matchmaker Panel */}
          <div className="glass-card scanline-overlay radar-grid" style={{ minHeight: "260px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "15px", display: "flex", alignItems: "center", gap: "8px", color: "var(--neon-blue)", textShadow: "0 0 8px rgba(0, 243, 255, 0.4)" }}>
                <Terminal size={18} className="text-flicker" />
                Lobby Matchmaking Terminal
              </h3>
              
              {mmState === "searching" && (
                <span style={{ fontSize: "12px", fontFamily: "var(--font-mono)", color: "var(--neon-blue)" }}>
                  ELAPSED: {searchTimer}s
                </span>
              )}
            </div>

            {/* Terminal Screen log */}
            <div style={{
              background: "rgba(0, 0, 0, 0.65)",
              border: "1px solid rgba(0, 243, 255, 0.15)",
              borderRadius: "4px",
              padding: "14px",
              minHeight: "130px",
              maxHeight: "180px",
              overflowY: "auto",
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              color: "#5dfdff",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              marginBottom: "16px"
            }}>
              {mmState === "idle" && (
                <div style={{ color: "var(--text-muted)", textAlign: "center", paddingTop: "36px" }}>
                  SYSTEM IDLE // PRESS BUTTON BELOW TO INITIALIZE QUEUE
                </div>
              )}
              {mmLogs.map((log, idx) => (
                <div key={idx} style={{ textShadow: "0 0 4px rgba(0, 243, 255, 0.3)" }}>
                  {log}
                </div>
              ))}
              {mmState === "searching" && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--neon-blue)" }}>
                  <Loader2 className="animate-spin" size={12} />
                  <span>CYCLING OPPONENT MATRIX...</span>
                </div>
              )}
              {mmState === "found" && (
                <div style={{ color: "var(--neon-green)", fontWeight: "bold", border: "1px solid var(--neon-green)", padding: "6px", borderRadius: "3px", textAlign: "center", marginTop: "10px", textShadow: "0 0 6px rgba(57, 255, 20, 0.4)", background: "rgba(57, 255, 20, 0.05)" }}>
                  COMMENCING LOBBY DEPLOYMENT IN 5s
                </div>
              )}
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: "12px" }}>
              {mmState === "idle" && (
                <button onClick={startMatchmaking} className="cyber-btn" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                  <Play size={14} />
                  Initiate Matchmaking Protocol
                </button>
              )}
              {mmState === "searching" && (
                <button onClick={cancelMatchmaking} className="cyber-btn pink" style={{ flex: 1 }}>
                  Abort Search Protocol
                </button>
              )}
              {mmState === "found" && (
                <button onClick={cancelMatchmaking} className="cyber-btn" style={{ flex: 1, borderColor: "var(--neon-green)", color: "var(--neon-green)" }}>
                  Ready Room Locked
                </button>
              )}
            </div>
          </div>

          {/* Network ping details */}
          <div className="glass-card">
            <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Wifi size={16} className="text-neon-blue" />
              Real-time Node Telemetry
            </h3>
            
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "24px", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Platform Router Latency</div>
                <div style={{ fontSize: "36px", fontWeight: "900", color: "#fff", display: "flex", alignItems: "baseline", gap: "4px" }}>
                  {ping}
                  <span style={{ fontSize: "14px", color: "var(--neon-blue)", fontWeight: "normal" }}>ms</span>
                </div>
              </div>

              {/* simulated graphic equalizer latency wave */}
              <div style={{ display: "flex", alignItems: "flex-end", gap: "4px", height: "45px", background: "rgba(0,0,0,0.15)", padding: "6px", borderRadius: "4px" }}>
                {Array.from({ length: 15 }).map((_, i) => {
                  const heights = [30, 45, 60, 50, 40, 55, 75, 90, 65, 45, 30, 50, 65, 80, 55];
                  const height = heights[(i + ping) % heights.length];
                  return (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: `${height}%`,
                        background: "var(--neon-blue)",
                        opacity: 0.3 + (i / 15) * 0.7,
                        borderRadius: "1px",
                        transition: "height 0.4s ease"
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Broadcast logs & Alerts */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Tactical Alert Net */}
          <div className="glass-card pink" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <h3 style={{ fontSize: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Bell size={18} className="text-neon-pink" />
              Tactical Alert Net
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxHeight: "280px", overflowY: "auto" }}>
              {notifications.length > 0 ? (
                notifications.map((notif) => (
                  <div key={notif.id} style={{
                    padding: "12px",
                    background: notif.is_read ? "rgba(0,0,0,0.2)" : "rgba(255, 0, 91, 0.05)",
                    border: `1px solid ${notif.is_read ? "rgba(255,255,255,0.05)" : "rgba(255, 0, 91, 0.2)"}`,
                    borderRadius: "4px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                  }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px", maxWidth: "80%" }}>
                      <span style={{ fontWeight: "bold", fontSize: "13px", color: notif.is_read ? "#aaa" : "#fff" }}>{notif.title}</span>
                      <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{notif.message}</span>
                    </div>
                    {!notif.is_read && (
                      <button onClick={() => handleMarkAsRead(notif.id)} className="cyber-btn pink" style={{ padding: "4px 8px", fontSize: "10px" }}>
                        Clear
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <div style={{ textAlign: "center", padding: "20px", color: "var(--text-muted)" }}>
                  No active notifications.
                </div>
              )}
            </div>
          </div>

          {/* Lobby Network Broadcasts */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Cpu size={16} className="text-neon-blue" />
              Lobby Network Broadcasts
            </h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ background: "rgba(255,255,255,0.02)", padding: "16px", borderRadius: "4px", borderLeft: "3px solid var(--neon-blue)" }}>
                <div style={{ fontWeight: "bold", color: "#fff", display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
                  <span>Anti-Cheat Engine Upgrade</span>
                  <span style={{ color: "var(--text-muted)", fontSize: "11px" }}>SYSTEM</span>
                </div>
                <p style={{ margin: "6px 0 0 0", fontSize: "13px", color: "var(--text-muted)" }}>
                  AI anti-cheat analysis now tracks latency coordinates discrepancy and mouse vectors smoothing check algorithms. Hack modules are isolated.
                </p>
              </div>

              <div style={{ background: "rgba(255,255,255,0.02)", padding: "16px", borderRadius: "4px", borderLeft: "3px solid var(--neon-purple)" }}>
                <div style={{ fontWeight: "bold", color: "#fff", display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
                  <span>Clan League Season 1 Initiated</span>
                  <span style={{ color: "var(--text-muted)", fontSize: "11px" }}>GUILDS</span>
                </div>
                <p style={{ margin: "6px 0 0 0", fontSize: "13px", color: "var(--text-muted)" }}>
                  Guild daily check-in rewards are reset. Reach level 2 clan rankings to unlock custom emblems and verified badges for your squad members.
                </p>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

export default Dashboard;
import React, { useEffect, useState } from "react";
import { Award, ShieldAlert, RefreshCw, Globe, ChevronDown, Activity, Sparkles, Send, Play } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test user UUID

// Synthesizer chimes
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

const playRankAlertSound = (isRankUp) => {
  if (isRankUp) {
    playBeep(523.25, 0.08, "sine", 0.08); // C5
    setTimeout(() => playBeep(659.25, 0.08, "sine", 0.08), 80); // E5
    setTimeout(() => playBeep(783.99, 0.08, "sine", 0.08), 160); // G5
    setTimeout(() => playBeep(1046.50, 0.25, "sine", 0.1), 240); // C6
  } else {
    playBeep(392.00, 0.15, "sawtooth", 0.08); // G4
    setTimeout(() => playBeep(311.13, 0.15, "sawtooth", 0.08), 120); // Eb4
    setTimeout(() => playBeep(261.63, 0.35, "sawtooth", 0.1), 240); // C4
  }
};

// Reusable 3D Tilt Card Wrapper Component
function TiltCard({ children, className = "glass-card", style = {} }) {
  const [transform, setTransform] = useState("rotateX(0deg) rotateY(0deg) scale(1)");
  const [boxShadow, setBoxShadow] = useState("");

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const rotateX = -(y / (rect.height / 2)) * 8;
    const rotateY = (x / (rect.width / 2)) * 8;
    
    setTransform(`rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.01)`);
    const color = className.includes("pink") ? "255, 0, 91" : "0, 243, 255";
    setBoxShadow(`${x * -0.1}px ${y * -0.1}px 15px rgba(${color}, 0.2)`);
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
        transition: "transform 0.1s ease-out, box-shadow 0.1s ease-out",
        perspective: "800px",
        transformStyle: "preserve-3d"
      }}
    >
      <div style={{ transform: "translateZ(15px)" }}>
        {children}
      </div>
    </div>
  );
}

function Rankings() {
  const [rankings, setRankings] = useState([]);
  const [regionFilter, setRegionFilter] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [playerRank, setPlayerRank] = useState(null);
  const [loading, setLoading] = useState(false);
  const [decayDetails, setDecayDetails] = useState(null);
  const [resetDetails, setResetDetails] = useState(null);

  // Simulation parameters
  const [simMmrDelta, setSimMmrDelta] = useState(250);
  const [simBanner, setSimBanner] = useState(null); // null, { oldRank, newRank, isRankUp, mmrDiff }

  useEffect(() => {
    fetchRankings();
    fetchPlayerRanking();
  }, [regionFilter, countryFilter]);

  const fetchRankings = async () => {
    setLoading(true);
    try {
      let url = `${API_BASE}/rankings/`;
      const params = [];
      if (regionFilter) params.push(`region=${regionFilter}`);
      if (countryFilter) params.push(`country=${countryFilter}`);
      if (params.length > 0) url += `?${params.join("&")}`;

      const res = await fetch(url);
      const data = await res.json();
      setRankings(data);
    } catch (err) {
      console.error("Failed to fetch rankings:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlayerRanking = async () => {
    try {
      const res = await fetch(`${API_BASE}/rankings/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setPlayerRank(data);
      }
    } catch (err) {
      console.error("Failed to fetch player ranking:", err);
    }
  };

  const handleApplyDecay = async () => {
    if (!window.confirm("Trigger system-wide MMR inactivity decay (10 MMR/day after 7 days)?")) return;
    try {
      const res = await fetch(`${API_BASE}/rankings/decay`, { method: "POST" });
      const data = await res.json();
      setDecayDetails(data);
      fetchRankings();
      fetchPlayerRanking();
      alert(`Decay complete! Processed ${data.decayed_count} inactive players.`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSeasonReset = async () => {
    const activeSeasonId = prompt("Enter Active Season ID to archive (UUID format):", "a1111111-1111-1111-1111-111111111111");
    if (!activeSeasonId) return;
    const newSeasonName = prompt("Enter New Season Title:", "SEASON_V2_REDUX");
    if (!newSeasonName) return;

    try {
      const res = await fetch(
        `${API_BASE}/rankings/season-reset?active_season_id=${activeSeasonId}&new_season_name=${newSeasonName}`,
        { method: "POST" }
      );
      if (res.ok) {
        const data = await res.json();
        setResetDetails(data);
        fetchRankings();
        fetchPlayerRanking();
        alert(`Season reset complete! Archived: ${data.archived_season}, Started: ${data.new_season}`);
      } else {
        const err = await res.json();
        alert(`Error: ${err.detail}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getRankClass = (rank) => {
    if (!rank) return "silver";
    const r = rank.toLowerCase();
    if (r.includes("immortal")) return "immortal";
    if (r.includes("diamond")) return "diamond";
    if (r.includes("platinum")) return "platinum";
    if (r.includes("gold")) return "gold";
    if (r.includes("silver")) return "silver";
    return "bronze";
  };

  const getRankFromMmr = (mmr) => {
    if (mmr >= 2800) return "Immortal";
    if (mmr >= 2200) return "Diamond";
    if (mmr >= 1700) return "Platinum";
    if (mmr >= 1200) return "Gold";
    if (mmr >= 700) return "Silver";
    return "Bronze";
  };

  // ELO Rank-Up Signal simulator
  const runRankSimulation = () => {
    if (!playerRank) return;
    
    const delta = parseInt(simMmrDelta) || 0;
    const oldMmr = playerRank.mmr;
    const newMmr = Math.max(0, oldMmr + delta);
    
    const oldRank = playerRank.rank;
    const newRank = getRankFromMmr(newMmr);
    const isRankUp = delta >= 0;

    // Trigger visual simulator banner
    setSimBanner({
      oldRank,
      newRank,
      oldMmr,
      newMmr,
      isRankUp,
      mmrDiff: delta
    });

    playRankAlertSound(isRankUp);

    // Update local ELO stats temporarily to demonstrate change
    setPlayerRank(prev => ({
      ...prev,
      mmr: newMmr,
      rank: newRank
    }));

    // Auto close banner
    setTimeout(() => {
      setSimBanner(null);
    }, 4500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Glitch Rank-Up Overlay Banner */}
      {simBanner && (
        <div style={{
          position: "fixed",
          top: "10%",
          left: "50%",
          transform: "translateX(-50%)",
          width: "90%",
          maxWidth: "700px",
          background: "rgba(3, 3, 8, 0.95)",
          border: `2px solid ${simBanner.isRankUp ? "var(--neon-blue)" : "var(--neon-pink)"}`,
          boxShadow: `0 0 25px ${simBanner.isRankUp ? "var(--neon-blue)" : "var(--neon-pink)"}`,
          borderRadius: "8px",
          padding: "24px",
          zIndex: 9999,
          textAlign: "center",
          animation: "cyber-glitch 2s infinite",
          backdropFilter: "blur(10px)"
        }} className="scanline-overlay">
          <div style={{
            fontSize: "12px",
            fontFamily: "var(--font-mono)",
            color: simBanner.isRankUp ? "var(--neon-blue)" : "var(--neon-pink)",
            letterSpacing: "3px",
            textTransform: "uppercase"
          }}>
            ⚡ Neural Standing Recalibrated ⚡
          </div>
          
          <h2 style={{
            fontSize: "36px",
            margin: "16px 0",
            fontFamily: "var(--font-display)",
            color: "#fff",
            textShadow: simBanner.isRankUp ? "0 0 10px rgba(0, 243, 255, 0.7)" : "0 0 10px rgba(255, 0, 91, 0.7)"
          }} className="text-flicker">
            {simBanner.oldRank.toUpperCase()} → {simBanner.newRank.toUpperCase()}
          </h2>

          <div style={{ fontFamily: "var(--font-mono)", fontSize: "14px", color: "var(--text-muted)" }}>
            DELTA UPDATE: {simBanner.mmrDiff > 0 ? `+${simBanner.mmrDiff}` : simBanner.mmrDiff} MMR // CURRENT MMR: {simBanner.newMmr}
          </div>
          
          <div style={{
            marginTop: "16px",
            fontSize: "10px",
            color: simBanner.isRankUp ? "var(--neon-green)" : "var(--neon-yellow)",
            fontFamily: "var(--font-mono)"
          }}>
            {simBanner.isRankUp ? "STATUS PROMOTED // RE-ENTERING LOBBY DECK" : "ELO DEDUCTED // TACTICAL WARNING EMITTED"}
          </div>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-neon-blue cyber-glitch-text" data-text="GLOBAL LEADERBOARD" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
          <Award className="text-neon-blue" style={{ width: "24px", height: "24px" }} />
          Global Leaderboard
        </h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 18: Pulsing progress matrices, real-time standing filters, and neural rank recalibration overlays.</p>
      </div>

      {/* Top Cards Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "32px" }}>
        
        {/* Active Player Card */}
        {playerRank ? (
          <TiltCard className="glass-card glow-pulse-blue">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", justifyContent: "space-between" }}>
              <span>Personal ELO Profile</span>
              <span className={`rank-badge ${getRankClass(playerRank.rank)}`}>{playerRank.rank}</span>
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
              <div style={{ background: "rgba(255,255,255,0.02)", padding: "12px", borderRadius: "4px" }}>
                <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Matchmaking Rating</div>
                <div className="text-neon-blue" style={{ fontSize: "20px", fontWeight: "bold", fontFamily: "var(--font-mono)", marginTop: "4px" }}>
                  {playerRank.mmr} MMR
                </div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.02)", padding: "12px", borderRadius: "4px" }}>
                <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Win / Loss Record</div>
                <div style={{ fontSize: "18px", fontWeight: "bold", fontFamily: "var(--font-mono)", marginTop: "4px" }}>
                  {playerRank.wins}W - {playerRank.losses}L
                </div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.02)", padding: "12px", borderRadius: "4px" }}>
                <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Division & Region</div>
                <div className="text-neon-purple" style={{ fontSize: "18px", fontWeight: "bold", textTransform: "uppercase", marginTop: "4px" }}>
                  {playerRank.region} / {playerRank.country}
                </div>
              </div>
            </div>

            {/* Rank progression indicators */}
            <div style={{ marginTop: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "6px", color: "var(--text-muted)" }}>
                <span>Tier Threshold Progress</span>
                <span>{playerRank.mmr} / 3000 MMR</span>
              </div>
              
              <div style={{ width: "100%", height: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "4px", overflow: "hidden", position: "relative" }}>
                {/* Ticks representing Bronze (700), Silver (1200), Gold (1700), Platinum (2200), Diamond (2800) */}
                <div style={{
                  width: `${Math.min(100, (playerRank.mmr / 3000) * 100)}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, var(--neon-blue), var(--neon-purple), var(--neon-pink))",
                  boxShadow: "0 0 10px var(--neon-blue)",
                  transition: "width 0.4s cubic-bezier(0.25, 0.8, 0.25, 1)"
                }} />
                
                {/* Visual marker points */}
                <div style={{ position: "absolute", left: "23%", top: 0, height: "100%", width: "1px", background: "rgba(255,255,255,0.2)" }} title="Gold Threshold" />
                <div style={{ position: "absolute", left: "56%", top: 0, height: "100%", width: "1px", background: "rgba(255,255,255,0.2)" }} title="Platinum Threshold" />
                <div style={{ position: "absolute", left: "73%", top: 0, height: "100%", width: "1px", background: "rgba(255,255,255,0.2)" }} title="Diamond Threshold" />
                <div style={{ position: "absolute", left: "93%", top: 0, height: "100%", width: "1px", background: "rgba(255,255,255,0.2)" }} title="Immortal Threshold" />
              </div>
            </div>
          </TiltCard>
        ) : (
          <div className="glass-card" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "var(--text-muted)" }}>No ELO record found. Complete a match to initialize your rank!</span>
          </div>
        )}

        {/* ELO recalibration simulator */}
        <TiltCard className="glass-card pink">
          <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px", color: "var(--neon-pink)" }}>
            <Sparkles size={16} className="text-neon-pink" />
            Standing Recalibration Simulator
          </h3>
          
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Simulated MMR Adjustment</label>
              <input
                type="number"
                value={simMmrDelta}
                onChange={(e) => setSimMmrDelta(e.target.value)}
                placeholder="e.g. +250 or -200"
                style={{ background: "#0c0c16", border: "1px solid rgba(255, 0, 91, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}
              />
            </div>
            
            <button onClick={runRankSimulation} className="cyber-btn pink" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
              <Play size={14} />
              Inject standing packet signal
            </button>
          </div>
        </TiltCard>

      </div>

      {/* Seasonal Control Panel and Global leaderboards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2.5fr", gap: "32px" }}>
        
        {/* Admin operations card */}
        <div className="glass-card pink" style={{ alignSelf: "start" }}>
          <h3 style={{ fontSize: "15px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
            <ShieldAlert size={16} className="text-neon-pink" />
            Seasonal Operations
          </h3>
          
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <button onClick={handleApplyDecay} className="cyber-btn pink" style={{ fontSize: "12px", width: "100%" }}>
              Apply MMR Inactivity Decay
            </button>
            <button onClick={handleSeasonReset} className="cyber-btn" style={{ fontSize: "12px", borderColor: "var(--neon-purple)", color: "var(--neon-purple)", width: "100%" }}>
              Trigger Seasonal ELO Reset
            </button>
          </div>
          <div style={{ marginTop: "16px", fontSize: "11px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
            * Authorizations required. Inactivity decay is 10 MMR/day after 7 days idle.
          </div>
        </div>

        {/* Global leaderboards standings table */}
        <div className="glass-card scanline-overlay">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h3 style={{ fontSize: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Globe size={18} className="text-neon-blue" />
              Global Standings Leaderboard
            </h3>

            {/* Filters */}
            <div style={{ display: "flex", gap: "12px" }}>
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "6px 12px", color: "#fff" }}
              >
                <option value="">All Regions</option>
                <option value="NA">North America (NA)</option>
                <option value="EU">Europe (EU)</option>
                <option value="AS">Asia (AS)</option>
              </select>
              <input
                type="text"
                placeholder="Country code (e.g. US)"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value.toUpperCase())}
                maxLength={2}
                style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "6px 12px", color: "#fff", width: "130px" }}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ padding: "40px 0", textAlign: "center", color: "var(--text-muted)" }}>
              Retrieving encrypted standings...
            </div>
          ) : (
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>MMR Score</th>
                  <th>Division Tier</th>
                  <th>Region</th>
                  <th>Wins</th>
                  <th>Losses</th>
                </tr>
              </thead>
              <tbody>
                {rankings.length > 0 ? (
                  rankings.map((row) => (
                    <tr key={row.user_id} style={{
                      background: row.user_id === LOCAL_USER_ID ? "rgba(var(--neon-blue-rgb), 0.06)" : "transparent"
                    }}>
                      <td style={{ fontFamily: "var(--font-mono)", fontWeight: "bold" }}>#{row.position}</td>
                      <td style={{ fontWeight: "bold" }}>
                        {row.username} {row.user_id === LOCAL_USER_ID && <span className="text-neon-blue" style={{ fontSize: "11px" }}>(YOU)</span>}
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", color: "var(--neon-blue)", fontWeight: "bold" }}>{row.mmr}</td>
                      <td>
                        <span className={`rank-badge ${getRankClass(row.rank)}`} style={{ fontSize: "10px", padding: "2px 6px" }}>
                          {row.rank}
                        </span>
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)" }}>{row.region} - {row.country}</td>
                      <td style={{ color: "var(--neon-green)" }}>{row.wins}</td>
                      <td style={{ color: "var(--neon-pink)" }}>{row.losses}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", color: "var(--text-muted)", padding: "24px 0" }}>
                      No players match the filter query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

      </div>

    </div>
  );
}

export default Rankings;

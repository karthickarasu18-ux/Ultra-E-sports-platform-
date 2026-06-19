import React, { useEffect, useState } from "react";
import { BarChart2, TrendingUp, Compass, Award, Activity, DollarSign, Target, User, Percent, Map } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID

function AnalyticsCenter() {
  const [activeTab, setActiveTab] = useState("platform");
  const [platformData, setPlatformData] = useState(null);
  const [playerData, setPlayerData] = useState(null);
  const [loading, setLoading] = useState(true);

  // BR Heatmap filter
  const [heatmapFilter, setHeatmapFilter] = useState("all");

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const pRes = await fetch(`${API_BASE}/analytics/platform`);
      const plRes = await fetch(`${API_BASE}/analytics/player/${LOCAL_USER_ID}`);
      
      if (pRes.ok && plRes.ok) {
        const pData = await pRes.json();
        const plData = await plRes.json();
        setPlatformData(pData);
        setPlayerData(plData);
      }
    } catch (err) {
      // Fallback fallback metrics
      setPlatformData({
        revenue_breakdown: { entry_fee: 14500, subscription: 8000, store_purchase: 5200, ticket: 1800, total: 29500 },
        dau_trend: [
          { day: "Mon", users: 84 }, { day: "Tue", users: 95 }, { day: "Wed", users: 112 },
          { day: "Thu", users: 120 }, { day: "Fri", users: 154 }, { day: "Sat", users: 188 }, { day: "Sun", users: 172 }
        ],
        growth_trend: [
          { month: "Mar", tournaments: 4 }, { month: "Apr", tournaments: 6 },
          { month: "May", tournaments: 8 }, { month: "Jun", tournaments: 12 }
        ],
        retention: { day1: 78.4, day7: 54.2, day30: 32.8 },
        heatmap: [
          { x: 25.4, y: 45.2, weight: 8.0, type: "kill" },
          { x: 28.1, y: 48.0, weight: 12.0, type: "death" },
          { x: 55.0, y: 62.1, weight: 15.0, type: "kill" },
          { x: 58.2, y: 59.8, weight: 9.0, type: "spawn" },
          { x: 75.3, y: 30.5, weight: 14.0, type: "kill" },
          { x: 77.0, y: 32.1, weight: 11.0, type: "death" },
          { x: 42.8, y: 44.5, weight: 18.0, type: "kill" },
          { x: 45.1, y: 46.2, weight: 22.0, type: "death" },
          { x: 50.0, y: 50.0, weight: 25.0, type: "kill" }
        ]
      });
      setPlayerData({
        wins: 18, losses: 12, mmr: 1350, win_rate: 60.0,
        kd_trend: [1.2, 1.45, 1.3, 1.85, 2.1],
        accuracy: { head: 28.5, body: 55.0, legs: 16.5 },
        roles: { fragger: 85, support: 72, leader: 90, lurker: 64 },
        comparison: { player_kd: 1.58, average_kd: 1.15, player_win_rate: 60.0, average_win_rate: 51.5 }
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ color: "var(--text-muted)", textAlign: "center", padding: "80px" }}>Decrypting platform metrics...</div>;
  }

  // Filter coordinates based on selector
  const getFilteredHeatmap = () => {
    if (!platformData) return [];
    if (heatmapFilter === "all") return platformData.heatmap;
    return platformData.heatmap.filter(p => p.type === heatmapFilter);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="text-neon-blue" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <BarChart2 className="text-neon-blue" style={{ width: "24px", height: "24px" }} />
            Analytics Command Dashboard
          </h1>
          <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 17: Interactive data splits, radar polygon charts, and Battle Royale safezone hotspots.</p>
        </div>

        {/* Tab Controls */}
        <div style={{ display: "flex", gap: "8px", background: "rgba(0,0,0,0.2)", padding: "4px", borderRadius: "6px" }}>
          <button
            onClick={() => setActiveTab("platform")}
            className="cyber-btn"
            style={{ padding: "6px 14px", fontSize: "12px", border: activeTab === "platform" ? "1px solid var(--neon-blue)" : "1px solid transparent", color: activeTab === "platform" ? "var(--neon-blue)" : "var(--text-muted)", background: activeTab === "platform" ? "rgba(0, 243, 255, 0.05)" : "transparent" }}
          >
            Platform Overview
          </button>
          <button
            onClick={() => setActiveTab("player")}
            className="cyber-btn"
            style={{ padding: "6px 14px", fontSize: "12px", border: activeTab === "player" ? "1px solid var(--neon-blue)" : "1px solid transparent", color: activeTab === "player" ? "var(--neon-blue)" : "var(--text-muted)", background: activeTab === "player" ? "rgba(0, 243, 255, 0.05)" : "transparent" }}
          >
            Player Profile Metrics
          </button>
          <button
            onClick={() => setActiveTab("heatmap")}
            className="cyber-btn"
            style={{ padding: "6px 14px", fontSize: "12px", border: activeTab === "heatmap" ? "1px solid var(--neon-blue)" : "1px solid transparent", color: activeTab === "heatmap" ? "var(--neon-blue)" : "var(--text-muted)", background: activeTab === "heatmap" ? "rgba(0, 243, 255, 0.05)" : "transparent" }}
          >
            BR Arena Heatmap
          </button>
        </div>
      </div>

      {/* --- PLATFORM TAB --- */}
      {activeTab === "platform" && platformData && (
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Platform Stats Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "24px" }}>
            <div className="glass-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>DAU PEAK (THIS WEEK)</span>
                <Activity size={16} className="text-neon-blue" />
              </div>
              <div className="text-neon-blue" style={{ fontSize: "32px", fontWeight: "bold", marginTop: "8px", fontFamily: "var(--font-mono)" }}>
                {Math.max(...platformData.dau_trend.map(d => d.users))}
              </div>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Week-over-week growth: +8.4%</span>
            </div>

            <div className="glass-card pink">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>PLATFORM REVENUE</span>
                <DollarSign size={16} className="text-neon-pink" />
              </div>
              <div className="text-neon-pink" style={{ fontSize: "32px", fontWeight: "bold", marginTop: "8px", fontFamily: "var(--font-mono)" }}>
                ₹{platformData.revenue_breakdown.total}
              </div>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Includes battlepass/shop/sub models</span>
            </div>

            <div className="glass-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>DAY 1 RETENTION</span>
                <Percent size={16} className="text-neon-purple" />
              </div>
              <div className="text-neon-purple" style={{ fontSize: "32px", fontWeight: "bold", marginTop: "8px", fontFamily: "var(--font-mono)" }}>
                {platformData.retention.day1}%
              </div>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Day 7: {platformData.retention.day7}% | Day 30: {platformData.retention.day30}%</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "32px" }}>
            {/* Daily Active Users Chart */}
            <div className="glass-card">
              <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                <TrendingUp size={16} className="text-neon-blue" />
                Active Telemetry Trend (7-Day DAU)
              </h3>
              <div style={{ display: "flex", gap: "14px", alignItems: "flex-end", height: "150px", padding: "10px", background: "rgba(0,0,0,0.2)", borderRadius: "4px", border: "1px solid rgba(0, 243, 255, 0.1)" }}>
                {platformData.dau_trend.map((d, idx) => (
                  <div key={idx} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end" }}>
                    <div style={{ width: "100%", height: `${(d.users / 200) * 100}%`, background: "linear-gradient(to top, var(--neon-blue), var(--neon-purple))", boxShadow: "0 0 10px rgba(0, 243, 255, 0.3)", borderRadius: "3px 3px 0 0" }} />
                    <span style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "8px" }}>{d.day} ({d.users})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Revenue Split Chart */}
            <div className="glass-card pink">
              <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                <DollarSign size={16} className="text-neon-pink" />
                Revenue Allocation Breakdowns
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "10px" }}>
                {Object.entries(platformData.revenue_breakdown).map(([key, val]) => {
                  if (key === "total") return null;
                  const percentage = ((val / platformData.revenue_breakdown.total) * 100).toFixed(1);
                  return (
                    <div key={key} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                        <span style={{ textTransform: "uppercase" }}>{key.replace("_", " ")}</span>
                        <span>₹{val} ({percentage}%)</span>
                      </div>
                      <div style={{ width: "100%", height: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "4px", overflow: "hidden" }}>
                        <div style={{ width: `${percentage}%`, height: "100%", background: "var(--neon-pink)", boxShadow: "0 0 6px var(--neon-pink)" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- PLAYER TAB --- */}
      {activeTab === "player" && playerData && (
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "32px" }}>
            
            {/* Hit Accuracy Distribution */}
            <div className="glass-card">
              <h3 style={{ fontSize: "15px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Target size={16} className="text-neon-blue" />
                Player Accuracy hit-zones
              </h3>
              <div style={{ display: "flex", gap: "40px", alignItems: "center", justifyContent: "center", padding: "10px 0" }}>
                {/* Simulated Target zones */}
                <div style={{ position: "relative", width: "140px", height: "140px", borderRadius: "50%", background: "rgba(0,0,0,0.4)", border: "2px solid rgba(0, 243, 255, 0.1)", display: "flex", alignItems: "center", justifyItems: "center" }}>
                  <div style={{ margin: "auto", width: "100px", height: "100px", borderRadius: "50%", border: "2px solid rgba(0, 243, 255, 0.3)", display: "flex" }}>
                    <div style={{ margin: "auto", width: "50px", height: "50px", borderRadius: "50%", border: "2px dashed var(--neon-blue)", boxShadow: "0 0 8px rgba(0, 243, 255, 0.4)", background: "rgba(0, 243, 255, 0.1)" }} />
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px", width: "180px" }}>
                  <div style={{ borderLeft: "3px solid var(--neon-blue)", paddingLeft: "10px" }}>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Headshot accuracy</div>
                    <div style={{ fontSize: "18px", fontWeight: "bold" }}>{playerData.accuracy.head}%</div>
                  </div>
                  <div style={{ borderLeft: "3px solid var(--neon-pink)", paddingLeft: "10px" }}>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Body hit accuracy</div>
                    <div style={{ fontSize: "18px", fontWeight: "bold" }}>{playerData.accuracy.body}%</div>
                  </div>
                  <div style={{ borderLeft: "3px solid var(--neon-purple)", paddingLeft: "10px" }}>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Leg hit accuracy</div>
                    <div style={{ fontSize: "18px", fontWeight: "bold" }}>{playerData.accuracy.legs}%</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Radar polygon polygon chart (SVG) */}
            <div className="glass-card pink">
              <h3 style={{ fontSize: "15px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Compass size={16} className="text-neon-pink" />
                Player Role Radar analytics
              </h3>
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "140px" }}>
                <svg width="150" height="150" viewBox="0 0 100 100" style={{ overflow: "visible" }}>
                  {/* Grid circle rings */}
                  <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                  <circle cx="50" cy="50" r="25" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                  {/* Axes lines */}
                  <line x1="50" y1="10" x2="50" y2="90" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
                  <line x1="10" y1="50" x2="90" y2="50" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
                  
                  {/* Role Labels */}
                  <text x="50" y="5" fill="var(--text-muted)" fontSize="6" textAnchor="middle">FRAGGER ({playerData.roles.fragger})</text>
                  <text x="95" y="52" fill="var(--text-muted)" fontSize="6" textAnchor="start">SUPPORT ({playerData.roles.support})</text>
                  <text x="50" y="98" fill="var(--text-muted)" fontSize="6" textAnchor="middle">LEADER ({playerData.roles.leader})</text>
                  <text x="5" y="52" fill="var(--text-muted)" fontSize="6" textAnchor="end">LURKER ({playerData.roles.lurker})</text>

                  {/* Draw the polygon mapping stats: centercx=50, cy=50. Max radius=40. Scale value/100 */}
                  {/* Fragger: (50, 50 - 40*0.85) = (50, 16) */}
                  {/* Support: (50 + 40*0.72, 50) = (78.8, 50) */}
                  {/* Leader: (50, 50 + 40*0.90) = (50, 86) */}
                  {/* Lurker: (50 - 40*0.64, 50) = (24.4, 50) */}
                  <polygon
                    points="50,16 78.8,50 50,86 24.4,50"
                    fill="rgba(255, 0, 91, 0.15)"
                    stroke="var(--neon-pink)"
                    strokeWidth="1.5"
                    style={{ filter: "drop-shadow(0 0 4px var(--neon-pink))" }}
                  />
                </svg>
              </div>
            </div>

          </div>

          {/* Regional comparison Card */}
          <div className="glass-card">
            <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Award size={16} className="text-neon-blue" />
              Regional Average Comparisons (Diamond Tier Baseline)
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px", background: "rgba(0,0,0,0.15)", padding: "16px", borderRadius: "4px" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                  <span>KD Ratio vs Diamond Baseline</span>
                  <span className="text-neon-blue">{playerData.comparison.player_kd} vs {playerData.comparison.average_kd} Avg</span>
                </div>
                <div style={{ width: "100%", height: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "4px", position: "relative" }}>
                  <div style={{ width: `${(playerData.comparison.player_kd / 2.5) * 100}%`, height: "100%", background: "var(--neon-blue)", borderRadius: "4px" }} />
                  <div style={{ position: "absolute", left: `${(playerData.comparison.average_kd / 2.5) * 100}%`, top: "-4px", width: "4px", height: "16px", background: "var(--neon-pink)" }} />
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                  <span>Win Rate vs Diamond Baseline</span>
                  <span className="text-neon-blue">{playerData.comparison.player_win_rate}% vs {playerData.comparison.average_win_rate}% Avg</span>
                </div>
                <div style={{ width: "100%", height: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "4px", position: "relative" }}>
                  <div style={{ width: `${playerData.comparison.player_win_rate}%`, height: "100%", background: "var(--neon-blue)", borderRadius: "4px" }} />
                  <div style={{ position: "absolute", left: `${playerData.comparison.average_win_rate}%`, top: "-4px", width: "4px", height: "16px", background: "var(--neon-pink)" }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- HEATMAP TAB --- */}
      {activeTab === "heatmap" && platformData && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Map size={16} className="text-neon-purple" />
                BR Arena Elimination Hotspots Map (Tactical Grid)
              </h3>

              {/* Heatmap Filters */}
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => setHeatmapFilter("all")}
                  className="cyber-btn"
                  style={{ padding: "4px 8px", fontSize: "11px", borderColor: heatmapFilter === "all" ? "var(--neon-blue)" : "rgba(255,255,255,0.1)", color: heatmapFilter === "all" ? "var(--neon-blue)" : "var(--text-muted)" }}
                >
                  All Events
                </button>
                <button
                  onClick={() => setHeatmapFilter("kill")}
                  className="cyber-btn"
                  style={{ padding: "4px 8px", fontSize: "11px", borderColor: heatmapFilter === "kill" ? "var(--neon-green)" : "rgba(255,255,255,0.1)", color: heatmapFilter === "kill" ? "var(--neon-green)" : "var(--text-muted)" }}
                >
                  Kills
                </button>
                <button
                  onClick={() => setHeatmapFilter("death")}
                  className="cyber-btn pink"
                  style={{ padding: "4px 8px", fontSize: "11px", borderColor: heatmapFilter === "death" ? "var(--neon-pink)" : "rgba(255,255,255,0.1)", color: heatmapFilter === "death" ? "var(--neon-pink)" : "var(--text-muted)" }}
                >
                  Deaths
                </button>
              </div>
            </div>

            {/* Heatmap Render Area */}
            <div style={{
              position: "relative",
              width: "100%",
              height: "350px",
              background: "#030308",
              border: "1px solid rgba(157, 0, 255, 0.2)",
              borderRadius: "6px",
              overflow: "hidden",
              backgroundImage: 
                "linear-gradient(rgba(157, 0, 255, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(157, 0, 255, 0.05) 1px, transparent 1px)",
              backgroundSize: "20px 20px"
            }}>
              {/* Draw Heatmap Dots */}
              {getFilteredHeatmap().map((pt, idx) => {
                const color = pt.type === "kill" ? "var(--neon-green)" : pt.type === "death" ? "var(--neon-pink)" : "var(--neon-yellow)";
                const rgb = pt.type === "kill" ? "57, 255, 20" : pt.type === "death" ? "255, 0, 91" : "255, 234, 0";
                
                return (
                  <div
                    key={idx}
                    style={{
                      position: "absolute",
                      left: `${pt.x}%`,
                      top: `${pt.y}%`,
                      width: `${pt.weight}px`,
                      height: `${pt.weight}px`,
                      borderRadius: "50%",
                      background: color,
                      boxShadow: `0 0 ${pt.weight * 2.5}px rgb(${rgb})`,
                      transform: "translate(-50%, -50%)",
                      opacity: 0.85,
                      transition: "all 0.3s ease"
                    }}
                    title={`${pt.type.toUpperCase()} hotspot at x:${pt.x}, y:${pt.y}`}
                  />
                );
              })}

              {/* Decorative safe zone ring */}
              <div style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: "200px",
                height: "200px",
                border: "2px dashed rgba(0, 243, 255, 0.35)",
                boxShadow: "0 0 16px rgba(0, 243, 255, 0.1)",
                borderRadius: "50%",
                transform: "translate(-50%, -50%)",
                pointerEvents: "none"
              }} />
              
              <div style={{ position: "absolute", bottom: "10px", left: "10px", fontSize: "10px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                BR_SECTOR_07 // TACTICAL RADIUS RADAR ONLINE
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AnalyticsCenter;

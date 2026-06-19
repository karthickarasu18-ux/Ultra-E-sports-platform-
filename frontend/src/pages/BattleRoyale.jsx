import { useState, useEffect, useRef } from "react";
import { 
  Play, 
  Square, 
  RotateCcw, 
  Map, 
  Skull, 
  Crosshair, 
  Zap,
  Volume2
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

function BattleRoyale() {
  const [matchId, setMatchId] = useState(null);
  const [dbStatus, setDbStatus] = useState("checking");
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameTime, setGameTime] = useState(0); // in seconds
  const [safeZone, setSafeZone] = useState({ x: 250, y: 250, radius: 220, targetRadius: 220 });
  const [killFeed, setKillFeed] = useState([]);
  
  // Squads State
  const [squads, setSquads] = useState([
    { id: "s1", name: "ALPHA_SQUAD", color: "#00f3ff", x: 100, y: 120, status: "alive", kills: 0, points: 0, initial: "AS" },
    { id: "s2", name: "BETA_SQUAD", color: "#ff005b", x: 400, y: 80, status: "alive", kills: 0, points: 0, initial: "BS" },
    { id: "s3", name: "GAMMA_SQUAD", color: "#9d00ff", x: 150, y: 380, status: "alive", kills: 0, points: 0, initial: "GS" },
    { id: "s4", name: "DELTA_SQUAD", color: "#ffea00", x: 380, y: 400, status: "alive", kills: 0, points: 0, initial: "DS" },
    { id: "s5", name: "XENON_VIPERS", color: "#39ff14", x: 80, y: 280, status: "alive", kills: 0, points: 0, initial: "XV" },
    { id: "s6", name: "CYBER_NINJAS", color: "#ff8c00", x: 300, y: 220, status: "alive", kills: 0, points: 0, initial: "CN" },
    { id: "s7", name: "APEX_SHADOWS", color: "#00ffcc", x: 220, y: 90, status: "alive", kills: 0, points: 0, initial: "SH" },
    { id: "s8", name: "VOID_WALKERS", color: "#ff00ff", x: 450, y: 300, status: "alive", kills: 0, points: 0, initial: "VW" }
  ]);

  const canvasRef = useRef(null);
  const simInterval = useRef(null);

  // Check backend connection and create match lobby
  useEffect(() => {
    const initLobby = async () => {
      try {
        const hResp = await fetch(`${API_BASE}/health`);
        if (!hResp.ok) throw new Error("Offline");
        setDbStatus("online");

        // Create a BR Match Lobby
        const lobbyResp = await fetch(`${API_BASE}/br/create`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tournament_id: "a0000000-0000-0000-0000-000000000000",
            room_code: "CYBER_LOBBY_" + Math.floor(100 + Math.random() * 900),
            room_password: "neon",
            region: "NA"
          })
        });
        const lobbyData = await lobbyResp.json();
        setMatchId(lobbyData.match_id);

        // Register squads in the room
        for (const s of squads) {
          await fetch(`${API_BASE}/br/${lobbyData.match_id}/join`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ team_id: "00000000-0000-0000-0000-000000000000" }) // Mock join link
          });
        }
      } catch (err) {
        setDbStatus("offline");
      }
    };
    initLobby();
  }, []);

  // Canvas Drawing logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    
    // Clear canvas
    ctx.fillStyle = "#030308";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid coordinates
    ctx.strokeStyle = "rgba(0, 243, 255, 0.05)";
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x < canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Draw active safe zone (blue circle)
    ctx.strokeStyle = "#00f3ff";
    ctx.lineWidth = 2;
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#00f3ff";
    ctx.beginPath();
    ctx.arc(safeZone.x, safeZone.y, safeZone.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0; // reset shadow

    // Draw target safe zone (dashed white circle)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(safeZone.x, safeZone.y, safeZone.targetRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]); // reset line dash

    // Draw squads
    squads.forEach((sq) => {
      if (sq.status === "alive") {
        // Draw glowing ring
        ctx.fillStyle = sq.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = sq.color;
        ctx.beginPath();
        ctx.arc(sq.x, sq.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Draw name label
        ctx.fillStyle = "#ffffff";
        ctx.font = "10px Share Tech Mono";
        ctx.textAlign = "center";
        ctx.fillText(sq.initial, sq.x, sq.y - 12);
      } else {
        // Draw dead cross
        ctx.strokeStyle = "rgba(128,128,150,0.5)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sq.x - 5, sq.y - 5);
        ctx.lineTo(sq.x + 5, sq.y + 5);
        ctx.moveTo(sq.x + 5, sq.y - 5);
        ctx.lineTo(sq.x - 5, sq.y + 5);
        ctx.stroke();
      }
    });
  }, [safeZone, squads]);

  // Simulation Loop
  const startSimulation = () => {
    if (isPlaying) return;
    setIsPlaying(true);
    
    simInterval.current = setInterval(async () => {
      setGameTime(prevTime => {
        const newTime = prevTime + 1;

        // 1. Move squads and check boundaries
        setSquads(prevSquads => {
          let updated = prevSquads.map(sq => {
            if (sq.status !== "alive") return sq;

            // Move closer to center safe zone with a random jitter
            const dx = safeZone.x - sq.x;
            const dy = safeZone.y - sq.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            let moveX = (Math.random() - 0.5) * 12;
            let moveY = (Math.random() - 0.5) * 12;

            if (dist > safeZone.radius - 20) {
              // Pull forcefully into the circle if close to wall
              moveX += (dx / dist) * 14;
              moveY += (dy / dist) * 14;
            }

            const nextX = Math.min(480, Math.max(20, sq.x + moveX));
            const nextY = Math.min(480, Math.max(20, sq.y + moveY));

            // Log position telemetry to backend
            if (dbStatus === "online" && matchId && newTime % 5 === 0) {
              fetch(`${API_BASE}/br/${matchId}/telemetry`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  timestamp: newTime,
                  team_name: sq.name,
                  x: parseFloat(nextX.toFixed(1)),
                  y: parseFloat(nextY.toFixed(1))
                })
              }).catch(() => {});
            }

            return { ...sq, x: nextX, y: nextY };
          });

          // 2. Trigger random battle engagements
          const aliveSquads = updated.filter(x => x.status === "alive");
          if (aliveSquads.length > 1 && Math.random() < 0.25) {
            // Find two close squads
            for (let i = 0; i < aliveSquads.length; i++) {
              for (let j = i + 1; j < aliveSquads.length; j++) {
                const s1 = aliveSquads[i];
                const s2 = aliveSquads[j];
                const dx = s1.x - s2.x;
                const dy = s1.y - s2.y;
                const distance = Math.sqrt(dx*dx + dy*dy);

                if (distance < 50) {
                  // Engagement! One dies, one gets a kill
                  const winner = Math.random() > 0.5 ? s1 : s2;
                  const loser = winner.id === s1.id ? s2 : s1;

                  // Update loser
                  updated = updated.map(x => {
                    if (x.id === loser.id) {
                      return { 
                        ...x, 
                        status: "eliminated", 
                        eliminated_by: winner.name, 
                        survival_duration: newTime 
                      };
                    }
                    if (x.id === winner.id) {
                      return { ...x, kills: x.kills + 1 };
                    }
                    return x;
                  });

                  // Add to kill feed
                  const weapons = ["M416", "AWM", "AKM", "Grenade", "Kar98k", "Uzi"];
                  const selectedWeapon = weapons[Math.floor(Math.random() * weapons.length)];
                  const feedEvent = {
                    id: Math.random().toString(),
                    killer: winner.name,
                    victim: loser.name,
                    weapon: selectedWeapon,
                    timestamp: newTime
                  };
                  setKillFeed(prev => [feedEvent, ...prev].slice(0, 10));

                  // Send kill event to backend
                  if (dbStatus === "online" && matchId) {
                    fetch(`${API_BASE}/br/${matchId}/kill`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        killer_name: winner.name,
                        victim_name: loser.name,
                        weapon: selectedWeapon,
                        timestamp: newTime
                      })
                    }).catch(() => {});
                  }
                  
                  break;
                }
              }
            }
          }

          // Check Win Condition
          const checkAlive = updated.filter(x => x.status === "alive");
          if (checkAlive.length === 1 && isPlaying) {
            handleMatchEnd(updated, newTime);
          }

          return updated;
        });

        // 3. Shrink Safe Zone every 10 seconds
        setSafeZone(prevZone => {
          let nextRad = prevZone.radius;
          let nextTarget = prevZone.targetRadius;

          if (newTime % 15 === 0 && prevZone.targetRadius > 40) {
            nextTarget = Math.max(30, prevZone.targetRadius - 50);
          }

          // Smoothly shrink radius towards target
          if (prevZone.radius > prevZone.targetRadius) {
            nextRad = Math.max(prevZone.targetRadius, prevZone.radius - 2);
          }

          return { ...prevZone, radius: nextRad, targetRadius: nextTarget };
        });

        return newTime;
      });
    }, 1000);
  };

  const stopSimulation = () => {
    setIsPlaying(false);
    clearInterval(simInterval.current);
  };

  const resetSimulation = () => {
    stopSimulation();
    setGameTime(0);
    setSafeZone({ x: 250, y: 250, radius: 220, targetRadius: 220 });
    setKillFeed([]);
    setSquads([
      { id: "s1", name: "ALPHA_SQUAD", color: "#00f3ff", x: 100, y: 120, status: "alive", kills: 0, points: 0, initial: "AS" },
      { id: "s2", name: "BETA_SQUAD", color: "#ff005b", x: 400, y: 80, status: "alive", kills: 0, points: 0, initial: "BS" },
      { id: "s3", name: "GAMMA_SQUAD", color: "#9d00ff", x: 150, y: 380, status: "alive", kills: 0, points: 0, initial: "GS" },
      { id: "s4", name: "DELTA_SQUAD", color: "#ffea00", x: 380, y: 400, status: "alive", kills: 0, points: 0, initial: "DS" },
      { id: "s5", name: "XENON_VIPERS", color: "#39ff14", x: 80, y: 280, status: "alive", kills: 0, points: 0, initial: "XV" },
      { id: "s6", name: "CYBER_NINJAS", color: "#ff8c00", x: 300, y: 220, status: "alive", kills: 0, points: 0, initial: "CN" },
      { id: "s7", name: "APEX_SHADOWS", color: "#00ffcc", x: 220, y: 90, status: "alive", kills: 0, points: 0, initial: "SH" },
      { id: "s8", name: "VOID_WALKERS", color: "#ff00ff", x: 450, y: 300, status: "alive", kills: 0, points: 0, initial: "VW" }
    ]);
  };

  const handleMatchEnd = async (finalSquads, finalTime) => {
    stopSimulation();
    
    // Sort final placements
    // Alive squad is 1st. Eliminated squads are sorted reverse by elimination duration.
    const placements = [...finalSquads];
    placements.sort((a, b) => {
      if (a.status === "alive") return -1;
      if (b.status === "alive") return 1;
      return b.survival_duration - a.survival_duration;
    });

    const results = placements.map((sq, index) => {
      const placement = index + 1;
      // placement point formulas
      const placementScore = placement === 1 ? 15 : placement === 2 ? 12 : placement === 3 ? 10 : placement === 4 ? 8 : placement === 5 ? 6 : placement <= 8 ? 4 : 0;
      const killScore = sq.kills * 1;
      const survivalScore = Math.floor((sq.survival_duration || finalTime) / 60 * 0.1);
      
      const totalScore = placementScore + killScore + survivalScore;
      return {
        team_id: "00000000-0000-0000-0000-000000000000", // mock UUID
        team_name: sq.name,
        placement,
        kills: sq.kills,
        survival_duration: sq.survival_duration || finalTime,
        score: totalScore
      };
    });

    alert(`MATCH COMPLETE!\nWinner: ${placements[0].name}🏆`);

    if (dbStatus === "online" && matchId) {
      try {
        await fetch(`${API_BASE}/br/${matchId}/end`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            standings: results.map(r => ({
              team_id: "00000000-0000-0000-0000-000000000000", // Mock
              kills: r.kills,
              placement: r.placement,
              survival_duration: r.survival_duration
            }))
          })
        });
        console.log("Standings pushed to database successfully");
      } catch (err) {
        console.error("End match submission error:", err);
      }
    }
    
    // Update local scores for displaying in scoreboard
    setSquads(prev => {
      return prev.map(s => {
        const res = results.find(r => r.team_name === s.name);
        return {
          ...s,
          points: res ? res.score : 0,
          placement: res ? res.placement : 8
        };
      });
    });
  };

  useEffect(() => {
    return () => clearInterval(simInterval.current);
  }, []);

  // Compute standings order for display
  const scoreboardStandings = [...squads];
  scoreboardStandings.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    if (a.status !== b.status) return a.status === "alive" ? -1 : 1;
    return b.kills - a.kills;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      {/* Header Banner */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="text-neon-pink" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <Crosshair className="text-neon-pink" style={{ width: "24px", height: "24px" }} />
            Battle Royale Arena
          </h1>
          <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 2: Live coordinate canvas matching, safe zone shrink triggers, & kill feeds</p>
        </div>

        {/* Database Status */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {dbStatus === "online" ? (
            <div className="rank-badge diamond" style={{ fontSize: "12px" }}>
              BR ROOM REGISTERED IN POSTGRES
            </div>
          ) : (
            <div className="rank-badge immortal" style={{ fontSize: "12px" }}>
              RADAR LOBBY (OFFLINE MODE)
            </div>
          )}
        </div>
      </div>

      {/* Main Grid: Map, Kill Feed, Standings */}
      <div style={{ display: "grid", gridTemplateColumns: "500px 300px 1fr", gap: "32px" }}>
        
        {/* Left Column: 2D Canvas Map */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="glass-card" style={{ padding: "10px", width: "500px", height: "500px" }}>
            <canvas 
              ref={canvasRef} 
              width="480" 
              height="480" 
              style={{ borderRadius: "4px", display: "block" }} 
            />
          </div>

          {/* Simulation Controls */}
          <div className="glass-card" style={{ padding: "16px 24px", display: "flex", gap: "12px", justifyContent: "center" }}>
            {!isPlaying ? (
              <button onClick={startSimulation} className="cyber-btn" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Play size={16} />
                Start Match
              </button>
            ) : (
              <button onClick={stopSimulation} className="cyber-btn pink" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Square size={16} />
                Stop Match
              </button>
            )}
            
            <button onClick={resetSimulation} className="cyber-btn" style={{ display: "flex", alignItems: "center", gap: "8px", borderColor: "var(--neon-purple)", color: "var(--neon-purple)" }}>
              <RotateCcw size={16} />
              Reset Lobbies
            </button>

            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", fontSize: "14px", fontFamily: "var(--font-mono)", color: "var(--neon-blue)" }}>
              TIMER: {gameTime}S
            </div>
          </div>
        </div>

        {/* Center Column: Kill Feed */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h3 style={{ fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Skull size={16} className="text-neon-pink" />
            Live Kill Feed
          </h3>

          <div style={{ 
            display: "flex", 
            flexDirection: "column", 
            gap: "10px", 
            flex: 1, 
            overflowY: "auto", 
            maxHeight: "480px",
            fontFamily: "var(--font-mono)",
            fontSize: "12px"
          }}>
            {killFeed.length > 0 ? (
              killFeed.map((feed) => (
                <div 
                  key={feed.id} 
                  style={{
                    padding: "8px 12px",
                    background: "rgba(255,255,255,0.02)",
                    borderLeft: "2px solid var(--neon-pink)",
                    borderRadius: "2px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--neon-blue)" }}>{feed.killer}</span>
                    <span style={{ color: "var(--text-muted)" }}>{feed.timestamp}s</span>
                  </div>
                  <div style={{ color: "#fff", display: "flex", alignItems: "center", gap: "6px" }}>
                    <span>🔫 {feed.weapon}</span>
                    <span style={{ color: "var(--text-muted)" }}>killed</span>
                    <span style={{ color: "var(--neon-pink)" }}>{feed.victim}</span>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", color: "var(--text-muted)", textAlign: "center" }}>
                Waiting for drop...
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Scoreboard standings */}
        <div className="glass-card">
          <h3 style={{ fontSize: "15px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Zap size={16} className="text-neon-yellow" />
            Standings scoreboards
          </h3>

          <table className="cyber-table">
            <thead>
              <tr>
                <th>Squad</th>
                <th>Status</th>
                <th>Kills</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {scoreboardStandings.map((sq) => (
                <tr key={sq.id}>
                  <td style={{ fontWeight: "bold", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: sq.color }} />
                    {sq.name}
                  </td>
                  <td>
                    {sq.status === "alive" ? (
                      <span className="rank-badge diamond" style={{ fontSize: "10px", padding: "2px 6px" }}>ALIVE</span>
                    ) : (
                      <span style={{ color: "var(--text-muted)", fontSize: "11px" }}>ELIMINATED</span>
                    )}
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{sq.kills}</td>
                  <td style={{ fontFamily: "var(--font-mono)", fontWeight: "bold", color: sq.status === "alive" ? "var(--neon-blue)" : "inherit" }}>
                    {sq.points || (sq.kills * 1 + (sq.status === "alive" ? 0 : Math.floor(sq.survival_duration / 60 * 0.1)))} pts
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
}

export default BattleRoyale;

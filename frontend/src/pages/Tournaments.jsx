import React, { useEffect, useState } from "react";
import { Trophy, ShieldAlert, Award, Grid, Plus, Users, Zap, Check } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

// Reusable 3D Tilt Card Wrapper Component
function TiltCard({ children, className = "glass-card", onClick, style = {} }) {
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
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        ...style,
        transform,
        boxShadow,
        transition: "transform 0.1s ease-out, box-shadow 0.1s ease-out",
        perspective: "800px",
        transformStyle: "preserve-3d",
        cursor: onClick ? "pointer" : "default"
      }}
    >
      <div style={{ transform: "translateZ(15px)" }}>
        {children}
      </div>
    </div>
  );
}

// Visual Interactive Tournament Bracket Component
function VisualBracket({ matches }) {
  // Group matches by round
  const rounds = {};
  matches.forEach(m => {
    const r = m.round || "Quarter Final";
    if (!rounds[r]) rounds[r] = [];
    rounds[r].push(m);
  });

  const roundNamesOrder = ["Quarter Final", "Semi Final", "Final"];
  const sortedRoundKeys = Object.keys(rounds).sort((a, b) => {
    const idxA = roundNamesOrder.findIndex(name => a.toLowerCase().includes(name.toLowerCase()));
    const idxB = roundNamesOrder.findIndex(name => b.toLowerCase().includes(name.toLowerCase()));
    return idxA - idxB;
  });

  if (matches.length === 0) {
    return (
      <div style={{ color: "var(--text-muted)", fontSize: "13px", padding: "20px 0" }}>
        No brackets generated yet. Request squad registrations to initiate.
      </div>
    );
  }

  return (
    <div style={{ position: "relative", display: "flex", gap: "60px", overflowX: "auto", padding: "20px 10px" }}>
      {sortedRoundKeys.map((roundName, roundIdx) => (
        <div key={roundName} style={{ display: "flex", flexDirection: "column", justifyContent: "space-around", minWidth: "220px", gap: "32px", position: "relative" }}>
          {/* Header */}
          <div style={{
            fontSize: "11px",
            color: "var(--neon-blue)",
            textTransform: "uppercase",
            letterSpacing: "1.5px",
            borderBottom: "1px solid rgba(0, 243, 255, 0.2)",
            paddingBottom: "6px",
            textAlign: "center",
            fontWeight: "bold",
            fontFamily: "var(--font-display)",
            textShadow: "0 0 6px rgba(0, 243, 255, 0.3)"
          }}>
            {roundName}
          </div>

          {rounds[roundName].map((m, matchIdx) => {
            const isCompleted = m.status === "completed";
            const hasWinner = m.winner_team_id !== null;

            return (
              <div
                key={m.match_id || m.id}
                className="scanline-overlay"
                style={{
                  padding: "16px",
                  background: isCompleted ? "rgba(0, 0, 0, 0.5)" : "rgba(255, 0, 91, 0.03)",
                  border: isCompleted ? "1px solid var(--neon-blue)" : "1px solid rgba(255, 0, 91, 0.25)",
                  borderRadius: "6px",
                  position: "relative",
                  boxShadow: isCompleted ? "0 0 12px rgba(0, 243, 255, 0.2)" : "none",
                  transition: "all 0.3s ease"
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{
                      fontWeight: "bold",
                      fontSize: "14px",
                      color: (m.winner_team_id === "tm1" || m.winner_team_id === m.team1_id) ? "var(--neon-green)" : "#fff",
                      textShadow: (m.winner_team_id === "tm1" || m.winner_team_id === m.team1_id) ? "0 0 6px var(--neon-green)" : "none"
                    }}>
                      {m.team1 || "TBD"}
                    </span>
                    {(m.winner_team_id === "tm1" || m.winner_team_id === m.team1_id) && <span style={{ color: "var(--neon-green)", fontSize: "10px", fontWeight: "bold" }}>WIN</span>}
                  </div>
                  
                  <div style={{ borderBottom: "1px dashed rgba(255,255,255,0.06)" }} />

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{
                      fontWeight: "bold",
                      fontSize: "14px",
                      color: (m.winner_team_id === "tm2" || m.winner_team_id === m.team2_id) ? "var(--neon-green)" : "#fff",
                      textShadow: (m.winner_team_id === "tm2" || m.winner_team_id === m.team2_id) ? "0 0 6px var(--neon-green)" : "none"
                    }}>
                      {m.team2 || "TBD"}
                    </span>
                    {(m.winner_team_id === "tm2" || m.winner_team_id === m.team2_id) && <span style={{ color: "var(--neon-green)", fontSize: "10px", fontWeight: "bold" }}>WIN</span>}
                  </div>
                </div>

                {/* Round connections using CSS lines on sides */}
                {roundIdx < sortedRoundKeys.length - 1 && (
                  <div style={{
                    position: "absolute",
                    right: "-60px",
                    top: "50%",
                    width: "60px",
                    height: "2px",
                    background: isCompleted ? "linear-gradient(90deg, var(--neon-blue), var(--neon-purple))" : "rgba(255,255,255,0.05)",
                    boxShadow: isCompleted ? "0 0 8px var(--neon-blue)" : "none",
                    zIndex: -1
                  }} />
                )}

                <div style={{ position: "absolute", bottom: "3px", right: "6px", fontSize: "8px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                  MID: {(m.match_id || m.id).substring(0, 5)}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Tournaments() {
  const user = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null;
  const isAdmin = user?.role === "admin";
  const [tournaments, setTournaments] = useState([]);
  const [activeTournament, setActiveTournament] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Admin states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTournamentName, setNewTournamentName] = useState("");
  const [newTournamentGame, setNewTournamentGame] = useState("Valorant");
  const [newTournamentPrize, setNewTournamentPrize] = useState(5000);
  const [newTournamentMaxTeams, setNewTournamentMaxTeams] = useState(8);
  const [newTournamentStreamUrl, setNewTournamentStreamUrl] = useState("");
  const [newTournamentBanner, setNewTournamentBanner] = useState("");
  const [newTournamentRegStart, setNewTournamentRegStart] = useState("");
  const [newTournamentRegEnd, setNewTournamentRegEnd] = useState("");
  const [newTournamentMatchDate, setNewTournamentMatchDate] = useState("");
  const [newTournamentFormat, setNewTournamentFormat] = useState("squad");

  // Match result submission
  const [winnerTeamId, setWinnerTeamId] = useState("");
  const [selectedMatchId, setSelectedMatchId] = useState("");

  const GAME_BANNERS = {
    "Valorant": "https://images.unsplash.com/photo-1623934199716-dc28818a6ec7?q=80&w=2000&auto=format&fit=crop",
    "CS:GO": "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2000&auto=format&fit=crop",
    "Apex Legends": "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?q=80&w=2000&auto=format&fit=crop",
    "Cyber Tactics": "https://images.unsplash.com/photo-1552820728-8b83bb6b773f?q=80&w=2000&auto=format&fit=crop"
  };

  useEffect(() => {
    if (GAME_BANNERS[newTournamentGame]) {
      setNewTournamentBanner(GAME_BANNERS[newTournamentGame]);
    } else {
      setNewTournamentBanner("https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2000&auto=format&fit=crop");
    }
  }, [newTournamentGame]);

  // Squad Management
  const [mySquad, setMySquad] = useState(null);
  const [squadNameInput, setSquadNameInput] = useState("");
  const [squadMembers, setSquadMembers] = useState([]);
  const [showMembers, setShowMembers] = useState(false);

  const [availableSquads, setAvailableSquads] = useState([]);
  
  // Creation Mode states
  const [creationMode, setCreationMode] = useState("battleground"); // "battleground" or "instant"
  const [selectedInstantSquads, setSelectedInstantSquads] = useState([]);
  
  useEffect(() => {
    // When max teams changes, resize the array while preserving existing selections
    setSelectedInstantSquads(prev => {
      const newArr = new Array(newTournamentMaxTeams).fill("");
      for(let i=0; i<Math.min(prev.length, newTournamentMaxTeams); i++) {
        newArr[i] = prev[i];
      }
      return newArr;
    });
  }, [newTournamentMaxTeams]);

  // AI Suggestions
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const fetchAllTeamsForDropdown = async () => {
    try {
      const res = await fetch(`${API_BASE}/teams/`);
      if (res.ok) {
        const data = await res.json();
        setAvailableSquads(data);
      }
    } catch (err) {
      console.error("Error fetching squads for dropdown", err);
    }
  };

  useEffect(() => {
    getTournaments();
    fetchAISuggestions();
    fetchMySquad();
    fetchAllTeamsForDropdown();
  }, []);

  useEffect(() => {
    if (activeTournament) {
      getParticipants(activeTournament.id);
      getMatches(activeTournament.id);
    } else {
      setParticipants([]);
      setMatches([]);
    }
  }, [activeTournament]);

  const getTournaments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/tournaments/`);
      const data = await res.json();
      setTournaments(data);
      if (data.length > 0 && !activeTournament) {
        setActiveTournament(data[0]);
      }
    } catch (err) {
      console.error(err);
      const fallbacks = [
        { id: "t1111", name: "Cyberpunk Showdown 2026", game: "CS2", prize_pool: 25000, max_teams: 8, status: "active" },
        { id: "t2222", name: "Immortal Arena Challenge", game: "Valorant", prize_pool: 15000, max_teams: 8, status: "scheduled" }
      ];
      setTournaments(fallbacks);
      setActiveTournament(fallbacks[0]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAISuggestions = async () => {
    setLoadingSuggestions(true);
    try {
      const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf";
      const res = await fetch(`${API_BASE}/ai/tournament-suggestions/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setAiSuggestions(data);
      }
    } catch (err) {
      console.error("AI engine offline for tournament suggestions.");
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const fetchMySquad = async () => {
    try {
      const res = await fetch(`${API_BASE}/teams/my-team`, {
        headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` }
      });
      const data = await res.json();
      if (data.team_id) {
        setMySquad(data);
      } else {
        setMySquad(null);
      }
    } catch (err) {
      console.error("Error fetching squad:", err);
    }
  };

  const handleCreateSquad = async (e) => {
    e.preventDefault();
    if (!squadNameInput.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/teams/create`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("token")}` 
        },
        body: JSON.stringify({ team_name: squadNameInput, logo_url: "" })
      });
      if (res.ok) {
        alert("Squad Formed Successfully!");
        setSquadNameInput("");
        fetchMySquad();
      } else {
        const err = await res.json();
        alert(`Failed to form squad: ${err.detail}`);
      }
    } catch (err) {
      alert("Simulated: Squad Formed!");
      setMySquad({ team_name: squadNameInput, role: "captain" });
    }
  };

  const fetchSquadMembers = async (teamId) => {
    try {
      const res = await fetch(`${API_BASE}/teams/${teamId}/members`);
      if (res.ok) {
        const data = await res.json();
        setSquadMembers(data);
      }
    } catch (err) {
      console.error(err);
      // Fallback
      setSquadMembers([
        { username: "CRIMSON_KNIGHT", role: "captain" },
        { username: "NEON_VIPER", role: "member" }
      ]);
    }
  };

  const toggleSquadMembers = () => {
    if (!showMembers && mySquad) {
      fetchSquadMembers(mySquad.team_id);
    }
    setShowMembers(!showMembers);
  };

  const getParticipants = async (tId) => {
    try {
      const res = await fetch(`${API_BASE}/tournaments/${tId}/participants`);
      if (res.ok) {
        const data = await res.json();
        setParticipants(data);
      }
    } catch (err) {
      setParticipants([
        { team_id: "tm1", team_name: "ALPHA_SQUAD" },
        { team_id: "tm2", team_name: "VOID_SQUAD" },
        { team_id: "tm3", team_name: "GAMMA_SQUAD" },
        { team_id: "tm4", team_name: "DELTA_SQUAD" }
      ]);
    }
  };

  const getMatches = async (tId) => {
    try {
      const res = await fetch(`${API_BASE}/matches/tournament/${tId}`);
      if (res.ok) {
        const data = await res.json();
        setMatches(data);
      }
    } catch (err) {
      setMatches([
        { match_id: "m1", team1: "ALPHA_SQUAD", team2: "VOID_SQUAD", round: "Quarter Final", status: "completed", winner_team_id: "tm1" },
        { match_id: "m2", team1: "GAMMA_SQUAD", team2: "DELTA_SQUAD", round: "Quarter Final", status: "scheduled", winner_team_id: null }
      ]);
    }
  };

  const handleCreateTournament = async (e) => {
    e.preventDefault();
    if (!newTournamentName) return alert("Please enter a name first.");

    try {
      const res = await fetch(`${API_BASE}/tournaments/create`, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${localStorage.getItem("token")}`
          },
          body: JSON.stringify({
            name: newTournamentName,
            game: newTournamentGame,
            prize_pool: parseFloat(newTournamentPrize),
            max_teams: parseInt(newTournamentMaxTeams),
            stream_url: newTournamentStreamUrl || null,
            banner_url: newTournamentBanner || null,
            format: newTournamentFormat,
            // If instant match, we don't care about dates.
            registration_start_date: creationMode === "battleground" ? (newTournamentRegStart || null) : null,
            registration_end_date: creationMode === "battleground" ? (newTournamentRegEnd || null) : null,
            match_date: creationMode === "battleground" ? (newTournamentMatchDate || null) : null
          })
        });
      if (!res.ok) {
        const err = await res.json();
        return alert(`Failed: ${err.detail}`);
      }
      
      const tData = await res.json();
      
      // If Instant Match mode, manually register the dynamically selected squads
      if (creationMode === "instant") {
        const validSquads = selectedInstantSquads.filter(id => id.trim() !== "");
        for (const squadId of validSquads) {
          try {
            await fetch(`${API_BASE}/tournaments/admin-register`, {
              method: "POST",
              headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("token")}`
              },
              body: JSON.stringify({
                tournament_id: tData.id,
                team_id: squadId
              })
            });
          } catch (e) {
            console.error("Failed to register squad in instant match", e);
          }
        }
        
        // Instant match -> Generate brackets immediately, no AI bots padded.
        await fetch(`${API_BASE}/matches/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tournament_id: tData.id })
        });
        
        alert("🚀 Instant Match Bracket Generated Successfully!");
      } else {
        alert("Tournament created successfully! Waiting for players to register.");
      }

      setNewTournamentName("");
      setNewTournamentStreamUrl("");
      setNewTournamentRegStart("");
      setNewTournamentRegEnd("");
      setNewTournamentMatchDate("");
      setNewTournamentFormat("squad");
      setSelectedInstantSquads(new Array(newTournamentMaxTeams).fill(""));
      setShowCreateForm(false);
      getTournaments();
      
    } catch (err) {
      alert("Simulated: Tournament operation executed.");
      setShowCreateForm(false);
    }
  };

  const handleGenerateMatches = async () => {
    if (!activeTournament) return;
    try {
      const res = await fetch(`${API_BASE}/matches/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournament_id: activeTournament.id })
      });
      if (res.ok) {
        alert("Automated bracket generated for registered squads!");
        getMatches(activeTournament.id);
      } else {
        const err = await res.json();
        alert(`Generation error: ${err.detail}`);
      }
    } catch (err) {
      alert("Simulated: Auto-scheduled brackets generated successfully!");
      setMatches([
        { match_id: "m1", team1: "ALPHA_SQUAD", team2: "VOID_SQUAD", round: "Quarter Final", status: "scheduled", winner_team_id: null },
        { match_id: "m2", team1: "GAMMA_SQUAD", team2: "DELTA_SQUAD", round: "Quarter Final", status: "scheduled", winner_team_id: null }
      ]);
    }
  };

  const handleSimulateAI = async () => {
    if (!activeTournament) return;
    try {
      const res = await fetch(`${API_BASE}/tournaments/${activeTournament.id}/simulate`, {
        method: "POST"
      });
      if (res.ok) {
        const data = await res.json();
        // Force the local active tournament state to 'completed' so the banner pops up instantly!
        setActiveTournament(prev => ({ ...prev, status: "completed" }));
        getMatches(activeTournament.id);
        getTournaments();
      } else {
        const err = await res.json();
        alert(`Failed: ${err.detail}`);
      }
    } catch (err) {
      console.error(err);
      alert(`Simulation failed: ${err.message}`);
    }
  };

  const handleSubmitResult = async (e) => {
    e.preventDefault();
    if (!selectedMatchId || !winnerTeamId) return;

    try {
      const res = await fetch(`${API_BASE}/matches/result`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          match_id: selectedMatchId,
          winner_team_id: winnerTeamId
        })
      });
      if (res.ok) {
        const data = await res.json();
        alert(`Winner logged! ELO coefficients recalculated. Team 1: ${data.team1_delta} MMR, Team 2: ${data.team2_delta} MMR.`);
        getMatches(activeTournament.id);
        setSelectedMatchId("");
        setWinnerTeamId("");
      }
    } catch (err) {
      setMatches(prev => prev.map(m => m.match_id === selectedMatchId ? { ...m, status: "completed", winner_team_id: winnerTeamId } : m));
      setSelectedMatchId("");
      setWinnerTeamId("");
      alert("Simulated: Result logged. ELO rankings recalculated for team rosters.");
    }
  };

  const handleJoinTournament = async (e, tId) => {
    e.stopPropagation();
    if (!mySquad) {
      alert("Error: You must form a Squad in the Squad Command panel before joining an arena!");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/tournaments/register`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ tournament_id: tId })
      });
      if (res.ok) {
        alert("Successfully registered your squad for the tournament!");
        if (activeTournament && activeTournament.id === tId) {
          getParticipants(tId);
        }
      } else {
        const err = await res.json();
        if (err.detail === "SLOT_FULL") {
          alert("❌ Slot Full! Maximum number of teams have already registered for this tournament.");
        } else {
          alert(`Registration failed: ${err.detail}`);
        }
      }
    } catch (err) {
      alert("Simulated: Successfully registered your squad!");
    }
  };

  const handleDeleteTournament = async (e, tId) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this tournament?")) return;
    try {
      const res = await fetch(`${API_BASE}/tournaments/${tId}`, {
        method: "DELETE",
        headers: { 
          "Authorization": `Bearer ${localStorage.getItem("token")}`
        }
      });
      if (res.ok) {
        alert("Tournament deleted successfully!");
        if (activeTournament && activeTournament.id === tId) {
          setActiveTournament(null);
        }
        getTournaments();
      } else {
        const err = await res.json();
        alert(`Failed to delete: ${err.detail}`);
      }
    } catch (err) {
      setTournaments(prev => prev.filter(t => t.id !== tId));
      if (activeTournament && activeTournament.id === tId) {
        setActiveTournament(null);
      }
      alert("Simulated: Tournament deleted.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="text-neon-pink cyber-glitch-text" data-text="CHAMPIONSHIPS & BRACKETS" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <Trophy className="text-neon-pink" style={{ width: "24px", height: "24px" }} />
            Championships & Brackets
          </h1>
          <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 18: Visual bracket trees, glowing connect paths, and ELO outcome reporting.</p>
        </div>

        {isAdmin && (
          <button onClick={() => setShowCreateForm(!showCreateForm)} className="cyber-btn" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Plus size={16} />
            Launch Tournament
          </button>
        )}
      </div>

      {/* Create Form Form */}
      {showCreateForm && (
        <TiltCard className="glass-card" style={{ border: "1px solid var(--neon-blue)" }}>
          <h3 style={{ fontSize: "16px", marginBottom: "16px", color: "var(--neon-blue)" }}>Initialize New Bracket Arena</h3>
          
          <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
            <button 
              onClick={() => setCreationMode("battleground")} 
              className="cyber-btn" 
              style={{ flex: 1, padding: "8px", background: creationMode === "battleground" ? "rgba(0, 243, 255, 0.2)" : "transparent", border: `1px solid ${creationMode === "battleground" ? "var(--neon-blue)" : "rgba(255,255,255,0.2)"}` }}
            >
              📅 Battleground (Scheduled)
            </button>
            <button 
              onClick={() => setCreationMode("instant")} 
              className="cyber-btn" 
              style={{ flex: 1, padding: "8px", background: creationMode === "instant" ? "rgba(255, 0, 91, 0.2)" : "transparent", border: `1px solid ${creationMode === "instant" ? "var(--neon-pink)" : "rgba(255,255,255,0.2)"}` }}
            >
              🚀 Instant Match
            </button>
          </div>

          <form onSubmit={handleCreateTournament} style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Name</label>
              <input type="text" value={newTournamentName} onChange={(e) => setNewTournamentName(e.target.value)} placeholder="e.g. Pro Open V1" style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Format</label>
              <select value={newTournamentFormat} onChange={(e) => setNewTournamentFormat(e.target.value)} style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}>
                <option value="squad">Squad</option>
                <option value="solo">Solo</option>
              </select>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Game</label>
              <input type="text" value={newTournamentGame} onChange={(e) => {
                setNewTournamentGame(e.target.value);
                const mappedBanner = GAME_BANNERS[e.target.value];
                if (mappedBanner) setNewTournamentBanner(mappedBanner);
                else setNewTournamentBanner("https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2000&auto=format&fit=crop");
              }} style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Prize Pool (INR)</label>
              <input type="number" value={newTournamentPrize} onChange={(e) => setNewTournamentPrize(e.target.value)} style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>{newTournamentFormat === "solo" ? "Max Players" : "Max Teams"}</label>
              <input type="number" value={newTournamentMaxTeams} onChange={(e) => setNewTournamentMaxTeams(parseInt(e.target.value) || 2)} min="2" max="64" style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }} />
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>YouTube Stream URL</label>
              <input type="text" value={newTournamentStreamUrl} onChange={(e) => setNewTournamentStreamUrl(e.target.value)} placeholder="https://youtube..." style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", gridColumn: "span 2" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Banner Image URL</label>
              <input type="text" value={newTournamentBanner} onChange={(e) => setNewTournamentBanner(e.target.value)} placeholder="https://example.com/image.jpg" style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }} />
            </div>

            {creationMode === "battleground" && (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Reg Start Date</label>
                  <input type="date" value={newTournamentRegStart} onChange={(e) => setNewTournamentRegStart(e.target.value)} style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Reg End Date</label>
                  <input type="date" value={newTournamentRegEnd} onChange={(e) => setNewTournamentRegEnd(e.target.value)} style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Match Date</label>
                  <input type="date" value={newTournamentMatchDate} onChange={(e) => setNewTournamentMatchDate(e.target.value)} style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }} />
                </div>
              </>
            )}

            {creationMode === "instant" && newTournamentFormat === "squad" && (
              <div style={{ gridColumn: "span 4", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginTop: "10px", padding: "16px", background: "rgba(255, 0, 91, 0.05)", border: "1px solid rgba(255, 0, 91, 0.2)", borderRadius: "8px" }}>
                <div style={{ gridColumn: "span 4", fontSize: "13px", color: "var(--neon-pink)", fontWeight: "bold" }}>Select Participating Squads</div>
                {selectedInstantSquads.map((selectedId, idx) => (
                  <div key={idx} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Squad {idx + 1}</label>
                    <select 
                      value={selectedId} 
                      onChange={(e) => {
                        const newArr = [...selectedInstantSquads];
                        newArr[idx] = e.target.value;
                        setSelectedInstantSquads(newArr);
                      }} 
                      style={{ background: "#0c0c16", border: "1px solid rgba(255, 0, 91, 0.3)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                    >
                      <option value="">-- Select Squad --</option>
                      {availableSquads.map(sq => (
                        <option key={sq.id} value={sq.id}>{sq.team_name}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", gap: "10px", gridColumn: "span 4", marginTop: "16px" }}>
              <button type="submit" className="cyber-btn" style={{ padding: "12px", flex: 1, background: creationMode === "instant" ? "var(--neon-pink)" : "var(--neon-blue)", color: "#fff", fontWeight: "bold", fontSize: "16px" }}>
                {creationMode === "instant" ? "🚀 DEPLOY INSTANT BRACKET" : "LAUNCH SCHEDULED BATTLEGROUND"}
              </button>
            </div>
          </form>
        </TiltCard>
      )}

      {/* Main View Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "32px" }}>
        
        {/* Left column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Tournament Directory Cards */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Grid size={18} className="text-neon-blue" />
              Tournament Directory
            </h3>

            {/* AI Recommended Block */}
            {aiSuggestions && aiSuggestions.suggestions.length > 0 && (
              <div style={{ marginBottom: "24px", padding: "16px", background: "linear-gradient(135deg, rgba(255, 0, 91, 0.1), rgba(0, 243, 255, 0.05))", border: "1px solid rgba(255, 0, 91, 0.3)", borderRadius: "8px", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 0, left: 0, width: "3px", height: "100%", background: "var(--neon-pink)", boxShadow: "0 0 10px var(--neon-pink)" }}></div>
                <h4 style={{ fontSize: "13px", color: "var(--neon-pink)", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px", fontWeight: "bold" }}>
                  <Zap size={14} /> AI Recommended For You
                </h4>
                <p style={{ fontSize: "11px", color: "#ddd", marginBottom: "12px", fontStyle: "italic", lineHeight: "1.4" }}>
                  "{aiSuggestions.reasoning}"
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {aiSuggestions.suggestions.map((t) => (
                    <TiltCard
                      key={`ai-sug-${t.id}`}
                      onClick={() => {
                        const found = tournaments.find(tx => tx.id === t.id);
                        if (found) setActiveTournament(found);
                      }}
                      style={{ padding: "12px", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "4px" }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ fontWeight: "bold", fontSize: "14px", color: "#fff" }}>{t.name}</div>
                        <span className="rank-badge diamond" style={{ fontSize: "10px" }}>₹{t.prize_pool}</span>
                      </div>
                    </TiltCard>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {tournaments.map((t) => (
                <TiltCard
                  key={t.id}
                  onClick={() => setActiveTournament(t)}
                  className="glass-card"
                  style={{
                    padding: 0,
                    background: activeTournament?.id === t.id ? "rgba(0, 243, 255, 0.08)" : "rgba(0,0,0,0.25)",
                    border: `1px solid ${activeTournament?.id === t.id ? "var(--neon-blue)" : "rgba(255,255,255,0.06)"}`,
                    position: "relative",
                    overflow: "hidden"
                  }}
                >
                  <div style={{ display: "flex", width: "100%", height: "100%" }}>
                    {t.banner_url && (
                      <div style={{
                        width: "160px",
                        flexShrink: 0,
                        backgroundImage: `url(${t.banner_url})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        borderRight: "1px solid rgba(0, 243, 255, 0.2)",
                        minHeight: "80px"
                      }} />
                    )}
                    <div style={{ padding: "16px", flexGrow: 1, display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative", zIndex: 1 }}>
                      <div>
                        <div style={{ fontWeight: "bold", fontSize: "16px", color: "#fff" }}>{t.name}</div>
                        <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>Game: {t.game} // Max {t.format === 'solo' ? 'Players' : 'Teams'}: {t.max_teams}</div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                        <span className="rank-badge diamond" style={{ fontSize: "10px" }}>₹{t.prize_pool}</span>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{t.status.toUpperCase()}</span>
                          {t.status !== "completed" && (
                            <button 
                              onClick={(e) => handleJoinTournament(e, t.id)}
                              className="cyber-btn pink" 
                              style={{ padding: "4px 8px", fontSize: "10px", minWidth: "auto" }}
                            >
                              Join Arena
                            </button>
                          )}
                          {isAdmin && (
                            <button 
                              onClick={(e) => handleDeleteTournament(e, t.id)}
                              className="cyber-btn" 
                              style={{ padding: "4px 8px", fontSize: "10px", minWidth: "auto", border: "1px solid rgba(255, 0, 91, 0.5)", color: "var(--neon-pink)" }}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </TiltCard>
              ))}
            </div>
          </div>

          {/* Active Tournament Banner Header */}
          {activeTournament && activeTournament.banner_url && (
            <div style={{
              width: "100%",
              height: "180px",
              borderRadius: "8px",
              backgroundImage: `linear-gradient(to right, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.3) 100%), url(${activeTournament.banner_url})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              padding: "24px",
              border: "1px solid var(--neon-blue)",
              boxShadow: "0 0 20px rgba(0, 243, 255, 0.15)"
            }}>
              <h2 style={{ margin: 0, fontSize: "24px", color: "#fff", textShadow: "0 0 10px rgba(255,255,255,0.5)" }}>{activeTournament.name}</h2>
              <div style={{ display: "flex", gap: "16px", marginTop: "8px", color: "var(--neon-blue)", fontSize: "13px", fontWeight: "bold", textShadow: "0 0 5px rgba(0, 243, 255, 0.5)" }}>
                <span>🎮 {activeTournament.game}</span>
                <span>💰 ₹{activeTournament.prize_pool}</span>
                <span>👥 Max {activeTournament.max_teams} {activeTournament.format === 'solo' ? 'Players' : 'Teams'}</span>
              </div>
              <div style={{ display: "flex", gap: "16px", marginTop: "8px", color: "#fff", fontSize: "12px", textShadow: "none" }}>
                <span>Registration Start: {activeTournament.registration_start_date || "N/A"}</span>
                <span>Registration End: {activeTournament.registration_end_date || "N/A"}</span>
                <span>Match Day: {activeTournament.match_date || "N/A"}</span>
              </div>
            </div>
          )}

          {/* Visual Brackets */}
          {activeTournament && (
            <div className="glass-card pink">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h3 style={{ fontSize: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Zap size={16} className="text-neon-pink" />
                  Active Bracket Matchups ({matches.length})
                </h3>
                
                {isAdmin && (
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button onClick={handleGenerateMatches} className="cyber-btn pink" style={{ padding: "4px 10px", fontSize: "11px" }}>
                      Auto-generate Bracket
                    </button>
                    <button onClick={handleSimulateAI} className="cyber-btn" style={{ padding: "4px 10px", fontSize: "11px", background: "rgba(0, 243, 255, 0.1)", border: "1px solid var(--neon-blue)", color: "var(--neon-blue)" }}>
                      🤖 Simulate (AI)
                    </button>
                  </div>
                )}
              </div>

              {/* Render visual SVG/CSS tree bracket instead of a vertical list */}
              {/* Render visual SVG/CSS tree bracket instead of a vertical list */}
              {activeTournament.status === "completed" && matches.length > 0 && (
                <div className="champion-banner">
                  <h2 className="champion-title">🏆 TOURNAMENT CHAMPION 🏆</h2>
                  <h3 className="champion-team">
                    {(() => {
                      const finalMatch = matches.find(m => m.round.includes("Final") && m.status === "completed" && m.winner_team_id);
                      if (!finalMatch) return "TBD";
                      return (finalMatch.winner_team_id === finalMatch.team1_id || finalMatch.winner_team_id === "tm1") 
                        ? finalMatch.team1 
                        : finalMatch.team2;
                    })()}
                  </h3>
                </div>
              )}
              <VisualBracket matches={matches} />
            </div>
          )}

        </div>

        {/* Right column */}
        {activeTournament && (
          <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
            
            {/* Squad Command Panel (NEW) */}
            <div className="glass-card" style={{ borderColor: "var(--neon-blue)", boxShadow: "0 0 10px rgba(59, 130, 246, 0.1)" }}>
              <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Zap size={18} className="text-neon-blue text-flicker" />
                Squad Command
              </h3>
              {mySquad ? (
                <div style={{ padding: "12px", background: "rgba(59, 130, 246, 0.05)", borderLeft: "3px solid var(--neon-blue)", borderRadius: "4px" }}>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase" }}>Active Roster</div>
                  <div 
                    onClick={toggleSquadMembers}
                    style={{ fontSize: "18px", fontWeight: "bold", color: "#fff", textShadow: "0 0 8px var(--neon-blue)", cursor: "pointer", display: "inline-block" }}
                  >
                    {mySquad.team_name}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--neon-blue)", marginTop: "4px" }}>Role: {mySquad.role.toUpperCase()}</div>
                  
                  {showMembers && (
                    <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid rgba(59, 130, 246, 0.2)" }}>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "8px" }}>MEMBERS</div>
                      {squadMembers.length > 0 ? (
                        squadMembers.map((member, idx) => (
                          <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "4px 0" }}>
                            <span style={{ color: "#fff" }}>{member.username}</span>
                            <span style={{ color: member.role === "captain" ? "var(--neon-pink)" : "var(--neon-blue)", fontSize: "11px", fontWeight: "bold" }}>{member.role.toUpperCase()}</span>
                          </div>
                        ))
                      ) : (
                        <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Loading members...</div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleCreateSquad} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>You need an official 5-man squad to enter competitive arenas.</p>
                  <input
                    type="text"
                    placeholder="Enter Squad Name..."
                    value={squadNameInput}
                    onChange={(e) => setSquadNameInput(e.target.value)}
                    style={{ background: "#0c0c16", border: "1px solid rgba(59, 130, 246, 0.3)", borderRadius: "4px", padding: "10px", color: "#fff", outline: "none" }}
                    required
                  />
                  <button type="submit" className="cyber-btn" style={{ background: "rgba(59, 130, 246, 0.1)", border: "1px solid var(--neon-blue)" }}>
                    Form Squad
                  </button>
                </form>
              )}
            </div>
            {/* Squad roster list */}
            <div className="glass-card">
              <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Users size={18} className="text-neon-blue" />
                Registered Squad Roster ({participants.length})
              </h3>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {participants.length > 0 ? (
                  participants.map((p) => (
                    <div key={p.team_id} style={{ padding: "10px 14px", background: "rgba(255,255,255,0.02)", borderLeft: "2px solid var(--neon-blue)", borderRadius: "2px", display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ fontWeight: "bold" }}>{p.team_name}</div>
                      {p.players && p.players.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", fontSize: "12px", color: "var(--text-muted)" }}>
                          {p.players.map(player => (
                            <span key={player.user_id} style={{ background: "rgba(255,255,255,0.05)", padding: "2px 6px", borderRadius: "4px" }}>
                              {player.username} {player.role === "leader" ? "👑" : ""}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>No squads registered. Click registry to apply.</span>
                )}
              </div>
            </div>

            {/* Reporting Form */}
            {isAdmin && (
            <div className="glass-card pink">
              <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
                <ShieldAlert size={18} className="text-neon-pink" />
                Report Match Outcome
              </h3>

              <form onSubmit={handleSubmitResult} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Select Match ID</label>
                  <select
                    value={selectedMatchId}
                    onChange={(e) => setSelectedMatchId(e.target.value)}
                    style={{ background: "#0c0c16", border: "1px solid rgba(255,0,91,0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                  >
                    <option value="">Choose Matchup...</option>
                    {matches.map(m => (
                      <option key={m.match_id || m.id} value={m.match_id || m.id}>{m.team1} vs {m.team2} ({m.round})</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Winner Squad</label>
                  <select
                    value={winnerTeamId}
                    onChange={(e) => setWinnerTeamId(e.target.value)}
                    style={{ background: "#0c0c16", border: "1px solid rgba(255,0,91,0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                  >
                    <option value="">Select winner team...</option>
                    {selectedMatchId && (
                      <>
                        <option value="tm1">{matches.find(m => (m.match_id || m.id) === selectedMatchId)?.team1}</option>
                        <option value="tm2">{matches.find(m => (m.match_id || m.id) === selectedMatchId)?.team2}</option>
                      </>
                    )}
                  </select>
                </div>

                <button type="submit" className="cyber-btn pink" style={{ width: "100%", marginTop: "8px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                  <Check size={14} />
                  Submit Log Verification
                </button>
              </form>
            </div>
            )}

          </div>
        )}

      </div>

    </div>
  );
}

export default Tournaments;
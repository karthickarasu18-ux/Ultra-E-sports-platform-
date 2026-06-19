import React, { useState, useEffect } from "react";
import { Users, Zap, ShieldAlert, ChevronDown, ChevronUp } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

function SquadCard({ squad }) {
  const [members, setMembers] = useState([]);
  const [showMembers, setShowMembers] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/teams/${squad.id}/members`);
      if (res.ok) {
        const data = await res.json();
        setMembers(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleMembers = () => {
    if (!showMembers && members.length === 0) {
      fetchMembers();
    }
    setShowMembers(!showMembers);
  };

  return (
    <div className="glass-card" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "12px", borderTop: "2px solid var(--neon-blue)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "18px", color: "#fff", textShadow: "0 0 10px var(--neon-blue)" }}>{squad.team_name}</h3>
          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>ID: {squad.id.substring(0, 8)}</span>
        </div>
        <div style={{ background: "rgba(59, 130, 246, 0.1)", padding: "8px", borderRadius: "50%" }}>
          <Users size={20} className="text-neon-blue" />
        </div>
      </div>

      <button 
        onClick={toggleMembers}
        className="cyber-btn"
        style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px", padding: "8px 12px" }}
      >
        <span>View Roster</span>
        {showMembers ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {showMembers && (
        <div style={{ marginTop: "8px", background: "rgba(0,0,0,0.3)", borderRadius: "6px", padding: "12px" }}>
          {loading ? (
            <div style={{ fontSize: "12px", color: "var(--text-muted)", textAlign: "center" }}>Loading members...</div>
          ) : members.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {members.map((m, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "8px", borderBottom: idx < members.length - 1 ? "1px dashed rgba(255,255,255,0.05)" : "none" }}>
                  <span style={{ fontSize: "14px", color: "#e5e7eb", fontWeight: "500" }}>{m.username}</span>
                  <span style={{ 
                    fontSize: "10px", 
                    fontWeight: "bold", 
                    padding: "2px 6px", 
                    borderRadius: "4px",
                    background: m.role === "captain" ? "rgba(139, 92, 246, 0.15)" : "rgba(59, 130, 246, 0.1)",
                    color: m.role === "captain" ? "var(--neon-pink)" : "var(--neon-blue)"
                  }}>
                    {m.role.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: "12px", color: "var(--text-muted)", textAlign: "center" }}>No active members found.</div>
          )}
        </div>
      )}
    </div>
  );
}

function Squads() {
  const [squads, setSquads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSquads();
  }, []);

  const fetchSquads = async () => {
    try {
      const res = await fetch(`${API_BASE}/teams/`);
      if (res.ok) {
        const data = await res.json();
        setSquads(data);
      }
    } catch (err) {
      console.error("Error fetching squads:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ animation: "fadeIn 0.3s ease" }}>
      <div style={{ marginBottom: "32px", display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{ background: "rgba(59, 130, 246, 0.1)", padding: "12px", borderRadius: "12px", border: "1px solid rgba(59, 130, 246, 0.2)" }}>
          <ShieldAlert size={28} className="text-neon-blue text-flicker" />
        </div>
        <div>
          <h1 className="cyber-glitch-text text-neon-blue" data-text="SQUAD DIRECTORY" style={{ fontSize: "28px", margin: 0, textShadow: "0 0 15px rgba(59, 130, 246, 0.5)" }}>
            SQUAD DIRECTORY
          </h1>
          <p style={{ color: "var(--text-muted)", margin: "4px 0 0 0", fontSize: "14px" }}>
            View all official competitive squads registered in the cyber arena.
          </p>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", color: "var(--neon-blue)", padding: "40px" }}>Loading squads...</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "24px" }}>
          {squads.length > 0 ? (
            squads.map(squad => (
              <SquadCard key={squad.id} squad={squad} />
            ))
          ) : (
            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "40px", color: "var(--text-muted)", background: "rgba(255,255,255,0.02)", borderRadius: "8px", border: "1px dashed rgba(255,255,255,0.1)" }}>
              No squads are currently active in the database.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Squads;

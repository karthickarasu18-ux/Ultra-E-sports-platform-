import React, { useEffect, useState } from "react";
import { User, ShieldAlert, Award, FileText, CheckCircle, TrendingUp } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID

function Career() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [badges, setBadges] = useState([]);

  // Mock pro contracts
  const [contracts, setContracts] = useState([]);

  // Player performance graphs (KD ratio recent matches)
  const kdTimelineData = [
    { match: "M1", kd: 1.2 },
    { match: "M2", kd: 1.4 },
    { match: "M3", kd: 0.9 },
    { match: "M4", kd: 1.8 },
    { match: "M5", kd: 1.6 },
    { match: "M6", kd: 2.1 },
    { match: "M7", kd: 1.7 }
  ];

  useEffect(() => {
    fetchProfile();
    fetchBadges();
    fetchContracts();
  }, []);

  const fetchContracts = async () => {
    try {
      const res = await fetch(`${API_BASE}/contracts/player/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setContracts(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSignContract = async (contractId, action) => {
    try {
      const res = await fetch(`${API_BASE}/contracts/${contractId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: action })
      });
      if (res.ok) {
        alert(`Contract successfully ${action}!`);
        fetchContracts();
      }
    } catch (err) {
      alert("Network Error: Could not sign contract.");
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_BASE}/profile/${LOCAL_USER_ID}`);
      const data = await res.json();
      setProfile(data);
    } catch (err) {
      console.error(err);
      // Fallback mock
      setProfile({
        matches_played: 24,
        matches_won: 18,
        tournaments_played: 3,
        win_rate: 75.0,
        achievements: "First Blood Master, Survival Guru"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchBadges = async () => {
    try {
      const res = await fetch(`${API_BASE}/badges/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setBadges(data);
      }
    } catch (err) {
      console.error(err);
      setBadges([
        { name: "Verified Pro Player", description: "Completed official platform identification checks." },
        { name: "Clan Commander", description: "Led a guild containing 5+ active members." }
      ]);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div>
        <h1 className="text-neon-blue" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
          <User className="text-neon-blue" style={{ width: "24px", height: "24px" }} />
          Esports Career & Portfolio
        </h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 11: Professional profiles, scout contracts, verified badges, and performance telemetry.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "32px" }}>
        
        {/* Left Column: Career Statistics & KD timeline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Stats overview */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px" }}>Active Portfolio Stats</h3>
            {loading ? (
              <div>Loading pro records...</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "16px" }}>
                <div style={{ background: "rgba(255,255,255,0.02)", padding: "16px", borderRadius: "4px", textAlign: "center" }}>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Combat Matches</div>
                  <div className="text-neon-blue" style={{ fontSize: "24px", fontWeight: "bold", marginTop: "4px" }}>{profile.matches_played}</div>
                </div>
                <div style={{ background: "rgba(255,255,255,0.02)", padding: "16px", borderRadius: "4px", textAlign: "center" }}>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Victory Rounds</div>
                  <div className="text-neon-green" style={{ fontSize: "24px", fontWeight: "bold", marginTop: "4px" }}>{profile.matches_won}</div>
                </div>
                <div style={{ background: "rgba(255,255,255,0.02)", padding: "16px", borderRadius: "4px", textAlign: "center" }}>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Win Ratio</div>
                  <div className="text-neon-purple" style={{ fontSize: "24px", fontWeight: "bold", marginTop: "4px" }}>{profile.win_rate}%</div>
                </div>
                <div style={{ background: "rgba(255,255,255,0.02)", padding: "16px", borderRadius: "4px", textAlign: "center" }}>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Tournaments</div>
                  <div className="text-neon-yellow" style={{ fontSize: "24px", fontWeight: "bold", marginTop: "4px" }}>{profile.tournaments_played}</div>
                </div>
              </div>
            )}
          </div>

          {/* KD sparkline / bar graph */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <TrendingUp size={16} className="text-neon-blue" />
              Recent K/D Performance Metrics
            </h3>

            {/* Recharts Area Graph */}
            <div style={{ width: "100%", height: "200px", background: "rgba(0,0,0,0.2)", borderRadius: "4px", padding: "16px 16px 0 0" }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={kdTimelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorKd" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--neon-blue)" stopOpacity={0.6}/>
                      <stop offset="95%" stopColor="var(--neon-blue)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="match" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} domain={['dataMin - 0.5', 'dataMax + 0.5']} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "rgba(0,0,0,0.8)", border: "1px solid var(--neon-blue)", borderRadius: "4px" }}
                    itemStyle={{ color: "var(--neon-blue)", fontWeight: "bold" }}
                  />
                  <Area type="monotone" dataKey="kd" stroke="var(--neon-blue)" strokeWidth={2} fillOpacity={1} fill="url(#colorKd)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Right Column: Scout Contracts & Badging */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Badges card */}
          <div className="glass-card pink">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Award size={18} className="text-neon-pink" />
              Verified Career Badges
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {badges.map((b, idx) => (
                <div key={idx} style={{ display: "flex", gap: "12px", background: "rgba(0,0,0,0.2)", padding: "12px", borderRadius: "4px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "40px", height: "40px", background: "rgba(255,0,91,0.08)", border: "1px solid var(--neon-pink)", borderRadius: "50%" }}>
                    <CheckCircle size={18} className="text-neon-pink" />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <div style={{ fontWeight: "bold", fontSize: "14px" }}>{b.name || b.badge_type}</div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{b.description || "Scout verification check complete."}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pro contracts application portal */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <FileText size={18} className="text-neon-blue" />
              Pro Team Contract Opportunities
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {contracts.length === 0 && (
                <div style={{ padding: "14px", textAlign: "center", color: "var(--text-muted)", fontSize: "12px" }}>
                  No pending contracts. Wait for a Scout to recruit you!
                </div>
              )}
              {contracts.map((c, idx) => (
                <div key={idx} style={{ padding: "14px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(0, 243, 255, 0.15)", borderRadius: "4px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <span style={{ fontWeight: "bold", fontSize: "15px" }}>{c.team}</span>
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: c.status === "PENDING" ? "var(--neon-yellow)" : c.status === "ACCEPTED" ? "var(--neon-green)" : "var(--neon-pink)" }}>{c.status}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--text-muted)", marginBottom: c.status === "PENDING" ? "10px" : "0" }}>
                    <span>Role: {c.role}</span>
                    <span>Salary: {c.salary}</span>
                  </div>
                  {c.status === "PENDING" && (
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button onClick={() => handleSignContract(c.id, "accepted")} className="cyber-btn" style={{ flex: 1, padding: "6px", fontSize: "11px", borderColor: "var(--neon-green)", color: "var(--neon-green)" }}>Sign Contract</button>
                      <button onClick={() => handleSignContract(c.id, "rejected")} className="cyber-btn pink" style={{ flex: 1, padding: "6px", fontSize: "11px" }}>Decline</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

export default Career;

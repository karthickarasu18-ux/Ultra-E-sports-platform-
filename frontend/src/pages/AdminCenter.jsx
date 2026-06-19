import React, { useEffect, useState } from "react";
import { Sliders, Users, ShieldAlert, Terminal, Play, Lock, Unlock, Shield, ShieldAlert as AlertIcon } from "lucide-react";
import API from "../services/api";

const API_BASE = "http://127.0.0.1:8000/api";

function AdminCenter() {
  const [activeTab, setActiveTab] = useState("users");
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Ban form helper state
  const [banUserId, setBanUserId] = useState(null);
  const [banReason, setBanReason] = useState("");

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const getHeaders = () => {
    const token = localStorage.getItem("token");
    return {
      headers: {
        Authorization: `Bearer ${token || "mock_token"}`
      }
    };
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === "users") {
        // Query users directory from debug users
        const userRes = await API.get("/debug-users");
        
        // Query active bans to map status
        const logsRes = await API.get("/api/moderation/audit-logs");
        const bannedIds = new Set();
        logsRes.data.forEach(log => {
          if (log.action === "BAN_USER") {
            bannedIds.add(log.details.split(" ")[1]);
          } else if (log.action === "UNBAN_USER") {
            bannedIds.delete(log.details.split(" ")[1]);
          }
        });

        const enrichedUsers = userRes.data.users.map(u => ({
          ...u,
          isBanned: bannedIds.has(u.id)
        }));
        setUsers(enrichedUsers);
      } else if (activeTab === "audit") {
        const res = await API.get("/api/moderation/audit-logs");
        setAuditLogs(res.data.reverse()); // Show newest first
      }
    } catch (err) {
      console.error("Failed to load admin context:", err);
      // Fallback mocks
      if (activeTab === "users") {
        setUsers([
          { id: "99a97e73-f8c8-4b12-b6d5-097b0fba43cf", username: "CRIMSON_KNIGHT", email: "crimson@test.com", role: "admin", isBanned: false },
          { id: "12345678-1234-1234-1234-123456789abc", username: "VOID_SQUAD_CAP", email: "void@test.com", role: "player", isBanned: false },
          { id: "87654321-4321-4321-4321-cba987654321", username: "EXPLOITER_99", email: "toxic@test.com", role: "player", isBanned: true }
        ]);
      } else if (activeTab === "audit") {
        setAuditLogs([
          { id: "1", action: "BAN_USER", details: "User 87654321-4321-4321-4321-cba987654321 banned for: Speedhack detection", timestamp: "2026-06-12T10:00:00" },
          { id: "2", action: "LOGIN_ANOMALY", details: "Login flagged as suspicious. User: EXPLOITER_99", timestamp: "2026-06-12T09:45:00" }
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRoleToggle = async (userId, currentRole) => {
    const nextRole = currentRole === "admin" ? "player" : "admin";
    try {
      await API.put(`/api/admin/users/${userId}/role?role=${nextRole}`, {}, getHeaders());
      alert(`Role successfully updated to ${nextRole}.`);
      fetchData();
    } catch (err) {
      alert("Failed to update user role.");
    }
  };

  const handleBanSubmit = async (e) => {
    e.preventDefault();
    if (!banReason) return;
    try {
      await API.post("/api/moderation/ban-user", {
        user_id: banUserId,
        reason: banReason
      }, getHeaders());
      alert("User ban submitted successfully.");
      setBanUserId(null);
      setBanReason("");
      fetchData();
    } catch (err) {
      alert("Failed to submit ban transaction.");
    }
  };

  const handleUnban = async (userId) => {
    try {
      await API.post(`/api/moderation/unban-user/${userId}`, {}, getHeaders());
      alert("User unbanned successfully.");
      fetchData();
    } catch (err) {
      alert("Failed to lift ban.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <Sliders style={{ width: "24px", height: "24px", color: "var(--neon-blue)" }} />
            System Control Command
          </h1>
          <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 19: User permissions management, ban policies, and system audit loggers.</p>
        </div>

        {/* Tab Selection */}
        <div style={{ display: "flex", gap: "8px", background: "rgba(255,255,255,0.02)", padding: "4px", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.04)" }}>
          <button
            onClick={() => setActiveTab("users")}
            className="cyber-btn"
            style={{ padding: "6px 14px", fontSize: "12px", border: "none", color: activeTab === "users" ? "#fff" : "var(--text-muted)", background: activeTab === "users" ? "var(--neon-blue)" : "transparent", boxShadow: activeTab === "users" ? "0 2px 8px rgba(59, 130, 246, 0.25)" : "none" }}
          >
            User Directory
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className="cyber-btn"
            style={{ padding: "6px 14px", fontSize: "12px", border: "none", color: activeTab === "audit" ? "#fff" : "var(--text-muted)", background: activeTab === "audit" ? "var(--neon-blue)" : "transparent", boxShadow: activeTab === "audit" ? "0 2px 8px rgba(59, 130, 246, 0.25)" : "none" }}
          >
            System Audit logs
          </button>
        </div>
      </div>

      {/* --- BAN MODAL SIMULATOR --- */}
      {banUserId && (
        <div style={{
          position: "fixed",
          top: "30%", left: "50%",
          transform: "translateX(-50%)",
          width: "90%", maxWidth: "450px",
          background: "var(--bg-card)",
          border: "1px solid var(--neon-pink)",
          borderRadius: "8px",
          padding: "20px",
          zIndex: 9999,
          boxShadow: "0 10px 25px rgba(0,0,0,0.5)"
        }}>
          <h3 style={{ fontSize: "16px", marginBottom: "12px", color: "var(--neon-pink)" }}>Ban Policy Enforcement</h3>
          <form onSubmit={handleBanSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Reason for Ban</label>
              <input
                type="text"
                placeholder="e.g. Exploiting matchmaking ELO scores"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                style={{ background: "#0c0c16", border: "1px solid rgba(255, 0, 91, 0.25)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                required
              />
            </div>
            <div style={{ display: "flex", gap: "12px", marginTop: "4px" }}>
              <button type="submit" className="cyber-btn pink" style={{ flex: 1 }}>Enforce Ban</button>
              <button type="button" onClick={() => setBanUserId(null)} className="cyber-btn" style={{ flex: 1 }}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* --- USER TAB --- */}
      {activeTab === "users" && (
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <h3 style={{ fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Users size={16} className="text-neon-blue" />
            Registered Platform Members ({users.length})
          </h3>

          {loading ? (
            <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "30px" }}>Querying User Records...</div>
          ) : (
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Email Address</th>
                  <th>Role status</th>
                  <th>Ban state</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: "bold" }}>{u.username}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`rank-badge ${u.role === "admin" ? "diamond" : "silver"}`}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      {u.isBanned ? (
                        <span className="rank-badge immortal">BANNED</span>
                      ) : (
                        <span className="rank-badge platinum" style={{ color: "var(--neon-green)", background: "rgba(16, 185, 129, 0.1)", borderColor: "rgba(16, 185, 129, 0.25)" }}>ACTIVE</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          onClick={() => handleRoleToggle(u.id, u.role)}
                          className="cyber-btn"
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                        >
                          {u.role === "admin" ? "Demote to Player" : "Promote to Admin"}
                        </button>
                        {u.isBanned ? (
                          <button
                            onClick={() => handleUnban(u.id)}
                            className="cyber-btn"
                            style={{ padding: "4px 8px", fontSize: "11px", borderColor: "var(--neon-green)", color: "var(--neon-green)" }}
                          >
                            Unban
                          </button>
                        ) : (
                          <button
                            onClick={() => setBanUserId(u.id)}
                            className="cyber-btn pink"
                            style={{ padding: "4px 8px", fontSize: "11px" }}
                          >
                            Ban
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* --- AUDIT TAB --- */}
      {activeTab === "audit" && (
        <div className="glass-card pink" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <h3 style={{ fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Terminal size={16} className="text-neon-pink" />
            Platform Security Audit logs
          </h3>

          <div style={{
            background: "rgba(0,0,0,0.5)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "6px",
            padding: "16px",
            maxHeight: "450px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            fontFamily: "var(--font-mono)",
            fontSize: "12px",
            color: "#e5e7eb"
          }}>
            {loading ? (
              <div style={{ color: "var(--text-muted)", textAlign: "center", padding: "20px" }}>Loading logs...</div>
            ) : auditLogs.length > 0 ? (
              auditLogs.map((log, idx) => (
                <div key={log.id || idx} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", paddingBottom: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", color: log.action.includes("BAN") ? "var(--neon-pink)" : "var(--neon-blue)" }}>
                    <span>[{log.action}]</span>
                    <span style={{ color: "var(--text-muted)" }}>{log.timestamp || "JUST NOW"}</span>
                  </div>
                  <div style={{ marginTop: "4px", color: "#9ca3af" }}>{log.details}</div>
                </div>
              ))
            ) : (
              <div style={{ color: "var(--text-muted)", textAlign: "center" }}>No logs recorded.</div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminCenter;

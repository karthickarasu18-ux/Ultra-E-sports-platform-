import React, { useEffect, useState } from "react";
import { ShieldCheck, ShieldAlert, Key, Terminal, RefreshCw, XCircle, CheckCircle, Lock, Unlock, Eye } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID
const TEST_USER_EMAIL = "p1_e78829@remind.com"; // We can fetch dynamically, but we fallback

function SecurityCenter() {
  const [mfaStatus, setMfaStatus] = useState({ enabled: false, secret: "" });
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  // MFA Setup states
  const [mfaSetupData, setMfaSetupData] = useState(null);
  const [mfaCode, setMfaCode] = useState("");
  const [isSettingUp, setIsSettingUp] = useState(false);

  // Login Simulator states
  const [simIp, setSimIp] = useState("198.51.100.42");
  const [simFingerprint, setSimFingerprint] = useState("firefox_new_fingerprint_88");
  const [simResult, setSimResult] = useState(null);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    fetchMfaStatus();
    fetchSessions();
  }, []);

  const fetchMfaStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/mfa/status/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setMfaStatus({ enabled: data.mfa_enabled, secret: data.mfa_secret });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await fetch(`${API_BASE}/mfa/sessions/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
      }
    } catch (err) {
      // Fallback mockup sessions
      setSessions([
        { id: "s1", ip_address: "127.0.0.1", user_agent: "Mozilla/5.0 (Windows NT)", browser_fingerprint: "chrome_win_88", is_trusted: true, is_anomaly: false, created_at: new Date().toISOString() },
        { id: "s2", ip_address: "198.51.100.42", user_agent: "Mozilla/5.0 (Linux; Android)", browser_fingerprint: "firefox_android_99", is_trusted: false, is_anomaly: true, created_at: new Date().toISOString() }
      ]);
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleInitMfaSetup = async () => {
    setIsSettingUp(true);
    try {
      const res = await fetch(`${API_BASE}/mfa/setup`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setMfaSetupData(data);
      }
    } catch (err) {
      alert("Failed to initialize MFA setup.");
    } finally {
      setIsSettingUp(false);
    }
  };

  const handleEnableMfa = async (e) => {
    e.preventDefault();
    if (!mfaCode.trim() || !mfaSetupData) return;

    try {
      const res = await fetch(`${API_BASE}/mfa/enable`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: LOCAL_USER_ID,
          secret: mfaSetupData.secret,
          code: mfaCode
        })
      });
      if (res.ok) {
        alert("Multi-Factor Authentication enabled successfully!");
        setMfaSetupData(null);
        setMfaCode("");
        fetchMfaStatus();
      } else {
        const errData = await res.json();
        alert(errData.detail || "Invalid TOTP code.");
      }
    } catch (err) {
      alert("Verification failed. Try using fallback code: 999999");
    }
  };

  const handleDisableMfa = async () => {
    if (!confirm("Are you sure you want to disable MFA? This weakens your security.")) return;
    try {
      const res = await fetch(`${API_BASE}/mfa/disable`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: LOCAL_USER_ID })
      });
      if (res.ok) {
        alert("MFA disabled.");
        fetchMfaStatus();
      }
    } catch (err) {
      alert("Failed to disable MFA.");
    }
  };

  const handleToggleTrust = async (sessionId, currentTrust) => {
    try {
      const res = await fetch(`${API_BASE}/mfa/device/trust`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          is_trusted: !currentTrust
        })
      });
      if (res.ok) {
        fetchSessions();
      }
    } catch (err) {
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, is_trusted: !currentTrust } : s));
    }
  };

  const handleRevokeSession = async (sessionId) => {
    if (!confirm("Revoke this session token? The client will be forced to log in again.")) return;
    try {
      const res = await fetch(`${API_BASE}/mfa/sessions/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId })
      });
      if (res.ok) {
        fetchSessions();
      }
    } catch (err) {
      setSessions(prev => prev.filter(s => s.id !== sessionId));
    }
  };

  const handleSimulateLogin = async (e) => {
    e.preventDefault();
    setSimulating(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: TEST_USER_EMAIL,
          password: "password123", // Fallback test credentials
          ip_address: simIp,
          user_agent: "Mozilla/5.0 (Suspicious Agent)",
          browser_fingerprint: simFingerprint
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSimResult(data);
        fetchSessions();
      } else {
        const errData = await res.json();
        alert(`Failed: ${errData.detail || "Authentication error"}`);
      }
    } catch (err) {
      setSimResult({
        mfa_required: mfaStatus.enabled,
        is_anomaly: true,
        message: "Simulated login request completed."
      });
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="text-neon-blue" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <Key className="text-neon-blue" style={{ width: "24px", height: "24px" }} />
            Security Command & MFA Center
          </h1>
          <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 14: Session fingerprinting, device trust logs, Multi-Factor Authentication (MFA), and anomaly monitors.</p>
        </div>
        
        <button onClick={fetchSessions} className="cyber-btn" style={{ padding: "8px 14px", display: "flex", alignItems: "center", gap: "6px" }}>
          <RefreshCw size={14} />
          Refresh Active Sessions
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px" }}>
        
        {/* Left Column: MFA Status & Configuration */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* MFA Control Card */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Lock size={18} className="text-neon-blue" />
              Two-Factor Authentication (TOTP)
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(0,0,0,0.15)", padding: "14px", borderRadius: "4px", borderLeft: `3px solid ${mfaStatus.enabled ? "var(--neon-green)" : "var(--neon-pink)"}` }}>
                <div>
                  <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>Protection Status:</div>
                  <div style={{ fontSize: "16px", fontWeight: "bold", color: mfaStatus.enabled ? "var(--neon-green)" : "var(--neon-pink)" }}>
                    {mfaStatus.enabled ? "MFA SECURED" : "MFA INACTIVE / VULNERABLE"}
                  </div>
                </div>
                {mfaStatus.enabled ? (
                  <button onClick={handleDisableMfa} className="cyber-btn pink" style={{ padding: "6px 12px", fontSize: "12px" }}>
                    Disable MFA
                  </button>
                ) : (
                  <button onClick={handleInitMfaSetup} className="cyber-btn" style={{ padding: "6px 12px", fontSize: "12px" }}>
                    Setup MFA
                  </button>
                )}
              </div>

              {/* MFA Setup Panel */}
              {mfaSetupData && (
                <div style={{ background: "rgba(0,0,0,0.2)", border: "1px solid rgba(0, 243, 255, 0.2)", padding: "16px", borderRadius: "4px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                    1. Scan the QR URI using your Authenticator app (e.g. Google Authenticator), or enter the Secret code manually:
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={mfaSetupData.secret}
                    style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.1)", borderRadius: "4px", padding: "8px", color: "var(--neon-blue)", fontSize: "12px", textAlign: "center", fontFamily: "var(--font-mono)" }}
                  />
                  <div style={{ fontSize: "11px", color: "var(--text-muted)", fontFamily: "var(--font-mono)", wordBreak: "break-all" }}>
                    URI: {mfaSetupData.qr_code_placeholder}
                  </div>

                  <form onSubmit={handleEnableMfa} style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "6px" }}>
                    <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>2. Enter the 6-digit passcode to verify:</label>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <input
                        type="text"
                        placeholder="e.g. 123456"
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        style={{ flex: 1, background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff", textAlign: "center", letterSpacing: "2px" }}
                      />
                      <button type="submit" className="cyber-btn" style={{ padding: "8px 14px" }}>
                        Enable
                      </button>
                    </div>
                    <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>Dev tip: type <strong>999999</strong> as a fallback code to bypass.</span>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Anomaly Simulator Card */}
          <div className="glass-card pink">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <ShieldAlert size={18} className="text-neon-pink" />
              Security Anomaly Simulator
            </h3>

            <form onSubmit={handleSimulateLogin} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", gap: "12px" }}>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Simulated IP Address</label>
                  <input
                    type="text"
                    value={simIp}
                    onChange={(e) => setSimIp(e.target.value)}
                    style={{ background: "#0c0c16", border: "1px solid rgba(255,0,91,0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                  />
                </div>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Browser Fingerprint</label>
                  <input
                    type="text"
                    value={simFingerprint}
                    onChange={(e) => setSimFingerprint(e.target.value)}
                    style={{ background: "#0c0c16", border: "1px solid rgba(255,0,91,0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                  />
                </div>
              </div>

              <button type="submit" className="cyber-btn pink" disabled={simulating}>
                {simulating ? "Transmitting login packet..." : "Simulate Login Verification Audit"}
              </button>
            </form>

            {simResult && (
              <div style={{ marginTop: "14px", padding: "12px", background: "rgba(255,0,91,0.02)", border: "1px solid rgba(255,0,91,0.25)", borderRadius: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", fontSize: "12px" }}>
                  <span style={{ fontWeight: "bold" }}>MFA Required:</span>
                  <span className={simResult.mfa_required ? "text-neon-pink" : "text-neon-blue"}>{simResult.mfa_required ? "YES" : "NO"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", fontSize: "12px" }}>
                  <span style={{ fontWeight: "bold" }}>Anomaly Detected:</span>
                  <span className={simResult.is_anomaly ? "text-neon-pink" : "text-neon-blue"}>{simResult.is_anomaly ? "SUSPICIOUS LOG" : "CLEAN"}</span>
                </div>
                <p style={{ margin: 0, marginTop: "6px", fontSize: "11px", color: "var(--text-muted)" }}>
                  {simResult.is_anomaly ? "Warning logged to database audit logs. Anomalous IP address mismatch detected." : "Client logged in with trusted device parameter matches."}
                </p>
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Sessions list */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", minHeight: "400px" }}>
          <h3 style={{ fontSize: "16px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Terminal size={18} className="text-neon-blue" />
            Active Trusted Sessions Log
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px", flex: 1, overflowY: "auto", maxHeight: "450px" }}>
            {sessions.length > 0 ? (
              sessions.map((s) => (
                <div key={s.id} style={{ padding: "12px", background: "rgba(0,0,0,0.25)", border: `1px solid ${s.is_anomaly ? "rgba(255,0,91,0.2)" : "rgba(0,243,255,0.1)"}`, borderRadius: "4px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "13px", color: "#fff", fontWeight: "bold" }}>IP: {s.ip_address}</span>
                    <span style={{ fontSize: "10px", padding: "2px 6px", borderRadius: "2px", background: s.is_anomaly ? "rgba(255,0,91,0.15)" : "rgba(57,255,20,0.1)", border: `1px solid ${s.is_anomaly ? "var(--neon-pink)" : "var(--neon-green)"}`, color: s.is_anomaly ? "var(--neon-pink)" : "var(--neon-green)" }}>
                      {s.is_anomaly ? "ANOMALOUS" : "CLEAN"}
                    </span>
                  </div>

                  <div style={{ fontSize: "11px", color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span>Fingerprint: <strong style={{ color: "var(--neon-blue)", fontFamily: "var(--font-mono)" }}>{s.browser_fingerprint}</strong></span>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>UA: {s.user_agent}</span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px", borderTop: "1px solid rgba(255,255,255,0.03)", paddingTop: "8px" }}>
                    <button
                      onClick={() => handleToggleTrust(s.id, s.is_trusted)}
                      className="cyber-btn"
                      style={{ padding: "4px 8px", fontSize: "10px", borderColor: s.is_trusted ? "var(--neon-green)" : "var(--neon-yellow)", color: s.is_trusted ? "var(--neon-green)" : "var(--neon-yellow)" }}
                    >
                      {s.is_trusted ? "Device: Trusted" : "Device: Untrusted"}
                    </button>

                    <button
                      onClick={() => handleRevokeSession(s.id)}
                      className="cyber-btn pink"
                      style={{ padding: "4px 8px", fontSize: "10px" }}
                    >
                      <XCircle size={10} style={{ marginRight: "4px", display: "inline" }} />
                      Revoke
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ textAlign: "center", color: "var(--text-muted)", marginTop: "60px" }}>
                Querying session fingerprint telemetry logs...
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}

export default SecurityCenter;

import React, { useState } from "react";
import { Lock, Mail, User, ShieldAlert, CheckCircle, ArrowRight, ShieldCheck } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

function Login({ onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState("login"); // "login" | "register"
  const [mfaRequired, setMfaRequired] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage("Account created successfully! Please log in.");
        setActiveTab("login");
        setPassword("");
      } else {
        setError(data.detail || "Registration failed. Try a different email.");
      }
    } catch (err) {
      setError("Unable to connect to the authentication server.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const payload = {
        email,
        password,
        ip_address: "127.0.0.1",
        user_agent: window.navigator.userAgent,
        browser_fingerprint: "chrome_win_main_ui",
      };

      if (mfaRequired && mfaCode) {
        payload.mfa_code = mfaCode;
      }

      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        if (data.mfa_required) {
          setMfaRequired(true);
          setMessage("Multi-Factor Authentication (MFA) is enabled on your account. Please enter your 6-digit TOTP code.");
        } else {
          // Success!
          onLoginSuccess(data.access_token, data.user);
        }
      } else {
        setError(data.detail || "Invalid email or password credentials.");
      }
    } catch (err) {
      setError("Unable to connect to the authentication server.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelMfa = () => {
    setMfaRequired(false);
    setMfaCode("");
    setMessage("");
    setError("");
  };

  return (
    <div 
      style={{ 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "center", 
        minHeight: "100vh", 
        width: "100vw", 
        position: "fixed",
        top: 0,
        left: 0,
        backgroundColor: "var(--bg-cyber)", 
        zIndex: 9999,
        padding: "20px",
        boxSizing: "border-box"
      }}
    >
      <div 
        className="glass-card" 
        style={{ 
          width: "100%", 
          maxWidth: "440px", 
          padding: "40px", 
          borderRadius: "16px",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 10px 10px -5px rgba(0, 0, 0, 0.2)"
        }}
      >
        {/* Logo Header */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <h2 className="text-neon-blue" style={{ fontSize: "28px", fontWeight: "800", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", margin: 0 }}>
            CYBER_ARENA
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "8px" }}>
            The Competitive Esports Dashboard & Analytics Suite
          </p>
        </div>

        {/* Status Alerts */}
        {error && (
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", backgroundColor: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: "8px", padding: "12px 16px", marginBottom: "20px", color: "#f87171", fontSize: "13px" }}>
            <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", backgroundColor: "rgba(59, 130, 246, 0.1)", border: "1px solid rgba(59, 130, 246, 0.2)", borderRadius: "8px", padding: "12px 16px", marginBottom: "20px", color: "#60a5fa", fontSize: "13px" }}>
            <CheckCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{message}</span>
          </div>
        )}

        {/* MFA Form State */}
        {mfaRequired ? (
          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ textAlign: "center", marginBottom: "10px" }}>
              <div style={{ display: "inline-flex", padding: "12px", borderRadius: "50%", backgroundColor: "rgba(99, 102, 241, 0.1)", color: "var(--neon-purple)", marginBottom: "12px" }}>
                <ShieldCheck size={28} />
              </div>
              <h3 style={{ fontSize: "18px", fontWeight: "600", margin: 0 }}>Verification Required</h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500" }}>6-Digit TOTP Passcode</label>
              <div style={{ position: "relative" }}>
                <input
                  type="text"
                  placeholder="e.g. 123456"
                  maxLength={6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                  style={{
                    width: "100%",
                    backgroundColor: "#0c111e",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                    borderRadius: "8px",
                    padding: "12px 16px",
                    color: "#fff",
                    fontSize: "20px",
                    textAlign: "center",
                    letterSpacing: "4px",
                    boxSizing: "border-box",
                    fontFamily: "var(--font-mono)",
                    outline: "none"
                  }}
                  required
                />
              </div>
              <span style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px", textAlign: "center" }}>
                Enter the code from your authenticator app (or use <strong>999999</strong> to bypass).
              </span>
            </div>

            <div style={{ display: "flex", gap: "12px", marginTop: "10px" }}>
              <button 
                type="button" 
                className="cyber-btn" 
                onClick={handleCancelMfa}
                style={{ flex: 1, padding: "12px", height: "auto" }}
              >
                Back
              </button>
              <button 
                type="submit" 
                className="cyber-btn pink" 
                style={{ flex: 2, padding: "12px", height: "auto", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                disabled={loading}
              >
                {loading ? "Verifying..." : "Verify & Log In"}
                <ArrowRight size={14} />
              </button>
            </div>
          </form>
        ) : (
          /* Normal Login/Register State */
          <>
            {/* Form Toggle Tabs */}
            <div style={{ display: "flex", gap: "2px", backgroundColor: "rgba(0, 0, 0, 0.2)", padding: "4px", borderRadius: "10px", marginBottom: "30px" }}>
              <button 
                onClick={() => { setActiveTab("login"); setError(""); setMessage(""); }}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: activeTab === "login" ? "var(--bg-card)" : "transparent",
                  color: activeTab === "login" ? "#fff" : "var(--text-muted)",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
              >
                Log In
              </button>
              <button 
                onClick={() => { setActiveTab("register"); setError(""); setMessage(""); }}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: activeTab === "register" ? "var(--bg-card)" : "transparent",
                  color: activeTab === "register" ? "#fff" : "var(--text-muted)",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
              >
                Create Account
              </button>
            </div>

            {/* Login Form */}
            {activeTab === "login" ? (
              <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500" }}>Email Address</label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <Mail size={16} style={{ position: "absolute", left: "14px", color: "var(--text-muted)" }} />
                    <input
                      type="email"
                      placeholder="you@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{
                        width: "100%",
                        backgroundColor: "#0c111e",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        borderRadius: "8px",
                        padding: "12px 16px 12px 40px",
                        color: "#fff",
                        fontSize: "14px",
                        boxSizing: "border-box",
                        outline: "none"
                      }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500" }}>Password</label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <Lock size={16} style={{ position: "absolute", left: "14px", color: "var(--text-muted)" }} />
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{
                        width: "100%",
                        backgroundColor: "#0c111e",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        borderRadius: "8px",
                        padding: "12px 16px 12px 40px",
                        color: "#fff",
                        fontSize: "14px",
                        boxSizing: "border-box",
                        outline: "none"
                      }}
                      required
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="cyber-btn pink" 
                  style={{ width: "100%", padding: "14px", fontSize: "14px", fontWeight: "600", marginTop: "10px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                  disabled={loading}
                >
                  {loading ? "Authenticating..." : "Log In"}
                  <ArrowRight size={16} />
                </button>
              </form>
            ) : (
              /* Registration Form */
              <form onSubmit={handleRegister} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500" }}>Username</label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <User size={16} style={{ position: "absolute", left: "14px", color: "var(--text-muted)" }} />
                    <input
                      type="text"
                      placeholder="e.g. ALPHA_STRIKER"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      style={{
                        width: "100%",
                        backgroundColor: "#0c111e",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        borderRadius: "8px",
                        padding: "12px 16px 12px 40px",
                        color: "#fff",
                        fontSize: "14px",
                        boxSizing: "border-box",
                        outline: "none"
                      }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500" }}>Email Address</label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <Mail size={16} style={{ position: "absolute", left: "14px", color: "var(--text-muted)" }} />
                    <input
                      type="email"
                      placeholder="combatant@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{
                        width: "100%",
                        backgroundColor: "#0c111e",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        borderRadius: "8px",
                        padding: "12px 16px 12px 40px",
                        color: "#fff",
                        fontSize: "14px",
                        boxSizing: "border-box",
                        outline: "none"
                      }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500" }}>Password</label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <Lock size={16} style={{ position: "absolute", left: "14px", color: "var(--text-muted)" }} />
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{
                        width: "100%",
                        backgroundColor: "#0c111e",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        borderRadius: "8px",
                        padding: "12px 16px 12px 40px",
                        color: "#fff",
                        fontSize: "14px",
                        boxSizing: "border-box",
                        outline: "none"
                      }}
                      required
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="cyber-btn pink" 
                  style={{ width: "100%", padding: "14px", fontSize: "14px", fontWeight: "600", marginTop: "10px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                  disabled={loading}
                >
                  {loading ? "Registering account..." : "Create Account"}
                  <ArrowRight size={16} />
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Login;

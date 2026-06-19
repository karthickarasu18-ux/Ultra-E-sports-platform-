import React, { useEffect, useState } from "react";
import { Bell, Rss, ShieldAlert, Check, RefreshCw, Send, Settings, Terminal, Smartphone } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID

function NotificationCenter() {
  const [preferences, setPreferences] = useState({
    phone_number: "",
    discord_webhook_url: "",
    enable_sms: true,
    enable_whatsapp: true,
    enable_discord: true,
    enable_email: true
  });
  const [dispatchLogs, setDispatchLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Admin Broadcast form
  const [broadcastTitle, setBroadcastTitle] = useState("URGENT: Server Maintenance");
  const [broadcastMsg, setBroadcastMsg] = useState("AI Anti-Cheat coordinates check updating. Arena matching offline for 10 minutes.");

  // Test notification form
  const [testChannel, setTestChannel] = useState("SMS");
  const [testRecipient, setTestRecipient] = useState("+91 98765 43210");
  const [testMessage, setTestMessage] = useState("Welcome combatant! Outbound notification dispatch successful.");

  // PWA Push States
  const [pushPermission, setPushPermission] = useState("default");
  const [deviceToken, setDeviceToken] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushPermission(Notification.permission);
      const savedToken = localStorage.getItem("cyber_arena_device_token");
      if (savedToken) {
        setDeviceToken(savedToken);
      }
    }
  }, []);

  const handleRegisterPush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      alert("Push notifications not supported on this browser.");
      return;
    }
    setIsRegistering(true);
    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
      if (perm === "granted") {
        const mockToken = `pwa_push_${Math.random().toString(36).substr(2, 9)}_dev`;
        const res = await fetch(`${API_BASE}/notifications/push/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: LOCAL_USER_ID,
            device_token: mockToken
          })
        });
        if (res.ok) {
          setDeviceToken(mockToken);
          localStorage.setItem("cyber_arena_device_token", mockToken);
          alert("PWA device push token successfully registered on backend!");
          fetchLogs();
        } else {
          const errData = await res.json();
          alert(`Failed to register push token: ${errData.detail || "Unknown error"}`);
        }
      } else {
        alert("Push notification permission denied.");
      }
    } catch (err) {
      console.error(err);
      const fallbackToken = `pwa_push_mock_local_${Math.random().toString(36).substr(2, 9)}`;
      setDeviceToken(fallbackToken);
      localStorage.setItem("cyber_arena_device_token", fallbackToken);
      alert("Simulated: Push token registered locally.");
    } finally {
      setIsRegistering(false);
    }
  };

  const handleSimulatePushReceived = () => {
    if (!deviceToken) {
      alert("Please register a push token first!");
      return;
    }
    if (pushPermission === "granted") {
      new Notification("CYBER_ARENA PUSH", {
        body: "Push simulation successful: Active connection pipeline online.",
        icon: "/favicon.svg"
      });
    } else {
      alert("Push simulation local backup: [CYBER_ARENA PUSH] Push simulation successful: Active connection pipeline online.");
    }
  };

  useEffect(() => {
    fetchPreferences();
    fetchLogs();
    const interval = setInterval(fetchLogs, 5000); // Poll logs every 5s for live terminal effect
    return () => clearInterval(interval);
  }, []);

  const fetchPreferences = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications/preferences/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        setPreferences(data);
      }
    } catch (err) {
      console.error("Failed to load preferences:", err);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications/dispatch-logs`);
      if (res.ok) {
        const data = await res.json();
        setDispatchLogs(data);
      }
    } catch (err) {
      console.error("Network error fetching logs. Backend offline.");
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/notifications/preferences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: LOCAL_USER_ID,
          ...preferences
        })
      });
      if (res.ok) {
        alert("Alert settings updated successfully!");
        fetchPreferences();
      }
    } catch (err) {
      alert("Network Error: Could not reach backend to save alert settings.");
    }
  };

  const handleTestDispatch = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/notifications/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: LOCAL_USER_ID,
          channel: testChannel,
          recipient: testRecipient,
          message: testMessage
        })
      });
      if (res.ok) {
        const data = await res.json();
        alert(`Test Alert Status: ${data.status.toUpperCase()}! ${data.message}`);
        fetchLogs();
      }
    } catch (err) {
      alert("Network Error: Could not process outbound alert pipeline.");
    }
  };

  const handleTriggerReminders = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications/reminders/trigger`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        alert(`Match reminders scan complete! Dispatched ${data.dispatches} alerts.`);
        fetchLogs();
      }
    } catch (err) {
      alert("Network Error: Match reminder scanner offline.");
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/notifications/broadcast`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: broadcastTitle,
          message: broadcastMsg
        })
      });
      if (res.ok) {
        const data = await res.json();
        alert(`Broadcast successfully dispatched to all ${data.users_alerted} users!`);
        setBroadcastTitle("");
        setBroadcastMsg("");
        fetchLogs();
      }
    } catch (err) {
      alert("Network Error: Emergency admin broadcast queued pipeline offline.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="text-neon-blue" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <Rss className="text-neon-blue" style={{ width: "24px", height: "24px" }} />
            Enterprise Alert Command
          </h1>
          <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 8: Discord bot hooks, SMS/WhatsApp simulated alerts, emergency broadnets, and match triggers.</p>
        </div>
        
        <div style={{ display: "flex", gap: "12px" }}>
          <button onClick={handleTriggerReminders} className="cyber-btn" style={{ padding: "8px 14px", display: "flex", alignItems: "center", gap: "6px", borderColor: "var(--neon-purple)", color: "var(--neon-purple)" }}>
            <Bell size={14} />
            Scan Match Reminders
          </button>
          <button onClick={fetchLogs} className="cyber-btn" style={{ padding: "8px 14px", display: "flex", alignItems: "center", gap: "6px" }}>
            <RefreshCw size={14} />
            Refresh Logs
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px" }}>
        
        {/* Left Column: Preferences Configuration */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Preferences */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Settings size={18} className="text-neon-blue" />
              Gateway Channels & Configurations
            </h3>

            <form onSubmit={handleSavePreferences} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", color: "var(--text-muted)" }}>Phone Number (SMS / WhatsApp)</label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={preferences.phone_number}
                  onChange={(e) => setPreferences(prev => ({ ...prev, phone_number: e.target.value }))}
                  style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "10px 14px", color: "#fff" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", color: "var(--text-muted)" }}>Discord Webhook URL (Match Notifications)</label>
                <input
                  type="text"
                  placeholder="https://discord.com/api/webhooks/..."
                  value={preferences.discord_webhook_url}
                  onChange={(e) => setPreferences(prev => ({ ...prev, discord_webhook_url: e.target.value }))}
                  style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "10px 14px", color: "#fff" }}
                />
              </div>

              {/* Toggles */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", background: "rgba(0,0,0,0.15)", padding: "14px", borderRadius: "4px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13px" }}>
                  <input
                    type="checkbox"
                    checked={preferences.enable_sms}
                    onChange={(e) => setPreferences(prev => ({ ...prev, enable_sms: e.target.checked }))}
                    style={{ accentColor: "var(--neon-blue)" }}
                  />
                  Enable SMS Gateway
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13px" }}>
                  <input
                    type="checkbox"
                    checked={preferences.enable_whatsapp}
                    onChange={(e) => setPreferences(prev => ({ ...prev, enable_whatsapp: e.target.checked }))}
                    style={{ accentColor: "var(--neon-blue)" }}
                  />
                  Enable WhatsApp Gateway
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13px" }}>
                  <input
                    type="checkbox"
                    checked={preferences.enable_discord}
                    onChange={(e) => setPreferences(prev => ({ ...prev, enable_discord: e.target.checked }))}
                    style={{ accentColor: "var(--neon-blue)" }}
                  />
                  Enable Discord Webhooks
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13px" }}>
                  <input
                    type="checkbox"
                    checked={preferences.enable_email}
                    onChange={(e) => setPreferences(prev => ({ ...prev, enable_email: e.target.checked }))}
                    style={{ accentColor: "var(--neon-blue)" }}
                  />
                  Enable Email Dispatch
                </label>
              </div>

              <button type="submit" className="cyber-btn" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                <Check size={16} />
                Save Alert Settings
              </button>
            </form>
          </div>

          {/* Test Dispatcher tool */}
          <div className="glass-card">
            <h3 style={{ fontSize: "15px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Send size={16} className="text-neon-blue" />
              Manual Alert Dispatch Utility
            </h3>

            <form onSubmit={handleTestDispatch} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", gap: "12px" }}>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Channel</label>
                  <select
                    value={testChannel}
                    onChange={(e) => setTestChannel(e.target.value)}
                    style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                  >
                    <option value="SMS">SMS Gateway</option>
                    <option value="WhatsApp">WhatsApp Gateway</option>
                    <option value="Discord">Discord Webhook</option>
                    <option value="Email">Email Dispatch</option>
                  </select>
                </div>
                <div style={{ flex: 2, display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Recipient Destination</label>
                  <input
                    type="text"
                    value={testRecipient}
                    onChange={(e) => setTestRecipient(e.target.value)}
                    style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Alert Message</label>
                <input
                  type="text"
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  style={{ background: "#0c0c16", border: "1px solid rgba(0, 243, 255, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                />
              </div>

              <button type="submit" className="cyber-btn" style={{ marginTop: "6px" }}>
                Fire Test Alert Packet
              </button>
            </form>
          </div>

          {/* PWA Push Notification Simulator */}
          <div className="glass-card">
            <h3 style={{ fontSize: "15px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Smartphone size={16} className="text-neon-blue" />
              PWA Push Notification Simulator
            </h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(0,0,0,0.15)", padding: "10px", borderRadius: "4px" }}>
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Permission Status:</span>
                <span className="text-neon-blue" style={{ fontSize: "12px", fontWeight: "bold" }}>{pushPermission.toUpperCase()}</span>
              </div>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Active Push Device Token</span>
                <input
                  type="text"
                  readOnly
                  value={deviceToken || "No token registered"}
                  style={{ background: "#030308", border: "1px solid rgba(0, 243, 255, 0.1)", borderRadius: "4px", padding: "8px", color: deviceToken ? "var(--neon-blue)" : "var(--text-muted)", fontSize: "11px", fontFamily: "var(--font-mono)" }}
                />
              </div>
              
              <div style={{ display: "flex", gap: "12px", marginTop: "4px" }}>
                <button
                  type="button"
                  onClick={handleRegisterPush}
                  disabled={isRegistering}
                  className="cyber-btn"
                  style={{ flex: 1, padding: "8px 10px", fontSize: "12px" }}
                >
                  {isRegistering ? "Registering..." : "Enable Push"}
                </button>
                <button
                  type="button"
                  onClick={handleSimulatePushReceived}
                  disabled={!deviceToken}
                  className="cyber-btn pink"
                  style={{ flex: 1, padding: "8px 10px", fontSize: "12px" }}
                >
                  Simulate Push
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Terminal Logs & Admin Broadcast */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Dispatch Logs rolling Terminal */}
          <div className="glass-card" style={{ display: "flex", flexDirection: "column", height: "350px" }}>
            <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Terminal size={16} className="text-neon-purple" />
              Live Outbound Dispatcher Logs
            </h3>

            <div style={{
              flex: 1,
              background: "#030308",
              border: "1px solid rgba(var(--neon-purple-rgb), 0.25)",
              borderRadius: "4px",
              padding: "16px",
              overflowY: "auto",
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "8px"
            }}>
              {dispatchLogs.length > 0 ? (
                dispatchLogs.map((log) => (
                  <div key={log.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)", paddingBottom: "6px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
                      <span className="text-neon-blue">[{log.channel}]</span>
                      <span style={{ color: log.status === "dispatched" ? "var(--neon-green)" : "var(--neon-pink)" }}>
                        {log.status.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ color: "var(--text-muted)", fontSize: "11px", marginBottom: "2px" }}>
                      Dest: {log.recipient} // Operator: {log.username}
                    </div>
                    <div style={{ color: "#fff" }}>{log.message}</div>
                  </div>
                ))
              ) : (
                <div style={{ color: "var(--text-muted)", textAlign: "center", marginTop: "40px" }}>
                  Listening for outbound communication dispatches...
                </div>
              )}
            </div>
          </div>

          {/* Emergency Admin Broadcast simulator */}
          <div className="glass-card pink">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <ShieldAlert size={18} className="text-neon-pink" />
              Emergency Broadcast Deck (Admin Overrides)
            </h3>

            <form onSubmit={handleBroadcast} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Broadcast Subject Title</label>
                <input
                  type="text"
                  placeholder="Maintenance / Warning title..."
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  style={{ background: "#0c0c16", border: "1px solid rgba(255, 0, 91, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Broadcast Broadcast Message</label>
                <textarea
                  rows={2}
                  placeholder="Detail the emergency instruction..."
                  value={broadcastMsg}
                  onChange={(e) => setBroadcastMsg(e.target.value)}
                  style={{ background: "#0c0c16", border: "1px solid rgba(255, 0, 91, 0.2)", borderRadius: "4px", padding: "8px", color: "#fff", resize: "none" }}
                />
              </div>

              <button type="submit" className="cyber-btn pink" style={{ width: "100%", marginTop: "6px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                <ShieldAlert size={14} />
                Deploy Emergency Broadcast
              </button>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}

export default NotificationCenter;

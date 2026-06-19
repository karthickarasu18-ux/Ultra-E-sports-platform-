

import React, { useState, useEffect } from "react";
import { Activity, Trophy, Crosshair, Swords, Award, MessageSquare, Cpu, User, Tv, ShoppingBag, Eye, Bell, ShieldCheck, BarChart2, LogOut, Sliders, DownloadCloud, Star, Users } from "lucide-react";

// Page imports
import Dashboard from "./pages/Dashboard";
import Tournaments from "./pages/Tournaments";
import BattleRoyale from "./pages/BattleRoyale";
import Clans from "./pages/Clans";
import Squads from "./pages/Squads";
import Rankings from "./pages/Rankings";
import Social from "./pages/Social";
import AICore from "./pages/AICore";
import Career from "./pages/Career";
import Streams from "./pages/Streams";
import Marketplace from "./pages/Marketplace";
import Spectator from "./pages/Spectator";
import NotificationCenter from "./pages/NotificationCenter";
import SecurityCenter from "./pages/SecurityCenter";
import AnalyticsCenter from "./pages/AnalyticsCenter";
import AdminCenter from "./pages/AdminCenter";
import Fantasy from "./pages/Fantasy";
import Login from "./pages/Login";
import ParticleBackground from "./components/ParticleBackground";
import VoiceOverlay from "./components/VoiceOverlay";

function App() {
  const [activeTab, setActiveTab] = useState("lobby");
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const [user, setUser] = useState(localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState({});

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallApp = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === "accepted") {
          console.log("User accepted the native install prompt");
        }
        setDeferredPrompt(null);
      });
    }
  };

  const handleLoginSuccess = (newToken, newUser) => {
    localStorage.setItem("token", newToken);
    localStorage.setItem("user", JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  if (!token) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <>
      <ParticleBackground />
      {/* Cyber Nav Sidebar */}
      <div className="sidebar">
        <div className="logo-container">
          <Trophy className="logo-icon text-neon-blue" style={{ width: "24px", height: "24px" }} />
          <span className="logo-text text-neon-blue">CYBER_ARENA</span>
        </div>

        <div className="sidebar-header">
          <div 
            className="user-profile-card" 
            style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px", cursor: "pointer" }}
            onClick={() => setShowProfileModal(true)}
          >
            <div className="user-avatar-wrapper" style={{ position: "relative" }}>
              <div 
                className="avatar" 
                style={{ 
                  background: "#1e293b", 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center",
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%"
                }}
              >
                <User size={16} className="text-neon-purple" />
              </div>
            </div>
            <div className="user-meta" style={{ display: "flex", flexDirection: "column" }}>
              <span className="username" style={{ fontSize: "14px", fontWeight: "bold", color: "#fff" }}>{user?.username || "CRIMSON_KNIGHT"}</span>
              <span className="user-rank-tier" style={{ fontSize: "12px", color: "var(--neon-blue)" }}>{user?.role === "admin" ? "System Admin" : "Player Combatant"}</span>
            </div>
          </div>
          <button 
            className="cyber-btn pink" 
            style={{ 
              width: "100%", 
              fontSize: "12px", 
              padding: "8px 12px", 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center", 
              gap: "8px" 
            }}
            onClick={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              alert("Session terminated successfully.");
              window.location.reload();
            }}
          >
            <LogOut size={14} />
            Log Out
          </button>
        </div>

        <div className="nav-links">
          <a 
            href="#lobby" 
            className={`nav-item ${activeTab === "lobby" ? "active" : ""}`}
            onClick={() => setActiveTab("lobby")}
          >
            <Activity size={16} />
            Lobby Dashboard
          </a>

          <a 
            href="#tournaments" 
            className={`nav-item ${activeTab === "tournaments" ? "active" : ""}`}
            onClick={() => setActiveTab("tournaments")}
          >
            <Trophy size={16} />
            Tournaments
          </a>

          <a 
            href="#fantasy" 
            className={`nav-item ${activeTab === "fantasy" ? "active" : ""}`}
            onClick={() => setActiveTab("fantasy")}
          >
            <Star size={16} />
            Fantasy League
          </a>

          <a 
            href="#br" 
            className={`nav-item ${activeTab === "br" ? "active" : ""}`}
            onClick={() => setActiveTab("br")}
          >
            <Crosshair size={16} />
            BR Arena
          </a>

          <a 
            href="#clans" 
            className={`nav-item ${activeTab === "clans" ? "active" : ""}`}
            onClick={() => setActiveTab("clans")}
          >
            <Swords size={16} />
            Clans & Guilds
          </a>

          <a 
            href="#squads" 
            className={`nav-item ${activeTab === "squads" ? "active" : ""}`}
            onClick={() => setActiveTab("squads")}
          >
            <Users size={16} />
            Squad Rosters
          </a>

          <a 
            href="#rankings" 
            className={`nav-item ${activeTab === "rankings" ? "active" : ""}`}
            onClick={() => setActiveTab("rankings")}
          >
            <Award size={16} />
            Leaderboard
          </a>

          <a 
            href="#social" 
            className={`nav-item ${activeTab === "social" ? "active" : ""}`}
            onClick={() => setActiveTab("social")}
          >
            <MessageSquare size={16} />
            Social Comm
          </a>

          <a 
            href="#ai" 
            className={`nav-item ${activeTab === "ai" ? "active" : ""}`}
            onClick={() => setActiveTab("ai")}
          >
            <Cpu size={16} />
            AI Smart Core
          </a>

          <a 
            href="#career" 
            className={`nav-item ${activeTab === "career" ? "active" : ""}`}
            onClick={() => setActiveTab("career")}
          >
            <User size={16} />
            Pro Career
          </a>

          <a 
            href="#streams" 
            className={`nav-item ${activeTab === "streams" ? "active" : ""}`}
            onClick={() => setActiveTab("streams")}
          >
            <Tv size={16} />
            Live Broadcast
          </a>

          <a 
            href="#marketplace" 
            className={`nav-item ${activeTab === "marketplace" ? "active" : ""}`}
            onClick={() => setActiveTab("marketplace")}
          >
            <ShoppingBag size={16} />
            Marketplace
          </a>

          <a 
            href="#spectator" 
            className={`nav-item ${activeTab === "spectator" ? "active" : ""}`}
            onClick={() => setActiveTab("spectator")}
          >
            <Eye size={16} />
            Spectator Hub
          </a>

          <a 
            href="#notifications" 
            className={`nav-item ${activeTab === "notifications" ? "active" : ""}`}
            onClick={() => setActiveTab("notifications")}
          >
            <Bell size={16} />
            Comms & Alerts
          </a>

          <a 
            href="#security" 
            className={`nav-item ${activeTab === "security" ? "active" : ""}`}
            onClick={() => setActiveTab("security")}
          >
            <ShieldCheck size={16} />
            Security Grid
          </a>

          <a 
            href="#analytics" 
            className={`nav-item ${activeTab === "analytics" ? "active" : ""}`}
            onClick={() => setActiveTab("analytics")}
          >
            <BarChart2 size={16} />
            Analytics Command
          </a>

          <a 
            href="#admin" 
            className={`nav-item ${activeTab === "admin" ? "active" : ""}`}
            onClick={() => setActiveTab("admin")}
          >
            <Sliders size={16} />
            Admin Command
          </a>

          {deferredPrompt && (
            <a 
              href="#install" 
              className="nav-item"
              style={{ marginTop: "24px", color: "var(--neon-green)", border: "1px solid var(--neon-green)", borderRadius: "4px" }}
              onClick={(e) => { e.preventDefault(); handleInstallApp(); }}
            >
              <DownloadCloud size={16} />
              Install Native App
            </a>
          )}
        </div>
      </div>

      {/* Main Workspace Frame */}
      <main className="main-content" style={{ position: "relative" }}>
        
        {/* Offline Caching Banner */}
        {isOffline && (
          <div style={{
            position: "sticky",
            top: 0,
            zIndex: 9999,
            background: "rgba(255, 0, 91, 0.9)",
            color: "#fff",
            padding: "8px 16px",
            textAlign: "center",
            fontWeight: "bold",
            fontSize: "12px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 4px 12px rgba(255, 0, 91, 0.4)",
            backdropFilter: "blur(10px)",
            borderBottom: "1px solid rgba(255,255,255,0.2)"
          }}>
            <Activity size={14} className="animate-pulse" />
            OFFLINE MODE ACTIVE: Rendering from progressive web app cache.
          </div>
        )}

        {activeTab === "lobby" && <Dashboard />}
        {activeTab === "tournaments" && <Tournaments />}
        {activeTab === "fantasy" && <Fantasy />}
        {activeTab === "br" && <BattleRoyale />}
        {activeTab === "clans" && <Clans />}
        {activeTab === "squads" && <Squads />}
        {activeTab === "rankings" && <Rankings />}
        {activeTab === "social" && <Social />}
        {activeTab === "ai" && <AICore />}
        {activeTab === "career" && <Career />}
        {activeTab === "streams" && <Streams />}
        {activeTab === "marketplace" && <Marketplace />}
        {activeTab === "spectator" && <Spectator />}
        {activeTab === "notifications" && <NotificationCenter />}
        {activeTab === "security" && <SecurityCenter />}
        {activeTab === "analytics" && <AnalyticsCenter />}
        {activeTab === "admin" && <AdminCenter />}
      </main>
      <VoiceOverlay />

      {/* Profile Details Modal */}
      {showProfileModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.8)", zIndex: 9999,
          display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)"
        }}>
          <div style={{
            background: "#0f0f13", color: "#fff", width: "100%", maxWidth: "400px",
            borderRadius: "8px", padding: "24px", border: "1px solid var(--neon-blue)",
            boxShadow: "0 0 20px rgba(0, 243, 255, 0.2)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div style={{ fontSize: "18px", fontWeight: "bold", color: "var(--neon-blue)" }}>
                Combatant Profile
              </div>
              <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                {!isEditingProfile ? (
                  <button onClick={() => { setIsEditingProfile(true); setEditForm(user || { email: "unknown@cyber-arena.net", phone_number: "+1 (555) 000-0000", age: "24" }); }} style={{ background: "none", border: "1px solid var(--neon-blue)", color: "var(--neon-blue)", padding: "4px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}>Edit</button>
                ) : (
                  <button onClick={() => {
                    const newUser = { ...user, ...editForm };
                    setUser(newUser);
                    localStorage.setItem("user", JSON.stringify(newUser));
                    setIsEditingProfile(false);
                  }} style={{ background: "var(--neon-blue)", border: "none", color: "#000", padding: "4px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "12px", fontWeight: "bold" }}>Save</button>
                )}
                <button onClick={() => { setShowProfileModal(false); setIsEditingProfile(false); }} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: "24px", cursor: "pointer", lineHeight: "1" }}>&times;</button>
              </div>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <div style={{ width: "60px", height: "60px", borderRadius: "50%", background: "rgba(0,243,255,0.1)", border: "2px solid var(--neon-blue)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <User size={30} className="text-neon-blue" />
                </div>
                <div>
                  <div style={{ fontSize: "20px", fontWeight: "bold" }}>{user?.username || "CRIMSON_KNIGHT"}</div>
                  <div style={{ color: "var(--neon-purple)", fontSize: "14px" }}>{user?.role === "admin" ? "System Admin" : "Player Combatant"}</div>
                </div>
              </div>
              
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", margin: "8px 0" }}></div>
              
              <div>
                <label style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase" }}>Email Address</label>
                {isEditingProfile ? (
                  <input type="email" value={editForm.email || ""} onChange={(e) => setEditForm({...editForm, email: e.target.value})} style={{ width: "100%", padding: "8px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--neon-blue)", color: "#fff", borderRadius: "4px", marginTop: "4px", outline: "none", fontFamily: "var(--font-mono)", fontSize: "14px" }} />
                ) : (
                  <div style={{ fontSize: "14px" }}>{user?.email || "unknown@cyber-arena.net"}</div>
                )}
              </div>
              
              <div>
                <label style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase" }}>Phone Number</label>
                {isEditingProfile ? (
                  <input type="text" value={editForm.phone_number || ""} onChange={(e) => setEditForm({...editForm, phone_number: e.target.value})} style={{ width: "100%", padding: "8px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--neon-blue)", color: "#fff", borderRadius: "4px", marginTop: "4px", outline: "none", fontFamily: "var(--font-mono)", fontSize: "14px" }} />
                ) : (
                  <div style={{ fontSize: "14px" }}>{user?.phone_number || "+1 (555) 000-0000"}</div>
                )}
              </div>
              
              <div>
                <label style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase" }}>Age</label>
                {isEditingProfile ? (
                  <input type="number" value={editForm.age || ""} onChange={(e) => setEditForm({...editForm, age: e.target.value})} style={{ width: "100%", padding: "8px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--neon-blue)", color: "#fff", borderRadius: "4px", marginTop: "4px", outline: "none", fontFamily: "var(--font-mono)", fontSize: "14px" }} />
                ) : (
                  <div style={{ fontSize: "14px" }}>{user?.age || "24"}</div>
                )}
              </div>
              
              <div>
                <label style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase" }}>Combat Rank</label>
                <div style={{ fontSize: "14px", color: "var(--neon-yellow)" }}>{user?.rank || "Diamond Tier IV"}</div>
              </div>

              <div>
                <label style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase" }}>Combat Points</label>
                <div style={{ fontSize: "14px", color: "var(--neon-pink)", fontWeight: "bold" }}>{user?.points || "12,450 XP"}</div>
              </div>
            </div>
            
          </div>
        </div>
      )}

    </>
  );
}

export default App;

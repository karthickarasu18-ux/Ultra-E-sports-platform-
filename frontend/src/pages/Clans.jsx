import { useState, useEffect, useRef } from "react";
import { 
  Swords, 
  Users, 
  Award, 
  CheckSquare, 
  MessageSquare, 
  ShieldAlert, 
  Plus, 
  Check, 
  X, 
  ChevronRight,
  TrendingUp,
  UserPlus,
  Search
} from "lucide-react";
import socket from "../services/socket";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID
const LOCAL_USERNAME = "CRIMSON_KNIGHT";

function Clans() {
  const [dbStatus, setDbStatus] = useState("checking");
  const [activeTab, setActiveTab] = useState("dashboard"); // dashboard, browse, chat
  const [clansList, setClansList] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyClanId, setApplyClanId] = useState("");
  const [applyMessage, setApplyMessage] = useState("");

  // My Clan details state (initialized to a default mock or sync'd)
  const [myClan, setMyClan] = useState({
    clan_id: "c7777777-7777-7777-7777-777777777777",
    name: "CYBER_ELITE",
    description: "The primary cyber esports alliance on the platform.",
    xp: 850,
    level: 1,
    role: "owner", // owner, officer, member
    members: [
      { user_id: LOCAL_USER_ID, username: LOCAL_USERNAME, role: "owner" },
      { user_id: "u2", username: "XENON_WARRIOR", role: "officer" },
      { user_id: "u3", username: "ZERO_COOL", role: "member" }
    ],
    applications: [
      { application_id: "a1", user_id: "u4", username: "NEON_VIPER", message: "Hey, I play daily and am Diamond rank! Let me join." }
    ],
    achievements: [
      { title: "Rising Force", description: "Reach Clan Level 2 (1,000+ XP)" }
    ]
  });

  // Daily checkin state
  const [checkedIn, setCheckedIn] = useState(false);

  // Global Chat state
  const [chatMessages, setChatMessages] = useState([
    { username: "XENON_WARRIOR", message: "What time is the tournament bracket starting?", timestamp: "11:20" },
    { username: "ZERO_COOL", message: "Let's run some matches and level up the guild XP!", timestamp: "11:25" }
  ]);
  const [messageText, setMessageText] = useState("");
  const chatEndRef = useRef(null);

  // Connect WebSockets for Clan Chat
  useEffect(() => {
    // Join isolated websocket room for our clan
    const joinRoomPayload = {
      action: "join",
      room: `clan_${myClan.clan_id}`
    };

    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(joinRoomPayload));
    } else {
      socket.onopen = () => {
        socket.send(JSON.stringify(joinRoomPayload));
      };
    }

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "message" && data.room === `clan_${myClan.clan_id}`) {
          setChatMessages(prev => [...prev, {
            username: data.username,
            message: data.message,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }]);
        }
      } catch (err) {
        // Fallback for raw text broadcasts
        console.log("WebSocket text message received:", event.data);
      }
    };

    return () => {
      // Clean socket overrides on unmount
      socket.onmessage = null;
    };
  }, [myClan.clan_id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Scout Contracts
  const [showScoutModal, setShowScoutModal] = useState(false);
  const [scoutPlayerId, setScoutPlayerId] = useState("");
  const [scoutRole, setScoutRole] = useState("");
  const [scoutSalary, setScoutSalary] = useState("");

  let storedUser = {};
  try {
    const userStr = localStorage.getItem("user");
    if (userStr && userStr !== "undefined") {
      storedUser = JSON.parse(userStr);
    }
  } catch (e) {
    console.error(e);
  }
  const isAdmin = storedUser?.role === "admin";

  const handleDeleteClan = async (clanId) => {
    if (!window.confirm("Are you sure you want to delete this clan? This action cannot be undone.")) return;
    try {
      const res = await fetch(`${API_BASE}/clans/${clanId}`, { method: "DELETE" });
      if (res.ok) {
        alert("Clan deleted successfully!");
        loadData();
      } else {
        alert("Failed to delete clan.");
      }
    } catch (err) {
      console.error("Delete clan error", err);
    }
  };

  const loadData = async () => {
    try {
      const hResp = await fetch(`http://127.0.0.1:8000/health`);
      if (!hResp.ok) throw new Error("Offline");
      setDbStatus("online");

      // Fetch clans list
      const cResp = await fetch(`${API_BASE}/clans`);
      const cList = await cResp.json();
      setClansList(cList);

      // Try to load user's actual clan if exists
      try {
        const myClanResp = await fetch(`${API_BASE}/clans/user/${LOCAL_USER_ID}`);
        if (myClanResp.ok) {
          const details = await myClanResp.json();
          const firstClanId = details.clan_id;
          
          // Fetch applications and achievements
          const appsResp = await fetch(`${API_BASE}/clans/${firstClanId}/applications`);
          const apps = await appsResp.json();

          const achResp = await fetch(`${API_BASE}/clans/${firstClanId}/achievements`);
          const achs = await achResp.json();

          setMyClan({
            clan_id: details.clan_id,
            name: details.name,
            description: details.description,
            xp: details.xp,
            level: details.level,
            role: details.role,
            members: details.members,
            applications: apps,
            achievements: achs
          });
        }
      } catch (err) {
        console.error("Error fetching user's clan details:", err);
      }
    } catch (err) {
      setDbStatus("offline");
      // Fallback clans list
      setClansList([
        { clan_id: myClan.clan_id, name: myClan.name, description: myClan.description, xp: myClan.xp, level: myClan.level, members: myClan.members.length },
        { clan_id: "c2", name: "VOID_SQUAD", description: "Stealth ninja competitive team.", xp: 320, level: 1, members: 4 }
      ]);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCheckIn = async () => {
    if (dbStatus === "online") {
      try {
        const resp = await fetch(`${API_BASE}/clans/${myClan.clan_id}/check-in?user_id=${LOCAL_USER_ID}`, {
          method: "POST"
        });
        if (resp.ok) {
          const data = await resp.json();
          setCheckedIn(true);
          setMyClan(prev => ({ ...prev, xp: data.clan_xp, level: Math.floor(data.clan_xp / 1000) + 1 }));
          loadData();
        } else {
          const err = await resp.json();
          alert(err.detail);
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      // Simulated Check-in
      setCheckedIn(true);
      setMyClan(prev => {
        const nextXp = prev.xp + 10;
        return {
          ...prev,
          xp: nextXp,
          level: Math.floor(nextXp / 1000) + 1,
          achievements: nextXp >= 1000 && !prev.achievements.some(a => a.title === "Rising Force")
            ? [...prev.achievements, { title: "Rising Force", description: "Reach Clan Level 2 (1,000+ XP)" }]
            : prev.achievements
        };
      });
      alert("Simulated check-in successful! +10 XP awarded to clan.");
    }
  };

  const handleAppResponse = async (appId, response) => {
    if (dbStatus === "online") {
      try {
        await fetch(`${API_BASE}/clans/applications/${appId}/respond`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ response })
        });
        loadData();
      } catch (err) {
        console.error(err);
      }
    } else {
      // Local simulation
      if (response === "approved") {
        const app = myClan.applications.find(a => a.application_id === appId);
        setMyClan(prev => ({
          ...prev,
          applications: prev.applications.filter(a => a.application_id !== appId),
          members: [...prev.members, { user_id: app.user_id, username: app.username, role: "member" }],
          xp: prev.xp + 50,
          level: Math.floor((prev.xp + 50) / 1000) + 1
        }));
        alert(`Approved ${app?.username}! Added to roster.`);
      } else {
        setMyClan(prev => ({
          ...prev,
          applications: prev.applications.filter(a => a.application_id !== appId)
        }));
      }
    }
  };

  const handleMemberRoleUpdate = async (userId, newRole) => {
    if (dbStatus === "online") {
      try {
        await fetch(`${API_BASE}/clans/${myClan.clan_id}/members/${userId}/role`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: newRole })
        });
        loadData();
      } catch (err) {
        console.error(err);
      }
    } else {
      // Local simulation
      if (newRole === "kick") {
        setMyClan(prev => ({
          ...prev,
          members: prev.members.filter(m => m.user_id !== userId)
        }));
      } else {
        setMyClan(prev => ({
          ...prev,
          members: prev.members.map(m => m.user_id === userId ? { ...m, role: newRole } : m)
        }));
      }
    }
  };

  const handleOfferContract = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/contracts/offer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player_id: scoutPlayerId,
          clan_id: myClan.clan_id,
          team_name: myClan.name,
          role: scoutRole,
          salary: scoutSalary
        })
      });
      if (res.ok) {
        alert("Contract offer successfully dispatched to the player!");
        setShowScoutModal(false);
        setScoutRole("");
        setScoutSalary("");
      } else {
        const err = await res.json();
        alert(`Error: ${err.detail}`);
      }
    } catch (err) {
      alert("Network Error: Could not dispatch contract offer.");
    }
  };

  const handleCreateClan = async (e) => {
    e.preventDefault();
    const cName = prompt("Enter Guild Name (e.g. ALPHA_SQUAD):");
    const cDesc = prompt("Enter Guild Description:");
    const cBanner = prompt("Enter Guild Banner Image URL (optional):");
    if (!cName || !cDesc) return;

    if (dbStatus === "online") {
      try {
        await fetch(`${API_BASE}/clans/create`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: cName,
            description: cDesc,
            owner_id: LOCAL_USER_ID,
            banner_url: cBanner || null
          })
        });
        loadData();
      } catch (err) {
        console.error(err);
      }
    } else {
      alert("Simulating guild creation. Reloading directories...");
      setClansList(prev => [
        ...prev,
        { clan_id: Math.random().toString(), name: cName, description: cDesc, xp: 0, level: 1, members: 1 }
      ]);
    }
  };

  const handleSendChatMessage = () => {
    if (!messageText.trim()) return;

    const chatPayload = {
      action: "message",
      room: `clan_${myClan.clan_id}`,
      username: LOCAL_USERNAME,
      message: messageText
    };

    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(chatPayload));
    }

    // Append locally in case echo is slow/offline
    setChatMessages(prev => [...prev, {
      username: LOCAL_USERNAME,
      message: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);

    setMessageText("");
  };

  const submitApplication = async (e) => {
    e.preventDefault();
    if (!applyMessage.trim()) {
      alert("Please enter a short application message.");
      return;
    }
    
    if (dbStatus === "online") {
      try {
        const resp = await fetch(`${API_BASE}/clans/${applyClanId}/apply`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: LOCAL_USER_ID, message: applyMessage })
        });
        const data = await resp.json();
        if (!resp.ok) {
          alert(`Error: ${data.detail || data.message || "Failed to submit application"}`);
        } else {
          alert(data.message || "Application submitted!");
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      alert("Join application simulated! The guild officers have been notified.");
    }

    setApplyModalOpen(false);
    setApplyClanId("");
    setApplyMessage("");
  };

  const handleLeaveClan = async () => {
    const confirmLeave = window.confirm("Are you sure you want to leave this clan? If you are the owner, the clan will be disbanded.");
    if (!confirmLeave) return;

    if (dbStatus === "online") {
      try {
        const resp = await fetch(`${API_BASE}/clans/${myClan.clan_id}/leave`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clan_id: myClan.clan_id, user_id: LOCAL_USER_ID })
        });
        const data = await resp.json();
        if (resp.ok) {
          alert(data.message);
          
          // Reset local clan state to default
          setMyClan({
            clan_id: "default-mock",
            name: "No Clan",
            description: "You are not currently in a clan.",
            xp: 0,
            level: 1,
            role: "none",
            members: [],
            applications: [],
            achievements: []
          });

          // Reload data from backend
          loadData();
        } else {
          alert(`Error: ${data.detail || data.message || "Failed to leave clan"}`);
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      alert("Leave action simulated!");
    }
  };

  const handleUpdateBanner = async (url) => {
    if (dbStatus === "online") {
      try {
        const resp = await fetch(`${API_BASE}/clans/${myClan.clan_id}/banner`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ banner_url: url })
        });
        if (resp.ok) {
          loadData();
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      setMyClan(prev => ({ ...prev, banner_url: url }));
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="text-neon-purple" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <Swords className="text-neon-purple" style={{ width: "24px", height: "24px" }} />
            Guilds & Clans Workspace
          </h1>
          <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 3: Clan applications, daily XP check-ins, achievements unlocking, and isolated WebSockets chat rooms</p>
        </div>

        {/* Database Status */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {dbStatus === "online" ? (
            <div className="rank-badge diamond" style={{ fontSize: "12px" }}>
              CLAN LOGGED IN POSTGRES
            </div>
          ) : (
            <div className="rank-badge immortal" style={{ fontSize: "12px" }}>
              GUILDS OFFLINE (SIMULATOR ACTIVE)
            </div>
          )}
        </div>
      </div>

      {/* Roster / Browse Tabs */}
      <div style={{ display: "flex", gap: "10px" }}>
        <button 
          onClick={() => setActiveTab("dashboard")} 
          className={`cyber-btn ${activeTab === "dashboard" ? "" : "pink"}`}
          style={{ background: activeTab === "dashboard" ? "var(--neon-purple)" : "transparent", borderColor: "var(--neon-purple)", color: activeTab === "dashboard" ? "#000" : "var(--neon-purple)" }}
        >
          My Guild Dashboard
        </button>
        <button 
          onClick={() => setActiveTab("browse")} 
          className={`cyber-btn ${activeTab === "browse" ? "" : "pink"}`}
          style={{ background: activeTab === "browse" ? "var(--neon-blue)" : "transparent", borderColor: "var(--neon-blue)", color: activeTab === "browse" ? "#000" : "var(--neon-blue)" }}
        >
          Browse Clans Directory
        </button>
        <button 
          onClick={() => setActiveTab("chat")} 
          className={`cyber-btn ${activeTab === "chat" ? "" : "pink"}`}
          style={{ background: activeTab === "chat" ? "var(--neon-pink)" : "transparent", borderColor: "var(--neon-pink)", color: activeTab === "chat" ? "#000" : "var(--neon-pink)" }}
        >
          Secure Clan Comm Net
        </button>
        <button 
          onClick={() => setActiveTab("scout")} 
          className={`cyber-btn ${activeTab === "scout" ? "" : "pink"}`}
          style={{ background: activeTab === "scout" ? "var(--neon-green)" : "transparent", borderColor: "var(--neon-green)", color: activeTab === "scout" ? "#000" : "var(--neon-green)" }}
        >
          Scouting Desk
        </button>

        <button onClick={handleCreateClan} className="cyber-btn" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "6px" }}>
          <Plus size={16} />
          Create New Clan
        </button>
      </div>

      {/* Main View Grid */}
      {activeTab === "dashboard" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "32px" }}>
          
          {/* Left panel: Clan Level and daily checkin */}
          <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
            
            {/* XP and Level Card */}
            <div className="glass-card" style={{ position: "relative", overflow: "hidden" }}>
              {myClan.banner_url && (
                <div style={{
                  position: "absolute",
                  top: 0, left: 0, right: 0, height: "120px",
                  backgroundImage: `url(${myClan.banner_url})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  opacity: 0.3,
                  zIndex: 0,
                  maskImage: "linear-gradient(to bottom, black 0%, transparent 100%)",
                  WebkitMaskImage: "linear-gradient(to bottom, black 0%, transparent 100%)"
                }} />
              )}
              <div style={{ position: "relative", zIndex: 1 }}>
                <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>{myClan.name} Status</span>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    {myClan.clan_id !== "c7777777-7777-7777-7777-777777777777" && myClan.role !== "none" && (
                       <button onClick={handleLeaveClan} className="cyber-btn pink" style={{ padding: "4px 8px", fontSize: "11px" }}>
                         Leave Guild
                       </button>
                    )}
                    <span className="rank-badge platinum">LVL {myClan.level}</span>
                  </div>
                </h3>

                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>{myClan.description}</p>
                
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Clan XP Points</span>
                  <span className="text-neon-purple" style={{ fontWeight: "bold" }}>{myClan.xp} XP</span>
                </div>

                {/* Level Progress */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "6px" }}>
                    <span style={{ color: "var(--text-muted)" }}>Level progression</span>
                    <span>{myClan.xp % 1000} / 1000 XP</span>
                  </div>
                  <div style={{ width: "100%", height: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ 
                      width: `${(myClan.xp % 1000) / 10}%`, 
                      height: "100%", 
                      background: "linear-gradient(90deg, var(--neon-purple), var(--neon-pink))",
                      boxShadow: "0 0 8px var(--neon-purple)"
                    }} />
                  </div>
                </div>

                <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", margin: "8px 0" }} />

                {/* Daily Checkin */}
                {!checkedIn ? (
                  <button onClick={handleCheckIn} className="cyber-btn" style={{ width: "100%", padding: "12px", display: "flex", justifyContent: "center" }}>
                    Log Daily Guild Check-in (+10 XP)
                  </button>
                ) : (
                  <div className="rank-badge silver" style={{ width: "100%", textAlign: "center", boxSizing: "border-box" }}>
                    CHECK-IN LOGGED FOR TODAY
                  </div>
                )}
                
                {(myClan.role === "owner" || myClan.role === "officer") && (
                  <button 
                    onClick={() => {
                      const url = prompt("Enter new banner image URL:", myClan.banner_url || "");
                      if (url) handleUpdateBanner(url);
                    }}
                    className="cyber-btn pink"
                    style={{ width: "100%", fontSize: "12px" }}
                  >
                    Update Guild Banner
                  </button>
                )}
              </div>
            </div>
          </div>

            {/* Achievements Card */}
            <div className="glass-card pink">
              <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Award size={16} className="text-neon-pink" />
                Unlocked Achievements
              </h3>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {myClan.achievements.length > 0 ? (
                  myClan.achievements.map((ach, idx) => (
                    <div 
                      key={idx} 
                      style={{
                        padding: "10px 14px",
                        background: "rgba(255,255,255,0.02)",
                        borderLeft: "2px solid var(--neon-pink)",
                        borderRadius: "2px"
                      }}
                    >
                      <div style={{ fontWeight: "bold", color: "#fff", fontSize: "14px" }}>{ach.title}</div>
                      <div style={{ color: "var(--text-muted)", fontSize: "11px", marginTop: "4px" }}>{ach.description}</div>
                    </div>
                  ))
                ) : (
                  <span style={{ color: "var(--text-muted)", fontSize: "14px" }}>No milestone achievements unlocked yet. Recruit members to level up!</span>
                )}
              </div>
            </div>

          </div>

          {/* Right panel: Roster & Application checks */}
          <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
            
            {/* Roster management */}
            <div>
              <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Users size={16} className="text-neon-blue" />
                Guild Roster ({myClan.members.length} members)
              </h3>

              <table className="cyber-table">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {myClan.members.map((member) => (
                    <tr key={member.user_id}>
                      <td style={{ fontWeight: "bold" }}>{member.username} {member.user_id === LOCAL_USER_ID && "(YOU)"}</td>
                      <td>
                        <span className={`rank-badge ${member.role === "owner" ? "immortal" : member.role === "officer" ? "diamond" : "silver"}`} style={{ fontSize: "10px", padding: "2px 6px" }}>
                          {member.role}
                        </span>
                      </td>
                      <td>
                        {myClan.role === "owner" && member.user_id !== LOCAL_USER_ID && (
                          <div style={{ display: "flex", gap: "8px" }}>
                            {member.role === "member" ? (
                              <button onClick={() => handleMemberRoleUpdate(member.user_id, "officer")} className="cyber-btn" style={{ padding: "4px 8px", fontSize: "10px" }}>
                                Promote
                              </button>
                            ) : (
                              <button onClick={() => handleMemberRoleUpdate(member.user_id, "member")} className="cyber-btn" style={{ padding: "4px 8px", fontSize: "10px", borderColor: "var(--neon-purple)", color: "var(--neon-purple)" }}>
                                Demote
                              </button>
                            )}
                            <button onClick={() => handleMemberRoleUpdate(member.user_id, "kick")} className="cyber-btn pink" style={{ padding: "4px 8px", fontSize: "10px" }}>
                              Kick
                            </button>
                          </div>
                        )}
                        {myClan.role !== "owner" && <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>None</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Application queue */}
            {(myClan.role === "owner" || myClan.role === "officer") && (
              <div>
                <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <UserPlus size={16} className="text-neon-yellow" />
                  Recruitment applications ({myClan.applications.length})
                </h3>

                {myClan.applications.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {myClan.applications.map((app) => (
                      <div 
                        key={app.application_id}
                        style={{
                          padding: "14px",
                          background: "rgba(0,0,0,0.2)",
                          border: "1px solid rgba(var(--neon-blue-rgb), 0.1)",
                          borderRadius: "4px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center"
                        }}
                      >
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <span style={{ fontWeight: "bold", color: "#fff" }}>{app.username}</span>
                          <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>"{app.message}"</span>
                        </div>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button onClick={() => handleAppResponse(app.application_id, "approved")} className="cyber-btn" style={{ padding: "6px", display: "flex" }}>
                            <Check size={14} />
                          </button>
                          <button onClick={() => handleAppResponse(app.application_id, "rejected")} className="cyber-btn pink" style={{ padding: "6px", display: "flex" }}>
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>No pending join requests.</span>
                )}
              </div>
            )}

          </div>

        </div>
      )}

      {activeTab === "browse" && (
        <div className="glass-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h3 style={{ fontSize: "16px", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
              <TrendingUp size={18} className="text-neon-blue" />
              Global Guilds Directory (XP Standings)
            </h3>
            
            <div style={{ display: "flex", alignItems: "center", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(var(--neon-blue-rgb), 0.3)", borderRadius: "4px", padding: "6px 12px", width: "250px" }}>
              <Search size={14} className="text-neon-blue" style={{ marginRight: "8px" }} />
              <input 
                type="text" 
                placeholder="Search guilds..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ background: "transparent", border: "none", outline: "none", color: "#fff", fontSize: "13px", width: "100%" }}
              />
            </div>
          </div>

          <table className="cyber-table">
            <thead>
              <tr>
                <th>Guild Name</th>
                <th>Description</th>
                <th>Level</th>
                <th>Total XP</th>
                <th>Members</th>
                <th>Join Action</th>
              </tr>
            </thead>
            <tbody>
              {clansList
                .filter(clan => clan.name.toLowerCase().includes(searchQuery.toLowerCase()) || (clan.description && clan.description.toLowerCase().includes(searchQuery.toLowerCase())))
                .map((clan) => (
                <tr key={clan.clan_id} style={{
                  background: clan.clan_id === myClan.clan_id ? "rgba(var(--neon-purple-rgb), 0.05)" : "transparent"
                }}>
                  <td style={{ fontWeight: "bold", display: "flex", alignItems: "center", gap: "12px" }}>
                    {clan.banner_url ? (
                      <img src={clan.banner_url} alt="Banner" style={{ width: "32px", height: "32px", objectFit: "cover", borderRadius: "4px", border: "1px solid rgba(255,255,255,0.1)" }} />
                    ) : (
                      <div style={{ width: "32px", height: "32px", background: "rgba(255,255,255,0.05)", borderRadius: "4px", border: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Swords size={14} color="var(--neon-blue)" />
                      </div>
                    )}
                    <div>
                      {clan.name} {clan.clan_id === myClan.clan_id && <span style={{ fontSize: "10px", color: "var(--neon-purple)", marginLeft: "4px" }}>(YOURS)</span>}
                    </div>
                  </td>
                  <td style={{ color: "var(--text-muted)", fontSize: "13px" }}>{clan.description}</td>
                  <td>
                    <span className="rank-badge platinum" style={{ fontSize: "10px" }}>LVL {clan.level}</span>
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", fontWeight: "bold" }}>{clan.xp}</td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{clan.members}</td>
                  <td>
                    {clan.clan_id === myClan.clan_id ? (
                      <span style={{ color: "var(--neon-purple)", fontSize: "12px", fontWeight: "bold" }}>MEMBER</span>
                    ) : (
                      <button 
                        onClick={() => {
                          setApplyClanId(clan.clan_id);
                          setApplyMessage("");
                          setApplyModalOpen(true);
                        }} 
                        className="cyber-btn" 
                        style={{ padding: "4px 8px", fontSize: "11px" }}
                      >
                        Apply to Join
                      </button>
                    )}
                    {(isAdmin || clan.owner_id === LOCAL_USER_ID) && (
                      <button 
                        onClick={() => handleDeleteClan(clan.clan_id || clan.id)}
                        className="cyber-btn" 
                        style={{ padding: "4px 8px", fontSize: "11px", marginLeft: "8px", background: "var(--neon-pink)", color: "#fff", border: "1px solid var(--neon-pink)" }}
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "chat" && (
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", height: "600px", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h3 style={{ fontSize: "16px", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
              <MessageSquare size={16} className="text-neon-pink" />
              Secure Guild Channel: #{myClan.name}_NET
            </h3>
            <button className="cyber-btn" style={{ padding: "6px 16px", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }} onClick={() => {
              window.dispatchEvent(new CustomEvent("start_voice_room", {
                detail: {
                  roomName: `Team Voice: ${myClan.name}`,
                  participants: myClan.members.map(m => ({
                    username: m.username,
                    isMe: m.user_id === LOCAL_USER_ID,
                    isSpeaking: false
                  }))
                }
              }));
            }}>
              Join Team Voice Room
            </button>
          </div>

          {/* Messages display */}
          <div style={{
            flex: 1,
            background: "rgba(0,0,0,0.3)",
            border: "1px solid rgba(var(--neon-blue-rgb), 0.1)",
            borderRadius: "6px",
            padding: "16px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            marginBottom: "20px"
          }}>
            {chatMessages.map((msg, idx) => (
              <div 
                key={idx} 
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignSelf: msg.username === LOCAL_USERNAME ? "flex-end" : "flex-start",
                  maxWidth: "70%"
                }}
              >
                <div style={{ 
                  display: "flex", 
                  gap: "10px", 
                  fontSize: "11px", 
                  color: "var(--text-muted)", 
                  marginBottom: "4px",
                  alignSelf: msg.username === LOCAL_USERNAME ? "flex-end" : "flex-start"
                }}>
                  <span style={{ fontWeight: "bold", color: msg.username === LOCAL_USERNAME ? "var(--neon-purple)" : "var(--neon-blue)" }}>{msg.username}</span>
                  <span>{msg.timestamp}</span>
                </div>
                <div style={{
                  padding: "10px 14px",
                  background: msg.username === LOCAL_USERNAME ? "rgba(var(--neon-purple-rgb), 0.15)" : "rgba(255,255,255,0.03)",
                  border: msg.username === LOCAL_USERNAME ? "1px solid var(--neon-purple)" : "1px solid rgba(255,255,255,0.05)",
                  borderRadius: "4px",
                  color: "#fff",
                  fontSize: "14px"
                }}>
                  {msg.message}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input field */}
          <div style={{ display: "flex", gap: "12px" }}>
            <input
              type="text"
              placeholder={`Send encrypted packet to #${myClan.name}...`}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSendChatMessage();
              }}
              style={{
                flex: 1,
                background: "rgba(0,0,0,0.3)",
                border: "1px solid rgba(var(--neon-pink-rgb), 0.3)",
                borderRadius: "4px",
                padding: "12px 16px",
                color: "#fff",
                fontSize: "14px"
              }}
            />
            <button onClick={handleSendChatMessage} className="cyber-btn pink" style={{ padding: "0 24px" }}>
              Send
            </button>
          </div>
        </div>
      )}

      {/* Scout Desk View */}
      {activeTab === "scout" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Users size={18} className="text-neon-green" />
              Free Agents Directory
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", marginBottom: "20px" }}>Browse unassigned pro players to recruit them into your Guild with formal salary contracts.</p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              {/* Fake list of agents since we don't have a real matching engine right now */}
              {[
                { id: "99a97e73-f8c8-4b12-b6d5-097b0fba43cf", name: "CRIMSON_KNIGHT (You)", kd: "1.8", main: "Rifle Entry" },
                { id: "uuid-2222", name: "PHANTOM_ACE", kd: "1.4", main: "Sniper AWP" },
                { id: "uuid-3333", name: "GHOST_PROTOCOL", kd: "1.9", main: "Support IGL" }
              ].map((agent, idx) => (
                <div key={idx} style={{ padding: "16px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(0, 255, 128, 0.15)", borderRadius: "4px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ fontWeight: "bold", fontSize: "15px" }}>{agent.name}</span>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Main Role: <span style={{ color: "#fff" }}>{agent.main}</span> | K/D: <span className="text-neon-blue">{agent.kd}</span></span>
                  </div>
                  <button onClick={() => { setScoutPlayerId(agent.id); setShowScoutModal(true); }} className="cyber-btn" style={{ padding: "6px 12px", fontSize: "11px", borderColor: "var(--neon-green)", color: "var(--neon-green)" }}>
                    Draft Contract
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Contract Offer Modal */}
      {showScoutModal && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, backdropFilter: "blur(6px)" }}>
          <div className="glass-card" style={{ width: "400px", padding: "30px", border: "1px solid var(--neon-green)", position: "relative" }}>
            <button onClick={() => setShowScoutModal(false)} style={{ position: "absolute", top: "15px", right: "15px", background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}><X size={20} /></button>
            <h2 style={{ color: "var(--neon-green)", display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}><UserPlus /> Draft Guild Contract</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", marginBottom: "20px" }}>Define the signing terms. Once offered, the player must review and sign via their Career Portfolio.</p>
            
            <form onSubmit={handleOfferContract} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", color: "var(--text-muted)" }}>Assigned Roster Role</label>
                <input type="text" required value={scoutRole} onChange={e => setScoutRole(e.target.value)} placeholder="e.g. In-Game Leader (IGL)" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(0,255,128,0.3)", padding: "10px", color: "#fff", borderRadius: "4px" }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", color: "var(--text-muted)" }}>Monthly Salary / Bonus Structure</label>
                <input type="text" required value={scoutSalary} onChange={e => setScoutSalary(e.target.value)} placeholder="e.g. ₹50,000/mo + 20% tournament cut" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(0,255,128,0.3)", padding: "10px", color: "#fff", borderRadius: "4px" }} />
              </div>
              <button type="submit" className="cyber-btn" style={{ marginTop: "10px", padding: "12px", borderColor: "var(--neon-green)", color: "var(--neon-green)" }}>Dispatch Official Offer</button>
            </form>
          </div>
        </div>
      )}

      {/* Apply to Guild Modal */}
      {applyModalOpen && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
          <div className="glass-card" style={{ width: "400px", padding: "30px", border: "1px solid var(--neon-blue)", position: "relative" }}>
            <button onClick={() => setApplyModalOpen(false)} style={{ position: "absolute", top: "15px", right: "15px", background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}><X size={20} /></button>
            <h2 style={{ color: "var(--neon-blue)", display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}><UserPlus /> Join Application</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", marginBottom: "20px" }}>The Guild Officers will review your application message. Introduce yourself!</p>
            
            <form onSubmit={submitApplication} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", color: "var(--text-muted)" }}>Application Message</label>
                <textarea 
                  required 
                  value={applyMessage} 
                  onChange={e => setApplyMessage(e.target.value)} 
                  placeholder="e.g. Hi! I play daily, my rank is Diamond, and I'd love to join your squad for tournaments." 
                  style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(var(--neon-blue-rgb), 0.3)", padding: "10px", color: "#fff", borderRadius: "4px", minHeight: "80px", resize: "vertical" }} 
                />
              </div>
              <button type="submit" className="cyber-btn" style={{ marginTop: "10px", padding: "12px", borderColor: "var(--neon-blue)", color: "var(--neon-blue)" }}>Send Application</button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Clans;

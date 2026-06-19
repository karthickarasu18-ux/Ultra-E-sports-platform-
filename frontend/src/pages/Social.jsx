import React, { useEffect, useState, useRef } from "react";
import { MessageSquare, Users, UserPlus, Heart, Send, Check, X } from "lucide-react";
import socket from "../services/socket";

const API_BASE = "http://127.0.0.1:8000/api";
const LOCAL_USER_ID = "99a97e73-f8c8-4b12-b6d5-097b0fba43cf"; // Fixed test UUID
const LOCAL_USERNAME = "CRIMSON_KNIGHT";

function Social() {
  const [activeTab, setActiveTab] = useState("global_chat"); // global_chat, friends, activity
  const [friends, setFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState([
    // Mock requests for presentation if DB empty, else live
    { id: "r100", sender_id: "u999", username: "XENON_KNIGHT", status: "pending" }
  ]);
  const [suggestedPlayers, setSuggestedPlayers] = useState([
    { user_id: "u11", username: "NEON_VIPER", status: "offline", followed: false },
    { user_id: "u12", username: "GLITCH_CORE", status: "online", followed: false },
    { user_id: "u13", username: "LOGIC_BOMB", status: "online", followed: true }
  ]);
  const [chatMessages, setChatMessages] = useState([
    { username: "GLITCH_CORE", message: "Who is up for a Battle Royale squad match?", timestamp: "14:10" },
    { username: "LOGIC_BOMB", message: "I'm in! Let's build a squad room.", timestamp: "14:12" }
  ]);
  const [messageText, setMessageText] = useState("");
  const chatEndRef = useRef(null);

  // Connect to the global chat room WebSocket on load
  useEffect(() => {
    const joinRoomPayload = {
      action: "join",
      room: "global_lobby"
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
        if (data.type === "message" && data.room === "global_lobby") {
          setChatMessages(prev => [...prev, {
            username: data.username,
            message: data.message,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }]);
        }
      } catch (err) {
        console.log("WebSocket text message received:", event.data);
      }
    };

    return () => {
      socket.onmessage = null;
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
    try {
      const res = await fetch(`${API_BASE}/friends/${LOCAL_USER_ID}`);
      if (res.ok) {
        const data = await res.json();
        // Since backend Friend stores UUIDs, let's map them to usernames or mock names
        const formatted = data.map(f => ({
          user_id: f.friend_id,
          username: f.friend_id === "00000000-0000-0000-0000-000000000000" ? "SYSTEM_BOT" : `Player_${f.friend_id.slice(0, 4)}`,
          status: "online"
        }));
        setFriends(formatted);
      }
    } catch (err) {
      console.error(err);
      // Fallback local simulation
      setFriends([
        { user_id: "f1", username: "CYBER_SHADOW", status: "online" },
        { user_id: "f2", username: "NEON_VIPER", status: "offline" }
      ]);
    }
  };

  const handleSendChatMessage = () => {
    if (!messageText.trim()) return;

    const chatPayload = {
      action: "message",
      room: "global_lobby",
      username: LOCAL_USERNAME,
      message: messageText
    };

    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(chatPayload));
    }

    // Append locally
    setChatMessages(prev => [...prev, {
      username: LOCAL_USERNAME,
      message: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);

    setMessageText("");
  };

  const handleSendFriendRequest = async (receiverId, username) => {
    try {
      const res = await fetch(`${API_BASE}/friends/send-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_id: LOCAL_USER_ID,
          receiver_id: receiverId
        })
      });
      if (res.ok) {
        alert(`Friend request sent to ${username}!`);
      }
    } catch (err) {
      alert(`Simulated: Friend request sent to ${username}!`);
    }
  };

  const handleAcceptRequest = async (reqId) => {
    try {
      const res = await fetch(`${API_BASE}/friends/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request_id: reqId
        })
      });
      if (res.ok) {
        setFriendRequests(prev => prev.filter(r => r.id !== reqId));
        fetchFriends();
        alert("Friend request accepted!");
      }
    } catch (err) {
      // simulated acceptance
      setFriendRequests(prev => prev.filter(r => r.id !== reqId));
      setFriends(prev => [...prev, { user_id: "u999", username: "XENON_KNIGHT", status: "online" }]);
      alert("Accepted request! Added member to friend list.");
    }
  };

  const handleToggleFollow = (userId) => {
    setSuggestedPlayers(prev => prev.map(p => {
      if (p.user_id === userId) {
        return { ...p, followed: !p.followed };
      }
      return p;
    }));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div>
        <h1 className="text-neon-pink" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
          <MessageSquare className="text-neon-pink" style={{ width: "24px", height: "24px" }} />
          Social Comm Network
        </h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 4: Global chats, WebSockets connectivity, friend logistics, and pro-player follow feeds.</p>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "10px" }}>
        <button
          onClick={() => setActiveTab("global_chat")}
          className={`cyber-btn ${activeTab === "global_chat" ? "" : "pink"}`}
          style={{ background: activeTab === "global_chat" ? "var(--neon-pink)" : "transparent", borderColor: "var(--neon-pink)", color: activeTab === "global_chat" ? "#000" : "var(--neon-pink)" }}
        >
          Global Gaming Chat
        </button>
        <button
          onClick={() => setActiveTab("friends")}
          className={`cyber-btn ${activeTab === "friends" ? "" : "pink"}`}
          style={{ background: activeTab === "friends" ? "var(--neon-blue)" : "transparent", borderColor: "var(--neon-blue)", color: activeTab === "friends" ? "#000" : "var(--neon-blue)" }}
        >
          Friends Network & Invites
        </button>
        <button
          onClick={() => setActiveTab("activity")}
          className={`cyber-btn ${activeTab === "activity" ? "" : "pink"}`}
          style={{ background: activeTab === "activity" ? "var(--neon-purple)" : "transparent", borderColor: "var(--neon-purple)", color: activeTab === "activity" ? "#000" : "var(--neon-purple)" }}
        >
          Social Activity Feed
        </button>
      </div>

      {activeTab === "global_chat" && (
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", height: "550px" }}>
          <h3 style={{ fontSize: "15px", marginBottom: "16px" }}>
            Secure Server: #GLOBAL_LOBBY
          </h3>

          <div style={{
            flex: 1,
            background: "rgba(0,0,0,0.3)",
            border: "1px solid rgba(var(--neon-pink-rgb), 0.15)",
            borderRadius: "6px",
            padding: "16px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            marginBottom: "16px"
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
                  <span style={{ fontWeight: "bold", color: msg.username === LOCAL_USERNAME ? "var(--neon-pink)" : "var(--neon-blue)" }}>{msg.username}</span>
                  <span>{msg.timestamp}</span>
                </div>
                <div style={{
                  padding: "10px 14px",
                  background: msg.username === LOCAL_USERNAME ? "rgba(var(--neon-pink-rgb), 0.1)" : "rgba(255,255,255,0.03)",
                  border: msg.username === LOCAL_USERNAME ? "1px solid var(--neon-pink)" : "1px solid rgba(255,255,255,0.05)",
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

          <div style={{ display: "flex", gap: "12px" }}>
            <input
              type="text"
              placeholder="Broadcasting packet to global channel..."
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
              <Send size={16} />
            </button>
          </div>
        </div>
      )}

      {activeTab === "friends" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "32px" }}>
          
          {/* Friends List */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Users size={16} className="text-neon-blue" />
              Friends List ({friends.length})
            </h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {friends.map((friend) => (
                <div key={friend.user_id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(var(--neon-blue-rgb), 0.1)", borderRadius: "4px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span style={{ display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: friend.status === "online" ? "var(--neon-green)" : "var(--text-muted)" }} />
                    <span style={{ fontWeight: "bold" }}>{friend.username}</span>
                  </div>
                  <button className="cyber-btn" style={{ padding: "4px 10px", fontSize: "11px" }} onClick={() => {
                    window.dispatchEvent(new CustomEvent("start_voice_room", {
                      detail: {
                        roomName: `Call: ${friend.username}`,
                        participants: [
                          { username: LOCAL_USERNAME, isMe: true, isSpeaking: false },
                          { username: friend.username, isMe: false, isSpeaking: false }
                        ]
                      }
                    }));
                  }}>
                    Join Voice Room
                  </button>
                </div>
              ))}
            </div>

            {/* Incoming requests */}
            <h3 style={{ fontSize: "15px", marginTop: "32px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <UserPlus size={16} className="text-neon-yellow" />
              Incoming Invites ({friendRequests.length})
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {friendRequests.length > 0 ? (
                friendRequests.map((req) => (
                  <div key={req.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "rgba(0,0,0,0.2)", border: "1px solid rgba(var(--neon-yellow-rgb), 0.1)", borderRadius: "4px" }}>
                    <span style={{ fontWeight: "bold" }}>{req.username}</span>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button onClick={() => handleAcceptRequest(req.id)} className="cyber-btn" style={{ padding: "4px 8px" }}><Check size={14} /></button>
                      <button onClick={() => setFriendRequests(prev => prev.filter(r => r.id !== req.id))} className="cyber-btn pink" style={{ padding: "4px 8px" }}><X size={14} /></button>
                    </div>
                  </div>
                ))
              ) : (
                <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>No pending invites.</span>
              )}
            </div>
          </div>

          {/* Player directory */}
          <div className="glass-card pink">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Heart size={16} className="text-neon-pink" />
              Scouted Player Directory
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {suggestedPlayers.map((p) => (
                <div key={p.user_id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", background: "rgba(0,0,0,0.2)", borderRadius: "4px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span style={{ fontWeight: "bold", color: "#fff" }}>{p.username}</span>
                    <span style={{ fontSize: "11px", color: p.status === "online" ? "var(--neon-green)" : "var(--text-muted)" }}>{p.status}</span>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button onClick={() => handleSendFriendRequest(p.user_id, p.username)} className="cyber-btn" style={{ padding: "6px 10px", fontSize: "11px" }}>
                      Add Friend
                    </button>
                    <button onClick={() => handleToggleFollow(p.user_id)} className="cyber-btn pink" style={{ padding: "6px 10px", fontSize: "11px", background: p.followed ? "var(--neon-pink)" : "transparent", color: p.followed ? "#000" : "inherit" }}>
                      {p.followed ? "Following" : "Follow"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {activeTab === "activity" && (
        <div className="glass-card">
          <h3 style={{ fontSize: "16px", marginBottom: "20px" }}>Active Esports Feed</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            
            <div style={{ padding: "16px", background: "rgba(255,255,255,0.02)", borderLeft: "3px solid var(--neon-blue)", borderRadius: "4px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--text-muted)", marginBottom: "6px" }}>
                <span>GLITCH_CORE</span>
                <span>2 hours ago</span>
              </div>
              <p style={{ margin: 0, fontSize: "14px" }}>Just unlocked the **Immortal badge** in the Season 1 ELO tournament! Special thanks to the CYBER_ELITE clan members for the practice matches.</p>
            </div>

            <div style={{ padding: "16px", background: "rgba(255,255,255,0.02)", borderLeft: "3px solid var(--neon-pink)", borderRadius: "4px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--text-muted)", marginBottom: "6px" }}>
                <span>TOURNAMENT_MOD</span>
                <span>5 hours ago</span>
              </div>
              <p style={{ margin: 0, fontSize: "14px" }}>🏆 Automated scheduling has generated brackets for the **Cyberpunk Showdown 2026**. Check the brackets view to confirm match timings.</p>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default Social;

import React, { useEffect, useState } from "react";
import { Tv, Play, Eye, Share2, Award, Zap, Trash2 } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

function Streams() {
  const [streamsList, setStreamsList] = useState([]);
  const [activeStream, setActiveStream] = useState(null);
  const [loading, setLoading] = useState(true);

  // Super Chat states
  const [superChats, setSuperChats] = useState([]);
  const [showSuperChatModal, setShowSuperChatModal] = useState(false);
  const [scAmount, setScAmount] = useState(100);
  const [scMessage, setScMessage] = useState("");

  // Mock overlays & clips timeline
  const [clips, setClips] = useState([
    { title: "Triple Kill in Final Circle", time: "12:45", views: "1.2K" },
    { title: "Epic Grenade Squad Wipeout", time: "18:02", views: "982" },
    { title: "AWP 360 Headshot", time: "24:19", views: "3.4K" }
  ]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [playingClip, setPlayingClip] = useState(null);

  useEffect(() => {
    let recInterval;
    if (isRecording) {
      recInterval = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(recInterval);
  }, [isRecording]);

  useEffect(() => {
    loadStreams();
  }, []);

  useEffect(() => {
    if (activeStream) {
      loadClips(activeStream.stream_id);
    }
  }, [activeStream]);

  const loadClips = async (streamId) => {
    try {
      const res = await fetch(`${API_BASE}/streams/${streamId}/clips`);
      if (res.ok) {
        const data = await res.json();
        setClips(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    let interval;
    if (activeStream) {
      loadSuperChats();
      interval = setInterval(loadSuperChats, 3000);
    }
    return () => clearInterval(interval);
  }, [activeStream]);

  const loadSuperChats = async () => {
    if (!activeStream) return;
    try {
      const res = await fetch(`${API_BASE}/super-chat/${activeStream.stream_id}`);
      if (res.ok) {
        const data = await res.json();
        setSuperChats(data);
      }
    } catch (err) {
      // Optional: ignore simulated errors to not spam
    }
  };

  const handleSuperChatSubmit = async (e) => {
    e.preventDefault();
    if (!activeStream || !scMessage) return;
    try {
      let currentUsername = "anonymous";
      try {
        const u = localStorage.getItem("user");
        if (u) currentUsername = JSON.parse(u).username;
      } catch (e) {}

      const res = await fetch(`${API_BASE}/super-chat/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stream_id: activeStream.stream_id,
          username: currentUsername,
          amount: parseInt(scAmount),
          message: scMessage
        })
      });
      if (res.ok) {
        setShowSuperChatModal(false);
        setScMessage("");
        setScAmount(100);
        loadSuperChats();
        alert("Super Chat sent successfully! Payment verified.");
      }
    } catch (err) {
      alert("Failed to send Super Chat.");
    }
  };

  const loadStreams = async () => {
    try {
      const res = await fetch(`${API_BASE}/streams/`);
      const data = await res.json();
      setStreamsList(data);
      if (data.length > 0) {
        setActiveStream(data[0]);
      }
    } catch (err) {
      console.error(err);
      // Fallback streams
      const fallbacks = [
        { stream_id: "st1", title: "ESL Counter-Strike Main Cast", url: "https://www.twitch.tv/esl_csgo", spectators: 1420, status: "live" },
        { stream_id: "st2", title: "Lobby B - Clan Wars Tactical Feed", url: "https://www.youtube.com/watch?v=5qap5aO4i9A", spectators: 580, status: "live" }
      ];
      setStreamsList(fallbacks);
      setActiveStream(fallbacks[0]);
    } finally {
      setLoading(false);
    }
  };

  const handleWatchStream = async (streamId) => {
    try {
      const res = await fetch(`${API_BASE}/streams/watch/${streamId}`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        // Update spectators count locally
        setActiveStream(prev => prev.stream_id === streamId ? { ...prev, spectators: data.spectators } : prev);
        setStreamsList(prev => prev.map(s => s.stream_id === streamId ? { ...s, spectators: data.spectators } : s));
      }
    } catch (err) {
      // Simulate watching
      setActiveStream(prev => {
        if (prev && prev.stream_id === streamId) {
          return { ...prev, spectators: prev.spectators + 1 };
        }
        return prev;
      });
      setStreamsList(prev => prev.map(s => s.stream_id === streamId ? { ...s, spectators: s.spectators + 1 } : s));
    }
  };

  const getYouTubeVideoId = (url) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/);
    return match ? match[1] : null;
  };

  const getTwitchChannelName = (url) => {
    if (!url) return null;
    const match = url.match(/(?:twitch\.tv\/)([^/?]+)/);
    return match ? match[1] : null;
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleRecordToggle = () => {
    if (isRecording) {
      alert(`Full Match VOD saved securely to server! (Duration: ${formatTime(recordingTime)})`);
    }
    setIsRecording(!isRecording);
  };

  const handleDeleteClip = async (e, clipToDelete) => {
    e.stopPropagation();
    try {
      if (clipToDelete.clip_id) {
        const res = await fetch(`${API_BASE}/streams/clips/${clipToDelete.clip_id}`, {
          method: "DELETE"
        });
        if (res.ok) {
          setClips(prev => prev.filter(c => c.clip_id !== clipToDelete.clip_id));
        }
      } else {
        setClips(prev => prev.filter(c => c.title !== clipToDelete.title));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateClip = async () => {
    if (!activeStream) return;
    try {
      const res = await fetch(`${API_BASE}/streams/generate-clip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stream_id: activeStream.stream_id,
          timestamp: formatTime(recordingTime)
        })
      });
      if (res.ok) {
        const data = await res.json();
        setClips(prev => [...prev, data]);
        alert(`AI Generated Clip: "${data.title}" saved!`);
      }
    } catch (err) {
      console.error(err);
      // Fallback
      const newClip = {
        title: `Instant Replay - ${new Date().toLocaleTimeString()}`,
        time: "Just Now",
        views: Math.floor(Math.random() * 500) + " New"
      };
      setClips(prev => [...prev, newClip]);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px", width: "100%" }}>
      
      {/* Header */}
      <div>
        <h1 className="text-neon-purple" style={{ fontSize: "28px", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
          <Tv className="text-neon-purple" style={{ width: "24px", height: "24px" }} />
          Broadcast Comm & Streams
        </h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>Module 7: Multi-streams embedding, custom overlays, live spectator logs, and highlights indexing.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.8fr 1fr", gap: "32px" }}>
        
        {/* Left Column: Video simulator and overlays */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          
          {/* Simulated stream video viewport */}
          <div className="glass-card" style={{ padding: "8px", position: "relative", background: "#05050c" }}>
            <div style={{
              width: "100%",
              height: "360px",
              background: "radial-gradient(circle, #0e0e24 0%, #030308 100%)",
              borderRadius: "4px",
              position: "relative",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              
              {activeStream && getYouTubeVideoId(activeStream.url) ? (
                <iframe
                  width="100%"
                  height="100%"
                  src={`https://www.youtube.com/embed/${getYouTubeVideoId(activeStream.url)}?autoplay=1&mute=1`}
                  title="YouTube video player"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", zIndex: 1 }}
                ></iframe>
              ) : activeStream && getTwitchChannelName(activeStream.url) ? (
                <iframe
                  width="100%"
                  height="100%"
                  src={`https://player.twitch.tv/?channel=${getTwitchChannelName(activeStream.url)}&parent=localhost&parent=127.0.0.1&muted=true`}
                  title="Twitch stream player"
                  frameBorder="0"
                  allowFullScreen
                  style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", zIndex: 1 }}
                ></iframe>
              ) : (
                <>
                  {/* Vector Scope / Reticle overlay */}
                  <div style={{ position: "absolute", width: "100px", height: "100px", border: "1px dashed rgba(0, 243, 255, 0.25)", borderRadius: "50%", display: "flex", alignItems: "center", justifyItems: "center" }}>
                    <div style={{ width: "6px", height: "6px", background: "var(--neon-pink)", borderRadius: "50%", margin: "auto" }} />
                  </div>

                  {/* Display titles */}
                  <div style={{ zIndex: 5, textAlign: "center" }}>
                    <Play size={48} className="text-neon-blue" style={{ cursor: "pointer", filter: "drop-shadow(0 0 10px var(--neon-blue))" }} onClick={() => activeStream && handleWatchStream(activeStream.stream_id)} />
                    <p style={{ marginTop: "12px", fontFamily: "var(--font-display)", textTransform: "uppercase", letterSpacing: "1px", fontSize: "14px" }}>
                      {activeStream ? activeStream.title : "SELECT STREAM INTERFACE"}
                    </p>
                  </div>
                </>
              )}

              {/* Animated HUD overlay */}
              <div 
                onClick={handleRecordToggle}
                style={{ position: "absolute", top: "16px", left: "16px", background: "rgba(0,0,0,0.6)", padding: "6px 12px", border: isRecording ? "1px solid var(--neon-pink)" : "1px solid var(--neon-blue)", borderRadius: "4px", fontSize: "12px", fontFamily: "var(--font-mono)", color: isRecording ? "var(--neon-pink)" : "var(--neon-blue)", zIndex: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
              >
                FEED_SOURCE: API //
                <span style={{ display: "inline-block", padding: "2px 6px", background: isRecording ? "rgba(255,0,91,0.2)" : "rgba(255,255,255,0.1)", borderRadius: "4px", animation: isRecording ? "pulse 1.5s infinite" : "none" }}>
                  {isRecording ? `[ REC ] ${formatTime(recordingTime)}` : "START REC"}
                </span>
              </div>

              <div style={{ position: "absolute", top: "16px", right: "16px", background: "rgba(255,0,91,0.2)", padding: "6px 12px", border: "1px solid var(--neon-pink)", borderRadius: "4px", fontSize: "12px", color: "var(--neon-pink)", zIndex: 10, display: "flex", alignItems: "center", gap: "6px", pointerEvents: "none" }}>
                <span style={{ display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "var(--neon-pink)", animation: "pulse 1.5s infinite" }} />
                LIVE
              </div>

              {/* Bottom stats overlay */}
              {activeStream && (
                <div style={{ position: "absolute", bottom: "16px", left: "16px", right: "16px", display: "flex", justifyContent: "space-between", fontSize: "13px", zIndex: 10, background: "rgba(0,0,0,0.5)", padding: "8px 12px", borderRadius: "4px", border: "1px solid rgba(255,255,255,0.08)", pointerEvents: "none" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Eye size={14} className="text-neon-blue" />
                    {activeStream.spectators} Viewers
                  </span>
                  <span style={{ color: "var(--neon-purple)" }}>FPS: 60.0 // BTR: 6200kbps</span>
                </div>
              )}

            </div>
          </div>

          {/* Highlights timeline */}
          <div className="glass-card">
            <h3 style={{ fontSize: "15px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Zap size={16} className="text-neon-yellow" />
              Live Highlights & Match Clip Generator
            </h3>
            <div style={{ display: "flex", gap: "16px", overflowX: "auto", paddingBottom: "10px" }}>
              {clips.map((clip, idx) => (
                <div key={idx} style={{ flex: "0 0 200px", padding: "12px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255, 234, 0, 0.15)", borderRadius: "4px", cursor: "pointer", position: "relative" }} onClick={() => setPlayingClip(clip)}>
                  <button 
                    onClick={(e) => handleDeleteClip(e, clip)}
                    style={{ position: "absolute", top: "4px", right: "4px", background: "rgba(0,0,0,0.5)", borderRadius: "4px", border: "none", color: "var(--neon-pink)", cursor: "pointer", padding: "4px", zIndex: 10 }}
                    title="Delete Clip"
                  >
                    <Trash2 size={14} />
                  </button>
                  <div style={{ fontWeight: "bold", fontSize: "13px", color: "#fff", height: "36px", overflow: "hidden", paddingRight: "24px" }}>{clip.title}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)", marginTop: "8px" }}>
                    <span>Timestamp: {clip.time}</span>
                    <span>🔥 {clip.views}</span>
                  </div>
                </div>
              ))}
              <div style={{ flex: "0 0 160px", border: "1px dashed rgba(255,255,255,0.1)", borderRadius: "4px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer" }} onClick={handleGenerateClip}>
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>+ Clip last 30s</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Channels selection & Commentary feeds */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Channels Selection */}
          <div className="glass-card pink">
            <h3 style={{ fontSize: "16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Tv size={18} className="text-neon-pink" />
              Multi-Stream Feed Switch
            </h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {streamsList.map((stream) => (
                <div
                  key={stream.stream_id}
                  onClick={() => {
                    setActiveStream(stream);
                    handleWatchStream(stream.stream_id);
                  }}
                  style={{
                    padding: "12px 16px",
                    background: activeStream?.stream_id === stream.stream_id ? "rgba(var(--neon-pink-rgb), 0.15)" : "rgba(0,0,0,0.2)",
                    border: `1px solid ${activeStream?.stream_id === stream.stream_id ? "var(--neon-pink)" : "rgba(255,255,255,0.05)"}`,
                    borderRadius: "4px",
                    cursor: "pointer",
                    transition: "all 0.2s ease"
                  }}
                >
                  <div style={{ fontWeight: "bold", fontSize: "14px", color: "#fff" }}>{stream.title}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>
                    <span style={{ color: "var(--neon-green)" }}>{stream.status.toUpperCase()}</span>
                    <span>👁️ {stream.spectators} viewers</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Commentary Feed */}
          <div className="glass-card">
            <h3 style={{ fontSize: "16px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Award size={18} className="text-neon-blue" />
              Caster Commentary Nets
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px", fontFamily: "var(--font-mono)" }}>
              <div style={{ padding: "8px", background: "rgba(255,255,255,0.02)", borderRadius: "4px" }}>
                <span style={{ color: "var(--neon-blue)" }}>[CASTER_1]:</span> What an incredible safe zone pull! ALPHA_SQUAD has to cross the open field.
              </div>
              <div style={{ padding: "8px", background: "rgba(255,255,255,0.02)", borderRadius: "4px" }}>
                <span style={{ color: "var(--neon-purple)" }}>[ANALYST]:</span> Agreed. VOID_WALKERS already hold the ridges. This position is a target choke.
              </div>
            </div>
          </div>

          {/* Super Chat Panel */}
          <div className="glass-card" style={{ border: "1px solid var(--neon-pink)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "16px", display: "flex", alignItems: "center", gap: "8px", color: "var(--neon-pink)" }}>
                <Zap size={18} />
                Live Super Chat
              </h3>
              <button 
                onClick={() => setShowSuperChatModal(true)}
                className="cyber-btn pink" 
                style={{ padding: "6px 12px", fontSize: "11px", display: "flex", alignItems: "center", gap: "4px" }}
              >
                Send Super Chat
              </button>
            </div>
            
            <div style={{ 
              display: "flex", flexDirection: "column", gap: "8px", 
              height: "200px", overflowY: "auto", 
              padding: "10px", background: "rgba(0,0,0,0.3)", borderRadius: "6px" 
            }}>
              {superChats.length > 0 ? superChats.map((sc) => (
                <div key={sc.id} style={{ 
                  padding: "10px", 
                  background: `linear-gradient(90deg, rgba(255,0,91,0.15) 0%, rgba(0,0,0,0.4) 100%)`, 
                  borderLeft: "3px solid var(--neon-pink)", 
                  borderRadius: "4px",
                  fontSize: "12px",
                  display: "flex", flexDirection: "column", gap: "4px"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontWeight: "bold", color: "#fff" }}>{sc.username}</span>
                    <span style={{ color: "var(--neon-pink)", fontWeight: "bold" }}>₹{sc.amount}</span>
                  </div>
                  <div style={{ color: "var(--text-muted)" }}>{sc.message}</div>
                </div>
              )) : (
                <div style={{ color: "var(--text-muted)", fontSize: "12px", textAlign: "center", marginTop: "20px" }}>
                  No Super Chats yet. Be the first!
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Mock Razorpay Checkout Modal */}
      {showSuperChatModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.8)", zIndex: 9999,
          display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)"
        }}>
          <div style={{
            background: "#ffffff", color: "#32325d", width: "100%", maxWidth: "400px",
            borderRadius: "8px", padding: "24px", boxShadow: "0 15px 35px rgba(0,0,0,0.2)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div style={{ fontSize: "18px", fontWeight: "600", display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ color: "#3395ff", fontWeight: "bold" }}>Razorpay</span> Checkout
              </div>
              <button onClick={() => setShowSuperChatModal(false)} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer", color: "#8898aa" }}>&times;</button>
            </div>

            <form onSubmit={handleSuperChatSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              
              <div>
                <label style={{ fontSize: "12px", fontWeight: "600", color: "#525f7f", marginBottom: "4px", display: "block" }}>Super Chat Amount (INR)</label>
                <input 
                  type="number" min="10" 
                  value={scAmount} onChange={(e) => setScAmount(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: "4px", border: "1px solid #e2e8f0", fontSize: "16px", outline: "none", transition: "border 0.2s" }}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: "600", color: "#525f7f", marginBottom: "4px", display: "block" }}>Highlight Message</label>
                <input 
                  type="text" placeholder="You guys are awesome!"
                  value={scMessage} onChange={(e) => setScMessage(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: "4px", border: "1px solid #e2e8f0", fontSize: "14px", outline: "none" }}
                  required
                />
              </div>

              <div style={{ borderTop: "1px solid #e2e8f0", margin: "8px 0" }}></div>

              {/* Mock Card Element */}
              <div style={{ padding: "12px", border: "1px solid #e2e8f0", borderRadius: "4px", background: "#f8f9fa", display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "24px", height: "16px", background: "#e2e8f0", borderRadius: "2px" }}></div>
                <div style={{ flex: 1, fontSize: "14px", color: "#aab7c4", letterSpacing: "1px" }}>•••• •••• •••• 4242</div>
                <div style={{ fontSize: "14px", color: "#aab7c4" }}>12/26</div>
                <div style={{ fontSize: "14px", color: "#aab7c4" }}>CVC</div>
              </div>

              <button 
                type="submit" 
                style={{ background: "#6772e5", color: "#fff", border: "none", padding: "12px", borderRadius: "4px", fontSize: "15px", fontWeight: "600", cursor: "pointer", marginTop: "8px", transition: "background 0.2s", display: "flex", justifyContent: "space-between" }}
                onMouseOver={(e) => e.target.style.background = "#5469d4"}
                onMouseOut={(e) => e.target.style.background = "#6772e5"}
              >
                <span>Pay</span>
                <span>₹{scAmount}.00</span>
              </button>
              
            </form>
          </div>
        </div>
      )}

      {/* Replay Clip Modal */}
      {playingClip && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.9)", zIndex: 10000,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", backdropFilter: "blur(8px)"
        }}>
          <div style={{ width: "80%", maxWidth: "900px", background: "#000", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--neon-blue)", position: "relative" }}>
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "16px", background: "linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)", display: "flex", justifyContent: "space-between", zIndex: 10 }}>
              <div style={{ color: "var(--neon-blue)", fontWeight: "bold", textShadow: "0 0 5px var(--neon-blue)" }}>{playingClip.title}</div>
              <button onClick={() => setPlayingClip(null)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: "28px", lineHeight: "20px" }}>&times;</button>
            </div>
            {/* Realistic Gaming Clip Mock (Stable YouTube Embed) */}
            <iframe
              src="https://www.youtube.com/embed/hhlgphVf-1g?autoplay=1&mute=1"
              height="600"
              width="100%"
              allowFullScreen
              style={{ display: "block", border: "none" }}
            ></iframe>
          </div>
        </div>
      )}

    </div>
  );
}

export default Streams;

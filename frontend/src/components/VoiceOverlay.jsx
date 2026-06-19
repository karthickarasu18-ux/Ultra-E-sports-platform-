import React, { useState, useEffect } from "react";
import { Mic, MicOff, Headphones, VolumeX, X, User } from "lucide-react";

export default function VoiceOverlay() {
  const [isActive, setIsActive] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);

  useEffect(() => {
    const handleStartVoice = (e) => {
      const { roomName, participants } = e.detail;
      setRoomName(roomName);
      setParticipants(participants);
      setIsActive(true);
      setIsMuted(false);
      setIsDeafened(false);
    };

    window.addEventListener("start_voice_room", handleStartVoice);
    return () => window.removeEventListener("start_voice_room", handleStartVoice);
  }, []);

  // Real Microphone Capture and Voice Amplitude Detection
  useEffect(() => {
    let audioCtx;
    let analyser;
    let microphone;
    let javascriptNode;
    let currentStream;

    if (isActive && !isMuted) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then((s) => {
          currentStream = s;
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          analyser = audioCtx.createAnalyser();
          microphone = audioCtx.createMediaStreamSource(s);
          javascriptNode = audioCtx.createScriptProcessor(2048, 1, 1);

          analyser.smoothingTimeConstant = 0.8;
          analyser.fftSize = 1024;

          microphone.connect(analyser);
          analyser.connect(javascriptNode);
          javascriptNode.connect(audioCtx.destination);

          javascriptNode.onaudioprocess = () => {
            const array = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteFrequencyData(array);
            let values = 0;
            for (let i = 0; i < array.length; i++) {
              values += (array[i]);
            }
            const average = values / array.length;
            
            setParticipants(prev => prev.map(p => {
              if (p.isMe) {
                return { ...p, isSpeaking: average > 10 };
              }
              return p;
            }));
          };
        })
        .catch((err) => {
          console.error("Microphone access denied:", err);
          setIsMuted(true);
        });
    }

    return () => {
      if (javascriptNode) {
        javascriptNode.disconnect();
        javascriptNode.onaudioprocess = null;
      }
      if (analyser) analyser.disconnect();
      if (microphone) microphone.disconnect();
      if (audioCtx && audioCtx.state !== 'closed') audioCtx.close();
      if (currentStream) currentStream.getTracks().forEach(track => track.stop());
      
      setParticipants(prev => prev.map(p => p.isMe ? { ...p, isSpeaking: false } : p));
    };
  }, [isActive, isMuted]);

  // Simulate remote users talking randomly
  useEffect(() => {
    if (!isActive) return;
    
    const interval = setInterval(() => {
      setParticipants(prev => prev.map(p => {
        if (p.isMe) return p;
        // 30% chance a remote user is speaking
        return { ...p, isSpeaking: Math.random() > 0.7 };
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div style={{
      position: "fixed",
      bottom: "24px",
      right: "24px",
      width: "320px",
      background: "rgba(10, 10, 20, 0.95)",
      border: "1px solid var(--neon-blue)",
      borderRadius: "8px",
      boxShadow: "0 10px 40px rgba(0, 243, 255, 0.25)",
      zIndex: 9999,
      display: "flex",
      flexDirection: "column",
      overflow: "hidden"
    }}>
      {/* Header */}
      <div style={{
        background: "rgba(0, 243, 255, 0.1)",
        padding: "12px 16px",
        borderBottom: "1px solid rgba(0, 243, 255, 0.2)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
      }}>
        <span style={{ color: "var(--neon-blue)", fontWeight: "bold", fontSize: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--neon-green)", boxShadow: "0 0 8px var(--neon-green)", animation: "pulse 2s infinite" }} />
          {roomName}
        </span>
        <button onClick={() => setIsActive(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>
          <X size={16} />
        </button>
      </div>

      {/* Participants List */}
      <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "16px", maxHeight: "300px", overflowY: "auto" }}>
        {participants.map((p, idx) => {
          const isSpeaking = p.isMe ? (!isMuted && p.isSpeaking) : (p.isSpeaking && !isDeafened);
          
          return (
            <div key={idx} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{
                width: "36px", height: "36px", borderRadius: "50%",
                background: p.isMe ? "rgba(0, 243, 255, 0.2)" : "rgba(255,255,255,0.05)",
                display: "flex", justifyContent: "center", alignItems: "center",
                border: isSpeaking ? "2px solid var(--neon-green)" : "2px solid transparent",
                boxShadow: isSpeaking ? "0 0 10px var(--neon-green)" : "none",
                transition: "all 0.2s"
              }}>
                <User size={20} color={isSpeaking ? "var(--neon-green)" : "#fff"} />
              </div>
              
              <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                <span style={{ color: "#fff", fontSize: "14px", fontWeight: "bold" }}>
                  {p.username} {p.isMe && <span style={{ color: "var(--neon-blue)", fontSize: "11px" }}>(You)</span>}
                </span>
                <span style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                  {p.isMe && isMuted ? "Microphone Muted" : isSpeaking ? <span style={{ color: "var(--neon-green)" }}>Transmitting Audio...</span> : "Connected Idle"}
                </span>
              </div>

              {/* Audio Wave Visualizer Simulation */}
              {isSpeaking && (
                <div style={{ display: "flex", gap: "3px", height: "14px", alignItems: "center" }}>
                  <div style={{ width: "3px", background: "var(--neon-green)", animation: "sound-wave 0.4s infinite alternate", borderRadius: "2px" }} />
                  <div style={{ width: "3px", background: "var(--neon-green)", animation: "sound-wave 0.6s infinite alternate", animationDelay: "0.2s", borderRadius: "2px" }} />
                  <div style={{ width: "3px", background: "var(--neon-green)", animation: "sound-wave 0.5s infinite alternate", animationDelay: "0.4s", borderRadius: "2px" }} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div style={{
        padding: "16px",
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        justifyContent: "space-around",
        borderTop: "1px solid rgba(255,255,255,0.05)"
      }}>
        <button 
          onClick={() => setIsMuted(!isMuted)}
          className={`cyber-btn ${isMuted ? "pink" : ""}`}
          style={{ padding: "10px", borderRadius: "50%", width: "44px", height: "44px", display: "flex", justifyContent: "center", alignItems: "center" }}
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
        </button>
        
        <button 
          onClick={() => setIsDeafened(!isDeafened)}
          className={`cyber-btn ${isDeafened ? "pink" : ""}`}
          style={{ padding: "10px", borderRadius: "50%", width: "44px", height: "44px", display: "flex", justifyContent: "center", alignItems: "center" }}
          title={isDeafened ? "Undeafen" : "Deafen"}
        >
          {isDeafened ? <VolumeX size={20} /> : <Headphones size={20} />}
        </button>

        <button 
          onClick={() => setIsActive(false)}
          className="cyber-btn pink"
          style={{ padding: "8px 16px", borderRadius: "4px", fontSize: "13px", fontWeight: "bold", display: "flex", justifyContent: "center", alignItems: "center" }}
        >
          Disconnect
        </button>
      </div>
      
      <style>{`
        @keyframes sound-wave {
          0% { height: 4px; }
          100% { height: 16px; }
        }
        @keyframes pulse {
          0% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.5); }
          100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

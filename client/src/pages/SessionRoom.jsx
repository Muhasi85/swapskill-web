import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";

function formatTime(totalSeconds) {
  const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

export default function SessionRoom() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const [isMuted, setIsMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(true);
  const [isSharing, setIsSharing] = useState(false);
  const [notes, setNotes] = useState("");

  const [remoteConnected, setRemoteConnected] = useState(false);
  const [remoteCamOff, setRemoteCamOff] = useState(true);

  const [drawing, setDrawing] = useState(false);
  const [brushColor, setBrushColor] = useState("#7c3aed");
  const [brushSize, setBrushSize] = useState(3);

  const canvasRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peerRef = useRef(null);
  const socketRef = useRef(null);
  const [sharedFiles, setSharedFiles] = useState([]);
const [actionItems, setActionItems] = useState([]);

const notesRef = useRef(null);
const fileInputRef = useRef(null);

  const myUserIdRef = useRef(
    localStorage.getItem("userId") || Date.now().toString()
  );
  const makingOfferRef = useRef(false);
  const ignoreOfferRef = useRef(false);
  const politeRef = useRef(false);

  const sendSignal = (payload) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          ...payload,
          userId: myUserIdRef.current,
        })
      );
    }
  };

  const attachLocalPreview = async (stream) => {
    if (!localVideoRef.current || !stream) return;
    localVideoRef.current.srcObject = stream;
    localVideoRef.current.muted = true;
    localVideoRef.current.playsInline = true;
    await localVideoRef.current.play().catch(() => {});
  };

  const attachRemotePreview = async (stream) => {
    if (!remoteVideoRef.current || !stream) return;
    remoteVideoRef.current.srcObject = stream;
    remoteVideoRef.current.playsInline = true;
    await remoteVideoRef.current.play().catch(() => {});
  };

  const getCameraStream = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: "user",
      },
      audio: true,
    });

    stream.getAudioTracks().forEach((track) => {
      track.enabled = !isMuted;
    });

    return stream;
  };

  const replaceVideoTrack = async (newTrack) => {
    const pc = peerRef.current;
    if (!pc || !newTrack) return;

    const sender = pc.getSenders().find((s) => s.track?.kind === "video");
    if (sender) {
      await sender.replaceTrack(newTrack);
    }
  };

  const startLocalCamera = async () => {
    try {
      let stream = localStreamRef.current;

      if (!stream) {
        stream = await getCameraStream();
        localStreamRef.current = stream;
      }

      stream.getVideoTracks().forEach((track) => {
        track.enabled = true;
      });

      await attachLocalPreview(stream);
      setIsCamOff(false);

      sendSignal({ type: "camera-status", cameraOff: false });
      setMsg("Camera started");

      return stream;
    } catch (error) {
      console.error(error);
      setMsg("Camera permission denied or camera not available");
      return null;
    }
  };

  const stopScreenShare = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }
    setIsSharing(false);
  };

  const stopLocalCameraFully = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    setIsCamOff(true);
  };

  const closeWebRTC = () => {
    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }

    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    setRemoteConnected(false);
    setRemoteCamOff(true);
  };

  const createPeerConnection = async () => {
    const stream = await startLocalCamera();
    if (!stream) return null;

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    });

    pc.oniceconnectionstatechange = () => {
      console.log("ICE State:", pc.iceConnectionState);
    };

    peerRef.current = pc;

    stream.getTracks().forEach((track) => {
      pc.addTrack(track, stream);
    });

    pc.ontrack = async (event) => {
      const remoteStream = event.streams[0];
      if (remoteStream) {
        await attachRemotePreview(remoteStream);
        setRemoteConnected(true);
        setRemoteCamOff(false);
        setMsg("Partner connected");
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal({
          type: "candidate",
          candidate: event.candidate,
        });
      }
    };

    pc.onnegotiationneeded = async () => {
      try {
        makingOfferRef.current = true;
        await pc.setLocalDescription();
        sendSignal({
          type: "description",
          description: pc.localDescription,
        });
      } catch (err) {
        console.error("Negotiation error:", err);
      } finally {
        makingOfferRef.current = false;
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setRemoteConnected(true);
        setMsg("Partner connected");
      }

      if (
        pc.connectionState === "failed" ||
        pc.connectionState === "disconnected" ||
        pc.connectionState === "closed"
      ) {
        setRemoteConnected(false);
      }
    };

    return pc;
  };

  const startWebRTC = async () => {
    try {
      if (peerRef.current && socketRef.current?.readyState === WebSocket.OPEN)
        return;

      closeWebRTC();

      const pc = await createPeerConnection();
      if (!pc) return;

      const socket = new WebSocket(
        `ws://${window.location.hostname}:8000/ws/session/${id}/`
      );

      socketRef.current = socket;

      socket.onopen = () => {
        sendSignal({
          type: "join",
          cameraOff: isCamOff,
        });

        setMsg("Waiting for partner to join...");
      };

      socket.onmessage = async (event) => {
        const data = JSON.parse(event.data);

        if (String(data.userId) === String(myUserIdRef.current)) return;

        const currentPc = peerRef.current;
        if (!currentPc) return;

        if (data.type === "join") {
          const myId = Number(myUserIdRef.current);
          const otherId = Number(data.userId);

          politeRef.current =
            !Number.isNaN(myId) && !Number.isNaN(otherId)
              ? myId > otherId
              : true;

          sendSignal({
            type: "camera-status",
            cameraOff: isCamOff,
          });

          return;
        }

        if (data.type === "camera-status") {
          setRemoteCamOff(data.cameraOff);
          if (data.cameraOff) {
            setRemoteConnected(false);
          }
          return;
        }

        if (data.type === "description") {
          const description = data.description;
          const readyForOffer =
            !makingOfferRef.current &&
            (currentPc.signalingState === "stable" || ignoreOfferRef.current);

          const offerCollision =
            description.type === "offer" && !readyForOffer;

          ignoreOfferRef.current = !politeRef.current && offerCollision;

          if (ignoreOfferRef.current) return;

          await currentPc.setRemoteDescription(description);

          if (description.type === "offer") {
            await currentPc.setLocalDescription();
            sendSignal({
              type: "description",
              description: currentPc.localDescription,
            });
          }

          return;
        }

        if (data.type === "candidate" && data.candidate) {
          try {
            await currentPc.addIceCandidate(data.candidate);
          } catch (err) {
            if (!ignoreOfferRef.current) {
              console.error("ICE candidate error:", err);
            }
          }
        }
      };

      socket.onerror = () => {
        setMsg("WebSocket connection failed");
      };
    } catch (err) {
      console.error(err);
      setMsg("WebRTC failed");
    }
  };

  const loadResources = async () => {
  try {
    const pdfRes = await api.get(`/session/${id}/pdfs/`);
    const actionRes = await api.get(`/session/${id}/actions/`);

    setSharedFiles(pdfRes.data);
    setActionItems(actionRes.data);
  } catch (err) {
    console.log("Resources not loaded", err);
  }
};

const loadRoom = async () => {
  try {
    const res = await api.get(`/session-room/${id}/`);
    const data = res.data;

    setSession(data);
    setNotes(data.notes || "");

    await loadResources();

    if (data.started_at && data.room_status === "live") {
  const started = new Date(data.started_at).getTime();
  setElapsed(Math.floor((Date.now() - started) / 1000));
}

if (data.started_at && data.ended_at && data.room_status === "ended") {
  const started = new Date(data.started_at).getTime();
  const ended = new Date(data.ended_at).getTime();
  setElapsed(Math.floor((ended - started) / 1000));
}
  } catch (err) {
    setMsg(err.response?.data?.error || "Unable to load session room");
  }
};

  useEffect(() => {
    loadRoom();

    return () => {
      stopScreenShare();
      stopLocalCameraFully();
      closeWebRTC();
    };
  }, [id]);

 useEffect(() => {
  if (!session) return;

  // 🔴 If session ended → stop timer
  if (session.room_status !== "live") {
    return;
  }

  const timer = setInterval(() => {
    setElapsed((prev) => prev + 1);
  }, 1000);

  return () => clearInterval(timer);
}, [session?.room_status]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  const updateRoom = async (action, extra = {}) => {
    try {
      setSaving(true);

      const res = await api.post(`/session-room/${id}/update/`, {
        action,
        ...extra,
      });

      const updated = res.data.session;
      setSession(updated);
      setNotes(updated.notes || "");
      setMsg(res.data.message || "Updated successfully");

      if (updated.started_at && updated.room_status === "live") {
        const started = new Date(updated.started_at).getTime();
        setElapsed(Math.max(0, Math.floor((Date.now() - started) / 1000)));
      }
    } catch (err) {
      setMsg(err.response?.data?.error || "Action failed");
    } finally {
      setSaving(false);
    }
  };

  const startSession = async () => {
    await updateRoom("start");
    await startWebRTC();
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;

    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }

    setIsMuted(nextMuted);
    setMsg(nextMuted ? "Microphone muted" : "Microphone unmuted");
  };

  const toggleCamera = async () => {
    if (!session.video_unlocked) {
      setMsg("Video is locked. Build trust through chat first.");
      return;
    }

    if (isCamOff) {
      const stream = await startLocalCamera();
      if (!stream) return;

      const camTrack = stream.getVideoTracks()[0];

      if (peerRef.current) {
        await replaceVideoTrack(camTrack);
      } else {
        await startWebRTC();
      }

      setIsCamOff(false);
      sendSignal({ type: "camera-status", cameraOff: false });
      setMsg("Camera ON");
    } else {
      stopScreenShare();

      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((track) => {
          track.enabled = false;
        });
      }

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = null;
      }

      setIsCamOff(true);
      sendSignal({ type: "camera-status", cameraOff: true });
      setMsg("Camera OFF");
    }
  };

  const toggleShare = async () => {
    if (!session.video_unlocked) {
      setMsg("Screen share is locked. Build trust through chat first.");
      return;
    }

    try {
      if (!peerRef.current) {
        await startWebRTC();
      }

      if (!isSharing) {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false,
        });

        screenStreamRef.current = screenStream;
        const screenTrack = screenStream.getVideoTracks()[0];

        await replaceVideoTrack(screenTrack);
        await attachLocalPreview(screenStream);

        screenTrack.onended = async () => {
          stopScreenShare();

          const camStream = localStreamRef.current;
          if (camStream && !isCamOff) {
            const camTrack = camStream.getVideoTracks()[0];
            camTrack.enabled = true;
            await replaceVideoTrack(camTrack);
            await attachLocalPreview(camStream);
          }

          setMsg("Screen sharing stopped");
        };

        setIsSharing(true);
        setIsCamOff(false);
        sendSignal({ type: "camera-status", cameraOff: false });
        setMsg("Screen sharing started");
      } else {
        stopScreenShare();

        const camStream = localStreamRef.current || (await startLocalCamera());
        if (camStream) {
          const camTrack = camStream.getVideoTracks()[0];
          camTrack.enabled = true;
          await replaceVideoTrack(camTrack);
          await attachLocalPreview(camStream);
        }

        setIsSharing(false);
        setIsCamOff(false);
        sendSignal({ type: "camera-status", cameraOff: false });
        setMsg("Switched back to camera");
      }
    } catch (err) {
      console.error(err);
      setMsg("Screen share failed or cancelled");
    }
  };

  const saveNotes = () => {
    updateRoom("save_notes", { notes });
  };

  const exportNotes = () => {
    const file = new Blob([notes || "No notes added."], {
      type: "text/plain",
    });

    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = `session-${id}-notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const endSession = async () => {
    const ok = window.confirm("End this session and mark it as completed?");
    if (!ok) return;

    try {
      setSaving(true);
      stopScreenShare();
      stopLocalCameraFully();
      closeWebRTC();

      const res = await api.post(`/session-room/${id}/end/`);
      setSession(res.data.session);
      setMsg("Session ended successfully");

      setTimeout(() => {
        navigate("/active-swaps");
      }, 1200);
    } catch (err) {
      setMsg(err.response?.data?.error || "Unable to end session");
    } finally {
      setSaving(false);
    }
  };

  const sessionStatus = useMemo(() => {
    if (!session) return "Loading";
    if (session.room_status === "ended") return "Ended";
    if (!session.video_unlocked) return "Video Locked";
    if (isSharing) return "Screen Sharing";
    if (isCamOff) return "Camera Off";
    if (session.room_status === "live") return "Live Session";
    return "Not Started";
  }, [session, isSharing, isCamOff]);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    return {
      x: (e.clientX || e.touches?.[0]?.clientX) - rect.left,
      y: (e.clientY || e.touches?.[0]?.clientY) - rect.top,
    };
  };

  const startDraw = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const { x, y } = getPoint(e);

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    setDrawing(true);
  };

  const draw = (e) => {
    if (!drawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const { x, y } = getPoint(e);

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDraw = () => setDrawing(false);

  const clearBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  if (!session) {
    return (
      <div className="session-room-page">
        <div className="premium-panel" style={{ padding: 24 }}>
          <h2>Loading session room...</h2>
          {msg && <p className="toast-msg">{msg}</p>}
          <Link to="/active-swaps" className="ghost-btn">
            ← Back
          </Link>
        </div>
      </div>
    );
  }

  const roomEnded = session.room_status === "ended";
  const handleSharePDF = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  if (file.type !== "application/pdf") {
    setMsg("Please select only PDF file");
    return;
  }

  const formData = new FormData();
  formData.append("file", file);

  try {
    const res = await api.post(`/session/${id}/upload-pdf/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    setSharedFiles((prev) => [res.data, ...prev]);
    setMsg("PDF uploaded successfully");
  } catch (err) {
    setMsg(err.response?.data?.error || "PDF upload failed");
  }
};

const openNotes = () => {
  notesRef.current?.focus();
  notesRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
};

const addActionItem = async () => {
  const task = window.prompt("Enter action item:");

  if (!task || !task.trim()) return;

  try {
    const res = await api.post(`/session/${id}/action/`, {
      text: task.trim(),
    });

    setActionItems((prev) => [res.data, ...prev]);
    setMsg("Action item added");
  } catch (err) {
    setMsg(err.response?.data?.error || "Unable to add action item");
  }
};

const toggleActionItem = async (itemId) => {
  try {
    const res = await api.post(`/session/action/${itemId}/toggle/`);

    setActionItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, is_done: res.data.is_done } : item
      )
    );
  } catch (err) {
    setMsg(err.response?.data?.error || "Unable to update action item");
  }
};

  return (
    <div className="session-room-page">
      <div className="session-room-shell">
        <div className="session-room-header">
          <div>
            <div className="session-head-top">
              <p className="session-badge">Swap Session Room</p>

             {session.room_status === "live" && session.video_unlocked && (
  <span className="live-badge">🔴 Live</span>
)}

              {roomEnded && <span className="session-ended-badge">Ended</span>}
            </div>

            <h2>Interactive Session</h2>

            <p className="session-subtext">
              Session ID: #{id} · Partner: {session.partner_name}
            </p>

            <p className="session-status-text">
              Video call unlocks only after trust is built through chat.
            </p>

            {msg && (
              <p className="toast-msg" style={{ marginTop: 10 }}>
                {msg}
              </p>
            )}
          </div>

          <div className="session-header-right">
            <div className="session-timer">{formatTime(elapsed)}</div>

            <span className="session-status-pill">{sessionStatus}</span>

            <Link to="/active-swaps" className="ghost-btn">
              ← Back
            </Link>
          </div>
        </div>

        <div className="session-room-grid">
          <div className="session-left">
            {!session.video_unlocked && (
  <div className="trust-lock-box premium-panel">
    <h3>🔒 Video Call Locked</h3>
    <p>Learn through chat for 3 days to unlock video call session.</p>
  </div>
)}

            {session.video_unlocked && (
              <div className="video-stage-grid">
                <div className="video-stage-card">
                  <div
                    className={`video-screen ${isCamOff ? "camera-off" : ""}`}
                  >
                    {!isCamOff ? (
                      <>
                        <video
                          ref={localVideoRef}
                          autoPlay
                          muted
                          playsInline
                          className={`local-video-preview ${
                            isSharing ? "screen-preview" : ""
                          }`}
                        />

                        {isSharing && (
                          <span
                            className="video-state"
                            style={{ position: "absolute", bottom: 20 }}
                          >
                            You are sharing screen
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="video-avatar">
                          {localStorage
                            .getItem("userName")
                            ?.[0]?.toUpperCase() || "Y"}
                          <span className="video-ring"></span>
                        </div>

                        <p className="video-name">
                          {localStorage.getItem("userName") || "You"}
                        </p>

                        <span className="video-state">Camera Off</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="video-stage-card">
                  <div className="video-screen partner-screen">
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className={`local-video-preview ${
                        remoteConnected && !remoteCamOff ? "" : "hidden-video"
                      }`}
                    />

                    {(!remoteConnected || remoteCamOff) && (
                      <>
                        <div className="video-avatar partner-avatar">
                          {session.partner_name?.[0]?.toUpperCase() || "P"}
                          <span className="video-ring partner-ring"></span>
                        </div>

                        <p className="video-name">{session.partner_name}</p>
                        <span className="video-state">
                          Waiting for partner camera
                        </span>
                      </>
                    )}

                    {remoteConnected && !remoteCamOff && (
                      <span
                        className="video-state"
                        style={{ position: "absolute", bottom: 20 }}
                      >
                        Partner Video
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="session-controls premium-panel">
  {session.video_unlocked ? (
    <>
      {session.room_status === "not_started" && (
        <button
          className="session-control-btn active"
          onClick={startSession}
          disabled={saving}
        >
          ▶ Start Session
        </button>
      )}

      {session.room_status === "live" && (
        <>
          <button
            className={`session-control-btn ${isMuted ? "active" : ""}`}
            onClick={toggleMute}
            disabled={saving || roomEnded}
          >
            {isMuted ? "🔇 Unmute" : "🎤 Mute"}
          </button>

          <button
            className={`session-control-btn ${!isCamOff ? "active" : ""}`}
            onClick={toggleCamera}
            disabled={saving || roomEnded}
          >
            {isCamOff ? "📷 Camera On" : "📷 Camera Off"}
          </button>

          <button
            className={`session-control-btn ${isSharing ? "active" : ""}`}
            onClick={toggleShare}
            disabled={saving || roomEnded}
          >
            {isSharing ? "🖥 Stop Share" : "🖥 Share Screen"}
          </button>
        </>
      )}
    </>
  ) : (
    <button className="session-control-btn" disabled>
      🔒 Video Locked
    </button>
  )}

  {session.room_status === "live" && (
    <button
      className="session-control-btn danger"
      onClick={endSession}
      disabled={saving || roomEnded}
    >
      ❌ End Session
    </button>
  )}
</div>

            {isSharing && !roomEnded && session.video_unlocked && (
              <div className="screen-share-banner premium-panel">
                <strong>🖥 Screen sharing active</strong>
                <p>Your partner can see your shared screen in the video panel.</p>
              </div>
            )}

            <div className="whiteboard-panel premium-panel">
              <div className="whiteboard-topbar">
                <div>
                  <h3>Whiteboard</h3>
                  <p className="soft-text">
                    Sketch ideas, concepts, and diagrams live.
                  </p>
                </div>

                <div className="whiteboard-tools">
                  <input
                    type="color"
                    value={brushColor}
                    onChange={(e) => setBrushColor(e.target.value)}
                    className="color-picker"
                    disabled={roomEnded}
                  />

                  <select
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="board-select"
                    disabled={roomEnded}
                  >
                    <option value={2}>Thin</option>
                    <option value={3}>Medium</option>
                    <option value={5}>Bold</option>
                    <option value={7}>Extra Bold</option>
                  </select>

                  <button
                    className="ghost-btn small-btn"
                    onClick={clearBoard}
                    disabled={roomEnded}
                  >
                    Clear Board
                  </button>
                </div>
              </div>

              <canvas
                ref={canvasRef}
                width={860}
                height={360}
                className="premium-whiteboard"
                onMouseDown={!roomEnded ? startDraw : undefined}
                onMouseMove={!roomEnded ? draw : undefined}
                onMouseUp={!roomEnded ? stopDraw : undefined}
                onMouseLeave={!roomEnded ? stopDraw : undefined}
              />
            </div>
          </div>

          <div className="session-right">
            <div className="premium-panel session-notes-card">
              <div className="panel-head">
                <div>
                  <h3>Session Notes</h3>
                  <p className="soft-text">
                    Capture key points, tasks, and next steps.
                  </p>
                </div>
              </div>

              <textarea
  ref={notesRef}
  className="session-notes-input"
  rows={14}
  placeholder="Write live notes during the session..."
  value={notes}
  disabled={roomEnded}
  onChange={(e) => setNotes(e.target.value)}
/>

              <div className="card-actions">
                <button
                  className="primary-btn"
                  onClick={saveNotes}
                  disabled={saving || roomEnded}
                >
                  Save Notes
                </button>

                <button className="ghost-btn" onClick={exportNotes}>
                  Export Notes
                </button>
              </div>
            </div>

            

                    <div className="premium-panel session-mini-card">
              <h3>Quick Resources</h3>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                style={{ display: "none" }}
                onChange={handleSharePDF}
              />

              <div className="session-resource-list">
                <button
                  className="ghost-btn"
                  disabled={roomEnded}
                  onClick={() => fileInputRef.current?.click()}
                >
                  📄 Share PDF
                </button>

                <button className="ghost-btn" onClick={openNotes}>
                  📝 Open Notes
                </button>

                <button
                  className="ghost-btn"
                  disabled={roomEnded}
                  onClick={addActionItem}
                >
                  ✅ Add Action Item
                </button>
              </div>

              {sharedFiles.length > 0 && (
              <div className="resource-output-box">
  <h4>Shared PDFs</h4>

  {sharedFiles.map((file) => (
    <a
      key={file.id}
      href={
        file.file?.startsWith("http")
          ? file.file
          : `http://127.0.0.1:8000${file.file}`
      }
      target="_blank"
      rel="noreferrer"
      className="resource-link"
    >
      📄 {file.file_name}
    </a>
  ))}
</div>
              )}

              {actionItems.length > 0 && (
               <div className="resource-output-box">
  <h4>Action Items</h4>

  {actionItems.map((item) => (
    <label key={item.id} className="action-item-row">
      <input
        type="checkbox"
        checked={item.is_done}
        onChange={() => toggleActionItem(item.id)}
      />
      <span className={item.is_done ? "done-action" : ""}>
        {item.text}
      </span>
    </label>
  ))}
</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
import React, { useEffect, useRef, useState } from 'react'
import io from "socket.io-client";
import { Badge, IconButton, TextField } from '@mui/material';
import { Button } from '@mui/material';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff'
import styles from "../styles/videoComponent.module.css";
import CallEndIcon from '@mui/icons-material/CallEnd'
import MicIcon from '@mui/icons-material/Mic'
import MicOffIcon from '@mui/icons-material/MicOff'
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare'
import ChatIcon from '@mui/icons-material/Chat'
import server from '../environment'; // FIX #1: use the imported server URL
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getAccessToken } from "../services/api";
import TranscriptionPanel from "../components/TranscriptionPanel";
import MeetingAIPanel from "../components/MeetingAIPanel";
import "../styles/meetai.css";
import { captureScreenFrame } from "../utils/screenCapture";

// FIX #1: use environment variable instead of hardcoded localhost
const server_url = server;
 
const pendingCandidates = {};
 
var connections = {};
 
const peerConfigConnections = {
    "iceServers": [
        { "urls": "stun:stun.l.google.com:19302" }
    ]
}
 
const addLocalTracksToPeer = (peer) => {
    if (!window.localStream) return;
 
    window.localStream.getTracks().forEach(track => {
        const senderExists = peer.getSenders().find(
            sender => sender.track && sender.track.id === track.id
        );
 
        if (!senderExists) {
            peer.addTrack(track, window.localStream);
        }
    });
};
 
export default function VideoMeetComponent() {
    const { url: meetingCode } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const screenStreamRef = useRef(null);
 
    var socketRef = useRef();
    let socketIdRef = useRef();
    let localVideoref = useRef();
 
    let [videoAvailable, setVideoAvailable] = useState(true);
    let [audioAvailable, setAudioAvailable] = useState(true);
 
    // FIX #4: initialize video/audio as booleans, not arrays
    let [video, setVideo] = useState(false);
    let [audio, setAudio] = useState(false);
 
    let [screen, setScreen] = useState();
    let [showModal, setModal] = useState(true);
    let [screenAvailable, setScreenAvailable] = useState();
    let [messages, setMessages] = useState([])
    let [message, setMessage] = useState("");
 
    // FIX #6: initialize newMessages to 0, not 3
    let [newMessages, setNewMessages] = useState(0);
 
    let [askForUsername, setAskForUsername] = useState(true);

 
    const videoRef = useRef([])
    let [videos, setVideos] = useState([])
 
    useEffect(() => {
        console.log("HELLO")
        getPermissions()
    }, [])
 
    let getDislayMedia = () => {
        if (screen) {
            if (navigator.mediaDevices.getDisplayMedia) {
                navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
                    .then(getDislayMediaSuccess)
                    .then((stream) => { })
                    .catch((e) => console.log(e))
            }
        }
    }
 
    const getPermissions = async () => {
        try {
            // FIX #5: use local variables to avoid stale state reads
            let isVideoAvailable = false;
            let isAudioAvailable = false;
 
            try {
                const videoPermission = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoPermission) {
                    isVideoAvailable = true;
                    setVideoAvailable(true);
                    console.log('Video permission granted');
                    videoPermission.getTracks().forEach(track => track.stop());
                }
            } catch (e) {
                isVideoAvailable = false;
                setVideoAvailable(false);
                console.log('Video permission denied');
            }
 
            try {
                const audioPermission = await navigator.mediaDevices.getUserMedia({ audio: true });
                if (audioPermission) {
                    isAudioAvailable = true;
                    setAudioAvailable(true);
                    console.log('Audio permission granted');
                    audioPermission.getTracks().forEach(track => track.stop());
                }
            } catch (e) {
                isAudioAvailable = false;
                setAudioAvailable(false);
                console.log('Audio permission denied');
            }
 
            if (navigator.mediaDevices.getDisplayMedia) {
                setScreenAvailable(true);
            } else {
                setScreenAvailable(false);
            }
 
            // FIX #5: use local variables here, not state
            if (isVideoAvailable || isAudioAvailable) {
                const userMediaStream = await navigator.mediaDevices.getUserMedia({
                    video: isVideoAvailable,
                    audio: isAudioAvailable
                });
                if (userMediaStream) {
                    window.localStream = userMediaStream;
                    if (localVideoref.current) {
                        localVideoref.current.srcObject = userMediaStream;
                    }
                }
            }
        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
        if (video !== undefined && audio !== undefined) {
            getUserMedia();
            console.log("SET STATE HAS ", video, audio);
        }
    }, [video, audio])
 
    let getMedia = () => {
        setVideo(videoAvailable);
        setAudio(audioAvailable);
        connectToSocketServer();
    }
 
    let getUserMediaSuccess = (stream) => {
        try {
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }
 
        window.localStream = stream
        if (localVideoref.current) localVideoref.current.srcObject = stream
 
        for (let id in connections) {
            if (id === socketIdRef.current) continue
            addLocalTracksToPeer(connections[id]);
        }
 
        stream.getTracks().forEach(track => track.onended = () => {
            setVideo(false);
            setAudio(false);
 
            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }
 
            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream
 
            for (let id in connections) {
                addLocalTracksToPeer(connections[id]);
            }
        })
    }
 
    let getUserMedia = () => {
        if ((video && videoAvailable) || (audio && audioAvailable)) {
            navigator.mediaDevices.getUserMedia({ video: video, audio: audio })
                .then(getUserMediaSuccess)
                .then((stream) => { })
                .catch((e) => console.log(e))
        } else {
            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { }
        }
    }
 
    let getDislayMediaSuccess = (stream) => {
        screenStreamRef.current = stream;
        console.log("HERE")
        try {
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }
 
        window.localStream = stream
        if (localVideoref.current) localVideoref.current.srcObject = stream
 
        for (let id in connections) {
            if (id === socketIdRef.current) continue
            addLocalTracksToPeer(connections[id]);
        }
 
        stream.getTracks().forEach(track => track.onended = () => {
            screenStreamRef.current = null;
            setScreen(false)
 
            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }
 
            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream
 
            // FIX #3: removed getDislayMediaSuccess() call with no argument — only getUserMedia() needed
            getUserMedia()
        })
    }
 
    let gotMessageFromServer = (fromId, message) => {
        console.log("FROM:", fromId);
        console.log("CONNECTION EXISTS:", !!connections[fromId]);
        let signal;
        try {
            signal = JSON.parse(message);
        } catch {
            return;
        }
        if (!signal || typeof signal !== "object") return;
 
        if (fromId !== socketIdRef.current) {
            if (signal.sdp) {
                if (!connections[fromId]) {
                    console.log("NO CONNECTION FOR", fromId);
                    return;
                }
 
                connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp))
                    .then(() => {
                        // FIX #2: flush pending ICE candidates right after setRemoteDescription
                        // for ALL sdp types, not just inside createAnswer
                        if (pendingCandidates[fromId]) {
                            pendingCandidates[fromId].forEach(candidate => {
                                connections[fromId]
                                    .addIceCandidate(new RTCIceCandidate(candidate))
                                    .catch(console.error);
                            });
                            delete pendingCandidates[fromId];
                        }
 
                        if (signal.sdp.type === 'offer') {
                            connections[fromId].createAnswer().then((description) => {
                                connections[fromId].setLocalDescription(description)
                                    .then(() => {
                                        socketRef.current.emit('signal', fromId, JSON.stringify({ 'sdp': connections[fromId].localDescription }))
                                    })
                                    .catch(e => console.log(e))
                            }).catch(e => console.log(e))
                        }
                    })
                    .catch(e => console.log(e))
            }
 
            if (signal.ice) {
                if (
                    connections[fromId] &&
                    connections[fromId].remoteDescription &&
                    connections[fromId].remoteDescription.type
                ) {
                    connections[fromId]
                        .addIceCandidate(new RTCIceCandidate(signal.ice))
                        .catch(console.error);
                } else {
                    if (!pendingCandidates[fromId]) {
                        pendingCandidates[fromId] = [];
                    }
                    pendingCandidates[fromId].push(signal.ice);
                }
            }
        }
    }
 
    const closePeers = () => {
        Object.values(connections).forEach(peer => peer.close());
        connections = {};
        Object.keys(pendingCandidates).forEach(key => delete pendingCandidates[key]);
        videoRef.current = [];
    };

    const cleanupMeeting = () => {
        socketRef.current?.disconnect();
        closePeers();
        window.localStream?.getTracks().forEach(track => track.stop());
        window.localStream = null;
    };

    useEffect(() => {
        return () => cleanupMeeting();
    }, []);

    let connectToSocketServer = () => {
        if (socketRef.current?.connected) return;
        socketRef.current = io.connect(server_url, {
            transports: ["websocket"],
            auth: async (callback) => {
                try {
                    await api.get("/me");
                    callback({ token: getAccessToken() });
                } catch {
                    callback({ token: null });
                }
            }
        });

        socketRef.current.on("connect_error", () => {
            alert("Unable to authenticate meeting connection");
            cleanupMeeting();
            navigate("/home", { replace: true });
        });

        socketRef.current.on("meeting-error", (message) => {
            alert(message);
            if (message !== "Unable to send message") {
                cleanupMeeting();
                navigate("/home", { replace: true });
            }
        });

        socketRef.current.on("meeting-ended", () => {
            handleEndCall();
        });

        socketRef.current.on("disconnect", (reason) => {
            closePeers();
            setVideos([]);
            if (reason === "io server disconnect") {
                cleanupMeeting();
                navigate("/home", { replace: true });
            }
        });
 
        socketRef.current.on('signal', (fromId, message) => {
            console.log("SIGNAL RECEIVED FROM:", fromId);
            gotMessageFromServer(fromId, message);
        });
 
        socketRef.current.on('connect', () => {
            socketIdRef.current = socketRef.current.id;
            closePeers();
            setVideos([]);
            setMessages([]);
            setNewMessages(0);

            socketRef.current.off("chat-message");
            socketRef.current.off("user-left");
            socketRef.current.off("user-joined");
 
            socketRef.current.on('chat-message', addMessage)
 
            socketRef.current.on('user-left', (id) => {
                connections[id]?.close();
                delete connections[id];
                delete pendingCandidates[id];
                videoRef.current = videoRef.current.filter(video => video.socketId !== id);
                setVideos(videos => videos.filter(video => video.socketId !== id));
            })
 
            socketRef.current.on('user-joined', (id, clients) => {
                clients.forEach((socketListId) => {
                    if (socketListId === socketIdRef.current) return;
                    if (!connections[socketListId]) {
                        connections[socketListId] = new RTCPeerConnection(peerConfigConnections);
                    }
 
                    connections[socketListId].onicecandidate = function (event) {
                        if (event.candidate != null) {
                            socketRef.current.emit('signal', socketListId, JSON.stringify({ 'ice': event.candidate }))
                        }
                    }
 
                    connections[socketListId].ontrack = (event) => {
                        const remoteStream = event.streams[0];
 
                        let videoExists = videoRef.current.find(
                            video => video.socketId === socketListId
                        );
 
                        if (videoExists) {
                            setVideos(videos => {
                                const updated = videos.map(video =>
                                    video.socketId === socketListId
                                        ? { ...video, stream: remoteStream }
                                        : video
                                );
                                videoRef.current = updated;
                                return updated;
                            });
                        } else {
                            const newVideo = {
                                socketId: socketListId,
                                stream: remoteStream,
                                autoplay: true,
                                playsinline: true
                            };
 
                            setVideos(videos => {
                                const updated = [...videos, newVideo];
                                videoRef.current = updated;
                                return updated;
                            });
                        }
                    };
 
                    if (window.localStream !== undefined && window.localStream !== null) {
                        addLocalTracksToPeer(connections[socketListId]);
                    } else {
                        let blackSilence = (...args) => new MediaStream([black(...args), silence()])
                        window.localStream = blackSilence()
                        addLocalTracksToPeer(connections[socketListId]);
                    }
                })
 
                if (id === socketIdRef.current) {
                    for (let id2 in connections) {
                        if (id2 === socketIdRef.current) continue
 
                        try {
                            addLocalTracksToPeer(connections[id2]);
                        } catch (e) { }
 
                        connections[id2].createOffer().then((description) => {
                            connections[id2].setLocalDescription(description)
                                .then(() => {
                                    socketRef.current.emit('signal', id2, JSON.stringify({ 'sdp': connections[id2].localDescription }))
                                })
                                .catch(e => console.log(e))
                        })
                    }
                }
            });


            // Register all listeners before requesting room membership.
            socketRef.current.emit("join-call", meetingCode);
        });
    }
 
    let silence = () => {
        let ctx = new AudioContext()
        let oscillator = ctx.createOscillator()
        let dst = oscillator.connect(ctx.createMediaStreamDestination())
        oscillator.start()
        ctx.resume()
        return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false })
    }
 
    let black = ({ width = 640, height = 480 } = {}) => {
        let canvas = Object.assign(document.createElement("canvas"), { width, height })
        canvas.getContext('2d').fillRect(0, 0, width, height)
        let stream = canvas.captureStream()
        return Object.assign(stream.getVideoTracks()[0], { enabled: false })
    }
 
    let handleVideo = () => {
        setVideo(!video);
    }
 
    let handleAudio = () => {
        setAudio(!audio)
    }
 
    useEffect(() => {
        if (screen !== undefined) {
            getDislayMedia();
        }
    }, [screen])
 
    let handleScreen = () => {
    if (screen) {
        const stream = screenStreamRef.current;

        screenStreamRef.current = null;

        stream?.getTracks().forEach(track => track.stop());

        setScreen(false);
        getUserMedia();
    } else {
        setScreen(true);
    }
    };
 
    let handleEndCall = () => {
        cleanupMeeting();
        navigate("/home", { replace: true });
    };
 
    let openChat = () => {
        setModal(true);
        setNewMessages(0);
    }
 
    let closeChat = () => {
        setModal(false);
    }
 
    let handleMessage = (e) => {
        setMessage(e.target.value);
    }
 
    const addMessage = (data, sender, socketIdSender) => {
        setMessages((prevMessages) => [
            ...prevMessages,
            { sender: sender, data: data }
        ]);
        if (socketIdSender !== socketIdRef.current) {
            setNewMessages((prevNewMessages) => prevNewMessages + 1);
        }
    };
 
    let sendMessage = () => {
        if (!message.trim() || !socketRef.current?.connected) return;
        socketRef.current.emit("chat-message", message.trim());
        setMessage("");
    }
 
    useEffect(() => {
        if (localVideoref.current && window.localStream) {
            localVideoref.current.srcObject = window.localStream;
        }
    }, [askForUsername]);

    let connect = () => {
        setAskForUsername(false);
        getMedia();
    }

    const getScreenSnapshot = () => {

    const stream = screenStreamRef.current;
    const video = localVideoref.current;

    if (
        !screen ||
        !stream?.getVideoTracks().some(
            track => track.readyState === "live"
        ) ||
        video?.srcObject !== stream
    ) {
        throw new Error(
            "Start sharing your screen before using screen analysis"
        );
    }

    return captureScreenFrame(video);
    };
 
    return (
        <div>
            {askForUsername === true ?
                <div className="meetai-lobby">
                    <h2>Enter into Lobby</h2>
                    <h3>Joining as {user?.name}</h3>
                    <p>Meeting Code: {meetingCode}</p>
                    <Button onClick={async () => {
                        try {
                            await navigator.clipboard.writeText(meetingCode);
                        } catch {
                            alert("Copy the meeting code manually.");
                        }
                    }}>
                        Copy Meeting Code
                    </Button>
                    <Button variant="contained" onClick={connect}>Connect</Button>
 
                    <div>
                        <video ref={localVideoref} autoPlay muted></video>
                    </div>
                </div>
                :
                <div className={styles.meetVideoContainer}>
                    
                    <TranscriptionPanel
                        meetingCode={meetingCode}
                        enabled={Boolean(audio && !screen)}
                    />
                    <MeetingAIPanel
                        meetingCode={meetingCode}
                        screenSharing={Boolean(screen)}
                        getScreenSnapshot={getScreenSnapshot}
                    />
                    {showModal ?
                        <div className={styles.chatRoom}>
                            <div className={styles.chatContainer}>
                                <h1>Chat</h1>
 
                                <div className={styles.chattingDisplay}>
                                    {messages.length !== 0 ? messages.map((item, index) => {
                                        return (
                                            <div style={{ marginBottom: "20px" }} key={index}>
                                                <p style={{ fontWeight: "bold" }}>{item.sender}</p>
                                                <p>{item.data}</p>
                                            </div>
                                        )
                                    }) : <p>No Messages Yet</p>}
                                </div>
 
                                <div className={styles.chattingArea}>
                                    <TextField
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        id="outlined-basic"
                                        label="Enter Your chat"
                                        variant="outlined"
                                    />
                                    <Button variant='contained' onClick={sendMessage}>Send</Button>
                                </div>
                            </div>
                        </div>
                        : <></>}
 
                    <div className={styles.buttonContainers}>
                        <IconButton onClick={handleVideo} style={{ color: "white" }}>
                            {(video === true) ? <VideocamIcon /> : <VideocamOffIcon />}
                        </IconButton>
                        <IconButton onClick={handleEndCall} style={{ color: "red" }}>
                            <CallEndIcon />
                        </IconButton>
                        <IconButton onClick={handleAudio} style={{ color: "white" }}>
                            {audio === true ? <MicIcon /> : <MicOffIcon />}
                        </IconButton>
 
                        {screenAvailable === true ?
                            <IconButton onClick={handleScreen} style={{ color: "white" }}>
                                {screen === true ? <ScreenShareIcon /> : <StopScreenShareIcon />}
                            </IconButton>
                            : <></>}
 
                        {/* FIX #7: use valid MUI Badge color ('error' instead of 'orange') */}
                        <Badge badgeContent={newMessages} max={999} color='error'>
                            <IconButton onClick={() => setModal(!showModal)} style={{ color: "white" }}>
                                <ChatIcon />
                            </IconButton>
                        </Badge>
                    </div>
 
                    <video className={styles.meetUserVideo} ref={localVideoref} autoPlay muted></video>
 
                    <div className={styles.conferenceView}>
                        {videos.map((video) => (
                            <div key={video.socketId}>
                                <video
                                    data-socket={video.socketId}
                                    ref={ref => {
                                        if (ref && video.stream) {
                                            ref.srcObject = video.stream;
                                        }
                                    }}
                                    autoPlay
                                    playsInline
                                >
                                </video>
                            </div>
                        ))}
                    </div>
 
                </div>
            }
        </div>
    )
}
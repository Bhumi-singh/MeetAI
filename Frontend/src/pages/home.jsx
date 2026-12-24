import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { createMeeting } from "../services/meeting.service";
import "../styles/meetai.css";

export default function HomeComponent() {
  const navigate = useNavigate();
  const { user, handleLogout } = useAuth();
  const [meetingCode, setMeetingCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  function join(event) {
    event.preventDefault();
    const code = meetingCode.trim();
    if (!/^[a-zA-Z0-9-]{3,64}$/.test(code) || ["home","auth","history"].includes(code.toLowerCase())) {
      setError("Enter a valid meeting code."); return;
    }
    setError(""); navigate("/" + code);
  }
  async function create() {
    if (busy) return;
    setError(""); setBusy(true);
    try {
      const meeting = await createMeeting();
      if (!meeting?.meetingCode) throw new Error("Missing meeting code");
      navigate("/" + meeting.meetingCode);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create meeting.");
    } finally { setBusy(false); }
  }
  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try { await handleLogout(); }
    catch { setError("Logout failed. Please try again."); }
    finally { setLoggingOut(false); }
  }
  return (
    <main className="meetai-shell meetai-dashboard">
      <aside className="meetai-sidebar">
        <div className="meetai-brand"><span className="meetai-mark">M</span> MeetAI</div>
        <nav>
          <button className="meetai-active" onClick={() => navigate("/home")}>Overview</button>
          <button onClick={() => navigate("/history")}>Meeting history</button>
        </nav>
        <div className="meetai-sidebar-bottom">
          <span className="meetai-avatar">{(user?.name || "U").charAt(0).toUpperCase()}</span>
          <div><strong>{user?.name || "User"}</strong><small>@{user?.username}</small></div>
          <button className="meetai-text-button" disabled={loggingOut} onClick={logout}>{loggingOut ? "…" : "Logout"}</button>
        </div>
      </aside>
      <section className="meetai-dashboard-main">
        <header><h1>Welcome, {user?.name || "there"}!</h1><p>Start a conversation or pick up where you left off.</p></header>
        <section className="meetai-dashboard-banner">
          <div><h2>Smarter meetings start here.</h2><p>Bring your team together and capture the decisions that matter.</p><button className="meetai-button" disabled={busy} onClick={create}>{busy ? "Creating…" : "+ New meeting"}</button></div>
          <div className="meetai-banner-art" aria-hidden="true"><span>●</span><span>●</span><span>●</span><span>●</span></div>
        </section>
        <div className="meetai-dashboard-cards">
          <article className="meetai-white-card"><h2>Join a meeting</h2><p>Enter the code shared by your meeting host.</p><form onSubmit={join} className="meetai-join-form"><input aria-label="Meeting code" placeholder="Meeting code" value={meetingCode} onChange={e => setMeetingCode(e.target.value)} required /><button className="meetai-button" type="submit">Join</button></form></article>
          <article className="meetai-white-card"><h2>Meeting history</h2><p>Access your previous meetings, transcripts and AI-generated minutes.</p><button className="meetai-button meetai-secondary" onClick={() => navigate("/history")}>View history →</button></article>
        </div>
        {error && <p className="meetai-error" role="alert">{error}</p>}
      </section>
    </main>
  );
}

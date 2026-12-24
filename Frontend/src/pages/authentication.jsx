import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/meetai.css";

export default function Authentication() {
  const { handleLogin, handleRegister } = useAuth();
  const [register, setRegister] = useState(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError(""); setNotice(""); setBusy(true);
    try {
      if (register) {
        const message = await handleRegister(name.trim(), username.trim(), password);
        setNotice(typeof message === "string" ? message : "Account created. Sign in to continue.");
        setRegister(false); setPassword("");
      } else {
        await handleLogin(username.trim(), password);
      }
    } catch (err) {
      const data = err.response?.data;
      setError(data?.errors?.map(item => item.message).filter(Boolean).join(" · ") || data?.message || "Unable to continue. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <main className="meetai-shell meetai-auth">
      <section className="meetai-auth-aside">
        <Link to="/" className="meetai-brand"><span className="meetai-mark">M</span> MeetAI</Link>
        <div><h1>Make every conversation count.</h1><p>Your meetings, decisions and next steps — together.</p></div>
        <Link to="/">← Back to home</Link>
      </section>
      <section className="meetai-auth-main">
        <form className="meetai-form" onSubmit={submit}>
          <h1>{register ? "Create your account" : "Welcome back"}</h1>
          <p>{register ? "Get started with MeetAI." : "Sign in to your workspace."}</p>
          {register && <label>Full name<input value={name} onChange={e => setName(e.target.value)} autoComplete="name" minLength={2} required /></label>}
          <label>Username<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required /></label>
          <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={register ? "new-password" : "current-password"} minLength={register ? 8 : undefined} required /></label>
          {register && <small>Use at least 8 characters.</small>}
          {error && <p className="meetai-error" role="alert">{error}</p>}
          {notice && <p className="meetai-success" role="status">{notice}</p>}
          <button className="meetai-button" disabled={busy} type="submit">{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
          <p>{register ? "Already registered?" : "New to MeetAI?"} <button className="meetai-text-button" type="button" disabled={busy} onClick={() => {setRegister(!register); setError(""); setNotice(""); setPassword("");}}>{register ? "Sign in" : "Create an account"}</button></p>
        </form>
      </section>
    </main>
  );
}

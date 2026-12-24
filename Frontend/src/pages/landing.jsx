import React from "react";
import { Link } from "react-router-dom";
import "../styles/meetai.css";

export default function LandingPage() {
  return (
    <main className="meetai-shell meetai-landing">
      <nav className="meetai-nav">
        <Link to="/" className="meetai-brand"><span className="meetai-mark">M</span> MeetAI</Link>
        <Link to="/auth" className="meetai-button meetai-secondary">Sign in</Link>
      </nav>
      <section className="meetai-hero">
        <div>
          <h1>Meet better.<br /><span>Remember everything.</span></h1>
          <p>Video meetings, live conversation and AI-powered meeting notes in one workspace.</p>
          <Link className="meetai-button" to="/auth">Get started →</Link>
          <div className="meetai-features">
            <span>Video & screen sharing</span><span>Consent-based transcription</span><span>AI meeting minutes</span>
          </div>
        </div>
        <div className="meetai-preview" aria-label="Illustration of the MeetAI workspace">
          <div className="meetai-preview-head"><span className="meetai-mark">M</span><strong>Meeting workspace</strong><span className="meetai-preview-label">Preview</span></div>
          <div className="meetai-preview-grid">
            <div className="meetai-tile"><span>A</span>Participant</div>
            <div className="meetai-tile"><span>B</span>Participant</div>
            <div className="meetai-preview-note"><strong>AI assistant</strong><p>Ask about the conversation, review decisions and follow up on action items.</p><div className="meetai-faux-input">Ask about this meeting…</div></div>
          </div>
          <div className="meetai-preview-controls" aria-hidden="true">● &nbsp; ◉ &nbsp; ▣ &nbsp; <span>End call</span></div>
        </div>
      </section>
      <section className="meetai-feature-grid">
        <article><h2>Stay connected</h2><p>Real-time video, audio, chat and screen sharing.</p></article>
        <article><h2>Capture the discussion</h2><p>Opt into transcription and ask the AI assistant about your meeting.</p></article>
        <article><h2>Turn talk into action</h2><p>Review summaries, action items and downloadable meeting minutes.</p></article>
      </section>
    </main>
  );
}

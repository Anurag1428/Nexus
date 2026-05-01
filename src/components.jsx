/* ═══════════════════════════════════════════════════
   NexusChat — Constants, Utilities & Sub-Components
   ═══════════════════════════════════════════════════ */
import { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react';

// ── Constants ──
export const STORAGE_KEY = 'nexuschat_sessions_v2';
export const ACTIVE_KEY = 'nexuschat_active_session';
export const MAX_CHARS = 2000;
export const ERROR_RATE = 0.12;
export const VIRTUAL_BUFFER = 30; // messages above/below viewport

export const BOT_REPLIES = [
  "That's a fascinating perspective. The most efficient path forward involves restructuring your core assumptions first.",
  "I've synthesized the context. Three viable architectures emerge — want me to walk through the tradeoffs?",
  "Interesting. Based on similar patterns, a 15–20% efficiency gain is achievable with minimal refactoring.",
  "Processing complete. I've mapped four potential scenarios. Which direction do you want to explore first?",
  "I see exactly where you're heading. Technically challenging, but well within scope. Let me break this down.",
  "The core architecture needs attention first. Once that's solid, everything else scales naturally.",
  "Everything checks out. I've pre-loaded the relevant context — we can move fast from here.",
  "That's a nuanced problem. Let me give you a framework that'll make it feel obvious in hindsight.",
  "Great question. I've seen three common approaches here — but there's a fourth that most people overlook.",
  "Let me think about this differently. The constraint isn't technical — it's a prioritization problem.",
];

export const STARTER_PROMPTS = [
  "Help me architect a system",
  "Brainstorm product ideas",
  "Explain a complex concept",
  "Review my approach",
];

// ── Utilities ──
export function genId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function formatShort(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatFull(ts) {
  return new Date(ts).toLocaleString([], {
    weekday: 'long', year: 'numeric', month: 'long',
    day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

export function createSession(label) {
  return {
    id: genId(),
    label: label || 'New conversation',
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

// ── Storage helpers ──
export function loadSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch { localStorage.removeItem(STORAGE_KEY); }
  // Create a default session
  const first = createSession('Welcome session');
  return [first];
}

export function saveSessions(sessions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.warn('Failed to save sessions:', e);
  }
}

export function loadActiveId() {
  return localStorage.getItem(ACTIVE_KEY) || null;
}

export function saveActiveId(id) {
  localStorage.setItem(ACTIVE_KEY, id);
}

// ── BotAvatar ──
export const BotAvatar = memo(function BotAvatar() {
  return (
    <div className="bot-avatar" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="#cabeff">
        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
      </svg>
    </div>
  );
});

// ── Timestamp ──
export const Timestamp = memo(function Timestamp({ ts, align }) {
  const [show, setShow] = useState(false);
  return (
    <span
      className="timestamp-wrap"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
      tabIndex={0}
      role="time"
      aria-label={formatFull(ts)}
    >
      <span className="timestamp-short">{formatShort(ts)}</span>
      {show && (
        <span className={`timestamp-tooltip timestamp-tooltip--${align === 'right' ? 'right' : 'left'}`}>
          {formatFull(ts)}
        </span>
      )}
    </span>
  );
});

// ── TypingIndicator ──
export const TypingIndicator = memo(function TypingIndicator() {
  return (
    <div className="typing-row" role="status" aria-label="Nexus is typing a response">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
        <BotAvatar />
        <div className="typing-bubble">
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="typing-dot" />
        </div>
      </div>
    </div>
  );
});

// ── MessageBubble ──
export const MessageBubble = memo(function MessageBubble({ msg, onRetry }) {
  const { id, role, content, timestamp, isError, status } = msg;

  if (role === 'user') {
    return (
      <div className="msg-row msg-row--user" id={`msg-${id}`}>
        <div className="msg-bubble msg-bubble--user">
          <p style={{ margin: 0 }}>{content}</p>
        </div>
        <div className="msg-meta msg-meta--user">
          <Timestamp ts={timestamp} align="right" />
          {status === 'failed' ? (
            <>
              <span style={{ fontSize: 12, color: 'var(--error)' }}>⚠</span>
              <button
                className="retry-btn"
                onClick={() => onRetry(id)}
                aria-label="Retry sending this message"
              >
                Retry
              </button>
            </>
          ) : (
            <span className="sent-check">Sent ✓</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="msg-row msg-row--bot" id={`msg-${id}`}>
      <div className="msg-bot-wrap">
        <BotAvatar />
        <div className={`msg-bubble msg-bubble--bot${isError ? ' error' : ''}`}>
          <p style={{ margin: 0 }}>{content}</p>
          {isError && (
            <div className="error-banner" role="alert">
              <span>⚠ System interrupt</span>
              <button
                className="retry-btn"
                onClick={() => onRetry(id)}
                aria-label="Retry this response"
              >
                Resume link
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="msg-meta msg-meta--bot">
        <span className="meta-label">Nexus Intelligence</span>
        <span className="meta-dot" />
        <Timestamp ts={timestamp} align="left" />
        <span className="meta-dot" />
        <span className={`meta-status ${isError ? 'meta-status--error' : 'meta-status--ok'}`}>
          {isError ? 'Error' : 'Stable'}
        </span>
      </div>
    </div>
  );
});

// ── EmptyState ──
export const EmptyState = memo(function EmptyState({ onPrompt }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <svg width="140" height="140" viewBox="0 0 200 200" fill="none" style={{ color: 'rgba(202,190,255,0.45)' }}>
          <path d="M100 40C66.86 40 40 66.86 40 100C40 114.62 45.24 128.03 54 138.45L45 165L71.55 156C81.97 164.76 95.38 170 110 170C143.14 170 170 143.14 170 110C170 76.86 143.14 40 110 40H100Z"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="85" cy="95" r="3.5" fill="currentColor" />
          <circle cx="115" cy="95" r="3.5" fill="currentColor" />
          <path d="M85 125C85 125 90 135 100 135C110 135 115 125 115 125"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M150 40L165 25M175 60L190 55" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <h2 className="empty-title">"Let's build something epic."</h2>
      <p className="empty-desc">
        The neural link is stable. I'm ready to assist with complex architecture,
        creative writing, or deep technical analysis.
      </p>
      <div className="empty-chips">
        {STARTER_PROMPTS.map((prompt) => (
          <button key={prompt} className="empty-chip" onClick={() => onPrompt(prompt)}>
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
});

// ── ChatInput ──
export const ChatInput = memo(function ChatInput({ onSend, disabled }) {
  const [val, setVal] = useState('');
  const [focused, setFocused] = useState(false);
  const textRef = useRef(null);
  const len = val.length;
  const canSend = val.trim().length > 0 && len <= MAX_CHARS && !disabled;

  const send = useCallback(() => {
    if (!canSend) return;
    onSend(val.trim());
    setVal('');
    if (textRef.current) textRef.current.style.height = 'auto';
  }, [canSend, val, onSend]);

  const onKey = useCallback((e) => {
    if (e.key === 'Escape') {
      setVal('');
      textRef.current?.blur();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }, [send]);

  const onChange = useCallback((e) => {
    setVal(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }, []);

  const charClass = len > MAX_CHARS ? 'char-count over' : len > MAX_CHARS * 0.85 ? 'char-count warn' : 'char-count';

  return (
    <div className="input-area">
      <div className={`input-container${focused ? ' focused' : ''}`}>
        <div className="input-row">
          <button className="input-attach" aria-label="Attach file" tabIndex={0}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
          </button>
          <textarea
            ref={textRef}
            className="input-textarea"
            aria-label="Type your message"
            placeholder="Initiate conversation..."
            rows={1}
            value={val}
            onChange={onChange}
            onKeyDown={onKey}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            disabled={disabled}
            id="chat-input"
          />
          <div className="input-send-col">
            <span className={charClass}>{len} / {MAX_CHARS}</span>
            <button
              className="send-btn"
              aria-label="Send message"
              onClick={send}
              disabled={!canSend}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
            </button>
          </div>
        </div>
        <div className="input-footer">
          <div className="input-footer-left">
            <span className="model-tag">
              <span className="status-dot" />
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style={{ opacity: 0.6 }}><path d="M12 2L14.09 8.26L20 9.27L15.55 13.97L16.91 20.02L12 17.27L7.09 20.02L8.45 13.97L4 9.27L9.91 8.26L12 2Z"/></svg>
              Nexus AI
            </span>
            <span className="model-tag">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              Active
            </span>
          </div>
          <span className="input-hint">Shift+Enter for new line · Esc to clear</span>
        </div>
      </div>
      <p className="input-hint-mobile">Shift+Enter for new line</p>
    </div>
  );
});

// ── Sidebar ──
export const Sidebar = memo(function Sidebar({
  sessions, activeId, onSelect, onNew, onDelete,
  isOpen, onClose
}) {
  return (
    <>
      <div
        className={`sidebar-overlay${isOpen ? ' visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`sidebar${isOpen ? ' open' : ''}`}
        role="navigation"
        aria-label="Chat sessions"
      >
        <div className="sidebar-top">
          <div className="sidebar-workspace">
            <div className="sidebar-ws-icon" aria-hidden="true">⬡</div>
            <div>
              <div className="sidebar-ws-title">Main Workspace</div>
              <div className="sidebar-ws-status">
                <span className="status-dot" />Active Now
              </div>
            </div>
          </div>
          <button className="new-chat-btn" onClick={onNew} aria-label="Start a new chat">
            + New Chat
          </button>
        </div>

        <nav className="sidebar-scroll" aria-label="Chat history list">
          <p className="sidebar-label">Chat History</p>
          {sessions.map((s) => (
            <button
              key={s.id}
              className={`sidebar-item${s.id === activeId ? ' active' : ''}`}
              onClick={() => { onSelect(s.id); onClose(); }}
              aria-current={s.id === activeId ? 'true' : undefined}
              title={s.label}
            >
              <span aria-hidden="true" style={{ display: 'flex', flexShrink: 0 }}>
                {s.id === activeId
                  ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                }
              </span>
              <span className="sidebar-item-label">{s.label}</span>
              {sessions.length > 1 && (
                <span
                  className="sidebar-item-delete"
                  role="button"
                  tabIndex={0}
                  aria-label={`Delete ${s.label}`}
                  onClick={(e) => { e.stopPropagation(); onDelete(s.id); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onDelete(s.id); } }}
                >
                  ×
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-item" style={{ fontSize: 12, color: 'var(--gray-500)' }}>
            <span aria-hidden="true" style={{ display: 'flex' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </span>
            <span>Help & Documentation</span>
          </button>
        </div>
      </aside>
    </>
  );
});


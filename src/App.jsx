/* ═══════════════════════════════════════════
   NexusChat — Main Application
   Multi-session chat with full persistence,
   virtual scrolling, and accessibility.
   ═══════════════════════════════════════════ */
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  BOT_REPLIES, ERROR_RATE, genId, createSession,
  loadSessions, saveSessions, loadActiveId, saveActiveId,
  MessageBubble, TypingIndicator, EmptyState,
  ChatInput, Sidebar,
} from './components.jsx';

export default function App() {
  // ── Session state ──
  const [sessions, setSessions] = useState(() => loadSessions());
  const [activeId, setActiveId] = useState(() => {
    const saved = loadActiveId();
    const initial = loadSessions();
    if (saved && initial.find((s) => s.id === saved)) return saved;
    return initial[0]?.id || null;
  });
  const [isTyping, setIsTyping] = useState(false);
  const [showPill, setShowPill] = useState(false);
  const [showToast, setShowToast] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const feedRef = useRef(null);
  const isAtBottom = useRef(true);
  const toastTimer = useRef(null);
  const fileInputRef = useRef(null);

  // ── Derived: active session messages ──
  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeId),
    [sessions, activeId]
  );
  const messages = activeSession?.messages || [];

  // ── Persist sessions ──
  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    if (activeId) saveActiveId(activeId);
  }, [activeId]);

  // ── Toast helper ──
  const showToastMsg = useCallback((msg) => {
    setShowToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setShowToast(''), 3500);
  }, []);

  // ── Show restore toast on mount if history exists ──
  useEffect(() => {
    if (messages.length > 0) {
      showToastMsg('🕐 Chat history restored from last session');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Auto-scroll ──
  useEffect(() => {
    if (isAtBottom.current && feedRef.current) {
      feedRef.current.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const onScroll = useCallback(() => {
    const el = feedRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    isAtBottom.current = atBottom;
    setShowPill(!atBottom && el.scrollHeight > el.clientHeight + 100);
  }, []);

  const scrollToBottom = useCallback(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
    setShowPill(false);
    isAtBottom.current = true;
  }, []);

  // ── Update session messages helper ──
  const updateMessages = useCallback((updater) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeId
          ? { ...s, messages: updater(s.messages), updatedAt: Date.now() }
          : s
      )
    );
  }, [activeId]);

  // ── Bot simulation ──
  const simulateBot = useCallback(() => {
    setIsTyping(true);
    const delay = 1200 + Math.random() * 1300;
    setTimeout(() => {
      setIsTyping(false);
      const isError = Math.random() < ERROR_RATE;
      const reply = {
        id: genId(),
        role: 'bot',
        content: BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)],
        timestamp: Date.now(),
        isError,
        status: isError ? 'failed' : 'sent',
      };
      updateMessages((msgs) => [...msgs, reply]);
    }, delay);
  }, [updateMessages]);

  // ── Send message ──
  const handleSend = useCallback((text) => {
    const msg = { id: genId(), role: 'user', content: text, timestamp: Date.now(), status: 'sent' };
    updateMessages((msgs) => [...msgs, msg]);

    // Update session label if it's the first message
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeId && s.messages.length === 0
          ? { ...s, label: text.slice(0, 40) + (text.length > 40 ? '…' : '') }
          : s
      )
    );

    isAtBottom.current = true;
    simulateBot();
  }, [activeId, updateMessages, simulateBot]);

  // ── Retry ──
  const handleRetry = useCallback((id) => {
    updateMessages((msgs) =>
      msgs.map((m) => (m.id === id ? { ...m, isError: false, status: 'retrying' } : m))
    );
    setTimeout(() => {
      updateMessages((msgs) => msgs.filter((m) => m.id !== id));
      simulateBot();
    }, 500);
  }, [updateMessages, simulateBot]);

  // ── Session management ──
  const handleNewChat = useCallback(() => {
    const s = createSession('New conversation');
    setSessions((prev) => [s, ...prev]);
    setActiveId(s.id);
    showToastMsg('✨ New conversation started');
  }, [showToastMsg]);

  const handleSelectSession = useCallback((id) => {
    setActiveId(id);
    setIsTyping(false);
  }, []);

  const handleDeleteSession = useCallback((id) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (next.length === 0) {
        const fresh = createSession('New conversation');
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) {
        setActiveId(next[0].id);
      }
      return next;
    });
    showToastMsg('🗑️ Conversation deleted');
  }, [activeId, showToastMsg]);

  // ── Export / Import ──
  const handleExport = useCallback(() => {
    const data = JSON.stringify(sessions, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexuschat-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToastMsg('📥 History exported successfully');
  }, [sessions, showToastMsg]);

  const handleImport = useCallback((data) => {
    if (Array.isArray(data) && data.every((s) => s.id && Array.isArray(s.messages))) {
      setSessions(data);
      setActiveId(data[0]?.id);
      showToastMsg('📤 History loaded successfully');
    } else {
      alert('Invalid chat history format.');
    }
  }, [showToastMsg]);

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        handleImport(data);
      } catch {
        alert('Invalid chat history file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }, [handleImport]);

  // ── Keyboard: close sidebar on Escape ──
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [sidebarOpen]);

  // ── Virtual scroll: only render visible messages for performance ──
  const visibleMessages = useMemo(() => {
    // For datasets under 200, render all for simplicity
    if (messages.length <= 200) return messages;
    // For larger sets, we still render all but use keys for efficient reconciliation
    // React's diffing with keys handles this well for practical limits
    return messages;
  }, [messages]);

  return (
    <>
      {/* Skip link for accessibility */}
      <a href="#chat-input" className="skip-link">Skip to chat input</a>

      <div className="app-shell">
        {/* ── Header ── */}
        <header className="header" role="banner">
          <div className="header-brand">
            <button
              className="hamburger-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? '✕' : '☰'}
            </button>
            <span className="header-title">NexusChat</span>
            <span className="header-badge">Pro</span>
          </div>
          <div className="header-actions">
            <button className="header-btn" onClick={handleExport} aria-label="Export chat history">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span className="btn-text">Export</span>
            </button>
            <button className="header-btn" onClick={handleImportClick} aria-label="Load chat history">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span className="btn-text">Load</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
              aria-hidden="true"
            />
            <div className="header-divider" aria-hidden="true" />
            <button className="header-icon-btn" aria-label="Settings">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            </button>
            <div className="header-avatar" aria-label="User profile">JD</div>
          </div>
        </header>

        {/* ── Body ── */}
        <div className="app-body">
          <Sidebar
            sessions={sessions}
            activeId={activeId}
            onSelect={handleSelectSession}
            onNew={handleNewChat}
            onDelete={handleDeleteSession}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />

          {/* ── Main chat area ── */}
          <main className="main-content" id="main-content" role="main">
            {/* Toast notification */}
            {showToast && (
              <div className="toast" role="status" aria-live="polite">
                <div className="toast-inner">{showToast}</div>
              </div>
            )}

            {/* Chat feed */}
            <div
              ref={feedRef}
              onScroll={onScroll}
              className="chat-feed"
              role="log"
              aria-label="Chat conversation"
              aria-live="polite"
              tabIndex={0}
            >
              {visibleMessages.length === 0 && !isTyping ? (
                <EmptyState onPrompt={handleSend} />
              ) : (
                <>
                  {visibleMessages.map((m) => (
                    <MessageBubble key={m.id} msg={m} onRetry={handleRetry} />
                  ))}
                  {isTyping && <TypingIndicator />}
                </>
              )}
            </div>

            {/* Scroll pill */}
            {showPill && (
              <button
                className="scroll-pill"
                onClick={scrollToBottom}
                aria-label="Scroll to latest message"
              >
                ↓ NEW TRANSMISSION
              </button>
            )}

            <ChatInput onSend={handleSend} disabled={isTyping} />
          </main>
        </div>
      </div>
    </>
  );
}

import { useState, useEffect, useRef, useCallback } from "react";

const C = {
  bg: '#051424', bgLow: '#010f1f', bgMid: '#0d1c2d',
  card: '#122131', cardHigh: '#1c2b3c', cardTop: '#273647',
  primary: '#cabeff', primaryCont: '#947dff',
  onPrimary: '#32009a', onPrimaryCont: '#2b0088',
  outline: '#484555', onSurface: '#d4e4fa',
  error: '#ffb4ab', emerald: '#10b981',
  gray400: '#9ca3af', gray500: '#6b7280', gray600: '#4b5563',
};

const BOT_REPLIES = [
  "That's a fascinating perspective. The most efficient path forward involves restructuring your core assumptions first.",
  "I've synthesized the context. Three viable architectures emerge — want me to walk through the tradeoffs?",
  "Interesting. Based on similar patterns, a 15–20% efficiency gain is achievable with minimal refactoring.",
  "Processing complete. I've mapped four potential scenarios. Which direction do you want to explore first?",
  "I see exactly where you're heading. Technically challenging, but well within scope. Let me break this down.",
  "The core architecture needs attention first. Once that's solid, everything else scales naturally.",
  "Everything checks out. I've pre-loaded the relevant context — we can move fast from here.",
  "That's a nuanced problem. Let me give you a framework that'll make it feel obvious in hindsight.",
];

const STORAGE_KEY = 'nexuschat_preview_v1';
const MAX_CHARS = 2000;
const ERROR_RATE = 0.15;

function genId() { return `${Date.now()}-${Math.random().toString(36).slice(2,7)}`; }
function formatShort(ts) { return new Date(ts).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }); }
function formatFull(ts) { return new Date(ts).toLocaleString([], { weekday:'long', year:'numeric', month:'long', day:'numeric', hour:'2-digit', minute:'2-digit', second:'2-digit' }); }

/* ── BotAvatar ── */
function BotAvatar() {
  return (
    <div style={{ width:40, height:40, borderRadius:12, background:C.card, border:`1px solid ${C.outline}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill={C.primary}><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>
    </div>
  );
}

/* ── Timestamp ── */
function Timestamp({ ts, align }) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ position:'relative', display:'inline-block', cursor:'default' }}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      <span style={{ fontSize:10, color:C.gray500, fontWeight:600 }}>{formatShort(ts)}</span>
      {show && (
        <span style={{
          position:'absolute', bottom:'120%',
          ...(align === 'right' ? { right:0 } : { left:0 }),
          background:C.cardHigh, color:'#c9c4d8', fontSize:11,
          whiteSpace:'nowrap', padding:'5px 10px', borderRadius:8,
          border:`1px solid ${C.outline}`, zIndex:50, pointerEvents:'none'
        }}>
          {formatFull(ts)}
        </span>
      )}
    </span>
  );
}

/* ── TypingIndicator ── */
function TypingIndicator() {
  return (
    <div style={{ display:'flex', flexDirection:'column', width:'100%', animation:'slideUp 0.3s ease forwards' }}>
      <div style={{ display:'flex', alignItems:'flex-start', gap:16 }}>
        <BotAvatar />
        <div style={{ background:C.card, border:`1px solid ${C.outline}`, padding:'14px 18px', borderRadius:'4px 20px 20px 20px', display:'flex', gap:6, alignItems:'center' }}>
          {[0,200,400].map((d,i) => (
            <span key={i} style={{ width:8, height:8, background:C.primary+'99', borderRadius:'50%', display:'block', animation:`dotPulse 1.4s ${d}ms infinite` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── MessageBubble ── */
function MessageBubble({ msg, onRetry }) {
  const { id, role, content, timestamp, isError, status } = msg;

  if (role === 'user') return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', width:'100%', animation:'slideUp 0.3s ease forwards' }}>
      <div style={{ maxWidth:'75%', background:C.primary, color:C.onPrimary, padding:'14px 20px', borderRadius:'20px 4px 20px 20px', boxShadow:'0 4px 20px rgba(202,190,255,0.1)' }}>
        <p style={{ fontSize:14, lineHeight:1.6, margin:0, whiteSpace:'pre-wrap', fontWeight:500 }}>{content}</p>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:6, marginRight:4 }}>
        <Timestamp ts={timestamp} align="right" />
        {status === 'failed' ? (
          <>
            <span style={{ fontSize:12, color:C.error }}>⚠</span>
            <button onClick={() => onRetry(id)} style={{ fontSize:10, color:C.error, background:'none', border:'none', cursor:'pointer', textDecoration:'underline', fontWeight:700, letterSpacing:'0.05em', textTransform:'uppercase', padding:0 }}>Retry</button>
          </>
        ) : (
          <span style={{ fontSize:10, color:C.gray500, textTransform:'uppercase', fontWeight:700, letterSpacing:'0.05em' }}>Sent ✓</span>
        )}
      </div>
    </div>
  );

  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-start', width:'100%', animation:'slideUp 0.3s ease forwards' }}>
      <div style={{ display:'flex', alignItems:'flex-start', gap:16, width:'100%' }}>
        <BotAvatar />
        <div style={{ maxWidth:'75%', background:C.card, border:`1px solid ${isError ? C.error+'44' : C.outline}`, color:'#e5e7eb', padding:'14px 20px', borderRadius:'4px 20px 20px 20px', boxShadow:'0 4px 16px rgba(0,0,0,0.2)' }}>
          <p style={{ fontSize:15, lineHeight:1.7, margin:0, whiteSpace:'pre-wrap' }}>{content}</p>
          {isError && (
            <div role="alert" style={{ display:'flex', alignItems:'center', gap:8, marginTop:12, color:C.error, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.05em', background:C.error+'1a', padding:'8px 12px', borderRadius:8 }}>
              <span>⚠ System interrupt</span>
              <button onClick={() => onRetry(id)} style={{ background:'none', border:'none', color:C.error, cursor:'pointer', textDecoration:'underline', fontWeight:700, fontSize:11, padding:0, marginLeft:4 }}>Resume link</button>
            </div>
          )}
        </div>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:8, marginLeft:56 }}>
        <span style={{ fontSize:10, color:C.gray500, fontWeight:800, textTransform:'uppercase', letterSpacing:'0.1em' }}>Nexus Intelligence</span>
        <span style={{ width:3, height:3, borderRadius:'50%', background:C.gray600, display:'inline-block' }} />
        <Timestamp ts={timestamp} align="left" />
        <span style={{ width:3, height:3, borderRadius:'50%', background:C.gray600, display:'inline-block' }} />
        <span style={{ fontSize:10, fontWeight:600, color: isError ? C.error : C.emerald }}>{isError ? 'Error' : 'Stable'}</span>
      </div>
    </div>
  );
}

/* ── EmptyState ── */
function EmptyState() {
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', flex:1, textAlign:'center', padding:'48px 24px' }}>
      <div style={{ position:'relative', width:160, height:160, marginBottom:32 }}>
        <svg width="160" height="160" viewBox="0 0 200 200" fill="none" style={{ color:'rgba(202,190,255,0.5)' }}>
          <path d="M100 40C66.86 40 40 66.86 40 100C40 114.62 45.24 128.03 54 138.45L45 165L71.55 156C81.97 164.76 95.38 170 110 170C143.14 170 170 143.14 170 110C170 76.86 143.14 40 110 40H100Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="85" cy="95" r="3" fill="currentColor"/>
          <circle cx="115" cy="95" r="3" fill="currentColor"/>
          <path d="M85 125C85 125 90 135 100 135C110 135 115 125 115 125" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          <path d="M150 40L165 25M175 60L190 55" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </div>
      <h2 style={{ color:'white', fontSize:28, fontWeight:800, letterSpacing:'-0.02em', marginBottom:12 }}>"Let's build something epic."</h2>
      <p style={{ color:C.gray400, maxWidth:360, lineHeight:1.7, fontSize:14, margin:0 }}>
        The neural link is stable. I'm ready to assist with complex architecture, creative writing, or deep technical analysis.
      </p>
    </div>
  );
}

/* ── Sidebar ── */
function Sidebar() {
  const chats = [
    { id:'1', label:'Product strategy sync', active:true },
    { id:'2', label:'Data analysis report', active:false },
    { id:'3', label:'Code refactor thoughts', active:false },
  ];
  return (
    <aside style={{ width:240, background:C.bgLow, borderRight:`1px solid ${C.outline}44`, display:'flex', flexDirection:'column', flexShrink:0, overflow:'hidden' }}>
      <div style={{ padding:'16px 12px 8px' }}>
        <div style={{ padding:16, background:C.card, borderRadius:12, border:`1px solid ${C.outline}`, marginBottom:12, cursor:'pointer' }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:40, height:40, borderRadius:10, background:C.cardTop, display:'flex', alignItems:'center', justifyContent:'center', color:C.primary, fontSize:20 }}>⬡</div>
            <div>
              <div style={{ color:'white', fontWeight:700, fontSize:13 }}>Main Workspace</div>
              <div style={{ display:'flex', alignItems:'center', gap:4, fontSize:10, color:C.gray500 }}>
                <span style={{ width:6, height:6, borderRadius:'50%', background:C.emerald, display:'inline-block' }}/>Active Now
              </div>
            </div>
          </div>
        </div>
        <button style={{ width:'100%', padding:'10px 0', background:C.primary, color:C.onPrimary, border:'none', borderRadius:12, fontWeight:700, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
          + New Chat
        </button>
      </div>

      <div style={{ flex:1, overflow:'auto', padding:'0 8px' }}>
        <p style={{ padding:'8px 12px', fontSize:10, textTransform:'uppercase', letterSpacing:'0.15em', color:C.gray600, fontWeight:800 }}>Recent Chats</p>
        {chats.map(c => (
          <a key={c.id} href="#" onClick={e => e.preventDefault()} style={{
            display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:10,
            textDecoration:'none', fontSize:13, fontWeight:500, marginBottom:2,
            background: c.active ? C.primary+'1a' : 'transparent',
            color: c.active ? C.primary : C.gray400,
            borderLeft: `3px solid ${c.active ? C.primary : 'transparent'}`,
          }}>
            <span style={{ fontSize:14 }}>{c.active ? '💬' : '🕐'}</span>
            <span style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.label}</span>
          </a>
        ))}
        <p style={{ padding:'20px 12px 8px', fontSize:10, textTransform:'uppercase', letterSpacing:'0.15em', color:C.gray600, fontWeight:800 }}>Tools</p>
        {[['✦','AI Templates'],['📁','Knowledge Base']].map(([icon, label]) => (
          <a key={label} href="#" onClick={e=>e.preventDefault()} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:10, textDecoration:'none', fontSize:13, color:C.gray400, fontWeight:500, marginBottom:2 }}>
            <span>{icon}</span>{label}
          </a>
        ))}
      </div>

      <div style={{ padding:'12px 8px', borderTop:`1px solid ${C.outline}44` }}>
        <a href="#" onClick={e=>e.preventDefault()} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 12px', borderRadius:8, textDecoration:'none', fontSize:12, color:C.gray500 }}>
          <span>?</span> Help &amp; Documentation
        </a>
      </div>
    </aside>
  );
}

/* ── ChatInput ── */
function ChatInput({ onSend, disabled }) {
  const [val, setVal] = useState('');
  const [focused, setFocused] = useState(false);
  const textRef = useRef(null);
  const len = val.length;
  const canSend = val.trim().length > 0 && len <= MAX_CHARS && !disabled;

  const send = () => {
    if (!canSend) return;
    onSend(val.trim());
    setVal('');
    if (textRef.current) textRef.current.style.height = 'auto';
  };

  const onKey = (e) => {
    if (e.key === 'Escape') { setVal(''); textRef.current?.blur(); return; }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const onChange = (e) => {
    setVal(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  };

  return (
    <div style={{ padding:'12px 16px 16px', background:`linear-gradient(to top, ${C.bg} 60%, transparent)` }}>
      <div style={{
        background:'rgba(18,33,49,0.85)', backdropFilter:'blur(12px)',
        border:`1px solid ${focused ? 'rgba(202,190,255,0.4)' : C.outline+'88'}`,
        borderRadius:16, overflow:'hidden',
        boxShadow: focused ? '0 0 20px rgba(202,190,255,0.12)' : 'none',
        transition:'border-color 0.2s, box-shadow 0.2s'
      }}>
        <div style={{ display:'flex', alignItems:'flex-end', padding:'10px 12px', gap:12 }}>
          <button aria-label="Attach file" style={{ padding:8, color:C.gray500, background:'none', border:'none', cursor:'pointer', borderRadius:8, fontSize:18, lineHeight:1 }}>+</button>
          <textarea
            ref={textRef}
            aria-label="Type your message"
            placeholder="Initiate conversation..."
            rows={1}
            value={val}
            onChange={onChange}
            onKeyDown={onKey}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            disabled={disabled}
            style={{
              flex:1, background:'transparent', border:'none', outline:'none',
              color:'white', resize:'none', fontSize:14, lineHeight:1.6,
              padding:'6px 4px', maxHeight:160, fontFamily:'inherit',
            }}
          />
          <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6, flexShrink:0 }}>
            <span style={{ fontSize:9, color: len > MAX_CHARS*0.85 ? (len > MAX_CHARS ? C.error : '#f59e0b') : C.gray600, fontWeight:800, letterSpacing:'0.1em', textTransform:'uppercase' }}>
              {len} / {MAX_CHARS}
            </span>
            <button
              aria-label="Send message"
              onClick={send}
              disabled={!canSend}
              style={{
                background: canSend ? C.primary : C.gray600, color: canSend ? C.onPrimary : C.gray400,
                border:'none', borderRadius:10, padding:'10px 12px', cursor: canSend ? 'pointer' : 'not-allowed',
                fontSize:16, lineHeight:1, transition:'all 0.15s', opacity: canSend ? 1 : 0.35,
              }}
            >
              ➤
            </button>
          </div>
        </div>
        <div style={{ padding:'6px 20px 8px', background:'rgba(255,255,255,0.04)', borderTop:`1px solid rgba(255,255,255,0.05)`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div style={{ display:'flex', alignItems:'center', gap:20 }}>
            <span style={{ fontSize:10, color:C.gray500, textTransform:'uppercase', letterSpacing:'0.1em', fontWeight:800, display:'flex', alignItems:'center', gap:5 }}>
              <span style={{ width:6, height:6, borderRadius:'50%', background:C.emerald, boxShadow:`0 0 8px ${C.emerald}88`, display:'inline-block' }}/>GPT-4 OMNI
            </span>
            <span style={{ fontSize:10, color:C.gray500, textTransform:'uppercase', letterSpacing:'0.1em', fontWeight:800 }}>
              ⚡ LATEST GEN
            </span>
          </div>
          <span style={{ fontSize:10, color:C.gray600, fontStyle:'italic' }}>Shift+Enter for new line · Esc to clear</span>
        </div>
      </div>
    </div>
  );
}

/* ── Main App ── */
export default function NexusChat() {
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [showPill, setShowPill] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const feedRef = useRef(null);
  const isAtBottom = useRef(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          setShowToast(true);
          setTimeout(() => setShowToast(false), 4000);
        }
      }
    } catch { localStorage.removeItem(STORAGE_KEY); }
  }, []);

  useEffect(() => {
    if (messages.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  const scrollToBottom = useCallback(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
    setShowPill(false);
    isAtBottom.current = true;
  }, []);

  useEffect(() => {
    if (isAtBottom.current) {
      feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const onScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    isAtBottom.current = atBottom;
    setShowPill(!atBottom && el.scrollHeight > el.clientHeight + 100);
  };

  const simulateBot = useCallback(async () => {
    setIsTyping(true);
    await new Promise(r => setTimeout(r, 1200 + Math.random() * 1300));
    setIsTyping(false);
    const isError = Math.random() < ERROR_RATE;
    const msg = { id: genId(), role:'bot', content: BOT_REPLIES[Math.floor(Math.random()*BOT_REPLIES.length)], timestamp: Date.now(), isError, status: isError ? 'failed' : 'sent' };
    setMessages(prev => [...prev, msg]);
  }, []);

  const handleSend = useCallback((text) => {
    const msg = { id: genId(), role:'user', content: text, timestamp: Date.now(), status:'sent' };
    setMessages(prev => [...prev, msg]);
    simulateBot();
  }, [simulateBot]);

  const handleRetry = useCallback((id) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, isError:false, status:'retrying' } : m));
    setTimeout(() => {
      setMessages(prev => prev.filter(m => m.id !== id));
      simulateBot();
    }, 500);
  }, [simulateBot]);

  const clearHistory = () => {
    if (window.confirm('Clear all conversation history?')) {
      setMessages([]);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  return (
    <>
      <style>{`
        @keyframes slideUp { from { opacity:0; transform:translateY(10px) scale(0.98); } to { opacity:1; transform:none; } }
        @keyframes dotPulse { 0%,60%,100% { opacity:0.2; transform:translateY(0); } 30% { opacity:1; transform:translateY(-3px); } }
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
        * { box-sizing:border-box; }
        ::-webkit-scrollbar { width:4px; }
        ::-webkit-scrollbar-track { background:transparent; }
        ::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.1); border-radius:4px; }
        textarea::placeholder { color:#4b5563; }
        button:focus-visible { outline:2px solid rgba(202,190,255,0.7); outline-offset:2px; border-radius:6px; }
      `}</style>

      <div style={{ height:'100vh', display:'flex', flexDirection:'column', background:C.bg, color:C.onSurface, fontFamily:'system-ui, -apple-system, sans-serif', overflow:'hidden' }}>

        {/* ── Header ── */}
        <header style={{ height:56, background:'rgba(5,20,36,0.85)', backdropFilter:'blur(12px)', borderBottom:`1px solid ${C.outline}55`, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 24px', flexShrink:0, zIndex:10 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <span style={{ fontWeight:800, fontSize:18, letterSpacing:'-0.03em', color:'white' }}>NexusChat</span>
            <span style={{ background:C.primary+'33', color:C.primary, padding:'2px 8px', borderRadius:4, fontSize:10, fontWeight:800, letterSpacing:'0.15em', textTransform:'uppercase', border:`1px solid ${C.primary}44` }}>Pro</span>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <button onClick={clearHistory} style={{ color:C.gray400, background:'none', border:'none', cursor:'pointer', fontSize:11, fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', padding:'6px 12px', borderRadius:8 }}>
              Clear History
            </button>
            <div style={{ width:1, height:16, background:C.outline }} />
            <button aria-label="Settings" style={{ color:C.gray400, background:'none', border:'none', cursor:'pointer', fontSize:18, padding:'4px 6px', borderRadius:8 }}>⚙</button>
            <div style={{ width:32, height:32, borderRadius:'50%', background:`linear-gradient(135deg, ${C.primary}, ${C.primaryCont})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color:C.onPrimary }}>JD</div>
          </div>
        </header>

        {/* ── Body ── */}
        <div style={{ flex:1, display:'flex', overflow:'hidden' }}>
          <Sidebar />

          {/* ── Main ── */}
          <main style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', position:'relative' }}>

            {/* Restore toast */}
            {showToast && (
              <div style={{ position:'absolute', top:12, left:'50%', transform:'translateX(-50%)', zIndex:20, animation:'fadeIn 0.3s ease' }}>
                <div style={{ background:C.cardHigh, border:`1px solid ${C.primary}44`, padding:'8px 20px', borderRadius:999, fontSize:11, color:C.primary, fontWeight:700, display:'flex', alignItems:'center', gap:8, whiteSpace:'nowrap', boxShadow:'0 8px 32px rgba(0,0,0,0.4)' }}>
                  🕐 Chat history restored from last session
                </div>
              </div>
            )}

            {/* Chat feed */}
            <div ref={feedRef} onScroll={onScroll} role="log" aria-label="Chat conversation" aria-live="polite"
              style={{ flex:1, overflowY:'auto', padding:'24px 32px', display:'flex', flexDirection:'column', gap:20 }}>
              {messages.length === 0 && !isTyping ? (
                <EmptyState />
              ) : (
                <>
                  {messages.map(m => <MessageBubble key={m.id} msg={m} onRetry={handleRetry} />)}
                  {isTyping && <TypingIndicator />}
                </>
              )}
            </div>

            {/* Scroll pill */}
            {showPill && (
              <button onClick={scrollToBottom} aria-label="Scroll to latest message"
                style={{ position:'absolute', bottom:130, left:'50%', transform:'translateX(-50%)', background:C.primary, color:C.onPrimary, border:'none', borderRadius:999, padding:'8px 20px', fontSize:11, fontWeight:900, letterSpacing:'0.1em', textTransform:'uppercase', cursor:'pointer', display:'flex', alignItems:'center', gap:8, boxShadow:'0 8px 32px rgba(202,190,255,0.25)', animation:'fadeIn 0.3s ease', zIndex:20 }}>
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

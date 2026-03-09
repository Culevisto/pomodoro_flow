import { useState, useEffect, useRef, useCallback } from "react";

const MODES = {
  focus: { label: "Focus", duration: 25 * 60 },
  short: { label: "Short Break", duration: 5 * 60 },
  long: { label: "Long Break", duration: 15 * 60 },
};

const formatTime = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const STORAGE_KEY = "pomodoro_state";

const loadState = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    // если таймер был запущен — вычитаем прошедшее время
    if (saved.running && saved.savedAt) {
      const elapsed = Math.floor((Date.now() - saved.savedAt) / 1000);
      saved.timers = Object.fromEntries(
        Object.entries(saved.timers).map(([k, v]) => [
          k, k === saved.mode ? Math.max(0, v - elapsed) : v
        ])
      );
    }
    return saved;
  } catch { return null; }
};

const CircleProgress = ({ progress, size = 300, stroke = 3 }) => {
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - progress);
  return (
    <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0, transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e8e4df" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke="#1a1a1a" strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1s linear" }}
      />
    </svg>
  );
};

export default function PomodoroApp() {
  const saved = loadState();

  const [mode, setMode] = useState(saved?.mode || "focus");
  const [timers, setTimers] = useState(
    saved?.timers || { focus: MODES.focus.duration, short: MODES.short.duration, long: MODES.long.duration }
  );
  const [running, setRunning] = useState(saved?.running || false);
  const [sessions, setSessions] = useState(saved?.sessions || 0);
  const [log, setLog] = useState(saved?.log || []);
  const [isWide, setIsWide] = useState(window.innerWidth >= 900);
  const intervalRef = useRef(null);

  const timeLeft = timers[mode];
  const total = MODES[mode].duration;
  const progress = timeLeft / total;
  const CIRCLE_SIZE = isWide ? 320 : 260;

  // сохраняем состояние при каждом изменении
  useEffect(() => {
    const state = {
      mode, timers, running, sessions, log,
      savedAt: running ? Date.now() : null,
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [mode, timers, running, sessions, log]);

  // сохраняем savedAt при уходе со страницы
  useEffect(() => {
    const onUnload = () => {
      if (running) {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
          const s = JSON.parse(raw);
          s.savedAt = Date.now();
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s));
        }
      }
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [running]);

  useEffect(() => {
    const onResize = () => setIsWide(window.innerWidth >= 900);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const stop = useCallback(() => {
    clearInterval(intervalRef.current);
    setRunning(false);
  }, []);

  // переключение режима — таймер другого режима НЕ сбрасывается
  const switchMode = (m) => {
    setMode(m);
    // running остаётся как есть — продолжает тикать для нового режима
  };

  const resetCurrent = () => {
    stop();
    setTimers(prev => ({ ...prev, [mode]: MODES[mode].duration }));
  };

  const resetAll = () => {
    stop();
    setTimers({ focus: MODES.focus.duration, short: MODES.short.duration, long: MODES.long.duration });
  };

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimers(prev => {
          const cur = prev[mode];
          if (cur <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            if (mode === "focus") {
              setSessions(s => s + 1);
              setLog(l => [
                { id: Date.now(), label: "Focus session complete", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
                ...l.slice(0, 6),
              ]);
            }
            return { ...prev, [mode]: 0 };
          }
          return { ...prev, [mode]: cur - 1 };
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, mode]);

  const tips = [
    "Work in focused sprints, rest with intention.",
    "One task at a time. Depth over breadth.",
    "The break is part of the work.",
    "Consistency beats intensity.",
  ];

  const PlayIcon = () => (
    <svg width={isWide ? 22 : 18} height={isWide ? 22 : 18} viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5,3 19,12 5,21" />
    </svg>
  );
  const PauseIcon = () => (
    <svg width={isWide ? 22 : 18} height={isWide ? 22 : 18} viewBox="0 0 24 24" fill="currentColor">
      <rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" />
    </svg>
  );
  const ResetIcon = () => (
    <svg width={isWide ? 16 : 14} height={isWide ? 16 : 14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-4.95" />
    </svg>
  );
  const TipIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500&display=swap');
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #faf8f5; }
        button { cursor: pointer; }
        button:hover { opacity: 0.78 !important; }
      `}</style>

      <div style={{
        minHeight: "100vh", background: "#faf8f5",
        display: "flex", flexDirection: "column", alignItems: "center",
        justifyContent: isWide ? "center" : "flex-start",
        fontFamily: "'DM Serif Display', Georgia, serif",
        padding: isWide ? "60px 40px" : "40px 20px",
      }}>
        <div style={{ marginBottom: isWide ? 56 : 40, textAlign: "center" }}>
          <div style={{ fontSize: "12px", letterSpacing: "0.2em", textTransform: "uppercase", color: "#9a9086", fontFamily: "'DM Sans', sans-serif", fontWeight: 500, marginBottom: "8px" }}>Study Timer</div>
          <div style={{ fontSize: isWide ? "36px" : "26px", color: "#1a1a1a", fontWeight: 400, letterSpacing: "-0.02em" }}>Stay in the flow.</div>
        </div>

        <div style={{
          display: "flex", flexDirection: isWide ? "row" : "column",
          alignItems: isWide ? "flex-start" : "center",
          gap: isWide ? "72px" : "0",
          width: "100%", maxWidth: isWide ? "900px" : "340px",
          justifyContent: "center",
        }}>
          {/* LEFT — Timer */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: isWide ? "0 0 auto" : undefined }}>
            {/* Tabs с индикаторами активных таймеров */}
            <div style={{ display: "flex", gap: "4px", background: "#eee9e3", padding: "4px", borderRadius: "100px", marginBottom: isWide ? 48 : 40 }}>
              {Object.entries(MODES).map(([key, val]) => {
                const isActive = mode === key;
                const isModified = timers[key] !== val.duration;
                const isRunningThis = running && mode === key;
                return (
                  <button key={key}
                    style={{
                      padding: isWide ? "8px 22px" : "7px 16px",
                      borderRadius: "100px", border: "none",
                      fontSize: isWide ? "12px" : "11px",
                      letterSpacing: "0.08em", textTransform: "uppercase",
                      fontFamily: "'DM Sans', sans-serif", fontWeight: 500,
                      transition: "all 0.2s",
                      background: isActive ? "#1a1a1a" : "transparent",
                      color: isActive ? "#faf8f5" : "#9a9086",
                      position: "relative",
                    }}
                    onClick={() => switchMode(key)}>
                    {val.label}
                    {/* точка — таймер запущен или изменён */}
                    {(isRunningThis || (!isActive && isModified)) && (
                      <span style={{
                        position: "absolute", top: "6px", right: "6px",
                        width: 5, height: 5, borderRadius: "50%",
                        background: isActive ? "#faf8f5" : "#1a1a1a",
                        animation: isRunningThis ? "pulse 1.4s infinite" : undefined,
                      }} />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Circle */}
            <div style={{
              position: "relative", width: CIRCLE_SIZE, height: CIRCLE_SIZE,
              display: "flex", alignItems: "center", justifyContent: "center",
              marginBottom: isWide ? 44 : 40,
            }}>
              <CircleProgress progress={progress} size={CIRCLE_SIZE} stroke={isWide ? 3.5 : 3} />
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: isWide ? "68px" : "54px", fontWeight: 400, color: "#1a1a1a", letterSpacing: "-0.04em", lineHeight: 1, userSelect: "none" }}>
                  {formatTime(timeLeft)}
                </div>
                <div style={{ fontSize: "11px", letterSpacing: "0.14em", textTransform: "uppercase", color: running ? "#1a1a1a" : "#b0a899", fontFamily: "'DM Sans', sans-serif", marginTop: "8px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                  {running && <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "#1a1a1a", animation: "pulse 1.4s ease-in-out infinite" }} />}
                  {MODES[mode].label}
                </div>
              </div>
            </div>

            {/* Controls */}
            <div style={{ display: "flex", gap: "14px", alignItems: "center", marginBottom: "12px" }}>
              <button
                style={{ width: isWide ? 44 : 40, height: isWide ? 44 : 40, borderRadius: "50%", background: "transparent", border: "1.5px solid #d8d2cb", display: "flex", alignItems: "center", justifyContent: "center", color: "#9a9086" }}
                onClick={resetCurrent} title="Сбросить текущий режим">
                <ResetIcon />
              </button>
              <button
                style={{ width: isWide ? 64 : 56, height: isWide ? 64 : 56, borderRadius: "50%", background: "#1a1a1a", border: "none", display: "flex", alignItems: "center", justifyContent: "center", color: "#faf8f5", boxShadow: "0 4px 20px rgba(26,26,26,0.15)" }}
                onClick={() => setRunning(r => !r)}>
                {running ? <PauseIcon /> : <PlayIcon />}
              </button>
              <button
                style={{ width: isWide ? 44 : 40, height: isWide ? 44 : 40, borderRadius: "50%", background: "transparent", border: "1.5px solid #d8d2cb", display: "flex", alignItems: "center", justifyContent: "center", color: "#9a9086", fontSize: "10px", fontFamily: "'DM Sans',sans-serif", letterSpacing: "0.04em" }}
                onClick={resetAll} title="Сбросить всё">
                ALL
              </button>
            </div>
            <div style={{ fontSize: "11px", color: "#c5bfb8", fontFamily: "'DM Sans',sans-serif", letterSpacing: "0.06em" }}>
              ↺ reset current &nbsp;·&nbsp; ALL reset all modes
            </div>
          </div>

          {/* RIGHT — Stats + Log + Tip */}
          <div style={{ flex: isWide ? "1 1 auto" : undefined, width: isWide ? undefined : "100%", maxWidth: isWide ? "340px" : undefined, marginTop: isWide ? 0 : "48px", display: "flex", flexDirection: "column", gap: isWide ? "36px" : "32px" }}>

            {/* Mini timers overview */}
            <div>
              <div style={{ fontSize: "11px", letterSpacing: "0.16em", textTransform: "uppercase", color: "#b0a899", fontFamily: "'DM Sans', sans-serif", marginBottom: "12px" }}>All Timers</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {Object.entries(MODES).map(([key, val]) => {
                  const t = timers[key];
                  const pct = (t / val.duration) * 100;
                  const isThis = mode === key;
                  return (
                    <div key={key}
                      onClick={() => switchMode(key)}
                      style={{ background: isThis ? "#1a1a1a" : "#f0ece7", borderRadius: "12px", padding: "12px 16px", cursor: "pointer", transition: "all 0.2s" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                        <span style={{ fontSize: "12px", fontFamily: "'DM Sans',sans-serif", fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: isThis ? "#faf8f5" : "#5a534c" }}>{val.label}</span>
                        <span style={{ fontSize: "13px", fontFamily: "'DM Sans',sans-serif", color: isThis ? "#c8c2bb" : "#9a9086" }}>{formatTime(t)}</span>
                      </div>
                      <div style={{ height: "2px", background: isThis ? "#3a3a3a" : "#e0dbd4", borderRadius: "2px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: isThis ? "#faf8f5" : "#1a1a1a", borderRadius: "2px", transition: "width 1s linear" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Stats */}
            <div>
              <div style={{ fontSize: "11px", letterSpacing: "0.16em", textTransform: "uppercase", color: "#b0a899", fontFamily: "'DM Sans', sans-serif", marginBottom: "16px" }}>Today's Progress</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1px", background: "#e8e4df", borderRadius: "16px", overflow: "hidden" }}>
                {[{ val: sessions, lbl: "Sessions" }, { val: sessions * 25, lbl: "Minutes" }, { val: Math.floor(sessions / 4), lbl: "Cycles" }].map(({ val, lbl }) => (
                  <div key={lbl} style={{ background: "#faf8f5", padding: isWide ? "20px 16px" : "16px 12px", textAlign: "center" }}>
                    <div style={{ fontSize: isWide ? "34px" : "28px", color: "#1a1a1a", fontWeight: 400, letterSpacing: "-0.02em", lineHeight: 1 }}>{val}</div>
                    <div style={{ fontSize: "11px", letterSpacing: "0.1em", textTransform: "uppercase", color: "#b0a899", fontFamily: "'DM Sans', sans-serif", marginTop: "4px" }}>{lbl}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Log */}
            <div>
              <div style={{ fontSize: "11px", letterSpacing: "0.16em", textTransform: "uppercase", color: "#b0a899", fontFamily: "'DM Sans', sans-serif", marginBottom: "12px" }}>Recent Activity</div>
              <div style={{ background: "#f4f0eb", borderRadius: "16px", padding: "4px 0", minHeight: "60px" }}>
                {log.length === 0 ? (
                  <div style={{ textAlign: "center", fontSize: "12px", color: "#c5bfb8", fontFamily: "'DM Sans', sans-serif", padding: "18px 0", letterSpacing: "0.04em" }}>No sessions yet — start the timer!</div>
                ) : log.map((entry, i) => (
                  <div key={entry.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 16px", borderBottom: i < log.length - 1 ? "1px solid #ede9e4" : "none", animation: i === 0 ? "fadeIn 0.4s ease" : undefined }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#1a1a1a", flexShrink: 0 }} />
                      <span style={{ fontSize: "13px", color: "#5a534c", fontFamily: "'DM Sans', sans-serif" }}>{entry.label}</span>
                    </div>
                    <span style={{ fontSize: "11px", color: "#b0a899", fontFamily: "'DM Sans', sans-serif" }}>{entry.time}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Tip */}
            <div style={{ background: "#1a1a1a", borderRadius: "16px", padding: isWide ? "20px 24px" : "16px 20px", display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <div style={{ color: "#9a9086", marginTop: "2px", flexShrink: 0 }}><TipIcon /></div>
              <div style={{ fontSize: isWide ? "14px" : "13px", color: "#c8c2bb", fontFamily: "'DM Sans', sans-serif", lineHeight: 1.6, letterSpacing: "0.01em" }}>
                {tips[sessions % tips.length]}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
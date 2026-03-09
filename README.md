# 🍅 Pomodoro Study Timer

A clean, minimal React study timer built on the Pomodoro Technique. Helps students stay focused with independent per-mode countdowns, session tracking, and persistent state across page reloads.

---

## Features

- **Three independent timers** — Focus (25 min), Short Break (5 min), Long Break (15 min) each run their own countdown and don't reset when you switch modes
- **Persistent state** — timer progress, sessions, and activity log are saved to `sessionStorage` and restored on page reload; if the timer was running when you left, elapsed time is automatically subtracted
- **Session tracking** — counts completed focus sessions, total minutes studied, and full 4-session cycles
- **Activity log** — displays the last 7 completed focus sessions with timestamps
- **All Timers panel** — progress bars for all three modes visible at a glance; click any to switch
- **Responsive layout** — two-column side-by-side layout on wide screens (≥ 900px), single-column on mobile
- **Two reset modes** — reset only the current timer, or reset all three at once

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) v18+
- npm v9+

### Installation

```bash
# 1. Create a new Vite + React project
npm create vite@latest pomodoro-timer -- --template react
cd pomodoro-timer

# 2. Install dependencies
npm install

# 3. Replace src/App.jsx with the component from this project

# 4. Start the dev server
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## Project Structure

```
pomodoro-timer/
├── src/
│   ├── App.jsx        ← main component (timer logic + UI)
│   └── main.jsx       ← entry point
├── index.html
├── package.json
└── vite.config.js
```

---

## How It Works

### Timer Logic

Each mode stores its own remaining seconds in a `timers` object:

```js
const [timers, setTimers] = useState({
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
});
```

Switching modes does **not** reset other timers — only the active mode ticks down.

### Persistence

State is serialized to `sessionStorage` on every change. On load, `loadState()` reads it back and, if the timer was running, calculates elapsed time since `savedAt` and subtracts it:

```js
const elapsed = Math.floor((Date.now() - saved.savedAt) / 1000);
saved.timers[saved.mode] = Math.max(0, saved.timers[saved.mode] - elapsed);
```

### Reset Behavior

| Button | Effect |
|--------|--------|
| `↺` (reset icon) | Resets only the currently active mode to its full duration |
| `ALL` | Resets all three timers and stops the clock |

---

## Tech Stack

| Tool | Purpose |
|------|---------|
| React 18 | UI & state management |
| Vite | Build tool & dev server |
| sessionStorage | State persistence across reloads |
| Google Fonts | DM Serif Display + DM Sans typography |

No external UI libraries or CSS frameworks — all styles are inline with a consistent design token system.

---

## Customization

To change timer durations, edit the `MODES` object in `App.jsx`:

```js
const MODES = {
  focus: { label: "Focus", duration: 25 * 60 },  // seconds
  short: { label: "Short Break", duration: 5 * 60 },
  long:  { label: "Long Break", duration: 15 * 60 },
};
```

To make state persist across browser sessions (not just reloads), replace `sessionStorage` with `localStorage` in the `loadState` function and the `useEffect` that saves state.

---

## License

MIT — free to use, modify, and distribute.

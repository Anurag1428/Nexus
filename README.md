# Nexus

Chat interface built for the Darwix AI frontend assessment. 

**🔴 Live Demo:** [https://nexuschat-darwix.vercel.app](https://nexuschat-darwix.vercel.app)

## Setup
1. `npm install`
2. `npm run dev`

## Overview
Built with React and Vite. It's a responsive, dark-themed UI that simulates a chat environment. 

Core features:
- Multi-line chat input with auto-resize.
- Bot message simulation with typing indicator and occasional error state (with retry).
- Chat history persists in `localStorage`. You can manage multiple chat sessions.
- Export/Load history via JSON files.
- Completely responsive and accessible (keyboard nav, ARIA labels).

No external UI libraries were used (just pure CSS).

## Notes
- To test the error state, send a few messages (there's a 12% simulated failure rate).
- Auto-scroll works automatically but pauses if you manually scroll up to read history.

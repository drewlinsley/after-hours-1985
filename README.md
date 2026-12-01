# AFTER HOURS (1985) — Neo-Noir Arcade Beat-'Em-Up

**Play Live:** [https://after-hours-1985.vercel.app](https://after-hours-1985.vercel.app)

A browser-playable 16-bit/hi-bit beat-'em-up webapp fusing **Martin Scorsese & Michael Ballhaus's *After Hours* (1985)** with ***Akira* (1988) Neo-Tokyo nocturnal lighting**, **Konami arcade action (TMNT / The Simpsons / Double Dragon)**, **River City Ransom** shops/props/speech bubbles, and **2–4 player web online co-op**.

## Features
- **Authentic 1985 NYC × *Akira* Multi-Pass Lighting (`640×360` Hi-Bit):** Real-time dynamic shadow lightmaps, volumetric headlight/streetlamp/spotlight cones, wet-asphalt reflections, Akira red taillight light-ribbons, Twin Towers skyline, Moondance Diner (`80 Sixth Ave`), `28 Howard & Crosby St.`, Spring St. Subway (`$1.50` fare), Terminal Bar (`308 Spring St`), and Club Berlin.
- **Unfiltered 6-Stage Campaign + 3-Phase Playable Stage 7 Finale:** Lose your last `$20`, face Neil & Pepe, Julie, the Window Murder, Club Berlin Mohawk Night, Gail's Mister Softee lynch mob, and play through June's papier-mâché hideout, the George Segal van door-bash, and the 9:00 AM return to your word processor at `25 Madison Ave`.
- **Yuppie Ego Word-Processor & Risky-Choice Score Multiplier:** Talk dirtier and choose wilder dares to crank your score multiplier up to `5× (HENRY MILLER GOD)` while escalating SoHo chaos.
- **Studio-Grade Web Audio Synth & Foley:** Algorithmic stereo hall reverb, 1985 gated-reverb drums, Yamaha DX7/YM2612 FM slap bass, Fender Rhodes, chamber strings for public-domain Mozart *Symphony No. 45 K. 95*, Marshall-stack Club Berlin punk, and layered foley SFX.
- **2–4 Player Web Online Co-op:** Works out of the box on Vercel via serverless **WebRTC Peer-to-Peer (`peerjs`)** with shareable `?room=XXXX` invite links, plus integrated `/ws` WebSocket relay for local/LAN/Node hosting and local 2P keyboard/gamepad drop-in!

## Controls
- **Player 1:** `WASD` (or Arrow Keys in 1P), Attack/Pickup `J` or `Z`, Jump `K` or `X`, Panic Special `L` or `C`, Dash `Shift` (or double-tap Left/Right), Confirm `Enter`, Insert Coin `5`, Pause `Esc`/`P`.
- **Player 2 (Local Keyboard):** Drop-in `Numpad 0`, Move `Arrow Keys`, Attack `,` / `Numpad 1`, Jump `.` / `Numpad 2`, Special `/` / `Numpad 3`.
- **Gamepads:** Plug in 1–2 USB/Bluetooth controllers.

## Development & Self-Hosting
```bash
npm install
npm run dev        # Vite + integrated /ws multiplayer relay at http://localhost:5173
npm test           # Run Vitest unit, simulation, audio, WS & P2P test suites
npm run build      # Production build to dist/
npm start          # Standalone Node static + /ws server on PORT (default 3000)
```

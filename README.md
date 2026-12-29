# EntropyMirror

A client-side **browser fingerprinting auditor and privacy visualizer** built with React, TypeScript, and custom WebGL GLSL shaders.

EntropyMirror inspects how uniquely websites and ad networks can identify your device **without cookies**—purely from subtle hardware and browser signals—and renders your digital footprint across three atmospheric **Odyssey** WebGL biomes (`01 RIDGE`, `02 SHORE`, `03 DUSK`).

> **100% Client-Side.** Zero network requests. Zero telemetry. Nothing leaves your browser.

---

## Features

- **7 Live Entropy Vectors:** Inspects high-signal browser attributes including 2D Canvas pixel hash, WebGL graphics, AudioContext, installed fonts, CPU/RAM hardware hints, and locale—calculating total bits of entropy and a real-time uniqueness ratio (e.g., `1 in 500.9M`).
- **Interactive Vector Masking & Go Dark:** Toggle individual vectors off or hit **GO DARK** to watch your uniqueness score and entropy bits drop in real time.
- **Threat Replay Simulation:** Open the **SIMULATE** modal to run a local cross-site linkability probe illustrating how ad exchanges, antifraud SDKs, analytics beacons, and data brokers re-identify sessions even after clearing cookies or using Incognito mode.
- **Odyssey WebGL Shaders:** Pure procedural GLSL scenes with volumetric mist, god-rays, perspective scrolling, and crossfading:
  - `01 RIDGE` — Deep trench-blue night mist with warm brazier glow.
  - `02 SHORE` — Sunlit gold horizon with adaptive obsidian ink polarity.
  - `03 DUSK` — Slate-steel sea with a warm dusk horizon band.
- **Adaptive Contrast Polarity:** Automatic `[data-scene]` typography theming ensures crisp readability on bright horizons while preserving light-on-dark contrast inside inspection cards and overlay modals—without full-screen dark scrims.
- **Scene-Matched Exports:**
  - **POSTER:** Exports a 1200×630 shareable PNG card rendered with the active scene's palette, ink polarity, and deterministic horizon bars.
  - **JSON:** Downloads a structured snapshot of your current fingerprint report.

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `←` / `→` | Cycle between `01 RIDGE`, `02 SHORE`, and `03 DUSK` |
| `Esc` | Close the Threat Replay modal |

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Styling:** Tailwind CSS, CSS custom properties (`[data-scene]`, `[data-surface="dark"]`)
- **Graphics:** Custom GLSL WebGL shaders (`StormShader.tsx`), HTML5 Canvas export pipeline (`exportCard.ts`)
- **Icons:** Lucide React

---

## Local Development

```bash
git clone [https://github.com/nihalmotukuri/entropymirror.git](https://github.com/nihalmotukuri/entropymirror.git)
cd entropymirror
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

---

## Project Structure

```text
entropymirror/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── IdentitySigil.tsx
│   │   ├── StormShader.tsx      # Procedural multi-scene WebGL shaders
│   │   └── TrackerReplay.tsx    # Cross-site linkability simulation modal
│   ├── lib/
│   │   ├── exportCard.ts        # Scene-matched 1200x630 PNG poster generator
│   │   └── types.ts
│   ├── App.tsx
│   └── index.css                # Adaptive polarity rules per scene
└── index.html
```

---

## Privacy

All entropy calculations, hashing, threat simulations, and poster/JSON exports run strictly in memory on your local machine. No data is collected, logged, or transmitted over the network.

---

## License

MIT © [Nihal Motukuri](https://github.com/nihalmotukuri)

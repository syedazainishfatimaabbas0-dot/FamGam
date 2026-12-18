# 👑 Baba & Daughters (FAMGAM) — Private 3D Family Gaming App

A private, child-safe, 3D cartoon family gaming application built specifically for **Baba**, **Maheen**, and **Mahnoor** to play together remotely on Android phones alongside WhatsApp video calls.

---

## ✨ Key Features Implemented

### 1. Three Personalised Profiles
- **Baba (Host & Admin)**: PIN-protected (default `1234`), creates private rooms, shuffles quizzes/games for everyone, generates AI adventures, approves content, adds custom family questions.
- **Maheen (Super Detective & Strategist)**: Advanced GK, science, logic riddles, code locks, and detective mysteries.
- **Mahnoor (Picture Explorer & Star Artist)**: Big emoji/picture quizzes with **automatic Voice Read-Aloud** (Web Speech API), animal & object matching, memory cards, and minimal reading.

### 2. 3D Animated Family Playground Lobby (`Three.js`)
- Interactive 3D floating island with custom cartoon avatars for **Baba** (crown + glasses), **Maheen** (detective cap + star gem), and **Mahnoor** (cute bunny ears + bow).
- Six orbiting clickable 3D gaming zone islands, drag-to-rotate touch controls, tap-to-cheer avatar jumps, and smooth 60fps Android mobile performance.

### 3. Smart Shuffle Everywhere
- **One-Tap "🎲 Shuffle Random Game & Quiz!"** in the top bar.
- **Shuffle buttons inside every single game zone**.
- **Deterministic room-synced Fisher-Yates shuffle**: all 3 Android phones receive the exact same shuffled deck in multiplayer, A/B/C/D answer slots are shuffled every time, and an anti-repeat history avoids repeating questions!

### 4. All Six Playable Gaming Zones
| Zone | Included Playable Games |
| --- | --- |
| 🎯 **Quiz Arena** | Smart Adaptive Family Mix, Mahnoor Picture & Voice Quiz, Maheen GK & Guess the Character, 5-Second Lightning Rush, Baba Personality Test, Custom Family Questions |
| 🔍 **Mystery Island** | Collaborative Detective Rescues (*Missing Puppy*, *Vanished Birthday Cake*, *Secret Starlight Map* + AI Adventures) where Maheen solves logic clues & Mahnoor solves voice picture clues together; *Who Am I?* |
| 🧠 **Brain Gym** | Adaptive Memory Match (Animals / Treats / Space), Visual Odd One Out (with voice), Pattern & Shape Rush |
| 😂 **Funny Town** | *Guess the Sound* (real synthesized animal & funny audio!), *Wrong Answers Only*, *Don't Laugh*, *Charades*, *Opposite Game*, *Forbidden Word*, *Crazy News Reporter* |
| 🎨 **Creative Studio** | Live Socket.IO synced **Draw & Guess** canvas, **Crazy Story Maker** (with voice read-aloud), **Dream House Sticker Designer** |
| 🏆 **Family Arena** | Baba vs Maheen vs Mahnoor Weekly Tournament, Team Girls vs Baba, Bonus Missions, Badges & Match History |

### 5. Private 3-Player Remote Multiplayer (`Socket.IO`)
- Baba creates a private room with a unique invite code (e.g. `FAM-482A`).
- Maheen and Mahnoor join from anywhere on their Android phones.
- Synchronized game starts, live shuffles, independent answers, automatic score calculation, live Draw & Guess strokes, and **automatic session recovery** after temporary internet disconnects.

### 6. AI-Powered Adventure & Quiz Generator (with Parental Approval)
- Baba types natural language prompts (e.g. *"Create a 15-minute detective adventure for Maheen and Mahnoor..."*).
- Secure server-side integration for **Google Gemini API** (`GEMINI_API_KEY`) or **OpenAI API** (`OPENAI_API_KEY`) in `server/.env`.
- Includes a **built-in kid-safe procedural AI engine** so it works immediately even without an API key!
- Strict **Parental Approval Queue** — nothing reaches Maheen or Mahnoor until Baba reviews and approves it.

---

## 🚀 Quick Start (Local Development)

```powershell
# 1. Install all dependencies
npm run install:all

# 2. (Optional) Add GEMINI_API_KEY or OPENAI_API_KEY in server/.env
copy server\.env.example server\.env

# 3. Build frontend & start unified server (serves App + API + Multiplayer on port 4000)
npm run build
npm start
```

Open **http://localhost:4000** in your browser (or your PC's Wi-Fi IP on Android phones!).

For hot-reload development, run in two terminals:
```powershell
npm run dev:server   # Backend API + Socket.IO on http://localhost:4000
npm run dev:client   # Vite React 3D Frontend on http://localhost:5173
```

---

## 🗄️ Architecture & Ownership

- `server/index.js` — Express REST API & Socket.IO real-time multiplayer engine
- `server/db.js` — Persistent JSON database (`server/data/famgam-db.json`) for profiles, scores, badges, custom questions, AI queue, and history
- `server/aiGenerator.js` — Child-safe Gemini / OpenAI / built-in procedural adventure & quiz generator
- `client/src/components/Lobby3D.tsx` — Procedural 3D cartoon world & avatars (100% original code & geometry)
- `client/src/components/games/*` — Modular zone components (easily add new games without rebuilding the app!)
- `client/capacitor.config.ts` & `client/android/` — Native Android APK project
- `.github/workflows/android-apk.yml` — Automated cloud Android APK builder

See [ANDROID_BUILD_GUIDE.md](ANDROID_BUILD_GUIDE.md) for Android phone installation & APK steps.

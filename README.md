# Fox Run Adventure

A 2D cartoon endless runner game built with React, TypeScript, Tailwind CSS, and HTML5 Canvas, designed for mobile portrait play (9:16) and offline execution.

## Controls

- **Mobile / Touch**:
  - **Tap** anywhere on the game screen to **Jump**
  - **Swipe Down** to **Slide** under low-hanging tree trunks (swiping down mid-air performs a fast-fall into a slide)
- **Desktop / Keyboard**:
  - `Space`, `ArrowUp`, or `W` to **Jump**
  - `ArrowDown` or `S` to **Slide**
  - `P` or `Escape` to **Pause / Resume**

## Project Structure

- `src/types/game.ts` — Core types, constants, and `SpriteRendererAdapter` interface for future sprite-sheet integration
- `src/storage/gameStorage.ts` — `LocalStorage` persistence for Best Score, Total Coins, and Mute state
- `src/audio/AudioManager.ts` — Offline Web Audio API sound effects and forest background music synthesizer
- `src/engine/PlayerController.ts` — Fox physics, jump buffering, coyote time, fast-fall, and slide mechanics
- `src/engine/ObstacleManager.ts` — Fair procedural obstacle spawning (wooden crates, rocks, ground logs, and low-hanging tree trunks) with progressive speed scaling
- `src/engine/CoinManager.ts` — Coin arc/line patterns and spinning animations
- `src/engine/CollisionSystem.ts` — Hitbox overlap and coin pickup detection
- `src/engine/ParticleSystem.ts` — Coin sparkle bursts, landing/slide dust, hit effects, and floating score popups
- `src/graphics/SpriteAdapter.ts` — Parallax forest environment, cartoon fox animation, obstacles, and coin Canvas renderer
- `src/engine/GameEngine.ts` — 60 FPS `requestAnimationFrame` delta-time game loop
- `src/components/` — `GameCanvas`, `MainMenu`, `GameplayHUD`, `PauseMenu`, `GameOverScreen`, and `SoundButton`

## Running & Testing Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser (or use Chrome DevTools mobile device mode with a 9:16 portrait viewport).

To verify TypeScript types and build the production bundle:

```bash
npm run lint
npm run build
```

## Packaging as an Android APK with Capacitor

Requirements: Node 20+, JDK 21 (check the JDK your Capacitor version requires), Android SDK command-line tools.

```bash
npm install
npx cap add android        # once; creates android/
npm run cap:sync           # vite build + cap sync
npm run apk                # android/app/build/outputs/apk/debug/app-debug.apk
```

Already wired in `src/native/capacitorBridge.ts` (native only, no-op in the browser): portrait lock, hidden status bar, Android back button (pause / resume / menu / exit) and auto-pause when the app goes to the background.

Still to do by hand: app icon + splash (`npm i -D @capacitor/assets`, put `assets/icon.png` 1024x1024, run `npx capacitor-assets generate --android`), and a keystore + `./gradlew bundleRelease` for the Play Store.

## Phone-only workflow (no computer)

1. Push this project to a GitHub repo (public repos get free Actions minutes).
2. Settings > Pages > Source = GitHub Actions, then run "Web test build" and open the Pages link to play in the browser.
3. Run "Android debug APK" (Actions tab), wait for the green check, open the run and download the `fox-run-adventure-debug-apk` artifact (a ZIP containing `app-debug.apk`), extract it and install the APK.

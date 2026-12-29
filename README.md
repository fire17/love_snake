# Love Snake

[Play in a browser](https://love-snake.akeyo.io/) · [Mac build for Apple silicon](https://love-snake.akeyo.io/Love-Snake-macOS-arm64.zip)

Collect glowing food, grow a trail, and cut off other snakes. Up to eight people can share an arena. Your own tail is safe, the walls reflect you, and a head-on hit bursts both snakes. You return after 2.4 seconds.

## [Open Love Atlas](https://love-snake.akeyo.io/atlas.html)

Press **V** or **System** in the game to open another window. Follow a request, zoom through the proposed architecture, run its mock and inspect the running match. The viewer also accepts other Love Flow files. [Local edition with the RealTalk adapter](https://love-snake.akeyo.io/Love-Atlas.zip).

## [Original combined inspector](https://love-snake.akeyo.io/system.html)

The original combined inspector remains available from this heading. The arena and inspector use the same match. Pick a node to inspect its state and **Source**. Local players and room hosts can switch from **Flow** to **Rules** to explore movement, growth and contact resolution. Guests see their own turns, the host connection and received snapshots.

Hold Space to boost, filter **Events** to **You**, and select the boost. Drag the timeline to inspect another frame. **Hold** pins up to 12 seconds of local history. The arena keeps running. **Live** catches up, and **V** or **×** closes the view and releases the buffer.

The diagram groups functions by role. Pulses batch actual activity for readability. Rules show the order of the Love code and changes inferred from consecutive frames. Guest snapshots can miss events between packets. The meter shows local canvas draws and completed steps per second, plus mean step wall time including a native bridge round trip where applicable. Guests see received frames and snapshot payload instead. A host's queued bytes exclude transport overhead and do not confirm delivery. Browser timing precision limits very short measurements.

## Play with a friend

1. Choose a nickname and tap the face to pick a color. Choose **Create room**.
2. Open **Invite**. Scan the QR, send the link, or paste the code under **Join room**. Turn off **Fill spare seats with bots** for a private match among friends. Anyone with the code can join.
3. Keep the host game open in front. A host leaving ends the room. Guest players can come and go.

Steer with your pointer, WASD, arrow keys or a touch drag. Hold the mouse button, Space or the lightning button to boost. Release to recharge. The snake steers itself until your first input. Mobile browsers can install the game from their home-screen menu. After the first complete load, solo play works offline.

The Mac build requires macOS 13+ and an Apple silicon Mac. The downloadable build has a local ad hoc signature. It is not notarized, so macOS may block it. The browser version uses the same rules.

## How it works

- [Love rules](game/arena.blood) advance a fixed-size integer frame 30 times per simulated second. The host computes collisions for all heads before administering any deaths. Rules compile to WebAssembly for browsers and an arm64 dynamic library for Mac. The Love compiler uses Blood-compatible filenames.
- [Engine](docs/engine.js) implements the ABI, bot steering and bounded binary frames. [Canvas](docs/paint.js) draws an interpolated view. [Mac](mac/App.swift) uses AppKit, WebKit and native Love simulation for solo play and hosting. Guest devices display the host simulation.
- [Room controller](docs/app.js) uses PeerJS Cloud for introductions and WebRTC data channels for direct play. Guests submit controls. The host sends full snapshots up to 15 times per second. The host can influence results. This is a casual game.
- [Experimental relay](docs/relay.js) supports playtests on networks that cannot connect directly. Hosts keep a standby subscription, guests try it after a direct timeout. Relayed players share a single 5 Hz feed and send at most ten input messages per second each. Use a dedicated broker before a large rollout.
- Rooms and scores have no persistent server database. Nickname, best score and color are saved on your device. WebRTC peers and service operators can see connection metadata. The [public EMQX sandbox](https://www.emqx.com/en/mqtt/public-mqtt5-broker) carries temporary non-retained frames encrypted via Web Crypto AES-GCM using the short room code. Anyone with the code can read or send game traffic. Use throwaway nicknames and keep sensitive information out. The public services have no availability guarantee. Restrictive networks may block them.
- GitHub Pages serves this repository's `docs` folder at `http://love_snake.akeyo.io/`. The HTTPS [distribution](https://github.com/fire17/love-snake-web) is a mirror with a hyphen in its CNAME. The HTTP entry point forwards the room fragment.

## Build and test

Use a Love checkout with `lovec` and its SDK on PATH. To run the already compiled version, serve `docs` on localhost. For a new release, update the service worker cache name alongside changed files.

```sh
lovec check game
lovec test game
lovec build game --release --target wasm32-unknown --emit cdylib -o "$PWD/docs/snake.wasm"
node build-view.cjs\n(cd atlas && node make.cjs)
mac/build.sh
node tests/parity.cjs build/snake.dylib
python3 -m http.server 51983 --bind 127.0.0.1 --directory docs
```

Browser tests require Node, playwright-core and Chromium. Set CHROME to the local browser executable if needed. Run these from the repository root with the local server up. Multiplayer tests contact the public services.

```sh
node tests/system.cjs
node tests/browser.cjs
RELAY=1 node tests/browser.cjs
node tests/rooms.cjs
node tests/mac-room.cjs
node tests/offline.cjs
```

The optional [network check](.github/workflows/network.yml) joins a temporary test room from a GitHub-hosted Linux runner. A maintainer with the GitHub CLI can launch a test host and request the remote player using `node tests/internet.cjs --dispatch`. Use only a disposable test room because workflow inputs can be visible.

Third-party components are PeerJS 1.5.5, QR Code Generator 1.4.4 and Space Grotesk. Licenses are in [vendor](docs/vendor).

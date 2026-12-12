# Among Shadows · v0.2

[Play in your browser](https://othershindo957.github.io/among-shadows/)

Classic online social deduction for 4–15 humans. No accounts, downloads, bots or solo games. All players should refresh before joining v0.2 rooms. The old v0.1 network is separate.

## Boarding

Choose a name and outfit, host a ship, then share a six-letter code or use the public directory. Open Crew in the bay to practice jobs, change suits, moderate, or transfer the host role. Hosts can edit room rules here. Guests press Ready before the host starts a five-second launch countdown. Settings changes clear readiness. Late spectators require the host to enable Spectators and an open seat. A majority can vote to rematch.

## Flying

Move with WASD, arrows, gamepad or the touch stick. E interacts, Q eliminates, R reports, M opens the interactive map. Options include remapping, volume, graphics, a frame cap, numbered colors, reduced motion, control insets, an English or Spanish main menu, and a local pilot record with import and export. Pilot records are self-reported and stored in this browser.

Kestrel has 14 rooms, Firefly 18 and Drifter 22. The 25-job pool includes variations on shared puzzle mechanics. Gold marks crew jobs, which ghosts can finish. Enter Security and open Map → Security for schematic camera feeds, occupancy, vitals and door logs. Comms disables monitoring and task hints. Fix lights in Power. Oxygen needs both Oxygen and Bridge. Two different pilots must repair Reactor and Power within 3.5 seconds. Gravity, door seals and navigation disruptions expire automatically. Impostors can move between linked vents. Their elimination cooldown pauses inside.

## Networking

The browser host runs the simulation. PeerJS Cloud provides signaling, WebRTC carries remote data, and same-profile tabs can use BroadcastChannel. Two standbys periodically receive full recovery snapshots, including private state. A surviving standby attempts to acquire the original PeerJS room ID after host loss. Other clients try to reconnect for up to 60 seconds. A dropped pilot's seat is reserved for 60 seconds. Intentional departures can remove a player immediately. A migrated match can roll back to the most recent snapshot. Keep the host tab active.

This is a casual alpha. Standbys and the host can inspect roles. A room code is an invitation, not authentication. Chat is unmoderated, bans are session-level, and peers may learn each other's IP addresses. Public discovery uses eight listing slots. Signaling downtime, relay availability, stale IDs, simultaneous drops or background-tab throttling can prevent recovery. No dedicated server is included.

## Hosting and checks

Serve this folder over HTTPS from GitHub Pages or a static host with index.html as the default. Use python3 -m http.server for localhost. No build step. The static deck worker uses OffscreenCanvas where available, with a main-thread fallback. PeerJS and Lilita One notices are in LICENSES.txt.

Run node rules.cjs and node integration.cjs. The second test uses four virtual clients with mocked DOM, clock and transport. It does not certify real WebRTC or browser rendering.

# Among Shadows · v0.3

[Play in your browser](https://othershindo957.github.io/among-shadows/)

Classic online social deduction for 4–15 humans. No accounts, downloads, bots or solo games. All players should refresh before joining v0.3 rooms. Older versions use different room IDs.

## Roles and voice

Mixed rooms choose Classic or Invisible with equal probability for a single impostor. With multiple impostors, one gets Invisible. Hosts can also force either role for everyone on that team. Press F or tap Invisible to disappear from living crew and cameras for six seconds by default. Elimination, vents, reports, repairs and voice are blocked while cloaked. The default recharge is 30 seconds after reappearing. Meetings break the cloak.

Voice is optional and hosts can disable it. Choose Voice → Enable microphone, then hold V or the Talk button. Open mic, mute, individual listener controls and disconnect are available. The lobby and postgame are global. During play, voices fade with distance and walls, vents suppress voice and ghosts hear other ghosts. Meetings link living players across the map. Background tabs go silent. Use headphones. WebRTC audio is peer-to-peer and each additional participant increases network load. The game does not record audio. Other players could record what they hear.

## Boarding

Choose a name and outfit, host a ship, then share a six-letter code or use the public directory. Open Crew in the bay to practice jobs, change suits, moderate, or transfer the host role. Hosts can edit room rules here. Guests press Ready before the host starts a five-second launch countdown. Settings changes clear readiness. Late spectators require the host to enable Spectators and an open seat. A majority can vote to rematch.

## Flying

Move with WASD, arrows, gamepad (enable Controller in Options) or the touch stick. E interacts, Q eliminates, R reports, M opens the interactive map. Options include remapping, volume, graphics, a frame cap, numbered colors, reduced motion, control insets, Spanish translations for menus, actions and many tasks, and a local pilot record with import and export. Pilot records are self-reported and stored in this browser.

Kestrel has 14 rooms, Firefly 18 and Drifter 22. Practice offers all 25 jobs. Gold marks crew jobs, which ghosts can finish. Enter Security and open Map → Security for four live room views, occupancy, vitals and door logs. Comms disables monitoring and task hints. Fix lights in Power. Oxygen needs both Oxygen and Bridge. Two different pilots must repair Reactor and Power within 3.5 seconds. Gravity, door seals and navigation disruptions expire automatically. Impostors can move between linked vents. Their elimination cooldown pauses inside.

## Networking

The browser host runs the simulation. PeerJS Cloud provides signaling, WebRTC carries remote data, and same-profile tabs can use BroadcastChannel. Up to two standbys ranked by latency, disconnects and background status periodically receive full recovery snapshots, including private state. A surviving standby attempts to acquire the original PeerJS room ID after host loss. Other clients try to reconnect for up to 60 seconds. Missing incremental updates request a fresh snapshot. Reloading a guest tab attempts to reclaim its seat. A dropped pilot's seat is reserved for 60 seconds. Intentional departures can remove a player immediately. A migrated match can roll back to the most recent snapshot. Keep the host tab active.

This is a casual alpha. Standbys and the host can inspect roles. A room code is an invitation, not authentication. Chat is unmoderated, bans are session-level, and peers may learn each other's IP addresses. Public discovery uses eight listing slots. Signaling downtime, relay availability, stale IDs, simultaneous drops or background-tab throttling can prevent recovery. No dedicated server is included.

## Hosting and checks

Serve this folder over HTTPS from GitHub Pages or a static host with index.html as the default. Use python3 -m http.server for localhost. No build step. The static deck worker uses OffscreenCanvas where available, with a main-thread fallback. PeerJS and Lilita One notices are in LICENSES.txt.

Run node rules.cjs and node integration.cjs. The second test uses four virtual clients with mocked DOM, clock and transport. It does not certify real WebRTC or browser rendering.


The Flight check workflow runs real Chrome processes locally on a runner with temporary PeerJS signaling, and across two separate runners with public signaling. It uses synthetic audio, a touch-emulated viewport and a desktop viewport. Cloud runners may fail to reach each other through NAT. Test physical mobile devices separately. Browser microphone permission requires HTTPS or localhost.

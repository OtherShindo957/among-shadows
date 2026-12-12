# Among Shadows

[Play in a browser](https://othershindo957.github.io/among-shadows/)

Four to fifteen humans, one to three impostors. No accounts, downloads, bots or solo modes. Pick a name and outfit, host a private or public ship and share the six-letter code. Two impostors need at least five players and three need seven.

Move with WASD, arrows or the touch stick. Use E near a console, M for the map, R to report and Q to eliminate. Buttons work too. Crew complete the gold jobs, even after death, or eject every impostor. Impostors win at parity or when oxygen runs out. Repair oxygen in Oxygen and lights in Power. Each living pilot gets one emergency meeting at the Mess table. Chat is available in the lobby and during votes.

## Hosting and limits

Serve the root directory over HTTPS, including on a GitHub Pages project path or a Bunny Storage zone connected to a pull zone with index.html as the default document. No build step. For local development use python3 -m http.server then open localhost:8000.

This is a peer-hosted alpha for casual play. PeerJS Cloud handles signaling. Tabs in the same browser profile use BroadcastChannel for game data. Other devices use WebRTC. WebRTC connectivity depends on network policy and relay availability. Peers may learn each other's IP addresses. The host runs the match and can inspect game state. Keep the host foregrounded. Leaving ends the room. No account recovery, host migration or persistent reconnect. Public discovery has eight shared listing slots. A private code is an invitation, not authentication. Chat is unmoderated. Avoid sharing personal information.

Kestrel, Firefly and Drifter share nine rooms with different corridor connections. Original Canvas art, Web Audio cues and plain browser JavaScript. Bundled PeerJS 1.5.5 and Lilita One licenses are in LICENSES.txt.

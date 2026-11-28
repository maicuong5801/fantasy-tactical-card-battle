# Fantasy Tactical Card Battle — Prototype 0.2

Online multiplayer browser game built with Node.js, Express and Socket.IO. The server is authoritative: hands, room membership, card submission and combat resolution are held server-side and synchronized to each player.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
npm start
```

Open `http://localhost:3000`. For testing multiple players, open multiple browser profiles/devices connected to the same LAN and use `http://YOUR_COMPUTER_LAN_IP:3000` on the other devices. Allow inbound TCP port 3000 in the computer firewall.

## Deploy online (Render)

1. Create a GitHub repository and upload this project.
2. In Render, choose **New → Blueprint** and connect the repository containing `render.yaml`.
3. Deploy the web service. Render provides a public HTTPS URL.
4. Share that URL with players. They create a room and share the six-character room code.

Render's free web services sleep after 15 minutes without inbound HTTP/WebSocket traffic and can restart; because this prototype stores rooms in RAM, an idle spin-down or restart clears active rooms. Free hosting is suitable for testing, not uninterrupted competitive play. See [Render free-instance limits](https://render.com/docs/free).

The service uses one Node process and in-memory rooms. This is suitable for a prototype and small private matches. Rooms are lost when the server restarts or sleeps; for persistent rooms, multiple server instances, or production scale, add Redis/Socket.IO adapter and a database. Socket.IO handles real-time bidirectional communication and reconnect/fallback transports; see the [Socket.IO v4 documentation](https://socket.io/docs/v4/).

## Game flow

- Create a 1v1, 2v2 or 3v3 room; join with room code; all players ready; host starts.
- Each player receives a random race and random equipment. Character stats are calculated from base values and equipment/set bonuses.
- Each round, each living player receives six action cards and submits three in sequence. Cards are not visible to other players until submission.
- In team modes, each player may contribute one unselected card to a teammate's position; team limits are one support card in 2v2 and two in 3v3.
- When all living players submit, the server resolves positions 1–3 and broadcasts the result.
- Host advances to the next round. Eliminated players do not act again.
- After a match, the host can restart the same room; the roster and room code remain, and everyone readies up again.

## Current rules

- Base stats: 10 HP, 2 SPD, and at least 1 ATK. Helmets/armor add HP, boots add SPD, and weapons add ATK. Three pieces sharing a race grant +1 ATK; four grant +1 SPD. Three/four pieces matching the character's own race grant +2/+3 HP respectively.
- Race skills: Human heals 1 HP at or below half health; Elf's next ATK ignores DEF; Dwarf reflects the first ATK damage received after activation; Orc's next ATK deals +1; Demon reduces one selected opponent's ATK damage by 1 for the round; Dragon reduces one selected opponent's effective SPD by 1 for the current round. Round effects reset at the next round.
- Each character can resolve at most two ATK cards per round, including contributed support cards; later ATKs are discarded.
- Same-room replay: after a match ends, the host may return the existing room to the lobby. Players remain in the same room, ready status resets, and the host can start a fresh match without creating a new room.

## Prototype assumptions / rules still needing a final decision

These are explicitly surfaced rather than silently treated as final design decisions:

1. **Simultaneous elimination:** if both teams are eliminated at the same resolution moment, the game reports an unresolved result. Prototype 0.2 does not define a tie-break.
2. **Equipment identity:** each equipment piece carries its race and +1/+2 tier; set matching is counted by race as agreed. There is no additional A/B set identity because the current set-bonus rule is race-based.
3. **Extra support cards:** one player may contribute at most one unselected card; team limit is one in 2v2 and two in 3v3. Support card acts simultaneously with the recipient's main card. The combined bundle uses the recipient's SPD for initiative; the contributed card retains the contributor as its owner for racial-skill effects. If the recipient is eliminated before that position, the attached support action is not activated.
4. **Attack retargeting:** an ATK card can include an optional backup target. If the primary target is eliminated before the attack resolves, the backup is used; if no backup is available, the server chooses the first living opponent in room order. This is a practical pre-selection approximation of choosing a new target during resolution.
5. **Deck ratio:** 5 ATK : 3 DEF : 2 SKILL : 2 LOCK per 12 cards is the provisional ratio from the design discussion.
6. **Turn initiative:** within each position, higher SPD resolves first. In 1v1, when both players use ATK at that position and SPD differs, the slower ATK is cancelled; equal-SPD ATKs resolve simultaneously. At equal SPD across different action types, priority is LOCK > SKILL > ATK. Same-type equal-SPD actions resolve simultaneously. DEF is passive and checks the corresponding position. Demon damage reduction is applied before DEF halving. A player may use only one Skill Lock target per round. A team can surrender only after every currently living teammate has voted to surrender.
7. **Disconnected player:** disconnecting during a match counts as elimination in this prototype.

## Security and deployment notes

- No user accounts, passwords, payments, chat, or persistent database are included.
- Room state is in memory. Restarting the process clears active rooms.
- For public deployment, add rate limiting, input validation/abuse protection, durable storage, monitoring, and a Socket.IO adapter before operating at scale.
- `PORT` is read from the hosting environment. `CORS_ORIGIN` can be set to a comma-separated allowlist; it defaults to permissive CORS for simple deployment. Copy `.env.example` as a reference for local configuration.

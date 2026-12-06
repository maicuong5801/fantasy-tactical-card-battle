# TRY TO LIVE — KNIGHT ORIGINAL V1 (CORE LOCK)

Status: MASTER CHARACTER REFERENCE — designated by the project owner on 2026-12-06.
Scope: Try to Live only; do not apply to Try This Again, Try to Die, or Aetherbound.

## 1. Frozen original
- Immutable source commit: bf44aa94757e35205091860977690bb827623c43 (confirmed live on Render).
- Dedicated backup branch: try-to-live-knight-original-v1, created at that exact commit. Never develop on, overwrite, or force-push this branch.
- Development branch: try-to-live-test-001.
- Original source directory: try-to-live-test/.
- The source commit is authoritative for any implementation detail not explicitly described here.

| File | Git blob SHA | Contents |
| --- | --- | --- |
| index.html | d1714688f26e5f706c0d955b4ab10fb7e9273020 | Complete rendering, original base sprites and sword, all animations, controls, battle layout and effects |
| knight-sheet.js | dcfdc620813678c6c50fc569bd360606168cb70f | Exact approved Knight atlas WebP embedded as data URI |
| knight-equip.js | d8aeb964a52a3b1efc84044521676a19ecd9ecdd | Atlas cropping, equipment, separate character menu, pixel-art curtain and preview |

## 2. Mandatory character design reference
All future characters in Try to Live must be modeled on this Knight original. Preserve the visual language, pixel-art rendering, stylized body proportions, consistent scale, front 3/4 and rear 3/4 geometry, detached hand system, silhouette readability, weapon attachment conventions, layer ordering and animation compatibility. New identities, faces, outfits, armor and weapon appearances may vary as required by the owner; do not invent a new body construction or art direction without approval. Use the actual original atlas and running renderer as the reference, not a verbal description alone.

Atlas is 1659 x 948 pixels. Source crops are [x0,y0,x1,y1] (end exclusive):
- Front body: [130,73,580,824].
- Rear body: [635,73,1063,829].
- Hand A: [1177,648,1292,759].
- Hand B: [1337,648,1454,759].
Keep the approved pixels and transparency intact. Crop without resampling or cutting into artwork. The body is a combined standing sprite, not an independent skeletal rig. Do not represent the original as having independently animated legs or separately rigged armor parts.

## 3. Locked default sword poses (Knight)
Coordinates x/y are relative to character height with origin at the body center; sword angles are degrees in the existing canvas transform convention.
- Front 3/4: x=-0.112, y=0.111, angle=104, size=0.65.
- Rear 3/4: x=0.338, y=0.012, angle=138, size=0.65.
- Sword pivot UV: [0.802846, 0.178862].
- Hand A attachment UV: [0.758455, 0.226666].
- Hand B attachment UV: [0.847236, 0.131057].
- Default hand size multiplier: 0.65. Default preview zoom: 0.5.
- Preserve both hands' attachment to the weapon where required and return to the appropriate standard pose after attacks. For a new weapon or character, adapt its own attachment points while maintaining the same visual and motion principles. Never change the Knight reference to fit a new asset.

## 4. Animation lock
Preserve all implemented animation code and timing in the frozen index.html. This includes idle, run preview, normal sword attack, heavy attack, skill cast, hit reaction, KO, front/rear poses, mirrored facing, sword and hand transforms, weapon recovery and effects. The reference is the actual implemented animation, not a promise of additional frame-by-frame art.

- Idle: standing with slight breathing.
- Run: current sprite-based bob and lean preview (no independent leg gait in original).
- Normal attack: 0.20 s swing, 0.30 s end hold, 0.25 s recovery; front target -147 degrees, rear target -150 degrees.
- Heavy: crouch 0.12 s, rise 0.28 s, fall 0.20 s, settle 0.16 s, recovery 0.25 s; front overhead 24 degrees to -121 degrees, rear overhead 25 degrees to -140 degrees.
- Skill: left hand raises 0.24 s, charges light 0.50 s, presses chest 0.20 s, returns 0.30 s; color-selectable light and aura.
- Hit reaction: guard raise 0.13 s, contact at 0.13 s, recovery starts 0.36 s, duration 0.60 s; reaction delay 0.30 s after strike contact.
- KO: current 1.40 s sequence; preserve the actual sprite and effects.
- Equipment changes only in the separate character menu: pixel-art curtain closes, outfit swaps, holds closed 0.50 s, opens. Battlefield uses the equipped character.

## 5. Development procedure
1. Read this lock and inspect the frozen original source and atlas before creating any new character.
2. Create new character assets and configuration in development; keep original files and backup reference intact.
3. Compare front/rear proportions, grip points, hand layers, idle, attack, heavy, skill, hit reaction, KO and equipment transitions side by side with the Knight reference. Verify visually in browser at normal and mobile sizes.
4. Do not replace or alter the Knight baseline, animation timings, approved atlas, or gameplay without explicit owner instruction. If the new asset requires different local grip coordinates, record them as per-character or per-weapon overrides.
5. To restore, use the exact frozen commit or backup branch, not the latest development branch.

Verification note: backup is the deployed source snapshot. Deployment was verified; this does not imply every pose has been independently visually retested.

## Asset deployment rule (owner instruction)
All approved assets must be committed and deployed directly to the web. Never require the player/owner to manually import or upload game assets through the website. Verify the committed asset and deployment before reporting completion.

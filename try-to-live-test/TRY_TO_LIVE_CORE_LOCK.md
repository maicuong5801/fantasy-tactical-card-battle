# TRY TO LIVE — COMBAT CORE LOCK
Updated 2026-12-06. This document supersedes previous combat drafts for TRY TO LIVE, not TRY THIS AGAIN.

## Stats and profession
25 allocatable points across HP, ATK, S.ATK, DEF, S.DEF, SPD. Each point adds 1. Each stat allocation max 10 except SPD max 8. HP = 10 + allocated HP + equipment HP, capped at 50. Equipment is outside the 25-point budget. Profession is determined by allocated base stats only: ATK > S.ATK = Knight; S.ATK > ATK = Caneian Knight; equality at 8/8, 9/9 or 10/10 = Loss of Knight (exact name). No class picker or class evolution. Equal below 8 does not unlock hidden profession; fallback name/mechanic not decided.

## Battle
Turn based, one action per character turn; individual SPD descending across both teams. Battle ends when all characters on one side reach 0 HP. PvP 1v1 or 2v2; PvE solo or co-op with a maximum of 2 players per room; 3-player PvE is not supported. Individual Energy starts at 2, maximum 6, +1 at start of subsequent personal turns. Normal ATK free (working assumption); Heavy ATK costs 1E; Charge (Tụ) consumes turn and instantly adds 1E; Skill costs 1–6E. No Guard action: block animation only hit reaction, no mitigation. Skill menu has 4 slots: 1 profession-exclusive and 3 externally learned. Each skill has separate uses per battle: cost 1/2/3 -> 8, 4 -> 6, 5 -> 4, 6 -> 2.

## Damage
Inherited working formula: physical = ATK × coefficient/100 × 0.5 × 10/(10+effective DEF); special uses S.ATK and S.DEF. Nearest integer, minimum 1 if positive. Mixed attacks sum unrounded components then round once. Loss of Knight normal attacks 50% ATK + 50% S.ATK; Heavy splits its coefficient evenly. Normal coefficient 100%; Heavy coefficient NOT FINAL (test uses 150%). Equal SPD inherits clash rule for opposing attacks: higher adjusted coefficient deals difference, equal cancels; non-clash alternates side. Exact integration of simultaneous selection in team combat is not yet finalized.

## Exclusive skills
Knight 2E: charge sword for 2 personal turns; cannot act while charging; then 250% ATK. Petrification interrupts charge, cancels skill without E refund.
Caneian Knight 1E: reduce target S.DEF 30% before 120% S.ATK hit; debuff lasts for that turn and stacks additively.
Loss of Knight 2E: 100% ATK + 100% S.ATK, one combined final damage rounding.
All exclusive skills have 8 uses per battle.

## Status
ATK/S.ATK, DEF/S.DEF, SPD buffs/debuffs, heal, petrification. Reductions additive, capped at 80% for all stats. Petrification skips 1–2 personal turns, chance depends on skill. Buff cap, learned skill catalog, precise duration semantics, petrified energy recovery, equipment limits beyond HP and charge timeline edge cases are not final. Test-only assumptions: first action has 2E, later personal turns gain 1 even when skipped; activation and next personal turn count as two charging turns, release on following personal turn; Caneian debuff lasts until end of round to allow stacking across allies; equal lower stats are labeled Unresolved, no exclusive skill. No learned skill invented. Test PvP is local hot-seat, PvE is local dummy AI; no live multiplayer or inventory implementation.

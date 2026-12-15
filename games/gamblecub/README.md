# Gamblecub

A desktop, single-file browser RPG about Misha, a talking brown bear cub trying to escape the Golden Clover casino. All stakes are fictional in-game chips; no external services, assets, purchases, or dependencies.

## Play
Download and open `index.html` in a desktop browser. WASD / arrows move, Shift runs, E interacts, 1–4 or click selects dialogue options, C cries, Q inspects Misha, Esc pauses or closes dialogue, R restarts from an ending or pause menu.

Explore the slots, roulette, blackjack, high rollers, bar, cashier, manager's podium, service corridor and both exits. Claim disputes recur on the exploration clock. Dialogue pauses that clock; gambling increases pressure. Escape by obtaining a ledger release, negotiating a buyout, winning a freedom wager, obtaining the staff key, or making a distraction. At 100% pressure, Misha is claimed and the cage/van scene plays. Restart to try again.

Art is original programmatically authored raster geometry inspired by MS Paint: flat palette, integer-coordinate pencil-style lines and aliased fills. No image-generation tool, imported artwork, assets, or vector art files. Text uses the browser's Courier font and may be antialiased by the browser. This is not artwork literally drawn by a human in Microsoft Paint.

## Verification
Embedded JavaScript was executed in a mocked Canvas environment: 14 assertions covering spawn, collision, ledger/front escape, staff/alley escape, slots, roulette, drink detection, replacement drink, claim failure, restart, movement, and claim transfer. A separate 4-pixel-grid collision flood fill reached 16,548 walkable cells and all 22 interaction targets, including both exits. Browser visual review and sustained human playtesting are still pending.

References consulted: XGen's Stick RPG Complete (Flashpoint/Newgrounds), MDN CanvasRenderingContext2D.imageSmoothingEnabled and crisp pixel art rendering.

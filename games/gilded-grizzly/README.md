# Bear Cub’s Gilded Grizzly — Feed the Cub

A desktop cabinet for fictional play credits. Original sound effects; no voice or background music. No money, purchases, prizes, or cash-out.

The v2 interface adds 13 generated WebP UI pieces: the gold-and-ruby surround, paw columns, meter and balance bezels, header trim, cue panel, stake tiles, Spin button and payout art. A separate original 15-cue kit adds reel roll, per-column stops, win and bonus cues. The sound setting is local and separate from game progress.

V3 adds original Button reactions and six generated sprites, free visits, a paid result review, and a sourced design comparison. Release V3 preserves the engine and the browser save schema.

Serve the tracked `dist` directory as a static site. There are no runtime services or third-party requests. Game save, recent spins and unfinished Free Spins use browser-local storage.

## Run V23

From this game folder, start a local server: `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist`. Open http://127.0.0.1:4173/ in desktop Chrome. Use `npm test` to run the automated suite; no dependency installation is required.

This is the reviewed V23 staging snapshot, not a deployment. It includes the honeypunk cabinet, the exact receipt flap, and Button’s den. See [the verification report](Overnight%20Report.md) for the tested scenarios and review fixes.

## Files

- `dist/engine.js`: shape definitions, paid and bonus draw weights, prizes and meter model.
- `dist/play.js`: cabinet presentation, payments in Bear Bucks, practice boards, and save state.
- `dist/math-notes.html`: use the cabinet’s Math sheet button for exact weights and `math-notes.html` for model and simulation notes.
- `dist/assets/*.webp`: generated raster artwork: eight distinct bear-family heads, six board icons, Button’s six poses, decorative sparkle/drop, and lodge backdrop. The board trace is drawn on Canvas; no SVG is used.
- `tests/engine.test.js`: deterministic cases for every shape, settlement, funding, jackpot and Free Spins behavior.
- `tests/simulate.js`: reproducible seeded return model with the analytic rare-event terms. Run `npm run math -- 1500000`.
- `tests/pack-generated-art.py`: optional raster preparation tooling. Its arguments are the three original image sheets (symbols, Button, background) in that order. Generated WebP assets are already included; this command is not part of the Site build.

Run `npm test` to check the math engine and sound/skin assets. View **Try a demo** in the cabinet to inspect fixed practice outcomes that never modify the saved balance, metering, or honey.

## Cedar Cabinet update

Button observes spins, your visits and props, and tracks spoken lines separately from activity memories. Both are saved locally. Feeding adds an uncapped 0.25× per drop to future paid pattern payouts until a paid spin returns zero credits. The base outcome generator, raw symbol odds, and non-pattern payouts do not change. Cheats affect the main browser save by default; a separate optional practice copy is available.

The site uses generated raster hardware, habitat and six reel plates. It displays the symbol cutouts with proportional containment. Cabinet rails use fixed-aspect raster corner art instead of fitting a full painted frame to arbitrary boxes.

## Honeyworks Arcade

The 18 anonymized reel symbols keep the original 14 numeric identities for saved-game compatibility. Wild Paw only substitutes for paying tiles in non-full shapes. Triple Clover grants Button food, not credits. Two distinct Super tiles pay 3.5× and 3× before the shape factor. Reproducible base-model stats are in tests/math-output.json. The generator excludes Honey Run, cheats, and the subsequent credit value of food. Read Button_Dossier.md for source scope and the canonical preference hierarchy.

## Uncapped Honey Run

Honey, multiplier, balance, stake, and saved settlements use exact decimal arithmetic at large scales while reading ordinary older saves. Custom stakes keep the classic odds and accept any whole-credit value the player can cover. Full stored values are available from Exact totals. Minor returns and break-even preserve the run.

## Den and brass back panel

The den's separate, interactive props are saved separately from Button's words. Visiting bears enter at the cave mouth. Non-slot interactions do not change reel outcomes or balances. The cabinet has a concealed workbench with three actual installable parts and a direct, visible price when opened. Paid Pawprints charge an optional Wild-reveal spin at the current stake. Plain Spin retains the underlying outcome draws. The published base math excludes these optional features.

# Hold Ticket

Earn one after 25 ordinary Classic paid settlements. Forced test and Charged spins do not count. No credit cost to open or claim. The next ticket can bank at most 24/25 progress while a ticket is already held. Dismissing a preview retains its board and earning base stake. Confirm one visible tile, then the other 14 draw independently from Classic's base weights using an RNG separate from ordinary spins. Exactly one base shape pays; there is no extra board jackpot, jackpot meter, Free Spins, Paws, pressure, honey, parts or Honey Run interaction. Win or zero, the result gets a zero-spend receipt in the existing Spin log. A committed result is saved before payout; startup recovery settles it once. The side board does not replace the ordinary board or previous normal result.

## Tuning
`node tests/simulate-hold.js`: 100,000 paired synthetic trials using seed `0x184adc77`, flat 1-credit stake. Holding the first tile returned 0.138203 credits per ticket on average, or approximately **0.553 percentage points** of stake turnover per 25 cycles; holding the highest-value visible symbol returned 0.132398 credits per ticket (~0.530 points), with fewer paying boards. These examples are not optimum estimates, reproduce only constant stakes, and do not predict individual returns. Preserve V9 paid odds/other return mechanics.

## Checks
Run `npm test`. Includes eligibility, stash cap, preview/reload, exact 14 random draws, all held cells, atomic/idempotent recovery, wide currency, full-board base only, specials/blank zero, and preservation of the ordinary run. Browser click path: on a test account save at 24/25, settle one ordinary spin, select Hold Ticket, leave and reopen to verify identical preview, choose a cell, confirm and verify zero-stake Spin log receipt.

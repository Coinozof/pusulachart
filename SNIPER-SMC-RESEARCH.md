# Sniper SMC — independent crypto paper bot

Reference specification: https://github.com/manuelinfosec/profittown-sniper-smc . The published day/swing engines are empty and no license file is present; this is a clean independent implementation of strategy ideas, not that Python implementation, not a clone, and not a profit claim. The source simulator opens positions at requested price without confirming actual fill, the sweep comparator includes the tested candle, and the risk-manager file contains placeholder checks. The synthetic Step Index 100, pip distances, 10–20% risk, and daily compounding target are not imported.

- Standalone 15-minute day engine: close breaks preceding 20-candle extreme; last opposing OB; six independently computed checks (displacement, unmitigated OB, pre-OB sweep and reclaim, 61.8–78.6% OTE, same-direction clean FVG, BOS impulse), at least 5/6 and hard unmitigated/sweep/OTE/impulse. True subsequent limit touch at OB near wick edge; structural stop with 0.1 ATR buffer; 3R structural fixed target; conservative stop-first, no same-candle target after new fill. 4h swing engine additionally requires most recent closed H1 structural direction, 3/4/6R target, and only risks realized profit (also capped at 1% shared equity); pending/active swing pauses new day orders. Day positions may finish normally. Exposure 1x, max three positions, planned aggregate 3% stop risk, 5 new trades/day, 5% daily entry lock, costs and funding. No principal-risk swing and no real order.
- Historical simulation and explicit local open-tab 15-minute forward test; freeze current observed candidate before next complete base candle, no backfill, gap cancels unobserved pending, prior record check, stop/resume; export before tab close. No chart markers, phone alarms, account sync, or automatic start in this release.
- ICT and Hybrid: separately selectable `Perfect OB 5/6` gate on the existing ICT technical OB formation only. Does not replace current strategy or alter Alfa engine. Off by default. Source's proposed learning module not implemented because no verified evidence and no complete historical training split.

## Test: real Binance USD-M

20 pairs with complete 15m bars June–November 2026, tested July–November after warmup. 1000 USDT, 1x, fee .05% and slip .02% per side and actual available funding. Day only: 543 candidates, 15 closes, +1.75% net, 2.26% max DD. Day + swing: 575 candidates, 16 closes (one swing), +1.55%, 2.26% DD; 33.3% day win rate. Sparse actual eligible fills and no independent unseen validation; not an investment result. 20-pair 4h swing scan old/recent produced 136/78 candidates but no swing-only trades because initial profit buffer is zero, as intended. Integration filter tested separately. Existing live bot configurations preserved; only paper research candidate.

### Optional ICT/Hibrit gate screen (same 20 pairs)

| Period | Variant | ICT net % | ICT max DD % | ICT closed | Hybrid net % | Hybrid ICT closed |
|---|---|---:|---:|---:|---:|---:|
| 2023-24 | baseline | -7.60 | 25.61 | 191 | -15.46 | 9 |
| 2023-24 | sniper | -4.00 | 6.33 | 15 | -6.03 | 1 |
| 2023-24 | sniper_yanstd | -0.38 | 2.14 | 4 | -6.03 | 0 |
| 2025-26 | baseline | 36.04 | 10.83 | 96 | 16.13 | 2 |
| 2025-26 | sniper | 2.83 | 2.99 | 12 | 16.41 | 0 |
| 2025-26 | sniper_yanstd | 2.10 | 1.22 | 4 | 16.41 | 0 |

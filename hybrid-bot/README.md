# Alfa + ICT Hibrit Bot — independent paper prototype

This separate research module does not alter Alfa, ICT, user data, journals or live orders. The browser card initiates a historical USD-M test only on explicit click; it has no timer or background request. It reuses the existing ICT model and portfolio candidate generator by reference; the Alfa candidate engine is the corrected causal HTF research version (not a claim that the existing live Alfa has been repaired). Market Pulse uses the shared core engine for closed 4h trend / breadth / quote and taker flow / relative strength. Missing coverage is neutral and counted. Historical dominance, Fear & Greed, liquidation, stablecoin and OI series are not fabricated and are not weighted here.

## Execution and ranking

Both strategy engines produce independent candidates. An Alfa market entry uses the next available hour's open and its own partial TP1/BE/TP2. ICT uses preselected pending limit orders, expiry, stop, target and 48h exit. Orders reserve slots, exposure and stop risk before candle extrema can be observed. Same-symbol duplication is rejected, exact opposite ties are skipped. One 1x account, maximum three combined slots, ≤1% risk per entry, 3% aggregate planned stop risk, daily 5% entry lock, fees and slippage, funding. Gaps can exceed planned risk. Score is a bounded relative rank, not probability: native Alfa confidence, market context direction (when available), recent other engine direction, and shrunken past closed-trade R. Full historical data, no spot fallback. ICT candidate source retains the independent model's shadow position state; rejected common-wallet orders do not regenerate extra ICT signals. Thus this is an initial conservative prototype, not proof of final live behavior.

## Comparisons and limits

The UI compares Alfa-only, ICT-only, technical union, and hybrid with pulse on the same shared allocator. The current implementation supports corrected Alfa 2/4/6h and ICT 1/2/4/6h selected shared model or automatic 2/4/6h, optional SMC/HTF/MQ5/Knowledge filters copied read-only from separate ICT settings. Shorter timeframe Silver Bullet and independent fixed-notional / ICT partial exit are not supported by this hourly shared-account prototype. A continuously running forward Test Et session, chart overlay and alarm integration are deliberately not enabled until historical robustness and execution parity are validated. No production merge approval implied.

## Tests

`node --test hybrid-bot/test-*.cjs`; `node hybrid-bot/build-worker.cjs` deterministically builds the web worker. `panel.js` mounts only when loaded on the PusulaChart Radar page. No secret, API key, or account order endpoint.

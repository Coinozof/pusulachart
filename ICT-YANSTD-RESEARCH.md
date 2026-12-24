# Optional YANSTD-inspired ICT / Hybrid research options

Original reference: https://github.com/yanstd888/institutional-smc-scalper-mt5 (MIT; XAUUSD M3 strategy). This is independent code inspired by ideas, not a claim of equivalent behavior or returns. All options off by default. No Alfa engine changes, no real orders. Each option is separately selectable on ICT and Hybrid. Hybrid options apply only to its ICT candidates. Source preset Gold-specific points/lot limits stay out; independent historical test is not established by source README.

- Nested FVG: 2/4/6h primary zone tightened to contained, fresh 1h same-direction FVG from at most four recent signal bars, formed at/after sweep and on already closed candles. One-hour or smaller signal frame does not have lower input in this model; disabled/rejected there. This is an adapted containment hypothesis, not the exact M15→M5→M3 chain.
- ATR entry risk: structural stop unchanged; reject stop distance outside 0.35–2.5 prior signal ATR, or close-to-limit distance above 2.25 ATR.
- ADX: Wilder 14 on closed signal candles; below 20 (or insufficient warmup) adds 10-point relative priority penalty. For fixed ICT only diagnostics; shared ICT sorts same-hour candidates by penalty, Hybrid subtracts from ranking.
- Staged exit: once 1.2R seen, lock +0.3R beginning next base candle. TP1 at 1.5R closes 50%, TP2 at 1.6R closes 25%; residual follows original target/stop/expiry. Initial stop is checked first if ambiguous same candle; no stage on fill candle. Both long and short symmetric. Shared allocator accounts for realized amounts, commissions, funding on residual quantity. Does not alter existing exit behavior with option disabled.
- Spread: real USD-M bid/ask ≤0.25 signal ATR. Historical backtests reject this option rather than fabricate bid/ask. ICT Test Et samples the public batch bookTicker near future UTC base-candle boundaries only if enabled; requires a quotation observed by the signal timestamp and at most 60s old. Hybrid forward captures public batch quotes while freezing plans before next full hour, not historical replay. Missing, stale, invalid or wide quote blocks candidate. Not the exact source's rolling 200-tick spread statistical filter. No background query when disabled; does not place orders. Browser/network availability still matters.

## Historical screen (1x, shared $1k, 1% risk, real Binance USD-M candle history, fees/slippage/funding; 20 established pairs; previously seen periods)

| Option | ICT 2023–24 net % | ICT Nov 2025–Nov 2026 net % | Hybrid 2023–24 net % | Hybrid recent net % |
|---|---:|---:|---:|---:|
| Baseline | -7.60 | 36.04 | -15.46 | 16.13 |
| Nested | -9.65 | 16.22 | -9.02 | 16.92 |
| ATR | -6.48 | 34.03 | -8.45 | 16.13 |
| ADX | -7.60 | 36.14 | -15.46 | 16.13 |
| Staged | -4.90 | 21.46 | -13.56 | 15.51 |
| All four | 1.07 | 8.21 | -5.73 | 16.92 |

Combined ICT DD 25.61% →8.82% older and 10.83%→7.87% recent. Fewer orders and profits; not robust proven gains. Hybrid remains dominated by Alfa, 3/1 ICT closed trades in combined variant, low statistical evidence. Spread not tested retrospectively. Historical experiment uses old data periods; optional, no default activation. Test Et forward observations needed.

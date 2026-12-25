# ICT Senior (independent paper research)
## Release candidate
- Universe: 20 Binance USD-M USDT contracts, no spot fallback. December 2021 through November 2026: 60 complete months; 2-month lower-frame warmup.
- 1,240 official monthly archive items verified (1,226 original, 14 recovered from official checksum-verified daily archives). 5,796,864 unique raw candles including warmup: six 5m contracts + fourteen 15m contracts. Exact aggregation yields 15m across all 20.
- 15,835 development/configuration comparisons across finite documented stages (base, technical families, fundamental context, exits, lower-frame subsets, additional source families, combined pools and context ablations), plus shortlisted validation runs. Not exhaustive continuous parameter enumeration; repeated historical use makes all results retrospective, not independent unseen evidence.
- Selection by development and validation consistency/risk, then most recent 12 months as retrospective check, fee stress. Initial 1,000 USDT shared capital, fixed maximum 1% actual modeled stop risk, up to three concurrent reservations, 3% total risk and 1x exposure, 0.05% commission and 0.02% slippage per side + historical realized funding.
- Selected: 12h independently detected ICT-2022 FVG setup pools with IPDA/weekly/ADR, dual-HTF/CISD, MyICT daily/C2 variants. Competing setups share one allocator; no duplicate exposure per symbol. Piyasa Nabzı shared closed 4h model and actual directional trade volume affect priority. Fundamental factor combinations (funding, fear/greed, stable supply, US Treasury yield and FRED liquidity proxy, spot/perp basis) were researched but not mandatory because did not improve consistent performance. Live missing required context fails closed; no old macro values replaced with current snapshots.
- All 5m/15m/30m/1h/2h/4h/6h/12h/1D/1W are monitored only on their closed time boundaries; 5m watch limited to six historically verified pairs. Only 12h candidates eligible for paper execution by the frozen setting; lower models did not beat robust higher-timeframe selection. User activation required; no automatic source calls or orders on opening Radar. No real exchange order code.
## Historical results
| Model | Universe / execution | 5-year net | Recent 12 months | Max drawdown | Closed |
|---|---|---:|---:|---:|---:|
| Selected high (2h realization) | 20 | 18.12% | 1.57% | 6.78% | 144 |
| Selected same signals (15m actual realization) | 20 | 18.18% | 2.10% | 6.91% | 144 |
| Lower 30m/4h with stable context | 6, 5m realization | 20.57% | 0.53% | 19.94% | 353 |
| Lower + trailing / extended hold | 6, 5m | 21.66% | -1.49% | 14.50% | 351 |
| 12h extended hold | 20, 15m | 27.24% | -0.70% | 7.39% | 140 |
The selected variant returned +10.38% over five years with doubled transaction friction at 15m; monthly compound about 0.28%, far below the 2% goal. All 17 descriptive rolling 12-month windows of the 2h test were positive; this was not separately validated prospective evidence. Adding lower opportunities did not improve validation-ranked robustness. No future gain is guaranteed.
## Forward observation
Explicit paper Start only. Actual USD-M closed candles, public funding, Piyasa Nabzı, no API key or order endpoints. New setup becomes eligible after observation on a **future** execution candle. Reconnecting checks the freshly observed public quote; no guessed historical trades during disconnection. An observed-data correction stops the session and preserves previous record. Local-device paper session, export JSON. The 5m watch is independent read-only. Past test assumes bar-close availability and the next open; live observation delay may reduce performance. Never represent as proven production trading.

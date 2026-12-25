# Alfa Price Action v2 — technical correction, not profitability certification

## Diagnosed defects
- Original Alfa builds one final higher-timeframe trend and opening bias from the entire input and reuses it on older signal bars. It computes entries at candle close but records candle opening times; live polling passes unfinished chart/venue bars and replays the whole history. The old per-symbol equity is not a shared wallet. The stop/target replay uses coarse OHLC and ideal level prices without a live executable quote.
- Actual 25 December user's private audit (not included in public repository) showed valid prices but unfinished-candle entry, delayed stop and a small closed profit. Source audit of confirmed Alfa Trade Club lessons: structural supply/demand context, actual directional confirmation, retest of the base, internal/external structure, upper/entry timeframe separation, first opposite region. A context-only score is not a trigger. No claim that all channel videos were transcribed.

## Corrections
- V2 is an explicit paper mode inside the existing Alfa card. Existing active legacy session and historical records are left alone. New legacy live start is blocked with a clear V2 test instruction; existing stopped legacy backtests remain comparison-only. A separate V2 session is created on user action, saved locally, and can resume without reconstructing prior fills. No automatic data query on opening UI, no real order code, no private user data in this repository.
- Real closed 15-minute USD-M input, UTC-aligned 30m/2h/4h main frames and corresponding closed 2h/8h/1D HTF. Candidate decisions have causal bar-close and context timestamps; incomplete or missing data is rejected, no spot fallback. The minimum score is a decision priority, not win probability.
- Mandatory directional trigger (candle/reversal structure, range return or confirmed divergence plus price confirmation), symmetric scoring, no context-only opening and no mixed-direction tie. Optional first retest and one setup use, opposite-zone target, actual displacement/base after liquidity sweep or continuation, lower timeframe confirmation. Only the explicit selected model is used, not every rule simultaneously.
- Paper execution uses fresh exchange-timestamped bid/ask, actual observation timestamp, modeled fee/slippage, correct stop/target geometry and decision expiry. Entry is not retroactive. One shared equity, at most five simultaneous positions, bounded leverage and risk, UTC daily loss lock, settled funding with known mark, no missing quote fallback. Independent five-second open-position quote guard while this browser session is running; if exchange data disconnects, exit at first valid current quote if crossed. No locked-screen or always-on exchange-execution guarantee. Existing records are not imported or rewritten. JSON/Excel and journal retain actual signal, fill, fees and funding metadata.

## Five-year retrospective
Twenty Binance USD-M pairs, 2021-12-01 through 2026-12-01, two months warmup; previously checksum-verified 15m official archive. Window development 2021-12 to 2023-12, validation 2024-01 to 2025-11, most recent Dec 2025-Nov 2026. Shared 1,000 USDT, 1% stop risk, 5% total risk, 2x maximum exposure, max five positions, 0.05% fee and 0.02% slip per side, actual settled funding, 90% TP1 plus BE. Historical fills at next observed bar open and conservative intrabar order; live executable quotes can differ. The bounded **causal control** is not a reproduction of the original defective live bot.

| Entry variant | 5 years net | recent 12m | max DD | 2× friction | closed trades |
|---|---:|---:|---:|---:|---:|
| 30m causal control | -99.50% | -36.33% | 99.53% | negative | 4238 |
| 4h causal control | -0.55% | +5.61% | 46.63% | -22.80% | 1118 |
| 4h real directional trigger | +36.68% | -24.57% | 29.25% | -1.30% | 1004 |
| 4h fresh zone + later LTF confirmation | +3.36% | +4.27% | 49.86% | -27.96% | 988 |
| 4h sweep / base / opposite-zone cap, score 65 | -7.41% | +1.06% | 17.75% | -12.77% | 114 |

18 primary timeframe/rule configurations + 15 displacement/retest combinations + six score checks = 39 historical comparisons before the optional pulse/exit sensitivity, with different windows and doubled costs. All results are retrospective, not pristine holdout or proof of profitability. No configuration passed the required positive consistency and cost stress. A technical bug fix must not be marketed as a profitable strategy. Retain the 4h trigger as an experimental paper candidate only; conservative 4h reversal path remains an alternative. Do not claim higher decision score means greater probability.

## Context / exit sensitivity
Eight additional tests (47 total): causal Piyasa Nabzı alignment or veto, 50% TP1, and alignment plus 50% TP1 on two 4h models. 4h trigger+Pulse alignment: +37.57% five years, -24.94% recent, -14.00% stress. 4h later-LTF confirmation+Pulse alignment+50% TP1: +41.15% five years and +59.90% recent, but -2.65% development, -20.16% validation, -2.43% stress, DD 50.99%. No all-period positive variant. Context/exit alternatives remain research only, not live defaults.

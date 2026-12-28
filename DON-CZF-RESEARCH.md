# DÖN-CZF experimental paper bot

The original REV-CZF source, trade ledger, settings and indicator remain unchanged. DÖN-CZF uses an isolated account-scoped runtime, own cash/history, and current REV-CZF exit, TP and re-add rules. A new entry requires an existing REV entry on that candle AND at least five of nine directional measurement families in a cluster within 0.75 previous ATR over the current and preceding two closed candles. New opposing evidence supersedes earlier evidence; unavailable current method never votes. No options and no duplicate RBB vote. Exhaustion and CVD are distinct calculations within one vote. A signal is not proof of any market maker's activity.

| Method | input | test |
|---|---|---|
| Absorption | USD-M taker and quote volume, OHLC | opposite signed delta extreme, high volume, small price progress, reclaim |
| Refill | contiguous L2 diff + aggregate trades | replenishment after executed opposite pressure and positive net book flow |
| OI unwind | contracts, not USD notional | exceptional relative decline + price extreme/reclaim |
| Profile | prior UTC day's actual trades | VAL/VAH rejection |
| Spot/futures | exact synchronized closed spot and perpetual bars, taker volume | futures extreme without matching spot extreme and delta opposition |
| AVWAP | actual quote/base volume | reclaim of volume-weighted event anchor |
| Exhaustion/CVD | real aggressive execution volume | lower aggressive pressure or higher/lower cumulative delta at new extreme |
| Funding | timestamped actual USD-M rates | extreme crowding + reclaim |
| Footprint | actual aggregate trade price buckets, aggressor flags | at least two high-volume levels with opposite-side imbalance and reclaim |

Live recorder starts only for the selected paper bot (max three pairs, unmodified other bot feeds). Public order book snapshot + sequence diffs; gaps invalidate the recorder. Minute/price buckets are based on 0.02% of initial price to bound memory, with actual signed executed volume; footprint/profile cannot claim finer resolution than this grid. Incomplete or suspended data do not vote. Current app history can backtest candle/taker/spot/funding and available OI; historical full trade tape/L2 coverage is not assumed and is explicitly reported. The paper bot needs an open, connected device; independent Cloudflare spot pilot is a separate project. No authenticated order requests.

## Real Binance daily coverage check — BTCUSDT USD-M

2023-01-01 through last completed 2026-12-27 candle, 1,457 signals bars, 100 USDT, 1x, full cash, TP75, existing fees/slippage, funding with historical missing mark prices completed from actual archived mark-price candles (approximation disclosed). 2,187 contiguous daily spot + futures candles including warmup downloaded, 5,466 actual funding rows, 7,776 OI observations for December 2026. Historical full depth/price-level trade data absent; five vote families available across all dates, OI only 25 daily bars, three unavailable. No 5/9 cluster and no confirmed entries on this partial test. REV-only 506.25 USDT total equity, 63 closed, 33 profitable, 41.80% maximum drawdown; combined stays 100 USDT because no trade. This is NOT a verified profit result for DÖN-CZF. Do not market or promote as profitable; run forward paper observation with all nine feeds and compare the results. No thresholds were changed after seeing the no-trade outcome.

Sources: https://github.com/binance/binance-public-data ; https://arxiv.org/abs/1011.6402 ; https://arxiv.org/abs/1602.00731 ; https://www.bis.org/publications/working-paper-1087-crypto-carry

## Retirement
28 December 2026, 22:17 TSİ: Murat requested removing DÖN-CZF after comparative tests. The experimental bot is no longer mounted or started; old local session intent is disabled without clearing its value, and historical journals, saved settings and backtest records remain. The separate REV-CZF and Kraken pilot are not changed. Historic research code is retained for audit, not loaded in the application.

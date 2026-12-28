# PusulaChart Hummingbot-style MM (research only)

This is a clean-room pure market making PAPER research adapter inspired by [Hummingbot PMM](https://hummingbot.org/strategies/v1-strategies/pure-market-making/). It is not the Hummingbot runtime and neither sends orders nor requires account credentials. It is intentionally not connected to the Radar, any existing bot or the Cloudflare deployment.

## Inputs / assumptions

- Kraken spot XBTUSDT [public Trades API](https://docs.kraken.com/exchange/guides/general/historical-data): 91,835 consecutive trade IDs 12589984 through 12681818; timestamp and aggressor side/quantity; 2026-12-14 19:55:50 UTC — 2026-12-28 19:51:26 UTC. No historical order book or order queue. Tape SHA-256: `809a6d37d50de5d46a9a4d89119fdd2e787633b34d85f8d56fbaadab2084a7c8`.
- $1,000 USDT spot, initial allocation 50% BTC bought at first recorded price with assumed taker fee, then $50 nominal orders (5% equity); no leverage, no short, no funding. BTC inventory between 25% and 75% at quoting time (market movements can take it outside these levels). Fee starter tier from [Kraken Pro](https://www.kraken.com/pro/fees): 0.40% maker, 0.80% taker. Optional sensitivity is not an assumption that user qualifies.
- 50 configurations: symmetric half spread 0.45/0.6/0.8/1.2/2%, refresh 30/60/300/900/1800 seconds, inventory size skew on/off. Historical last trade used for quote reference (not a known contemporaneous bid/ask midpoint). Strict directional crossing beyond limit by one tick, one-second activation delay, up to 10% of public trade quantity, partial fills at quoted limit (not better price), cancel expired and gap-stale quotes. Never fill on touch. Real queue/latency unknown. No modeled rebates. 197 >300-second idle periods across the full tape; IDs contiguous, quote cancellation not fabricated.
- First week (50,419 ticks) trains; latter week (41,416) untouched by selection. Eligibility at least 10 distinct filled buys and sells and $500 turnover in train; select alpha versus passive less 2 × drawdown% (documented risk ranking). Also evaluate predeclared .6%/300s/skew. Gate requires net profit and passive outperformance in train and holdout and meaningful order count in both.
- Full equity marked BTC + cash, including initial & passive fees; final net includes hypothetical disposal taker fee, not a real sale. Drawdown uses mark-to-market equity. Distinct filled order counts differ from partial fills; realized FIFO sell P/L includes seed lot acquisition cost.

## Results

| Configuration | Train net | Holdout net | Full period net | Max drawdown | Distinct filled bid/ask |
| --- | ---: | ---: | ---: | ---: | ---: |
| Predeclared .6%/5m/skew | 956.95 | 1031.37 | 1000.35 | 5.28% | 42/50 |
| Train-selected 1.2%/30m/no skew | 974.18 | 1026.23 | 995.58 | 5.47% | 17/20 |
| Passive 50% BTC, 50% cash | 972.10 | 1032.64 | 1011.16 | — | — |

50/50 variants had negative net in training (best 977.78). Predeclared full period 251 partial fills (117 buy, 134 sell), $3,761.21 turnover, $19.01 incurred fees, $4.19 hypothetical disposal fee. 97 positive and 37 negative partial FIFO sells; not 134 full round trips. $480.59 cash plus BTC inventory at finish before hypothetical disposal. Strategy lagged passive by $10.81. Lower hypothetical maker/taker fees sensitivity predeclared: 0.30/0.60% 1006.19; 0.22/0.38% 1011.50; 0.10/0.22% 1017.76, latter only $0.64 better than corresponding passive benchmark; not a claim of eligibility or robust edge.

Eight actual Kraken public book samples taken 2026-12-28 ~19:55–19:57 UTC: natural bid/ask spread median 0.01627%, range 0.00865–0.02059%; most recent actual trade returned at 19:54:37 UTC, before the sampled window. No joint chronological live tape fills verified, so no live execution claimed. Forward harness accepts actual book and trades as separate files; insufficient/stale feeds must pause. Sampling is not a 24h test. The cost hurdle is much greater than the observed natural bid/ask spread.

**Decision: do not activate or integrate into live PusulaChart.** Current tests do not support a durable edge and history lacks a full book replay. Preserve existing REV-CZF/Kraken pilot and all records. No real orders or paid subscriptions.

## Reproduce

```
node --test mm.test.mjs
python fetch-repro.py --start 1797278149 --end 1798487520 --out kraken-trades.jsonl
node matrix.mjs kraken-trades.jsonl results.json
```

Public data may arrive at different timestamps or availability; check contiguous IDs/cutoff, stop on endpoint errors; original raw tape is not committed. The start immediately precedes the first archived trade. `forward.mjs` is a research replay tool for separately timestamped public depth and trade events, not an execution service.

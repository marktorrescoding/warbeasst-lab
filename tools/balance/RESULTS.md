# Balance results

120 careers of 20 outings per player, from a fresh save (`python3 tools/balance/run.py 120 20 80`). These are automated players, so compare rows with each other rather than reading them as what a person would score. Differences of a few points are noise (about ±9 for the first two rows).

1. **Gentler start:** rabbit, hare, goat, sheep and deer parents stronger; Tier I wild animals met one-on-one 12% weaker (`BW`, `LONE1`).
2. **Closer parents:** best four 4-10% weaker, weakest species 6-16% stronger (`BW`).
3. **Late money:** Tier II pay 1.6 to 1.5, Tier III 2.4 to 2, rivals 3 to 2.5 (`TIERS`, `prizeOf`).

| | Before | 1 | 2 | 3 |
|---|---|---|---|---|
| Normal: wins first fight | 51% | 65% | 58% | 70% |
| Normal: ever beats a boss | 44% | 77% | 71% | 72% |
| Normal: ends under $300 | 48% | 17% | 17% | 18% |
| Normal: median end money | $414 | $4,840 | $4,818 | $4,594 |
| Informed: ever beats a boss | 100% | 99% | 100% | 99% |
| Informed: outings cleared | 77% | 75% | 71% | 69% |
| Informed: median end money | $62,350 | $65,472 | $50,370 | $39,385 |

# news-image-20261126

![make.fun](https://make.fun/badge/news-image-20261126.svg)
![rank](https://make.fun/badge/news-image-20261126/xeraaGH/news-image-20261126/rank.svg)
![reward](https://make.fun/badge/news-image-20261126/xeraaGH/news-image-20261126/reward.svg)

Sums up the world's news of Thursday 26 November 2026 in one image — a newspaper
front page drawn by a deterministic program. Bounty:
[make.fun/c/news-image-20261126](https://make.fun/c/news-image-20261126)

## The image

`main.ts` (Node 22, standard library only) draws a 1024x1024 PNG — masthead dated
Thursday 26 November 2026, a hero panel on the Strait of Hormuz standoff, six
feature panels and twenty story tiles across eight regions — and writes it to
`/output/entry.png`. Every story was verified against live reporting of the day
(Reuters, AP, Euronews, The Guardian, Xinhua, Anadolu, BBC).

Headlines include: two tankers hit mines off Oman as Iran vows Hormuz stays shut;
Trump's new tariff salvo on 14 economies; Russian missiles on Kyiv and Kharkiv;
Israeli strikes in Gaza despite the truce; Thanksgiving storms postponing Macy's
100th parade; the EU's 1.6tn budget clash; Ebola passing 12,000 cases in Congo;
China's Shenzhou-24 launch; and a Cairo tanker fire that killed 31.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs write byte-identical PNGs (27–28 KB, well under the 1 MiB limit).

## License

MIT

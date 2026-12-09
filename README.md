# When voting became compulsory

Turnout at every Australian lower house general election, federal and state, from 1856, and the jump at the first
election under each compulsory voting law. South Australia went from 50.7% in 1941 to 88.5% in 1944, the federal House
from 59.5% in 1922 to 91.4% in 1925.

![Every federal seat at the 1925 election as a dot coloured by turnout, in Plotlay](visuals/hero_16x9.jpg)

[![Open in Plotlay](https://img.shields.io/badge/Open_in-Plotlay-1d4f91)](https://app.plotlay.io/?example=compulsory-voting&as=client) Showcase: [getplotlay.com/showcase/compulsory-voting](https://www.getplotlay.com/showcase/compulsory-voting/)

## The jump

| Place | Compulsory voting law | Last voluntary | First compulsory | Rise (points) | Compulsory enrolment |
|---|---:|---:|---:|---:|---:|
| South Australia | 1942 | 50.7% (1941) | 88.5% (1944) | +37.8 | 2009 |
| Federal | 1924 | 59.5% (1922) | 91.4% (1925) | +31.9 | 1911 |
| Victoria | 1926 | 59.4% (1924) | 90.8% (1927) | +31.4 | 1923 |
| Western Australia | 1936 | 70.1% (1936) | 91.6% (1939) | +21.5 | 1919 |
| Tasmania | 1928 | 81.9% (1928) | 95.0% (1931) | +13.1 | 1930 |
| Queensland | 1914 | 75.5% (1912) | 88.1% (1915) | +12.6 | 1914 |
| New South Wales | 1928 | 82.5% (1927) | 94.9% (1930) | +12.4 | 1921 |

Law years: Australian Electoral Commission, Voting in Australia, and the Elections ACT compulsory voting fact sheet.
The first compulsory election is the first general election after the law, from the election archive's dates.

![The rise, ranked](visuals/chart_2_16x9.jpg)

## How it was made

1. `scripts/build_turnout.py` sums votes cast and enrolment over the seats with a contest at each lower house general
   election, per jurisdiction, from the archive's seat results. Where an older return gives a seat's votes and turnout but
   no enrolment, the enrolment is votes cast over turnout. Queensland to 2009 and the NT to 2008 use the published
   election totals.
2. The charts were made in Plotlay's Analysis from `data/aligned.csv`, `data/calendar.csv` and the jump table.
3. The map places every federal seat from 1901 to 1946 with Plotlay's Historical seats, by name: at the seat of the same
   name in the nearest year Plotlay holds boundaries for (from 1981), or at the suburb or town it is named after.
   80 of 94 seats are placed; `data/map_counts.json` lists the 14 left off.

The scripts read Plotlay's election archive, one folder per jurisdiction (`fed`, `nsw`, `vic`, `qld`, `sa`, `wa`, `tas`,
`nt`, `act`), each with `elections.csv.gz`, `seats.csv.gz`, `candidates/` and `sources.csv.gz`. Download them from
`https://plotlay-data.cjmuldoon.workers.dev/data/v1/au/elections/<jurisdiction>/<file>` into `archive/` (fetch with curl). The `.mjs` scripts build the Plotlay example and run
against a Plotlay checkout (`node scripts/make_example.mjs <plotlay checkout> scripts/<slug>.json`).

## What's here

| File | What |
|---|---|
| [`data/turnout.csv`](data/turnout.csv) | Turnout at every lower house general election by jurisdiction: seats, seats counted, votes cast, enrolled |
| [`data/seats_turnout.csv`](data/seats_turnout.csv) | The same by seat, with how the enrolment was found |
| [`data/jump.csv`](data/jump.csv) | The last voluntary and first compulsory election per place |
| [`data/aligned.csv`](data/aligned.csv), [`data/calendar.csv`](data/calendar.csv) | The tables behind the line charts |
| [`data/sources.csv`](data/sources.csv) | Every source of the election archive, with its terms |
| [`turnout.ipynb`](turnout.ipynb) | Reads the tables back and works out every number on the showcase page |
| [`scripts/`](scripts) | The turnout build, and the Plotlay example builder with its map |
| [`visuals/`](visuals) | The map, the charts, the app on a computer and a phone, and the videos |

## Read it carefully

- Votes cast (formal and informal) over enrolment, summed over the seats with a contest. Seats returned unopposed are left out.
- Lower houses only. The NT and ACT are left out of the before and after: their assemblies date from 1974 and 1989.
- On the map a seat of the 1920s sits at a later seat or town of its name: roughly where it was, not its shape.

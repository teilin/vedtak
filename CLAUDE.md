# Vedtak (vedtak.devgeek.io)

Site name: **Vedtak**, hosted as a static site at vedtak.devgeek.io (public/CNAME). All site text is Norwegian bokmål.

A fun, sarcastic scrollytelling web page about growth in the Norwegian public sector: headcount and rules.
Tone: deadpan official. Let real data be absurd. Mock systems, never named employees.

## Concept
Tiny civil servants hold up a growing stack of regulations. A potato stamped "TEMPORARY SINCE 1996"
sits on top. Scrolling moves through the years. Clicking a rule opens the real text, a source link and
the "boring explanation" (the sensible reason behind it, where there is one).

Status (2026-12-23): first static version built. Run `make help` for targets.

## Stack and layout
- Vite + React + TypeScript, no chart library (hand-made SVG). Static build in dist/.
- `make dev` (localhost:5173), `make build`, `make preview`, `make data` (refetch everything).
- scripts/fetch-ssb.mjs: SSB PxWebApi v2 (no key) -> public/data/{sectors,population,state-occupations,
  state-agencies,municipal-functions}.json
- scripts/lovdata.mjs: reads data-raw/*.tar.bz2 (make data-download, gitignored) -> public/data/lovdata.json and
  public/data/halloffame.json. It fails if a hall-of-fame rule is no longer in force or a quote is not found word
  for word. Hall-of-fame text (nicknames, quotes, jokes, boring explanations) is edited in data/halloffame.json.
- Site sections: hero letter, Regeltårnet (scrolly), Æresgalleriet, De som holder tårnet (sectors vs population),
  Hvem jobber i staten (occupations), Lederne (manager counts, pay vs CPI, SLS table), Helseforetakene (direktør titles, staffing, admin, pay), Finn din etat (municipal admin + agency search), Kilder.
- SEO: `npm run build` pre-renders the whole page into dist/index.html (src/entry-server.tsx +
  scripts/prerender.mjs), adds JSON-LD (WebSite + Article with isBasedOn sources), fills the meta description
  from the data (keep it under ~160 chars) and writes dist/sitemap.xml. The client loads the JSON first, then
  replaces the pre-rendered page (no hydration, so build-time and view-time dates may differ safely).
- `make og-image` regenerates public/og-image.png and apple-touch-icon.png with local Chromium; rerun when the
  rule counts change.
- Jokes go in `<Comment>` ("Vår kommentar"), caveats in `<Honest>`, every number gets `<Src>`.
- Chart colours validated with the dataviz validator: light #1f6fd1/#c8102e on #f7f4ec, dark #4d94ec/#ef5a5b on #17181b.

## SSB tables used by the site
- 13472: employed by sector, Q4, by place of work, 2015-2025 (Statsforvaltningen 292946 -> 338769).
  It includes the health trusts. Its 2015 state figure differs from the 294132 below (different table/basis).
- 05803: population 1 January. Q4 employment is compared with population 1 January the following year.
- 13050: state employees by 4-digit occupation, 2016-2025. "Staten" here excludes the health trusts (181197 in 2025).
  Military ranks (codes 0xxx) jump between years and are left out of the chart.
- 12623: state employees by agency (12625 in the old notes below is by immigrant background, not needed).
- 11917: municipal employees by function, whole country (code EAK).
- 11418: monthly pay (FTE, incl. bonus and irregular supplements) by occupation and sector, 2015-2025.
  Occupation 1112 "Toppledere i offentlig administrasjon": state 106310 -> 150840 kr (+41.9%) vs all state +45.5%.
- 14711: CPI annual average (2025=100), 72.6 (2015) -> 100 (2025).

## Helseforetakene section
- SSB 13953 (public/data/health-staff.json, fetched by fetch-ssb.mjs): FTEs in specialist health care by
  occupation, H00 (whole country) + regions, 2015-2025. Leaders (20a+20b) +16.6% vs all FTEs +16.9%; IKT +154%.
- public/data/health-leaders.json is hand-curated from primary documents:
  - Stortinget question 121 (2025-26): employees with «direktør» in the job title per RHF/HF and per HOD agency.
    Totals 641 people / 1.15 bn kr, matching the media's "641 direktører"; 295 of them are in HOD and its agencies.
    Helse Nord reported decimals and wage totals that are not comparable; it is left out of the hospital comparison.
  - Question 124: total 2024 pay for communications directors (27 positions).
  - Question 911 (Dokument 15:7): administrative staff growth 2021-2025 per region (each region counts differently).
  - Helse Nord styresak 126-2025: CEO fixed pay 2024/2025 for all four RHFs; Helse Nord's 2025 figure not public.
  - Helse Sør-Øst styresak 106-2025: top 10% of chief physicians earned >= 1 890 922 kr (benchmark for leader pay).
- No names on the site: positions only (rule: mock systems, never named employees).

## Statens lederlønnssystem (SLS), public/data/sls.json
Hand-curated from regjeringen.no yearly pages (one URL per year in the file), 2015-2025: ~230 top leaders,
average 1239604 -> 1754201 kr. The government's own pages disagree on 2022 average (1532257 vs 1534083) and
2024 positions (229 vs 230); both are footnoted on the page. No open data exists by job code (1059 underdirektør,
1060 avdelingsdirektør etc.); a request to DFD/DFØ would be needed for that.

## Headcount, main job in sector, Q4 (SSB, original notes)
| Sector | 2015 | 2020 | Growth |
|---|---|---|---|
| State | 294132 | 312374 | +6.2% |
| Municipal | 474913 | 500519 | +5.4% |
| County | 44976 | 46977 | +4.4% |

- 2015: https://www.ssb.no/300979/sysselsatte-15-74-ar-etter-sektor-og-naering
- 2020: https://www.ssb.no/arbeid-og-lonn/statistikker/regsys/aar
- SSB figures before 2015 are not comparable (new data source).
- KS, different definition, do not join to the SSB series: municipal + county employees
  459600 (2015), 502600 (2024), 500400 (2025); FTEs 361900 (2015), 423900 (2024), 422300 (2025).
  https://www.ks.no/fagomrader/statistikk-og-analyse/sysselsettingsstatistikk/sysselsettingsstatistikk-for-kommunal-forvaltning/

## Rules (Lovdata annual reports, approximate)
| | 2001 | 2022 |
|---|---|---|
| Laws | ~715 | just under 800 |
| Regulations | ~11500 | ~15000 |

- 2001: https://lovdata.no/static/file/845/aa-2001.pdf
- 2022: https://lovdata.no/static/file/3364/lovdata_arsmelding_2022.pdf
- Intermediate points: 2009 ~780 / ~11000; 2011 ~700 / ~11500; 2015 ~700 / ~11350.
  Counts are rounded and definitions may differ between years.

## Data to fetch
- SSB table 13885, occupations in the state 2016-2025 (separates administrators from police etc.):
  https://www.ssb.no/statbank/table/13885
- SSB table 12625, state employment by agency: https://www.ssb.no/en/statbank1/table/12625/
- Lovdata open data, no key, NLOD 2.0: https://api.lovdata.no/publicData
  Files: gjeldende-lover.tar.bz2, gjeldende-sentrale-forskrifter.tar.bz2
- The archive of central regulations holds sf/ (3609 regulations on 2026-12-23) plus del/ (delegations),
  ins/ (instructions) and stv/; these are counted separately. File names are zero-padded: sf-19960514-0498.xml.
- Unofficial mirror as Markdown, with laws.json index: https://github.com/sondreskarsten/norwegian-laws
  The 2026-12-23 copy listed 782 laws and 5325 regulations. Local regulations are not included.

## Hall of fame (rule texts read in the mirror, 2026-12-23, except no. 8)
All 8 in data/halloffame.json were verified against Lovdata's own open data on 2026-12-23 by scripts/lovdata.mjs.
The Houston rule (old no. 8) is not among the central regulations (maybe local); it was replaced by
forskrift/1956-09-14-3 (seamen's priest weddings; still requires membership of "statskirken").
1. "Temporary" import ban on Dutch potatoes, 1996 (ring rot): forskrift/1996-05-14-498
2. Carrot, cucumber, pumpkin and sweet potato count as fruit for jam: forskrift/2003-07-03-939
3. Svalbard animal import ban; exempts cows, pigs, horses and hens needed for farming
   in Barentsburg and Pyramiden: forskrift/1988-08-31-744
4. Sunday opening by floor area: groceries 100 m2, petrol stations 150 m2: lov/1995-02-24-12 section 5
5. Pennant ban for merchant ships, 1741: lov/1741-02-17
6. Albanian molluscs, sea urchins, sea squirts and marine snails, "in any form": forskrift/1999-03-26-376
7. Gamalost fra Vik: mould stroked in by hand around day 3 and day 5: forskrift/2006-11-14-1235
8. Wedding powers for the seamen's priest in Houston, Texas: only the title was seen; read the text.

Links: https://lovdata.no/dokument/NL/<refid> for laws, https://lovdata.no/dokument/SF/<refid> for regulations.

## Honesty rules
- Never chart today's rules by year adopted as growth. Repealed rules vanish from older years, so it
  fakes an explosion. See https://www.faktisk.no/faktasjekk/misvisende-om-regeleksplosjon/125998
- The number of laws has been roughly stable; regulations are what grew. Say so on the page.
- Headcount totals include teachers, nurses and police. Do not label them bureaucrats.
- Show growth next to population growth.
- Label placeholder numbers clearly. Link every joke to its source.

## Open items
- Intermediate tower years (2009, 2011, 2015) have no linked Lovdata annual report yet; the page shows
  "lenke mangler". Find the report URLs and add them in scripts/lovdata.mjs (history.points).
- Update public/data/health-leaders.json when new lederlønnsrapporter / Storting answers come (spring each year).
- Update public/data/sls.json by hand each year when DFD publishes the new SLS page (usually Nov-Dec).
- Deploy target for vedtak.devgeek.io not chosen yet (CNAME suggests GitHub Pages).

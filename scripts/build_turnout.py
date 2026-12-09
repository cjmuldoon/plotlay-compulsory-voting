"""Turnout at every lower-house general election, per jurisdiction, from Plotlay's election archive
(plotlay-data.cjmuldoon.workers.dev/data/v1/au/elections). Votes cast over enrolment, summed over contested seats.
Where a seat has votes cast and a turnout but no enrolment (NSW, Victoria and WA before the commissions' own data),
its enrolment is votes cast / turnout. Queensland to 2009 and the NT to 2008 use the election totals in the archive
(UWA's Australian Elections Database). Writes turnout.csv and seats_turnout.csv."""
import sys, pandas as pd, numpy as np
A = sys.argv[1] if len(sys.argv) > 1 else 'archive'
J = ['fed', 'qld', 'vic', 'nsw', 'tas', 'wa', 'sa', 'nt', 'act']
NAME = {'fed': 'Federal', 'qld': 'Queensland', 'vic': 'Victoria', 'nsw': 'New South Wales', 'tas': 'Tasmania', 'wa': 'Western Australia', 'sa': 'South Australia', 'nt': 'Northern Territory', 'act': 'ACT'}
rows, seatrows = [], []
for j in J:
    el = pd.read_csv(f'{A}/{j}/elections.csv.gz', dtype=str)
    el = el[(el.kind == 'general') & (el.house == 'lower')][['election_id', 'date']].drop_duplicates('election_id')
    s = pd.read_csv(f'{A}/{j}/seats.csv.gz', dtype=str, low_memory=False)
    s = s[s.house == 'lower'].merge(el, on='election_id')
    for c in ['enrolment', 'ballots', 'formal', 'informal', 'turnout_pct']: s[c] = pd.to_numeric(s[c], errors='coerce')
    s['cast'] = s.ballots.where(s.ballots > 0, (s.formal + s.informal.fillna(0)).where(lambda v: v > 0))
    s['enr'] = s.enrolment.where(s.enrolment > 0)
    der = s.enr.isna() & s.cast.notna() & s.turnout_pct.between(5, 100, inclusive='right')
    s.loc[der, 'enr'] = s.cast / (s.turnout_pct / 100)
    s['how'] = np.where(der, 'votes cast / turnout', np.where(s.enrolment > 0, 'enrolment', ''))
    s['t'] = s.cast / s.enr * 100
    bad = (s.t > 100.5) | (s.turnout_pct.notna() & s.enrolment.gt(0) & ((s.t - s.turnout_pct).abs() > 2))
    s = s[s.cast.notna() & s.enr.notna() & ~bad].copy()
    s['jur'] = j; s['year'] = s.date.str[:4].astype(int)
    seatrows.append(s[['jur', 'election_id', 'year', 'seat', 'seat_code', 'boundary_set', 'enr', 'cast', 't', 'how']])
    tot = None
    try: tot = pd.read_csv(f'{A}/{j}/election_totals.csv.gz', dtype=str)
    except FileNotFoundError: pass
    if tot is not None: tot = tot[tot.house == 'lower'].set_index('election_id')
    nseat = pd.read_csv(f'{A}/{j}/seats.csv.gz', dtype=str, low_memory=False).merge(el, on='election_id').query("house=='lower'").groupby('election_id').size()
    for eid, g in s.groupby('election_id'):
        r = dict(jur=j, jurisdiction=NAME[j], election_id=eid, year=int(g.year.iloc[0]), date=el.set_index('election_id').date[eid],
                 seats=int(nseat.get(eid, 0)), seats_counted=len(g), votes_cast=int(round(g.cast.sum())), enrolled=int(round(g.enr.sum())),
                 turnout_pct=round(g.cast.sum() / g.enr.sum() * 100, 1), source='seat returns')
        if tot is not None and eid in tot.index and pd.notna(pd.to_numeric(tot.turnout_pct.get(eid), errors='coerce')):
            r['turnout_pct'] = round(float(tot.turnout_pct[eid]), 1); r['source'] = 'election totals (UWA Australian Elections Database)'
        rows.append(r)
    # elections before the seat returns carry votes, from the totals alone
    if tot is not None:
        have = {r['election_id'] for r in rows if r['jur'] == j}
        for eid, t in tot.iterrows():
            if eid in have or eid not in set(el.election_id): continue
            tp = pd.to_numeric(t.turnout_pct, errors='coerce')
            if pd.isna(tp): continue
            rows.append(dict(jur=j, jurisdiction=NAME[j], election_id=eid, year=int(eid.split('-')[1]), date=el.set_index('election_id').date[eid], seats=int(nseat.get(eid, 0)),
                             seats_counted=int(pd.to_numeric(t.contested, errors='coerce') or 0), votes_cast=None, enrolled=None, turnout_pct=round(float(tp), 1),
                             source='election totals (UWA Australian Elections Database)'))
T = pd.DataFrame(rows).sort_values(['jur', 'year'])
T.to_csv('turnout.csv', index=False)
pd.concat(seatrows).round({'enr': 0, 't': 2}).to_csv('seats_turnout.csv', index=False)
for j in J:
    x = T[T.jur == j]; print(j, ' '.join(f"{y}:{t}" for y, t in zip(x.year, x.turnout_pct)))

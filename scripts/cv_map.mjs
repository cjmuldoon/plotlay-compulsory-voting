// The compulsory voting example's map: every federal House of Representatives seat from 1901 to 1946 coloured by its
// turnout, stepped through the general elections on the Map key's time slider. Where Plotlay holds the boundaries in
// force at that election (New South Wales, 1901 to 1946, drawn by Plotlay from the Acts and proclamations) the seat is
// its own shape for that election, one shape per set of lines, keyed "<seat> (NSW) <first year of the set>". Every other
// seat is a dot placed by core/seatshape.js: at the inside point of the seat of the same name in the nearest year held
// (nearest year), else at the suburb or town it is named after (town point); seats with neither are left off and
// counted. Each shape keeps how it was placed. Used by make_example.mjs (extend).
import fs from 'node:fs';
import path from 'node:path';
import { makeIo } from './seatio.mjs';
const BUILD = '.';
export async function extend(p, { PL, imp, blobs, files, J }) {
    const B = await imp('src/core/boundaries.js'), S = await imp('src/core/seatshape.js'), D = await imp('src/core/datalayers.js'), DJ = await imp('src/core/datajoin.js'), ST = await imp('src/core/datastyle.js'), F = await imp('src/core/agentframe.js');
    const io = makeIo(PL), manifest = JSON.parse(await io.text(B.BOUNDARY_BASE + 'manifest.json'));
    const names = await S.loadSeatNames({ manifest, io }); names.places = await S.loadPlaces({ manifest, io });
    const rows = fs.readFileSync(path.join(BUILD, 'seats_turnout.csv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split(','))
        .filter((r) => r[0] === 'fed' && +r[2] >= 1901 && +r[2] <= 1946 && r[8] !== '' && +r[8] > 0 && +r[8] <= 100);
    const gen = (y) => S.GENERAL.fed.find((d) => d.startsWith(String(y)));
    // every seat at every election, so a seat whose boundaries are held for that election is drawn in them
    const all = await S.seatShapes(rows.map((r) => ({ jurisdiction: 'fed', seat: r[3], date: gen(r[2]) })), { manifest, io, names, geometry: true });
    const exact = all.map((x, i) => ({ x, r: rows[i] })).filter((o) => o.x.method === 'exact');
    const exactSeats = new Set(exact.map((o) => o.r[3]));
    // the rest: each seat placed once, from its latest election in the span
    const last = new Map(); for (const r of rows) if (!exactSeats.has(r[3]) && (!last.has(r[3]) || +r[2] > +last.get(r[3])[2])) last.set(r[3], r);
    const res = await S.seatShapes([...last.values()].map((r) => ({ jurisdiction: 'fed', seat: r[3], date: gen(r[2]) })), { manifest, io, names, geometry: true });
    // every New South Wales seat of the span is drawn in its own lines, so a town point that lands in New South Wales is
    // another state's seat named after a NSW town (Bourke and Yarra, both Melbourne seats): left off, not misplaced
    for (const x of res) if (x.method === 'town' && x.state === 'NSW') Object.assign(x, { method: 'none', label: 'no shape', point: null, geometry: null, note: `${x.seat} is not a New South Wales seat; the town of that name is.` });
    // one shape per seat per set of lines, keyed by the first election it was used at
    const firstOf = new Map(); for (const o of exact) { const k = `${o.x.set}|${o.x.code}`; if (!firstOf.has(k)) firstOf.set(k, o.x); }
    const made = S.addSeatShapes(p, [...firstOf.values()], { name: 'Federal seats, 1901 to 1946', manifest });
    const dl = p.dataLayers.find((d) => d.id === made.layer_id);
    const keyOfExact = (x) => { const f0 = firstOf.get(`${x.set}|${x.code}`); return `${f0.seat} (${f0.state}) ${f0.date.slice(0, 4)}`; };
    const placed = res.filter((x) => x.point), f = F.frameOf(p);
    const HOW = { exact: 'Boundaries of that election', nearest: 'Nearest year held', town: 'Town it is named after' };
    for (const a of p.annotations.filter((q) => q.data?.layer === dl.id)) { a.data.props = { ...(a.data.props || {}), placed_by: HOW.exact, placed_from: a.data.props?.boundaries || '' }; }
    D.addDataShapes(p, { layer: dl.id, order: 'as-is', shapes: placed.map((x) => ({ point: f.toM([x.point[1], x.point[0]]), key: x.seat, props: { seat: x.seat, method: { nearest: 'Nearest year', town: 'Town point' }[x.method], placed_by: HOW[x.method], placed_from: x.label } })) });
    const keyOfRow = new Map(exact.map((o) => [o.r, keyOfExact(o.x)]));
    const keep = new Set([...placed.map((x) => x.seat), ...exactSeats]);
    const csv = 'seat,year,turnout_pct,enrolled,voted\n' + rows.filter((r) => keep.has(r[3])).map((r) => [keyOfRow.get(r) || r[3], r[2], (+r[8]).toFixed(1), Math.round(+r[6]), Math.round(+r[7])].join(',')).join('\n');
    const table = DJ.readCsvTable(csv, { name: 'Federal seat turnout' }), blob = 'bt_cvfedseats1';
    // (the election year kept as the year it is, not read as 1 January of it)
    { const yi = table.columns.findIndex((c) => c.name === 'year'); table.columns[yi].type = 'text'; table.columns[yi].order = [...new Set(rows.map((r) => r[2]))].sort(); const raw = csv.split('\n').slice(1); table.rows.forEach((r, i) => { r[yi] = raw[i].split(',')[1]; }); }
    const link = DJ.linkDataset(p, { layer: dl.id, table, blob, name: 'Turnout by seat', key: 'seat', form: 'long', date: 'year', values: ['turnout_pct'], period: 'value' });
    blobs[blob] = J.packTable(table); files[blob] = 'fedseats-table.txt';
    ST.setColumnLabels(p, { layer: dl.id, labels: [{ column: "turnout_pct", dataset: link.dataset.id, label: "Turnout (%)" }] });
    ST.setDataStyle(p, { layer: dl.id, by: `data:${link.dataset.id}:turnout_pct`, method: 'manual', breaks: [50, 60, 70, 80, 90], palette: 'viridis', date: '1922', labels: 'none', filter: { hide: ['No data'] }, pointSize: 7, opacity: 0.95 }, { [link.dataset.id]: table });
    dl.style.title = 'Turnout by seat, federal elections';
    const credits = [...new Set([...exact.map((o) => o.x), ...res].filter((x) => x.credit).map((x) => x.credit))];
    dl.attribution = `Turnout: Australian Electoral Commission; University of Western Australia Australian Elections Database. Seat positions: ${credits.join(' ')}`;
    dl.note = 'New South Wales seats are drawn in the boundaries of each election, 1901 to 1946. Boundaries for the other states before 1981 are not held, so each of their seats is a dot at the centre of the seat of the same name in the nearest year held, or at the town it is named after.';
    const c = S.methodCounts(res), ex = { seats: exactSeats.size, rows: exact.length, shapes: firstOf.size, sets: [...new Set(exact.map((o) => o.x.set))], years: [...new Set(exact.map((o) => o.r[2]))], names: [...exactSeats].sort(), by_year: Object.fromEntries(table.columns[1].order.map((y) => { const r = table.rows.filter((q) => q[1] === y); return [y, { on_map: r.length, exact: r.filter((q) => / \([A-Z]+\) \d{4}$/.test(q[0])).length }]; })) };
    // every seat of the span once: its own boundaries if any election has them, else how its dot was placed
    c.exact = exactSeats.size; c.total = res.length + exactSeats.size;
    fs.writeFileSync(path.join(BUILD, 'map_counts.json'), JSON.stringify({ seats: c.total, ...c, exact_detail: ex, all_rows: rows.length, left_off: res.filter((x) => !x.point).map((x) => x.seat), rows: table.rows.length, report: link.report, credits }, null, 1));
    console.log('map', JSON.stringify(c), 'rows', table.rows.length, 'report', JSON.stringify(link.report));
}

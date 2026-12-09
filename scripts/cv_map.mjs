// The compulsory voting example's map: every federal House of Representatives seat from 1901 to 1946 as a dot, coloured
// by its turnout, stepped through the general elections on the Map key's time slider. Seat boundaries before 1981 are
// not held, so each seat is placed by core/seatshape.js: at the inside point of the seat of the same name in the nearest
// year Plotlay holds boundaries for (nearest year), else at the suburb or town it is named after (town point); seats with
// neither are left off and counted. Each dot keeps how it was placed. Used by make_example.mjs (extend).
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
    // each seat placed once, from its latest election in the span
    const last = new Map(); for (const r of rows) if (!last.has(r[3]) || +r[2] > +last.get(r[3])[2]) last.set(r[3], r);
    const res = await S.seatShapes([...last.values()].map((r) => ({ jurisdiction: 'fed', seat: r[3], date: gen(r[2]) })), { manifest, io, names, geometry: true });
    const placed = res.filter((x) => x.point), f = F.frameOf(p);
    const dl = D.createDataLayer(p, { name: 'Each seat at a later seat or town of its name', prefix: '' });
    const HOW = { exact: 'Boundaries of that election', nearest: 'Nearest year held', town: 'Town it is named after' };
    D.addDataShapes(p, { layer: dl.id, order: 'as-is', shapes: placed.map((x) => ({ point: f.toM([x.point[1], x.point[0]]), key: x.seat, props: { placed_by: HOW[x.method], placed_from: x.label } })) });
    const keep = new Set(placed.map((x) => x.seat));
    const csv = 'seat,year,turnout_pct,enrolled,voted\n' + rows.filter((r) => keep.has(r[3])).map((r) => [r[3], r[2], (+r[8]).toFixed(1), Math.round(+r[6]), Math.round(+r[7])].join(',')).join('\n');
    const table = DJ.readCsvTable(csv, { name: 'Federal seat turnout' }), blob = 'bt_cvfedseats1';
    // (the election year kept as the year it is, not read as 1 January of it)
    { const yi = table.columns.findIndex((c) => c.name === 'year'); table.columns[yi].type = 'text'; table.columns[yi].order = [...new Set(rows.map((r) => r[2]))].sort(); const raw = csv.split('\n').slice(1); table.rows.forEach((r, i) => { r[yi] = raw[i].split(',')[1]; }); }
    const link = DJ.linkDataset(p, { layer: dl.id, table, blob, name: 'Turnout by seat', key: 'seat', form: 'long', date: 'year', values: ['turnout_pct'], period: 'value' });
    blobs[blob] = J.packTable(table); files[blob] = 'fedseats-table.txt';
    ST.setColumnLabels(p, { layer: dl.id, labels: [{ column: "turnout_pct", dataset: link.dataset.id, label: "Turnout (%)" }] });
    ST.setDataStyle(p, { layer: dl.id, by: `data:${link.dataset.id}:turnout_pct`, method: 'manual', breaks: [50, 60, 70, 80, 90], palette: 'viridis', date: '1922', labels: 'none', filter: { hide: ['No data'] }, pointSize: 7, opacity: 0.95 }, { [link.dataset.id]: table });
    dl.style.title = 'Turnout by seat, federal elections';
    const credits = [...new Set(res.filter((x) => x.credit).map((x) => x.credit))];
    dl.attribution = `Turnout: Australian Electoral Commission; University of Western Australia Australian Elections Database. Seat positions: ${credits.join(' ')}`;
    dl.note = 'Each seat is a dot. Boundaries before 1981 are not held, so a seat sits at the centre of the seat of the same name in the nearest year held, or at the town it is named after.';
    const c = S.methodCounts(res);
    fs.writeFileSync(path.join(BUILD, 'map_counts.json'), JSON.stringify({ seats: res.length, ...c, left_off: res.filter((x) => !x.point).map((x) => x.seat), rows: table.rows.length, report: link.report, credits }, null, 1));
    console.log('map', JSON.stringify(c), 'rows', table.rows.length, 'report', JSON.stringify(link.report));
}

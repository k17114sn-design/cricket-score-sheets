// Draws the score sheet. sheet.html?overs=6 is blank, sheet.html?overs=6&example=1 is the filled-in example.
const PLAYERS = 11;
const EXTRA_BALLS = 3; // spare boxes in each over, for balls bowled again after a wide or no-ball
const BOWLERS = 7;

// One innings, ball by ball. Every figure on the example sheet is counted from this list.
const EXAMPLE = {
  teams: ['Station Road XI', 'Lake View CC'],
  ground: 'School maidan', date: '3 Jan', toss: 'Lake View CC', chose: 'bowl',
  batters: ['Arjun', 'Imran', 'Deepak', 'Rahim', 'Sunil', 'Bilal', 'Nuwan', 'Kiran'],
  overs: [
    ['Farhan', '. 1 4 . wd 1 2'],
    ['Vikram', '1 . W:b 1 . 4'],
    ['Hasan', '6 . 1 lb 2 .'],
    ['Farhan', 'nb . 4 W:c_Tariq 1 . 1'],
    ['Rohan', '1 1 6 . W:run_out 2'],
    ['Vikram', '4 . 1 wd 6 W:c_Hasan 2'],
  ],
};

function score(match) {
  const bat = match.batters.map((name) => ({ name, marks: [], runs: 0, balls: 0, fours: 0, sixes: 0, how: '', bowler: '', in: false }));
  const extras = { wides: 0, noBalls: 0, byes: 0, legByes: 0 };
  const bowling = new Map();
  const falls = [];
  const overs = [];
  let total = 0;
  let [striker, other, next] = [0, 1, 2];
  bat[0].in = bat[1].in = true;
  for (const [bowler, list] of match.overs) {
    const line = bowling.get(bowler) ?? { overs: 0, maidens: 0, runs: 0, wickets: 0, wides: 0, noBalls: 0 };
    bowling.set(bowler, line);
    const before = { total, conceded: line.runs };
    const marks = [];
    for (const ball of list.split(' ')) {
      const b = bat[striker];
      const [kind, detail] = ball.split(':');
      marks.push(kind === '.' ? '•' : kind);
      if (kind === 'wd') { extras.wides++; line.wides++; line.runs++; total++; continue; }
      b.balls++;
      if (kind === 'nb') { extras.noBalls++; line.noBalls++; line.runs++; total++; b.marks.push('•'); continue; }
      if (kind === 'lb') { extras.legByes++; total++; b.marks.push('•'); [striker, other] = [other, striker]; continue; }
      if (kind === 'W') {
        b.marks.push('W');
        b.how = detail.replace('_', ' ');
        if (detail !== 'run_out') { b.bowler = bowler; line.wickets++; }
        falls.push({ score: total, name: b.name });
        if (next < bat.length) { striker = next++; bat[striker].in = true; }
        continue;
      }
      const runs = kind === '.' ? 0 : Number(kind);
      b.runs += runs; line.runs += runs; total += runs;
      b.marks.push(runs ? String(runs) : '•');
      if (runs === 4) b.fours++;
      if (runs === 6) b.sixes++;
      if (runs % 2) [striker, other] = [other, striker];
    }
    line.overs++;
    if (line.runs === before.conceded) line.maidens++;
    overs.push({ bowler, marks, runs: total - before.total, total, wickets: falls.length });
    [striker, other] = [other, striker];
  }
  for (const b of bat) if (b.in && !b.how) b.how = 'not out';
  const extrasTotal = Object.values(extras).reduce((a, n) => a + n);
  const offTheBat = bat.reduce((a, b) => a + b.runs, 0);
  if (offTheBat + extrasTotal !== total) throw new Error('The example does not add up');
  return { bat, extras, extrasTotal, bowling: [...bowling], falls, overs, total };
}

const hand = (text, cls = '') => (text === undefined || text === '' ? '' : `<span class="hand ${cls}">${text}</span>`);
const marks = (list) => list.map((m) => hand(m, m === 'W' ? 'out' : '')).join('');
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const cols = (...widths) => `<colgroup>${widths.map((w) => `<col style="width:${w}mm">`).join('')}</colgroup>`;

function page(overs, innings, x) {
  const field = (label, value, cls = '') => `<span class="field ${cls}">${label}<i>${hand(value)}</i></span>`;
  const [batting, bowling] = x ? EXAMPLE.teams : [];
  const second = innings === 2;
  return `<section class="page">
  <header class="head">
    <div class="title"><span>${overs} over match</span><span>${second ? 'Second innings' : 'First innings'}</span></div>
    <div class="fields">${field('Batting', batting)}${field('Bowling', bowling)}${second ? field('Runs to win', undefined, 'narrow') : field('Date', x && EXAMPLE.date, 'narrow')}</div>
    <div class="fields">${second
      ? field('Result', undefined) + field('Player of the match', undefined)
      : field('Ground', x && EXAMPLE.ground) + field('Toss won by', x && EXAMPLE.toss) + field('Chose to', x && EXAMPLE.chose, 'narrow')}</div>
  </header>

  <table>${cols(6, 34, 62, 28, 24, 12, 10, 7, 7)}
    <tr><th></th><th class="left">Batter</th><th class="left">Runs, ball by ball</th><th class="left">How out</th><th class="left">Bowler</th><th class="runs">Runs</th><th>Balls</th><th>4s</th><th>6s</th></tr>
    ${times(PLAYERS, (i) => {
      const b = x?.bat[i];
      const seen = b?.in;
      return `<tr><td class="printed">${i + 1}</td><td>${hand(b?.name)}</td><td class="marks">${seen ? marks(b.marks) : ''}</td><td>${hand(seen ? b.how : '')}</td><td>${hand(b?.bowler)}</td>
      <td class="num runs">${hand(seen ? b.runs : '')}</td><td class="num">${hand(seen ? b.balls : '')}</td><td class="num">${hand(b?.fours || '')}</td><td class="num">${hand(b?.sixes || '')}</td></tr>`;
    })}
  </table>

  <div class="strip">
    <div>Wides ${hand(x?.extras.wides)}</div><div>No-balls ${hand(x?.extras.noBalls)}</div><div>Byes ${hand(x?.extras.byes)}</div><div>Leg byes ${hand(x?.extras.legByes)}</div>
    <div class="sum">Extras ${hand(x?.extrasTotal)}</div>
    <div class="total">Total ${hand(x && `${x.total} for ${x.falls.length}`)}</div>
    <div class="total overs">Overs ${hand(x && overs)}</div>
  </div>

  <div>
    <p class="key">In each box:<b>•</b> no run<b>1 2 3 4 6</b> runs<b>W</b> wicket<b>wd</b> wide<b>nb</b> no-ball<b>b</b> bye<b>lb</b> leg bye. Use the dotted boxes when a wide or no-ball is bowled again.</p>
    <table>${cols(9, 36, ...Array(6 + EXTRA_BALLS).fill(11), 16, 16, 14)}
      <tr><th>Over</th><th class="left">Bowler</th>${times(6, (i) => `<th>${i + 1}</th>`)}<th colspan="${EXTRA_BALLS}">Extra balls</th><th class="runs">Runs</th><th>Total</th><th>Wickets</th></tr>
      ${times(overs, (i) => {
        const o = x?.overs[i];
        return `<tr><td class="printed">${i + 1}</td><td>${hand(o?.bowler)}</td>${times(6 + EXTRA_BALLS, (n) => `<td class="num${n >= 6 ? ' extra' : ''}">${o?.marks[n] ? marks([o.marks[n]]) : ''}</td>`)}
        <td class="num runs">${hand(o?.runs)}</td><td class="num">${hand(o?.total)}</td><td class="num">${hand(o?.wickets)}</td></tr>`;
      })}
    </table>
  </div>

  <div class="foot-tables">
    <table>${cols(34, 11, 13, 11, 13, 10, 13)}
      <tr><th class="left">Bowler</th><th>Overs</th><th>Maidens</th><th>Runs</th><th>Wickets</th><th>Wides</th><th>No-balls</th></tr>
      ${times(BOWLERS, (i) => {
        const [name, l] = x?.bowling[i] ?? [];
        return `<tr><td>${hand(name)}</td>${['overs', 'maidens', 'runs', 'wickets', 'wides', 'noBalls'].map((k) => `<td class="num">${hand(l?.[k])}</td>`).join('')}</tr>`;
      })}
    </table>
    <div>
      <div class="wickets">${[0, 5].map((from) => `<table>${cols(6, 11, 24)}
        <tr><th colspan="3" class="left">${from ? '&nbsp;' : 'Fall of wickets: score and batter'}</th></tr>
        ${times(5, (i) => {
          const f = x?.falls[from + i];
          return `<tr><td class="printed">${from + i + 1}</td><td class="num">${hand(f?.score)}</td><td>${hand(f?.name)}</td></tr>`;
        })}</table>`).join('')}</div>
      <div class="result"><div class="fields">${field('Umpires', undefined)}</div><div class="fields">${field('Scorer', undefined)}</div></div>
    </div>
  </div>

  <footer class="foot">
    <img src="img/qr.svg" alt="">
    <p><strong>Scoring on a phone?</strong>Gully Score is a free ball-by-ball cricket scorer that works offline.<br>Scan to get it on Google Play.</p>
    <p class="share">Free to print, copy and share</p>
  </footer>
</section>`;
}

// The rows share whatever height is left, so a 5 over sheet has taller boxes to write in than a 20 over one.
function rowHeight(overs) {
  const fixed = 20 + 20 + 20 + 5 * 3 + 4.2 + 1.4 + 2.4 * 5;
  return Math.min(9, (297 - fixed) / (PLAYERS + 1 + overs + BOWLERS));
}

const params = new URLSearchParams(location.search);
const overs = Math.min(20, Math.max(1, Number(params.get('overs')) || 6));
const example = params.has('example') ? score(EXAMPLE) : undefined;
document.title = `${overs} over cricket score sheet (A4)`;
document.documentElement.style.setProperty('--row', `${rowHeight(overs).toFixed(2)}mm`);
document.body.innerHTML = example ? page(overs, 1, example) : page(overs, 1) + page(overs, 2);

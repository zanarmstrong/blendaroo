// The game layer between words: each alien's own move, the collection button's hop, the ride home after the goal
// re-read (Fly home, then All done / My planet / Next lesson / 10 more), and the golden trade by beam. Also checks
// that every scene skips on a tap, shows its end at once with reduced motion, and fits the four screen sizes.
const { chromium } = require('playwright');
const { ok, HTTP, OUT } = require('./qa_helpers');
const URL = HTTP + process.cwd() + '/slide-and-read.html';
async function fresh(b, W, H, opts = {}, q = '?lesson=u-5.8&goal=10') {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, ...opts }), pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.addInitScript(() => { if (!sessionStorage.getItem('x')) { localStorage.clear(); localStorage.setItem('slideRead.welcomed', '1'); sessionStorage.setItem('x', 1); } });
  await pg.goto(URL + q); await pg.waitForTimeout(400);   // default: a review lesson, plenty of words, made-up ones too
  await pg.click('#startBtn');
  try { await pg.waitForSelector('#warmSkip', { state: 'visible', timeout: 1500 }); await pg.click('#warmSkip'); } catch (e) {}
  return { ctx, pg };
}
// read words until the goal card shows (and note the first made-up word on the way)
async function toGoal(pg) {
  return pg.evaluate(async () => {
    let made = null;
    for (let i = 0; i < 60 && score < goal; i++) {
      win(); await new Promise(r => setTimeout(r, 20));
      if (current.made && !made) made = { w: current.w, mv: !!document.querySelector('#creature .mv'), joinedBefore: $('mineBtn').classList.contains('joined') };
      const wasMade = current.made; $('nextBtn').click();
      if (wasMade && made && made.joined === undefined) made.joined = $('mineBtn').classList.contains('joined');
    }
    await new Promise(r => setTimeout(r, 300));
    return made;
  });
}
(async () => {
  const b = await chromium.launch();
  let { ctx, pg } = await fresh(b, 390, 844);
  const made = await toGoal(pg);
  ok('a made-up word: its alien carries its own move', made && made.mv, JSON.stringify(made));
  ok('the collection button hops when a new alien joins (on the arrow tap)', made && !made.joinedBefore && made.joined, JSON.stringify(made));
  let r = await pg.evaluate(() => ({ goal: !$('goalCover').hidden, fly: !$('flyBtn').disabled, old: ['moreBtn', 'nextLessonBtn', 'newGoalBtn'].some(id => $('goalCover').contains($(id))) }));
  ok('goal card: Fly home waits for the re-read, and is the only choice', r.goal && !r.fly && !r.old, JSON.stringify(r));
  r = await pg.evaluate(() => { const t = [...document.querySelectorAll('#goalWords .tile')].find(x => x.querySelector('.mv')); if (!t) return null;
    t.click(); const first = t.classList.contains('go'); t.classList.remove('go'); t.click(); t.click(); return { first, again: t.classList.contains('go'), on: t.getAttribute('aria-pressed') }; });
  ok('re-read: checking off an alien word makes it dance, once only', r && r.first && !r.again && r.on === 'true', JSON.stringify(r));
  await pg.evaluate(() => document.querySelectorAll('#goalWords .tile:not([aria-pressed="true"])').forEach(t => t.click()));
  ok('after the re-read, Fly home is ready', await pg.evaluate(() => !$('flyBtn').disabled && $('flyBtn').classList.contains('primary')));
  await pg.click('#flyBtn'); await pg.waitForTimeout(4000);
  r = await pg.evaluate(() => ({ ride: !$('rideCover').hidden, card: !$('rideCard').hidden, goal: !$('goalCover').hidden, names: [...new Set(read.filter(x => x.made).map(x => x.w))], beam: +$('rdBeam').getAttribute('opacity') }));
  ok('Fly home: the ride plays (beam on, card not yet)', r.ride && !r.card && !r.goal && r.names.length > 0 && r.beam > 0, JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/ride_390x844.png' });
  await pg.mouse.click(100, 100); await pg.waitForTimeout(500);
  r = await pg.evaluate(() => ({ card: !$('rideCard').hidden, title: $('rideTitle').textContent, minis: document.querySelectorAll('#rideRow .ride-mini').length, n: new Set(read.filter(x => x.made).map(x => x.w)).size, skip: $('rideSkip').hidden }));
  ok('a tap skips to the card, which names today\'s aliens', r.card && r.skip && r.minis >= r.n && r.title.startsWith(r.n + ' alien'), JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/ride_card_390x844.png' });
  await pg.click('#planetBtn'); await pg.waitForTimeout(200);
  ok('My planet opens the solar system over the card', await pg.evaluate(() => !$('spaceCover').hidden && !$('rideCover').hidden));
  await pg.click('#spaceBack'); await pg.waitForTimeout(200);
  ok('back from the solar system: the card is still there', await pg.evaluate(() => $('spaceCover').hidden && !$('rideCard').hidden));
  await pg.click('#moreBtn'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ ride: !$('rideCover').hidden, goal, score, w: !!current }));
  ok('10 more: back to reading, goal +10', !r.ride && r.goal === 20 && r.score === 10 && r.w, JSON.stringify(r));
  // the second ride that day flies only the aliens from the new words, not the ones already home
  await toGoal(pg); await pg.evaluate(() => document.querySelectorAll('#goalWords .tile').forEach(t => t.click()));
  r = await pg.evaluate(() => ({ flown, expect: [...new Set(read.slice(10).filter(x => x.made).map(x => x.w))].slice(-8), names: todaysAliens(), score }));
  ok('second goal: only the new aliens fly home', r.flown === 10 && r.score === 20 && JSON.stringify(r.names) === JSON.stringify(r.expect), JSON.stringify(r));
  await pg.click('#flyBtn'); await pg.waitForTimeout(150); await pg.click('#rideSkip'); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ flown, n: read.length, saved: JSON.parse(localStorage.getItem('slideRead.session')).flown }));
  ok('after the ride, those words count as flown (and it is saved)', r.flown === 20 && r.n === 20 && r.saved === 20, JSON.stringify(r));
  await pg.click('#newGoalBtn'); await pg.waitForTimeout(100);
  // the collection: a tap makes an alien do its move; the trade goes by beam and is saved before the scene ends
  await pg.evaluate(() => { const names = DATA_U.flatMap(u => u.made).slice(0, 10); mine.earned = { ...mine.earned }; names.forEach(n => { mine.earned[n] = (mine.earned[n] || 0) + 1; }); saveProgress(); openMine(); });
  await pg.click('#alienGrid .pile'); 
  ok('collection: tapping an alien makes it dance', await pg.evaluate(() => document.querySelector('#alienGrid .pile').classList.contains('go')));
  await pg.click('#tradeBtn');
  await pg.evaluate(() => { for (let k = 0; k < 40 && pickedCount() < 10; k++) { const p = [...document.querySelectorAll('#alienGrid .pile')].find(x => (picked[x.dataset.name] || 0) < (P.aliens[x.dataset.name] || 0)); if (!p) break; p.click(); } });
  await pg.click('#tradeGo'); await pg.waitForTimeout(2500);
  r = await pg.evaluate(() => ({ beam: !$('beamCover').hidden, golden: P.golden.length }));
  ok('trade: the ship beams them up, and the golden alien is saved at once', r.beam && r.golden === 1, JSON.stringify(r));
  r = await pg.evaluate(() => ({ all: Object.keys(P.all).length, left: alienTotal(), count: alienCount(), onPlanet: planetGroups(1)[0].filter(x => !x.g).length }));
  ok('after the trade she keeps the 10 aliens (in her collection and on her planet), but they are not tradeable again', r.left === r.count - 10 && r.count >= 10 && r.onPlanet === r.all && r.all >= 1, JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/beam_390x844.png' });
  await pg.mouse.click(50, 50); await pg.waitForTimeout(200);
  ok('a tap ends the beam scene: back to the collection', await pg.evaluate(() => $('beamCover').hidden && !$('mineCover').hidden));
  r = await pg.evaluate(() => ({ piles: document.querySelectorAll('#alienGrid .pile').length, head: $('alienHead').textContent }));
  ok('the collection still shows the traded aliens', r.piles >= 1 && /^1\d alien/.test(r.head), JSON.stringify(r));
  await pg.evaluate(() => { picking = true; renderMine(); });
  ok('trading again: the traded ones are greyed and cannot be picked', await pg.evaluate(() => (() => { const ps = [...document.querySelectorAll('#alienGrid .pile')], used = ps.filter(p => !(P.aliens[p.dataset.name] > 0)); return used.length > 0 && used.every(p => p.disabled && p.classList.contains('used')) && ps.filter(p => P.aliens[p.dataset.name] > 0).every(p => !p.disabled); })()));
  await pg.evaluate(() => { picking = false; $('mineCover').hidden = true; spaceView = 0; $('spaceCover').hidden = false; renderSpace(); });
  await pg.waitForTimeout(200);
  r = await pg.evaluate(() => { const a = document.querySelector('#spaceSvg .alien'); a.dispatchEvent(new MouseEvent('click', { bubbles: true })); return { go: a.classList.contains('go'), mv: !!a.querySelector('.mv') }; });
  ok('on her planet, a tapped alien does its move', r.go && r.mv, JSON.stringify(r));
  await pg.evaluate(() => closeSpace());
  await ctx.close();
  // All done and Next lesson, from the card
  ({ ctx, pg } = await fresh(b, 1180, 820));
  await toGoal(pg); await pg.evaluate(() => document.querySelectorAll('#goalWords .tile').forEach(t => t.click()));
  await pg.click('#flyBtn'); await pg.waitForTimeout(5200); await pg.screenshot({ path: OUT + '/ride_1180x820.png' });
  await pg.click('#rideSkip'); await pg.waitForTimeout(400);
  r = await pg.evaluate(() => ({ next: $('rideNext').textContent, btn: !$('nextLessonBtn').hidden }));
  ok('the card names the next lesson for the grown-up', r.btn && /^Next lesson: \S/.test(r.next), JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/ride_card_1180x820.png' });
  const before = await pg.evaluate(() => S.level + '-' + S.unit);
  await pg.click('#nextLessonBtn'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ l: S.level + '-' + S.unit, ready: !$('startCover').hidden, ride: !$('rideCover').hidden }));
  ok('Next lesson: the following lesson, on the Ready card', r.l !== before && r.ready && !r.ride, JSON.stringify(r));
  await ctx.close();
  // no made-up words (the first By sound pattern lesson): the ship still flies, carrying today's words up as stars; a star for the day
  ({ ctx, pg } = await fresh(b, 390, 844, {}, '?lesson=u-5&goal=5'));
  await toGoal(pg); await pg.evaluate(() => document.querySelectorAll('#goalWords .tile').forEach(t => t.click()));
  ok('no made-up words today', await pg.evaluate(() => todaysAliens().length === 0 && score === 5));
  await pg.click('#flyBtn'); await pg.waitForTimeout(4000);
  r = await pg.evaluate(() => ({ skip: !$('rideSkip').hidden, card: !$('rideCard').hidden, carried: document.querySelectorAll('#rd1 polygon').length, days: Object.keys(mine.days) }));
  ok('no aliens: the ship still flies, carrying stars', r.skip && !r.card && r.carried >= 3 && r.days.length === 1, JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/ride_stars_390x844.png' });
  await pg.waitForTimeout(7500);
  r = await pg.evaluate(() => ({ card: !$('rideCard').hidden, title: $('rideTitle').textContent, star: /new star/.test($('rideRow').textContent), sc: $('rdStar').getAttribute('transform') }));
  ok('then the card: words today and a new star', r.card && r.title === '5 words today!' && r.star && /scale\(1(\.000)?\)/.test(r.sc), JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/ride_stars_card_390x844.png' });
  await pg.click('#planetBtn'); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ stars: document.querySelectorAll('#spaceSvg .daystar').length, meter: $('spaceMeters').textContent.includes('⭐1') }));
  ok('her solar system shows the star for today', r.stars === 1 && r.meter, JSON.stringify(r));
  await pg.click('#spaceBack'); await pg.waitForTimeout(100);
  await pg.evaluate(() => { closeRide(); score = 10; rideHome(); });   // as if she read 10 more and flew home again
  await pg.waitForTimeout(200); await pg.click('#rideSkip'); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ days: Object.values(mine.days), star: /new star/.test($('rideRow').textContent), saved: JSON.parse(localStorage.getItem('slideRead.deviceRecord')).goals, count: starCount() }));
  ok('a second goal the same day: a second star', r.days.length === 1 && r.days[0] >= 10 && r.star && Object.values(r.saved)[0] === 2 && r.count === 2, JSON.stringify(r));
  await pg.click('#rideSkip').catch(() => {}); await pg.click('#planetBtn'); await pg.waitForTimeout(300);
  ok('her sky shows both stars', await pg.evaluate(() => document.querySelectorAll('#spaceSvg .daystar').length === 2 && $('spaceMeters').textContent.includes('⭐2')));
  await pg.evaluate(() => document.querySelector('#spaceSvg .tap').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ view: spaceView, stars: [...document.querySelectorAll('#spaceSvg .daystar')].map(g => g.getBoundingClientRect()).filter(b => b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth).length }));
  ok('landed on her planet: both stars in its sky, on screen', r.view === 0 && r.stars === 2, JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/landed_stars_390x844.png' });
  await pg.click('#spaceBack'); await pg.waitForTimeout(100);
  await pg.click('#spaceBack'); await pg.waitForTimeout(100);
  await ctx.close();
  // a heart-word lesson: the card shows the spaceship meter
  ({ ctx, pg } = await fresh(b, 1180, 820, {}, '?lesson=h-1&goal=5'));
  const hl = await pg.evaluate(() => S.level + '-' + S.unit);
  await toGoal(pg); await pg.evaluate(() => document.querySelectorAll('#goalWords .tile').forEach(t => t.click()));
  await pg.click('#flyBtn'); await pg.waitForTimeout(200); await pg.click('#rideSkip'); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ lvl: S.level, meter: !$('rideShip').hidden, txt: $('rideShip').textContent, heart: read.filter(x => x.trick).length }));
  ok('heart words: the card shows the spaceship meter', r.lvl === 'h' && r.heart > 0 && r.meter && r.txt.includes(r.heart + ' / 50'), JSON.stringify(r) + ' ' + hl);
  await pg.screenshot({ path: OUT + '/ride_hearts_card_1180x820.png' });
  await ctx.close();
  // an older saved record without days still loads, and a progress link carries the days
  ({ ctx, pg } = await fresh(b, 390, 844));
  r = await pg.evaluate(() => { const c = cleanRec({ words: 3, days: { '2026-12-1': 12, 'bad': 4, '2026-12-2': 0 } }), old = cleanRec({ words: 3 }); return { c: c.days, old: old.days }; });
  ok('saved records: days are kept, bad entries dropped, older records get none', JSON.stringify(r.c) === '{"2026-12-1":12}' && JSON.stringify(r.old) === '{}', JSON.stringify(r));
  r = await pg.evaluate(() => { const c = cleanRec({ words: 3, goals: { '2026-12-1': 2, x: 3 } }); mine.days = { '2026-11-1': 20 }; mine.goals = { '2026-12-1': 2 }; saveProgress(); return { g: c.goals, n: starCount() }; });
  ok('stars: goals kept; a day saved before goals were counted is 1 star', JSON.stringify(r.g) === '{"2026-12-1":2}' && r.n === 3, JSON.stringify(r));
  await ctx.close();
  // reduced motion: no ride, the card at once; the card fits at each size
  for (const [W, H] of [[844, 390], [390, 844], [320, 568], [1180, 820]]) {
    ({ ctx, pg } = await fresh(b, W, H, { reducedMotion: 'reduce' }));
    await toGoal(pg); await pg.evaluate(() => document.querySelectorAll('#goalWords .tile').forEach(t => t.click()));
    await pg.click('#flyBtn'); await pg.waitForTimeout(150);
    r = await pg.evaluate(() => { const c = $('rideCard').getBoundingClientRect(), d = $('newGoalBtn').getBoundingClientRect();
      return { card: !$('rideCard').hidden, skip: $('rideSkip').hidden, top: c.top, bottom: c.bottom, btn: d.bottom, vh: innerHeight, vw: innerWidth, right: c.right }; });
    ok(`reduced motion ${W}x${H}: the card at once, on screen`, r.card && r.skip && r.top >= 0 && r.bottom <= r.vh + 1 && r.btn <= r.vh && r.right <= r.vw + 1, JSON.stringify(r));
    await pg.screenshot({ path: OUT + `/ride_card_${W}x${H}.png` });
    if (W === 320) {   // the goal card itself still fits with Fly home
      await ctx.close(); ({ ctx, pg } = await fresh(b, W, H)); await toGoal(pg); await pg.waitForTimeout(900);
      r = await pg.evaluate(() => { const c = document.querySelector('#goalCover .card'), f = $('flyBtn').getBoundingClientRect(); return { sh: c.scrollHeight, ch: c.clientHeight, bottom: f.bottom, vh: innerHeight }; });
      ok('goal card with Fly home fits 320x568', r.sh <= r.ch + 1 && r.bottom <= r.vh, JSON.stringify(r));
    }
    await ctx.close();
  }
  await b.close();
})();

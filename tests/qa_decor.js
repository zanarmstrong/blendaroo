// Planet decorations: every 3 stars (days she flew home) she picks 1 of this month's 20 on a gift card after Fly home; it
// stands on her first planet. Decorate (swapping what stands in the 5 spots) is its own mode there, and it and the
// collection wait while a lesson is under way, unless a grown-up opens them from Settings, where the holidays are chosen too.
const { chromium } = require('playwright');
const { ok, HTTP, OUT } = require('./qa_helpers');
const URL = HTTP + process.cwd() + '/slide-and-read.html';
async function fresh(b, W, H, opts = {}, q = '?lesson=u-5.8&goal=10') {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, ...opts }), pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.addInitScript(() => { if (!sessionStorage.getItem('x')) { localStorage.clear(); localStorage.setItem('slideRead.welcomed', '1'); sessionStorage.setItem('x', 1); } });
  await pg.goto(URL + q); await pg.waitForTimeout(400);
  await pg.click('#startBtn');
  try { await pg.waitForSelector('#warmSkip', { state: 'visible', timeout: 1500 }); await pg.click('#warmSkip'); } catch (e) {}
  return { ctx, pg };
}
async function toGoal(pg) {
  await pg.evaluate(async () => { for (let i = 0; i < 60 && score < goal; i++) { win(); await new Promise(r => setTimeout(r, 20)); $('nextBtn').click(); } await new Promise(r => setTimeout(r, 300)); });
  await pg.evaluate(() => document.querySelectorAll('#goalWords .tile').forEach(t => t.click()));
}
const twoOldDays = () => { mine.days = { '2026-1-1': 20, '2026-1-2': 20 }; saveProgress(); };   // with today's, 3 stars
(async () => {
  const b = await chromium.launch();
  let { ctx, pg } = await fresh(b, 390, 844, { reducedMotion: 'reduce' });
  await toGoal(pg);
  await pg.click('#flyBtn'); await pg.waitForTimeout(200);
  let r = await pg.evaluate(() => ({ stars: Object.keys(P.days).length, gift: !$('giftBtn').hidden }));
  ok('1 star: no decoration to pick yet', r.stars === 1 && !r.gift, JSON.stringify(r));
  await pg.evaluate(twoOldDays); await pg.evaluate(() => { closeRide(); score = 10; rideHome(); });
  await pg.waitForTimeout(200);
  r = await pg.evaluate(() => ({ stars: Object.keys(P.days).length, left: picksLeft(), gift: !$('giftBtn').hidden }));
  ok('3 stars: the card offers "Pick a decoration"', r.stars === 3 && r.left === 1 && r.gift, JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/decor_ride_card_390x844.png' });
  await pg.click('#giftBtn'); await pg.waitForTimeout(200);
  r = await pg.evaluate(() => ({ open: !$('giftCover').hidden, n: document.querySelectorAll('#giftGrid .dopt').length, hol: document.querySelectorAll('#giftGrid .dopt.hol').length,
    holFirst: [...document.querySelectorAll('#giftGrid .dopt')].findIndex(x => !x.classList.contains('hol')) === document.querySelectorAll('#giftGrid .dopt.hol').length, take: $('giftTake').disabled }));
  ok("gift card: this month's 20, holidays first, nothing taken until she confirms", r.open && r.n === 20 && r.hol >= 1 && r.holFirst && r.take, JSON.stringify(r));
  await pg.click('#giftGrid .dopt.hol'); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ take: !$('giftTake').disabled, name: $('giftName').textContent, decor: (mine.decor || []).length }));
  ok('a tap selects one (its name shows) but takes nothing yet', r.take && r.name.length > 2 && r.decor === 0, JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/decor_gift_390x844.png' });
  const picked = await pg.evaluate(() => document.querySelector('#giftGrid .dopt.sel').dataset.id);
  await pg.click('#giftTake'); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ decor: mine.decor, saved: JSON.parse(localStorage.getItem('slideRead.deviceRecord')).decor, spots: JSON.parse(localStorage.getItem('slideRead.planet')).spots, space: !$('spaceCover').hidden, view: spaceView,
    shown: document.querySelectorAll('#spaceSvg .decor').length, left: picksLeft(), gift: !$('giftBtn').hidden, dec: !$('decBtn').hidden }));
  ok('"This one!": saved, placed in the first spot, and her planet shows it', r.decor.length === 1 && r.decor[0] === picked && r.saved[0] === picked && r.spots[0] === picked && r.space && r.view === 0 && r.shown === 1, JSON.stringify(r));
  ok('one pick per 3 stars: none left, and Decorate is offered', r.left === 0 && !r.gift && r.dec, JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/decor_planet_390x844.png' });
  // decorate: tap a spot, then one of hers; moving one swaps the spots
  await pg.evaluate(() => { mine.decor = [...mine.decor, '0:bench']; saveProgress(); });
  await pg.click('#decBtn'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ spots: document.querySelectorAll('#spaceSvg .dspot').length, tray: !$('decTray').hidden, strip: document.querySelectorAll('#decStrip .dopt').length }));
  ok('Decorate: 5 spots, and a tray that waits for a spot', r.spots === 5 && r.tray && r.strip === 0, JSON.stringify(r));
  await pg.evaluate(() => document.querySelectorAll('#spaceSvg .dspot')[3].dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ strip: [...document.querySelectorAll('#decStrip .dopt')].map(x => x.dataset.id), title: $('decTitle').textContent }));
  ok('a spot: Empty and her decorations to choose from', r.strip.length === 3 && r.strip[0] === '' && r.strip.includes('0:bench'), JSON.stringify(r));
  await pg.screenshot({ path: OUT + '/decor_decorate_390x844.png' });
  await pg.click(`#decStrip .dopt[data-id="${picked}"]`); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => JSON.parse(localStorage.getItem('slideRead.planet')).spots);
  ok('moving one to another spot: the spots swap', r[3] === picked && r[0] === null, JSON.stringify(r));
  await pg.evaluate(() => document.querySelectorAll('#spaceSvg .dspot')[0].dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await pg.click('#decStrip .dopt[data-id="0:bench"]'); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => JSON.parse(localStorage.getItem('slideRead.planet')).spots);
  ok('and a second one goes in another spot', r[0] === '0:bench' && r[3] === picked, JSON.stringify(r));
  await pg.click('#decDone'); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ tray: !$('decTray').hidden, spots: document.querySelectorAll('#spaceSvg .dspot').length, shown: document.querySelectorAll('#spaceSvg .decor').length }));
  ok('Done: back to her planet with both standing', !r.tray && r.spots === 0 && r.shown === 2, JSON.stringify(r));
  await pg.click('#spaceBack'); await pg.waitForTimeout(100); await pg.click('#spaceBack'); await pg.waitForTimeout(100);
  ok('back, back: from her planet to the solar system to the card', await pg.evaluate(() => $('spaceCover').hidden && !$('rideCard').hidden));
  // her solar system: decorations on her planet when zoomed out; a tap on a tracker explains it; My collection from here
  await pg.evaluate(() => openSpace()); await pg.waitForTimeout(200);
  r = await pg.evaluate(() => ({ decor: document.querySelectorAll('#spaceSvg .orbit .decor').length, meters: document.querySelectorAll('#spaceMeters .meter').length, mine: !$('spaceMine').hidden }));
  ok('zoomed out: her decorations stand on her planet, and My collection is there', r.decor === 2 && r.mine, JSON.stringify(r));
  for (const m of ['planet', 'ship', 'star', 'gift']) {
    await pg.click(`#spaceMeters .meter[data-m="${m}"]`); await pg.waitForTimeout(80);
    const t = await pg.evaluate(() => ({ open: !$('meterInfo').hidden, text: $('meterText').textContent, go: $('meterGo').hidden ? '' : $('meterGo').textContent }));
    ok(`tapping the ${m} tracker says what it counts`, t.open && t.text.length > 30, JSON.stringify(t));
  }
  await pg.screenshot({ path: OUT + '/decor_meter_info_390x844.png' });
  await pg.click('#spaceMeters .meter[data-m="planet"]'); await pg.waitForTimeout(80); await pg.click('#meterGo'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => { const c = $('mineCover'), top = document.elementFromPoint(innerWidth / 2, 200); return { mine: !c.hidden, space: !$('spaceCover').hidden, onTop: c.contains(top), ride: !$('rideCover').hidden }; });
  ok('planet tracker → Trade aliens: My collection opens, on top of the ride card', r.mine && !r.space && r.onTop && r.ride, JSON.stringify(r));
  await pg.click('#spaceBtn'); await pg.waitForTimeout(150);
  ok('and My solar system goes back over it', await pg.evaluate(() => !$('spaceCover').hidden && document.elementFromPoint(innerWidth / 2, 300).closest('#spaceCover') !== null));
  await pg.click('#spaceMine'); await pg.waitForTimeout(150);
  ok('My collection button in the solar system', await pg.evaluate(() => !$('mineCover').hidden && $('spaceCover').hidden));
  await pg.evaluate(() => { $('mineCover').hidden = true; });
  // during a lesson the collection waits; a grown-up can open it, or decorating, from Settings
  await pg.click('#moreBtn'); await pg.waitForTimeout(150);
  await pg.evaluate(async () => { win(); await new Promise(r => setTimeout(r, 50)); $('nextBtn').click(); });
  await pg.waitForTimeout(150);
  await pg.click('#mineBtn'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ lesson: inLesson(), mine: !$('mineCover').hidden, tip: !$('lockTip').hidden }));
  ok('mid-lesson: the collection waits ("after this lesson")', r.lesson && !r.mine && r.tip, JSON.stringify(r));
  await pg.click('#gearBtn'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => [...document.querySelectorAll('#panel .grp > h3')].map(h => h.textContent).join());
  ok('Settings has a Her planet group', r.includes('Her planet'), r);
  await pg.click('#nowAliens'); await pg.waitForTimeout(150);
  ok('Settings: "See the aliens" opens the collection mid-lesson', await pg.evaluate(() => !$('mineCover').hidden && $('sheet').hidden));
  await pg.evaluate(() => { $('mineCover').hidden = true; $('gearBtn').click(); }); await pg.waitForTimeout(150);
  await pg.click('#nowDecor'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ space: !$('spaceCover').hidden, view: spaceView, tray: !$('decTray').hidden, spots: document.querySelectorAll('#spaceSvg .dspot').length }));
  ok('Settings: "Change decorations" opens decorating mid-lesson', r.space && r.view === 0 && r.tray && r.spots === 5, JSON.stringify(r));
  await pg.click('#decDone'); await pg.evaluate(() => closeSpace()); await pg.waitForTimeout(100);
  await pg.evaluate(async () => { win(); await new Promise(r => setTimeout(r, 50)); $('nextBtn').click(); }); await pg.waitForTimeout(100);
  ok('the grown-up opening lasts until the next word', await pg.evaluate(() => inLesson()));
  await ctx.close();
  // holidays: a country, untick one, add a religious one
  ({ ctx, pg } = await fresh(b, 1180, 820));
  await pg.click('#gearBtn'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ country: [...document.querySelectorAll('#holCountries input:checked')].map(i => i.value).join(), on: [...document.querySelectorAll('#holOn input')].map(i => i.dataset.id), rel: [...document.querySelectorAll('#holAdd input')].filter(i => i.checked).length }));
  ok('default: a mix of secular holidays from around the world, none with religious roots', r.country === 'mix' && r.on.includes('lunar') && r.on.includes('nowruz') && !r.on.includes('christmas') && r.rel === 0, JSON.stringify(r));
  await pg.uncheck('#holCountries input[value="mix"]'); await pg.check('#holCountries input[value="SE"]'); await pg.check('#holCountries input[value="US"]'); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => [...document.querySelectorAll('#holOn input')].map(i => i.dataset.id));
  ok('two countries: Sweden (Lucia, Semla Day, Waffle Day...) and the US together, the world mix gone', ['lucia', 'semla', 'waffle', 'midsummer', 'valborg', 'july4', 'piday'].every(x => r.includes(x)) && !r.includes('nowruz'), JSON.stringify(r));
  await pg.uncheck('#holOn input[data-id="lucia"]'); await pg.check('#holAdd input[data-id="christmas"]');
  r = await pg.evaluate(() => ({ saved: JSON.parse(localStorage.getItem('slideRead.planet')), dec: decorChoices(11).filter(d => d.hol).map(d => d.id), n: decorChoices(11).length, feb: decorChoices(1).filter(d => d.hol).map(d => d.id) }));
  ok('dropping and adding: saved, and December follows', r.saved.countries.join() === 'SE,US' && r.saved.dropped.includes('lucia') && r.saved.added.includes('christmas') && r.dec.includes('h:christmas') && !r.dec.includes('h:lucia') && r.n === 20 && r.feb.includes('h:semla'), JSON.stringify(r));
  await pg.evaluate(() => document.querySelector('#holLists').scrollIntoView()); await pg.screenshot({ path: OUT + '/decor_settings_1180x820.png' });
  r = await pg.evaluate(() => [...Array(12).keys()].map(m => decorChoices(m).length).join());
  ok('every month has 20', r === '20,20,20,20,20,20,20,20,20,20,20,20', r);
  await ctx.close();
  // saved records: decor kept, junk dropped, older records get none; picks from another device count, owned once
  ({ ctx, pg } = await fresh(b, 390, 844));
  r = await pg.evaluate(() => { const c = cleanRec({ words: 3, decor: ['h:lucia', '11:pine', 'x:<b>', 5] }), old = cleanRec({ words: 3 });
    others = { dX: { words: 5, days: { '2026-1-5': 9 }, decor: ['h:lucia'], updated: 1 } }; mine.decor = ['h:lucia', '0:bench']; saveProgress();
    return { c: c.decor, old: old.decor, owned: P.decor, picks: P.picks }; });
  ok('saved records: decorations kept and merged across devices', JSON.stringify(r.c) === '["h:lucia","11:pine"]' && JSON.stringify(r.old) === '[]' && r.owned.length === 2 && r.picks === 3, JSON.stringify(r));
  await ctx.close();
  // layout at the four sizes: the gift card, the card with its gift button, and the decorate tray fit
  for (const [W, H] of [[844, 390], [390, 844], [320, 568], [1180, 820]]) {
    ({ ctx, pg } = await fresh(b, W, H, { reducedMotion: 'reduce' }));
    await toGoal(pg); await pg.evaluate(twoOldDays);
    await pg.click('#flyBtn'); await pg.waitForTimeout(200);
    r = await pg.evaluate(() => { const c = $('rideCard').getBoundingClientRect(), g = $('giftBtn').getBoundingClientRect(); return { gift: !$('giftBtn').hidden, top: c.top, bottom: c.bottom, g: g.bottom, vh: innerHeight }; });
    ok(`${W}x${H}: the card with "Pick a decoration" fits`, r.gift && r.top >= 0 && r.bottom <= r.vh + 1 && r.g <= r.vh, JSON.stringify(r));
    await pg.click('#giftBtn'); await pg.waitForTimeout(500); await pg.click('#giftGrid .dopt'); await pg.waitForTimeout(100);
    r = await pg.evaluate(() => { const c = document.querySelector('#giftCover .card'), t = $('giftTake').getBoundingClientRect(), o = document.querySelector('#giftGrid .dopt').getBoundingClientRect();
      return { sw: c.scrollWidth, cw: c.clientWidth, take: t.bottom, vh: innerHeight, cell: Math.round(o.width) }; });
    if (r.take > r.vh) await pg.evaluate(() => $('giftTake').scrollIntoView());
    const t2 = await pg.evaluate(() => $('giftTake').getBoundingClientRect().bottom <= innerHeight);
    ok(`${W}x${H}: gift card fits (no sideways scroll, "This one!" reachable, big enough to tap)`, r.sw <= r.cw + 1 && t2 && r.cell >= 44, JSON.stringify(r));
    await pg.screenshot({ path: OUT + `/decor_gift_${W}x${H}.png` });
    await pg.click('#giftTake'); await pg.waitForTimeout(300); await pg.click('#decBtn'); await pg.waitForTimeout(100);
    await pg.evaluate(() => document.querySelectorAll('#spaceSvg .dspot')[1].dispatchEvent(new MouseEvent('click', { bubbles: true }))); await pg.waitForTimeout(100);
    r = await pg.evaluate(() => { const t = $('decTray').getBoundingClientRect(), s = [...document.querySelectorAll('#spaceSvg .dspot')].map(x => x.getBoundingClientRect()), d = $('decBtn').getBoundingClientRect();
      return { tb: t.bottom, tt: t.top, vh: innerHeight, vw: innerWidth, spotsOn: s.every(x => x.left >= -1 && x.right <= innerWidth + 1 && x.top >= 0), spotsAbove: s.every(x => x.bottom <= t.top + 4) }; });
    ok(`${W}x${H}: decorate tray on screen, spots visible above it`, r.tb <= r.vh + 1 && r.spotsOn && r.spotsAbove, JSON.stringify(r));
    await pg.screenshot({ path: OUT + `/decor_decorate_${W}x${H}.png` });
    await ctx.close();
  }
  await b.close();
})();

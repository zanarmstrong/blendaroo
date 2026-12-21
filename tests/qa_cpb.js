// Common words from the picture-book list (CPB-LEX top 500), no search box there, "By sound pattern", and silent e:
// after a heart vowel (c♥om e, l♥ov es) and in 're / 've the e is silent, not a heart; after a plain vowel it keeps its heart.
const { chromium } = require('playwright');
const { ok, openChooser, HTTP, OUT, ROOT } = require('./qa_helpers');

const shape = () => [...document.querySelectorAll('#word .ch')].map(s => (s.classList.contains('heart') ? '♥' : '') + (s.classList.contains('silent') ? '°' : '') + s.textContent).join(' ');
(async () => { const b = await chromium.launch();
 for (const [W, H] of [[390, 844], [1180, 820]]) {
  const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.addInitScript(() => { if (!sessionStorage.getItem('x')) { localStorage.clear(); localStorage.setItem('slideRead.welcomed', '1'); sessionStorage.setItem('x', 1); } });
  await pg.goto(HTTP + ROOT + '/docs/index.html'); await pg.waitForTimeout(600); await openChooser(pg);
  let r = await pg.evaluate(() => ({ n: DATA_H.common.length, first: DATA_H.common.slice(0, 4).map(x => x[0]).join(), max: COMMON_N[COMMON_N.length - 1],
    u: document.querySelector('#lsTrack [data-v=u]').textContent }));
  ok(W + ' picture-book list: 500 words, a/the/to/and first, slider to 500, By sound pattern', r.n === 500 && r.first === 'a,the,to,and' && r.max === 500 && r.u === 'By sound pattern', JSON.stringify(r));
  await pg.click('#lsTrack [data-v=c]'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ find: getComputedStyle($('findBox').closest('.find')).display, slider: !$('lsCw').hidden, max: $('lsCwRange').max }));
  ok(W + ' Common words: slider, no search box', r.find === 'none' && r.slider && r.max === '500', JSON.stringify(r));
  if (W === 390) await pg.screenshot({ path: OUT + '/common_nosearch.png' });
  await pg.click('#lsTrack [data-v=u]'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => getComputedStyle($('findBox').closest('.find')).display);
  ok(W + ' By sound pattern: the search box is back', r !== 'none', r);
  const show = (w, lv, un, trick) => pg.evaluate(([w, lv, un, trick, sh]) => { S.level = lv; S.unit = un; current = { w, trick, ord: ordinal(lv, un) }; setup(); return eval(sh)(); }, [w, lv, un, trick, '(' + shape + ')']);
  const want = [['love', 'c', 500, true, 'l ♥o v °e'], ['loves', 'c', 500, true, 'l ♥o v °e s'], ['come', 'h', 9, true, 'c ♥o m °e'], ['everyone', 'c', 500, true, 'e v ♥eryo n °e'],
    ["they're", 'c', 500, true, "th ♥ey 'r °e"], ["you're", 'c', 500, true, "y ♥ou 'r °e"], ["I've", 'c', 500, false, "I 'v °e"],
    ['favorite', 'c', 500, true, 'f a v or i t ♥e'], ['else', 'c', 500, true, 'e l s ♥e'], ['gone', 'c', 500, true, 'g o n ♥e'], ['make', 'c', 500, false, 'm a k °e']];
  for (const [w, lv, un, trick, exp] of want) { const got = await show(w, lv, un, trick); ok(W + ' ' + w + ': ' + exp, got === exp, got); }
  r = await pg.evaluate(() => ["I'm", "they're", 'Mr.', 'friends', 'everyone'].every(w => CLIPS.has(clipKey(w))));
  ok(W + ' new words have recordings', r);
  await pg.close(); }
 await b.close(); })();

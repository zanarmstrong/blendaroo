// Two kinds of heart (Zan, Dec 2, option C2): a part that stays tricky gets a solid heart (said's ai); a part with a pattern
// that's taught later gets a pale heart with a pink edge (city's c, until soft c is taught). Pale hearts show where hearts can
// drop: Common words and uploaded lists (the Heart words order keeps only parts that stay tricky). With "Make heart letters pink" on, the letters are pink
// and the hearts stay, so the two kinds can still be told apart.
const { chromium } = require('playwright');
const { ok, HTTP, ROOT } = require('./qa_helpers');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 844, height: 390 } }); pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('slideRead.welcomed', '1'); } catch (e) {} });
  await pg.goto(HTTP + ROOT + '/docs/index.html?lesson=h-1'); await pg.waitForTimeout(700);
  const show = (w, lv, un) => pg.evaluate(async ([w, lv, un]) => { document.querySelectorAll('.cover, .sheet').forEach(c => c.hidden = true);
    if (un === 'first') un = LESSONS.find(x => x.level === lv).unit;
    S.level = lv; S.unit = un; current = { w, trick: true, ord: ordinal(lv, un) }; setup(); spans.forEach(s => s.classList.add('on')); await new Promise(z => setTimeout(z, 300));
    return spans.filter(s => s.classList.contains('heart')).map(s => { const p = s.querySelector('.hrt path'), hr = s.querySelector('.hrt');
      return { t: s.textContent, later: s.classList.contains('later'), fill: p.getAttribute('fill'), shown: getComputedStyle(hr).display !== 'none' && getComputedStyle(hr).opacity === '1' }; }); }, [w, lv, un]);
  let r = await show('said', 'c', 'first');
  ok('said: ai gets a solid heart (stays tricky)', r.length === 1 && r[0].t === 'ai' && !r[0].later && r[0].fill === 'var(--hmark)' && r[0].shown, JSON.stringify(r));
  r = await show('city', 'c', 'first');
  ok('city, before soft c is taught: c gets a pale heart', r.length === 1 && r[0].t === 'c' && r[0].later && r[0].fill === 'var(--hpale)' && r[0].shown, JSON.stringify(r));
  await pg.evaluate(() => { S.hstroke = true; save(); });
  r = await show('city', 'c', 'first');
  const pink = await pg.evaluate(() => getComputedStyle(spans.find(s => s.classList.contains('heart'))).color);
  ok('pink heart letters on: letters pink, and the pale heart is still there', r[0].later && r[0].shown && /rgb/.test(pink) && pink !== 'rgb(29, 39, 64)', JSON.stringify(r) + ' ' + pink);
  r = await show('said', 'c', 'first');
  ok('pink heart letters on: the solid heart is still there too', r.length === 1 && !r[0].later && r[0].shown, JSON.stringify(r));
  r = await pg.evaluate(() => $('panel').innerHTML.includes('pale heart') && document.body.innerHTML.includes('A pale heart marks a part'));
  ok('Settings and the welcome card explain the pale heart', r);
  await b.close(); })();

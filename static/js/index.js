// ---- Links. Paste each address between the quotes; an empty one shows as "coming soon". ----
const LINKS = {
  arxiv: '',
  code: '',      // CanonScore evaluator (GitHub)
  dataset: '',   // VSG-Bench (Hugging Face)
};

(() => {
const $ = s => document.querySelector(s);
const LEG = [['anchor', 'Anchor'], ['resem', 'Resemblance'], ['bound', 'Boundary']];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const cap = s => s[0].toUpperCase() + s.slice(1), words = s => s.replaceAll('_', ' ');

document.querySelectorAll('[data-link]').forEach(s => {
  const url = LINKS[s.dataset.link]; if (!url) return;
  const a = el('a', 'button is-rounded ' + (s.closest('.night') ? s.dataset.link : 'is-dark')); a.append(...s.childNodes);
  if (s.dataset.label) a.querySelector('span').textContent = s.dataset.label;
  a.href = url; a.target = '_blank'; a.rel = 'noopener'; s.replaceWith(a);
});
const missing = [['arxiv', 'arXiv'], ['code', 'code'], ['dataset', 'dataset']].filter(([k]) => !LINKS[k]).map(([, n]) => n);
if (missing.length) { const s = missing.length > 1 ? missing.slice(0, -1).join(', ') + ' and ' + missing.at(-1) : missing[0]; $('#links-note').textContent = cap(s === 'arXiv' ? 'arXiv link coming soon' : s + (missing.length > 1 ? ' links' : ' link') + ' coming soon').replace(/^ArXiv/, 'arXiv'); $('#links-note').hidden = false; }

function bar(k, v, digits) {
  const b = el('div', 'bar ' + LEG[k][0]), t = el('b'); t.style.setProperty('--v', v);
  b.append(el('span', 'n', LEG[k][1]), t, el('span', '', v.toFixed(digits))); return b;
}

// ---- Header: hide the answer and the canon image until any of them is clicked. Without JavaScript they stay visible. ----
{
  const r = $('#redacted'), img = $('#canon img'), texts = document.querySelectorAll('.spoiler'), cap = $('#canon .spoiler');
  const hide = { role: 'button', tabindex: '0', title: 'Click to reveal', 'aria-label': 'Hidden answer, press to reveal' };
  const cover = el('button', 'cover', 'Click to reveal'); cover.type = 'button'; cover.setAttribute('aria-label', 'Hidden image, press to reveal');
  const reveal = () => {
    Object.keys(hide).forEach(k => r.removeAttribute(k));
    texts.forEach(t => { t.classList.remove('redacted'); t.onclick = t.onkeydown = null; });
    [img, cap].forEach(x => x.removeAttribute('aria-hidden'));
    cover.classList.add('gone'); cover.disabled = true; setTimeout(() => cover.remove(), 400);
  };
  Object.entries(hide).forEach(([k, v]) => r.setAttribute(k, v));
  texts.forEach(t => { t.classList.add('redacted'); t.onclick = reveal; });
  [img, cap].forEach(x => x.setAttribute('aria-hidden', 'true'));
  r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); } };
  cover.onclick = reveal; img.after(cover);
}

// ---- Model demo ----
const C = window.VSG_COMPARE;
C.forEach((c, i) => { const b = el('button', '', cap(c.prompt)); b.type = 'button'; b.onclick = () => show(i); $('#chips').append(b); });
// Scores slide from the previous prompt's values to the new ones. Skipped on first load and for reduced motion.
const shown = {}, still = matchMedia('(prefers-reduced-motion: reduce)');
let run = 0;
function slide(rows) {
  const id = ++run, start = performance.now(), ms = 500;
  const draw = e => rows.forEach(r => {
    const v = r.from + (r.to - r.from) * e; shown[r.key] = v;
    r.bar.children[1].style.setProperty('--v', v); r.bar.children[2].textContent = v.toFixed(2);
  });
  if (still.matches) return draw(1);
  draw(0);
  requestAnimationFrame(function step(now) {
    if (id !== run) return;
    const t = Math.min(1, Math.max(0, (now - start) / ms)); draw(1 - (1 - t) ** 3);
    if (t < 1) requestAnimationFrame(step);
  });
}
function spec(c) {
  const a = el('p'), b = el('p');
  a.append(el('strong', '', `Intended resemblance (${words(c.relation)})`), cap(c.template));
  b.append(el('strong', '', 'Should not appear'), cap(c.particulars.join('; ')));
  return [a, b];
}
// Keep the box as tall as its longest prompt, so the images below stay put when switching.
function fitSpec() {
  const box = $('#spec'), probe = el('div', 'spec');
  probe.style.cssText = `position:absolute;visibility:hidden;width:${box.offsetWidth}px`; box.after(probe);
  const tallest = Math.max(...C.map(c => { probe.replaceChildren(...spec(c)); return probe.offsetHeight; }));
  probe.remove(); box.style.minHeight = tallest + 'px';
}
function show(i) {
  const rows = [];
  const c = C[i];
  [...$('#chips').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  $('#spec').replaceChildren(...spec(c));
  $('#tiles').replaceChildren(...c.out.map(o => {
    const t = el('article'), im = el('img'); im.width = im.height = 448; im.loading = 'lazy'; im.alt = `${o.model} output for "${c.prompt}"`; im.src = o.img;
    t.append(im, el('h3', '', o.model), ...o.s.map((v, k) => {
      const b = bar(k, v, 2), key = o.model + k; rows.push({ bar: b, key, from: shown[key] ?? v, to: v }); return b;
    })); return t;
  }));
  slide(rows);
}
show(0);
fitSpec(); addEventListener('resize', fitSpec); document.fonts.ready.then(fitSpec);

// ---- Paired examples: Figure 3 of the paper. The last two values are the weak leg and the paper's word for it. ----
[['a tent that looks like a pyramid', ['Gemini Flash 3.1', .12, .94, .82], ['Lumina-DiMOO', .89, .93, .90], 0, 'Fails'],
 ['water that looks like a mushroom cloud', ['Lumina-DiMOO', .06, .85, .88], ['GPT Image 2', .78, .92, .89], 0, 'Fails'],
 ['a soap bubble that looks like an opal', ['Think-Then-Generate', .14, .59, .62], ['GPT Image 2', .83, .92, .77], 0, 'Fails'],
 ['a fallen tree that looks like a bridge', ['FLUX.2[klein]', .84, .64, .96], ['GPT Image 2', .86, .97, .93], 1, 'Trails'],
 ["a tofu block that looks like a Rubik's Cube", ['Gemini Flash 3.1', .74, .96, .03], ['GPT Image 2', .87, .90, .92], 2, 'Fails'],
 ['a circuit board that looks like a maze', ['Think-Then-Generate', .85, .97, .34], ['Gemini Flash 3.1', .83, .99, .85], 2, 'Fails']
].forEach(([p, bad, good, weak, tag], i) => {
  const a = el('article', 'pair'), d = el('div'); a.append(el('h3', '', cap(p)), d);
  [[bad, 'fail', 'Misses'], [good, 'pass', 'All three hold']].forEach(([m, k, t]) => {
    const x = el('div'), im = el('img'), h = el('h4', '', t), ul = el('ul', 'scores');
    im.width = im.height = 512; im.loading = 'lazy'; im.alt = `${m[0]} output for "${p}"`; im.src = `static/images/pairs/${i}_${k}.webp`;
    h.append(el('small', '', m[0]));
    LEG.forEach(([c, n], q) => { const low = k === 'fail' && q === weak, li = el('li', c + (low ? ' low' : '')); li.append(n); if (low) li.append(el('em', '', tag)); li.append(el('span', '', m[q + 1].toFixed(2))); ul.append(li); });
    x.append(im, h, ul); d.append(x);
  });
  $('#pairlist').append(a);
});

// ---- Benchmark taxonomy: counts match Tables 5 and 8 of the paper. ----
const GLOSS = {
  silhouette:'outer outline or profile',
  partial_form:'shape of one component',
  solid_geometry:'3-D primitive volume',
  orientation_stance:'how B sits, stands or leans',
  arrangement_of_multiples:'ordering of several like units',
  suspension:'how B hangs from above',
  surface_finish:'texture, sheen or finish',
  hue_match:'single dominant color',
  gradient_multitone:'multi-color transition',
  patina_weathering:'color of age or wear',
  repeating_units:'many like elements as a whole',
  nested_layering:'stacked or concentric layers',
  branching_network:'branching from one origin'
};
const AXES = {
  "form": [["silhouette", 151], ["partial_form", 19], ["solid_geometry", 14]],
  "placement": [["orientation_stance", 67], ["arrangement_of_multiples", 30], ["suspension", 29]],
  "surface": [["surface_finish", 56], ["hue_match", 54], ["gradient_multitone", 7], ["patina_weathering", 5]],
  "composition": [["repeating_units", 49], ["nested_layering", 36], ["branching_network", 32]]
};
Object.entries(AXES).forEach(([ax, rels]) => {
  const d = el('div', 'ax-' + ax), h = el('h3', '', cap(ax) + ' '); h.append(el('small', '', rels.reduce((t, r) => t + r[1], 0))); d.append(h);
  rels.forEach(([r, n]) => { const b = el('div', 'rel-row'); b.append(el('span', '', n), cap(words(r)), el('small', '', GLOSS[r])); d.append(b); });
  $('#axes').append(d);
});
$('#samples').append(...window.VSG_SAMPLES.map(([p, ax, r, channel, parts]) => {
  const c = el('article'), a = el('p'), b = el('p');
  a.append(el('strong', '', 'Intended resemblance'), cap(channel)); b.append(el('strong', '', 'Should not appear'), cap(parts.join('; ')));
  c.append(el('h3', '', cap(p)), el('p', 'where', `${cap(ax)}, ${words(r)}`), a, b); return c;
}));

// ---- Results: Table 3 of the paper. [system, family, VQAScore (not shown), CS_anchor, CS_resem, CS_bound] ----
const M = [
  ['GPT Image 2','Proprietary',.922,.670,.842,.316],
  ['Gemini Flash 3.1','Proprietary',.898,.587,.813,.290],
  ['Think-Then-Generate','CoT',.879,.548,.794,.384],
  ['Bagel-Zebra-CoT','CoT',.796,.467,.651,.493],
  ['Qwen-Image','Unified',.875,.523,.780,.389],
  ['Lumina-DiMOO','Unified',.832,.534,.703,.477],
  ['Show-o2-7B','Unified',.817,.518,.700,.451],
  ['OmniGen2','Unified',.807,.484,.678,.527],
  ['BAGEL-7B-MoT','Unified',.798,.472,.651,.488],
  ['Janus-Pro-7B','Unified',.735,.371,.564,.544],
  ['SD 3.5 Large','Diffusion',.841,.553,.730,.455],
  ['FLUX.2[klein]','Diffusion',.829,.551,.716,.482],
  ['SANA1.5-4.8B','Diffusion',.828,.541,.710,.428],
  ['Z-Image Turbo','Diffusion',.782,.431,.656,.532],
  ['FLUX.1[dev]','Diffusion',.780,.484,.624,.525],
  ['Kolors','Diffusion',.752,.379,.590,.521]
];
let key = 4, dir = -1;
function board() {
  const rows = [...M].sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0) * dir);
  $('#board tbody').replaceChildren(...rows.map(m => {
    const tr = el('tr'), th = el('th', '', m[0]); th.scope = 'row'; tr.append(th, el('td', 'family', m[1]));
    [3, 4, 5].forEach(k => { const td = el('td'); td.append(bar(k - 3, m[k], 3)); tr.append(td); });
    return tr;
  }));
  document.querySelectorAll('#board th button').forEach(b => b.parentNode.setAttribute('aria-sort', +b.dataset.k === key ? (dir < 0 ? 'descending' : 'ascending') : 'none'));
}
document.querySelectorAll('#board th button').forEach(b => b.onclick = () => { const k = +b.dataset.k; dir = k === key ? -dir : k < 2 ? 1 : -1; key = k; board(); });
board();

// ---- Tradeoff scatter, redrawn when the width changes so labels stay readable ----
const tip = $('#tip'), NAMED = ['GPT Image 2', 'Gemini Flash 3.1', 'Think-Then-Generate', 'Janus-Pro-7B'];
function scatter() {
  const W = Math.max(300, $('#scatter').clientWidth), small = W < 600, H = small ? 380 : 430, L = 46, R = 14, T = 34, B = 56;
  const x = v => L + (v - .54) / .33 * (W - L - R), y = v => H - B - (v - .26) / .31 * (H - B - T), o = [];
  const text = (X, Y, s, a = 'middle', f = '#505a6b', w = 400) => o.push(`<text x="${X}" y="${Y}" text-anchor="${a}" fill="${f}" font-weight="${w}" font-size="${small ? 13 : 15}">${s}</text>`);
  [.3, .4, .5].forEach(v => { o.push(`<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#d5d9e0"/>`); text(L - 8, y(v) + 5, v.toFixed(1), 'end'); });
  [.6, .7, .8].forEach(v => text(x(v), H - B + 21, v.toFixed(1)));
  o.push(`<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#172133"/>`);
  text(L, 16, 'Boundary: object kept out', 'start'); text(W - R, H - 8, 'Resemblance: attribute transferred', 'end');
  M.forEach((m, i) => {
    const X = x(m[4]), Y = y(m[5]), n = NAMED.indexOf(m[0]);
    o.push(`<g class="dot" tabindex="0" data-i="${i}" role="img" aria-label="${m[0]}: resemblance ${m[4].toFixed(3)}, boundary ${m[5].toFixed(3)}"><circle cx="${X}" cy="${Y}" r="15" fill="transparent"/><circle class="d" cx="${X}" cy="${Y}" r="7" fill="${n > -1 && n < 3 ? '#2b4a78' : '#7a8496'}" stroke="#ffffff" stroke-width="1.5"/></g>`);
    if (n === 3) text(X + 13, Y + 5, m[0], 'start', '#172133', 600);
    else if (n === 2) text(X + (small ? 6 : 0), Y + 27, m[0], small ? 'end' : 'middle', '#172133', 600);
    else if (n > -1) text(X - 13, Y + 5, m[0], 'end', '#172133', 600);
  });
  $('#scatter').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Scatter plot of 16 systems: higher resemblance goes with lower boundary">${o.join('')}</svg>`;
  document.querySelectorAll('.dot').forEach(g => {
    const on = () => { const m = M[g.dataset.i], r = g.getBoundingClientRect(); tip.replaceChildren(el('b', '', m[0]), el('br'), 'Resemblance ' + m[4].toFixed(3), el('br'), 'Boundary ' + m[5].toFixed(3)); tip.hidden = false;
      tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2)) + 'px'; tip.style.top = (r.top - tip.offsetHeight - 4 < 4 ? r.bottom + 4 : r.top - tip.offsetHeight - 4) + 'px'; };
    const off = () => tip.hidden = true; g.onmouseenter = g.onfocus = on; g.onmouseleave = g.onblur = off;
  });
}
scatter();
let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; scatter(); } });
addEventListener('scroll', () => tip.hidden = true, {passive: true});

$('#copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($('#bibtex').textContent); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('#bibtex')); b.textContent = 'Selected, press Ctrl+C'; } setTimeout(() => b.textContent = 'Copy BibTeX', 2000); };
})();

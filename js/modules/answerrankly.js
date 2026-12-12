/* AnswerRankly business module: local-first AEO visibility tracker.
   v1 is a manual tracker: you paste the AI answer you saw and record whether your
   brand was cited. It does NOT crawl, scrape or automate any AI engine, and it does
   not run a background service. Soft limits: Free = 1 brand, 30 checks. Pro removes
   the limits and adds multi-brand tracking and CSV export. v1 is a workbook, not a
   full B2B AEO suite: no automated crawling, no scheduled monitoring, no competitor
   tracking, no API integrations, no backend or multi-user accounts.
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }. */
export const MODULE = {
  id: 'answerrankly',
  title: 'Tracker',
  order: 70,
  async init(ctx) {
    const api = makeAnswerrankly(ctx.config, ctx);
    ctx.answerrankly = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

export function makeAnswerrankly(config, ctx) {
  const cfg = config || {};
  const FREE_CHECKS = cfg.freeChecks || 30;
  const FREE_BRANDS = cfg.freeBrands || 1;
  const MAX_BRANDS = cfg.maxBrands || 20;
  const ENGINES = ['chatgpt', 'perplexity', 'gemini', 'claude', 'other'];
  const isPro = () => Boolean(ctx && ctx.pro && ctx.pro.isPro && ctx.pro.isPro());

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function nowIso() { return new Date().toISOString(); }
  function isoDay(d) { const x = d ? new Date(d) : new Date(); return x.toISOString().slice(0, 10); }
  function ts(v) { const n = Number(v); return isFinite(n) ? n : (Date.parse(String(v || '')) || 0); }

  /* ---------- brands ---------- */

  async function listBrands() {
    return (await ctx.db.getAll('brands')).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }

  async function addBrand(rec) {
    const name = String(rec.name || '').trim();
    if (!name) return { ok: false, error: 'Enter a brand name.' };
    const existing = await listBrands();
    if (!isPro() && existing.length >= FREE_BRANDS) {
      return { ok: false, error: 'Brand limit reached (up to ' + FREE_BRANDS + ' in Free). Pro removes the limit \u2014 coming soon.' };
    }
    if (existing.length >= MAX_BRANDS) return { ok: false, error: 'Brand limit reached (' + MAX_BRANDS + ').' };
    const id = await ctx.db.add('brands', { name, createdAt: nowIso(), updatedAt: nowIso() });
    return { ok: true, id };
  }

  async function removeBrand(id) { await ctx.db.remove('brands', id); }

  /* ---------- checks ---------- */

  async function listChecks() {
    const rows = await ctx.db.getAll('checks');
    return rows.sort((a, b) => ts(b.date) - ts(a.date) || ts(b.updatedAt) - ts(a.updatedAt));
  }

  async function addCheck(rec) {
    const engine = ENGINES.includes(rec.engine) ? rec.engine : '';
    const question = String(rec.question || '').trim();
    if (!engine) return { ok: false, error: 'Choose an engine.' };
    if (!question) return { ok: false, error: 'Enter the question you asked.' };
    const brands = await listBrands();
    if (!brands.length) return { ok: false, error: 'Add a brand first.' };
    let brandId = Number(rec.brandId);
    if (!brands.find((x) => x.id === brandId)) brandId = brands[0].id;
    const count = (await listChecks()).length;
    if (!isPro() && count >= FREE_CHECKS) {
      return { ok: false, error: 'Check limit reached (up to ' + FREE_CHECKS + ' in Free). Pro removes the limit \u2014 coming soon.' };
    }
    const id = await ctx.db.add('checks', {
      engine, brandId, question,
      cited: Boolean(rec.cited),
      snippet: String(rec.snippet || '').trim(),
      link: String(rec.link || '').trim(),
      date: String(rec.date || isoDay()),
      createdAt: nowIso(), updatedAt: nowIso()
    });
    return { ok: true, id };
  }

  async function removeCheck(id) { await ctx.db.remove('checks', id); }

  /* ---------- stats ---------- */

  async function mentionRate() {
    const rows = await listChecks();
    const cited = rows.filter((r) => r.cited).length;
    return { total: rows.length, cited, rate: rows.length ? Math.round((cited / rows.length) * 1000) / 10 : 0 };
  }

  async function byEngine() {
    const rows = await listChecks();
    const map = {};
    for (const r of rows) {
      const k = r.engine || 'other';
      map[k] = map[k] || { checks: 0, cited: 0 };
      map[k].checks += 1;
      if (r.cited) map[k].cited += 1;
    }
    return Object.keys(map).sort().map((k) => ({ engine: k, checks: map[k].checks, cited: map[k].cited, rate: map[k].checks ? Math.round((map[k].cited / map[k].checks) * 1000) / 10 : 0 }));
  }

  async function byMonth(n) {
    const rows = await listChecks();
    const map = {};
    for (const r of rows) {
      const k = (r.date || '').slice(0, 7);
      map[k] = map[k] || { checks: 0, cited: 0 };
      map[k].checks += 1;
      if (r.cited) map[k].cited += 1;
    }
    return Object.keys(map).sort().slice(-(n || 6)).map((k) => ({ month: k, checks: map[k].checks, cited: map[k].cited }));
  }

  /* ---------- CSV export (Pro) ---------- */

  async function csvExport() {
    if (!isPro()) return { ok: false, error: 'CSV export is a Pro feature \u2014 coming soon.' };
    const rows = await listChecks();
    if (!rows.length) return { ok: false, error: 'No checks to export yet.' };
    const brandName = async (id) => { const b = await ctx.db.get('brands', id); return b ? b.name : ''; };
    const head = 'date,engine,brand,question,cited,snippet,link';
    const csv = [head].concat(rows.map((r) => [
      r.date, r.engine, brandName(r.brandId), r.question, r.cited ? 'yes' : 'no', r.snippet || '', r.link || ''
    ].map((v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(','))).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'answerrankly-' + isoDay() + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return { ok: true, file: 'answerrankly-' + isoDay() + '.csv', count: rows.length };
  }

  /* ---------- render ---------- */

  function svgBars(data, w, h) {
    if (!data.length) return '<p class="muted small">No checks yet.</p>';
    const max = Math.max.apply(null, data.map((d) => d.checks)) || 1;
    const bw = Math.max(10, (w - data.length * 8) / data.length);
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '">' + data.map((d, i) => {
      const bh = (d.checks / max) * (h - 24);
      const x = i * (bw + 8);
      const y = h - 10 - bh;
      return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="3" fill="var(--accent,#2563eb)" fill-opacity="0.85"/>' +
        '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (h - 24).toFixed(1) + '" text-anchor="middle" font-size="10" fill="var(--ink-2,#64748b)">' + esc(d.month || d.engine) + '</text>';
    }).join('') + '</svg>';
  }

  async function render(el) {
    const api = el.__api;
    const cfg = (el.__cfg && el.__cfg) || {};
    const pro = isPro();
    el.innerHTML =
      '<div class="panel">' +
        '<h2>Overview</h2>' +
        '<div class="cards"><div class="card"><div class="card-label">Checks</div><div class="card-value" data-x="cChecks">0</div></div>' +
        '<div class="card"><div class="card-label">Cited</div><div class="card-value" data-x="cCited">0</div></div>' +
        '<div class="card"><div class="card-label">Mention rate</div><div class="card-value" data-x="cRate">0%</div></div></div>' +
        '<p class="muted small" data-x="meta"></p>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>Log a check</h2>' +
        '<p class="muted small">You paste the AI answer you saw and record whether your brand was cited. Manual only - no crawler.</p>' +
        '<div class="row">' +
          '<label><span>Brand</span><select data-x="brand"></select></label>' +
          '<label><span>Engine</span><select data-x="engine">' + ENGINES.map((e) => '<option value="' + e + '">' + e + '</option>').join('') + '</select></label>' +
          '<label><span>Question asked</span><input data-x="question" placeholder="What is the best CRM?" /></label>' +
          '<label><span>Date</span><input data-x="date" type="date" /></label>' +
          '<label class="inline"><input data-x="cited" type="checkbox" /> Brand cited</label>' +
        '</div>' +
        '<div class="row">' +
          '<label><span>Snippet (optional)</span><input data-x="snippet" placeholder="Your brand appeared as..." /></label>' +
          '<label><span>Link (optional)</span><input data-x="link" placeholder="https://" /></label>' +
          '<button class="primary" data-x="add">Log check</button>' +
        '</div>' +
        '<p class="muted small" data-x="status"></p>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>By engine</h2>' +
        '<div data-x="engines"></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>By month</h2>' +
        '<div data-x="months"></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>Recent checks</h2>' +
        '<div data-x="list"></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>Brands</h2>' +
        '<div class="row"><input data-x="newbrand" placeholder="Brand name" /><button class="ghost" data-x="addbrand">Add brand</button></div>' +
        '<p class="muted small" data-x="brandstatus"></p>' +
        '<div data-x="blist"></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>Data</h2>' +
        '<div class="row"><button class="ghost" data-x="exp">Export CSV (Pro)</button></div>' +
        '<p class="muted small" data-x="dataStatus"></p>' +
      '</div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const show = (t) => { q('status').textContent = t || ''; };
    const showB = (t) => { q('brandstatus').textContent = t || ''; };
    const showData = (t) => { q('dataStatus').textContent = t || ''; };
    if (!pro) show('Free: up to ' + FREE_CHECKS + ' checks and ' + FREE_BRANDS + ' brand.' + (!cfg.buyoutLink ? ' Pro is coming soon.' : ' Upgrade to Pro for no limits.'));

    async function renderOverview() {
      const r = await api.mentionRate();
      q('cChecks').textContent = r.total;
      q('cCited').textContent = r.cited;
      q('cRate').textContent = r.rate + '%';
      q('meta').textContent = (pro ? 'Pro' : 'Free') + ': ' + r.total + '/' + (pro ? '\u221e' : FREE_CHECKS) + ' checks used.';
    }

    async function renderBrands() {
      const brands = await api.listBrands();
      const html = '<option value="">-- none --</option>' + brands.map((b) => '<option value="' + b.id + '">' + esc(b.name) + '</option>').join('');
      q('brand').innerHTML = html;
      q('blist').innerHTML = brands.length ? brands.map((b) =>
        '<div class="row"><span>' + esc(b.name) + '</span><button class="ghost small" data-bdel="' + b.id + '">x</button></div>'
      ).join('') : '<p class="muted small">No brands yet. Add one below.</p>';
      el.querySelectorAll('[data-bdel]').forEach((b) => b.addEventListener('click', async () => {
        await api.removeBrand(Number(b.getAttribute('data-bdel')));
        await renderBrands(); await renderOverview();
      }));
    }

    async function renderStats() {
      const eng = await api.byEngine();
      q('engines').innerHTML = eng.length ? '<table class="mini"><thead><tr><th>Engine</th><th>Checks</th><th>Cited</th><th>Rate</th></tr></thead><tbody>' +
        eng.map((e) => '<tr><td>' + esc(e.engine) + '</td><td>' + e.checks + '</td><td>' + e.cited + '</td><td>' + e.rate + '%</td></tr>').join('') + '</tbody></table>'
        : '<p class="muted small">No checks yet.</p>';
      const mon = await api.byMonth(6);
      q('months').innerHTML = svgBars(mon, 640, 140);
    }

    async function renderList() {
      const rows = (await api.listChecks()).slice(0, 20);
      const brandName = async (id) => { const b = await ctx.db.get('brands', id); return b ? b.name : ''; };
      q('list').innerHTML = rows.length ? rows.map((r) =>
        '<div class="row"><span><strong>' + esc(r.date) + '</strong> ' + esc(r.question) + ' <span class="muted small">[' + esc(r.engine) + ' \u00b7 ' + (r.cited ? 'cited' : 'not cited') + ']</span></span>' +
          '<button class="ghost small" data-del="' + r.id + '">x</button></div>'
      ).join('') : '<p class="muted small">No checks logged yet.</p>';
      el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        await api.removeCheck(Number(b.getAttribute('data-del')));
        await renderList(); await renderOverview(); await renderStats();
      }));
    }

    q('add').addEventListener('click', async () => {
      show('Saving\u2026');
      const r = await api.addCheck({
        brandId: q('brand').value, engine: q('engine').value, question: q('question').value,
        date: q('date').value, cited: q('cited').checked, snippet: q('snippet').value, link: q('link').value
      });
      show(r.ok ? 'Logged.' : r.error);
      if (r.ok) { q('question').value = ''; q('snippet').value = ''; q('link').value = ''; q('cited').checked = false; await renderList(); await renderOverview(); await renderStats(); }
    });

    q('addbrand').addEventListener('click', async () => {
      const r = await api.addBrand({ name: q('newbrand').value });
      showB(r.ok ? 'Added.' : r.error);
      if (r.ok) { q('newbrand').value = ''; await renderBrands(); }
    });

    q('exp').addEventListener('click', async () => {
      const r = await api.csvExport();
      showData(r.ok ? 'Exported ' + r.count + ' checks to ' + r.file + '.' : r.error);
    });

    await renderBrands();
    await renderOverview();
    await renderStats();
    await renderList();
  }

  return {
    FREE_CHECKS, FREE_BRANDS, listBrands, addBrand, removeBrand,
    listChecks, addCheck, removeCheck, mentionRate, byEngine, byMonth, csvExport, render
  };
}

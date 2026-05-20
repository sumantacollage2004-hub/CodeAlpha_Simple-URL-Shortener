/* ═══════════════════════════════════════════════
   SNIP — app.js
   Handles: shorten, copy, history, stats, grain
═══════════════════════════════════════════════ */

// ── Grain canvas ──────────────────────────────
(function initGrain() {
  const canvas = document.getElementById('grain');
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function draw() {
    const { width, height } = canvas;
    const img = ctx.createImageData(width, height);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      data[i] = data[i+1] = data[i+2] = v;
      data[i+3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  resize();
  draw();
  window.addEventListener('resize', () => { resize(); draw(); });
  setInterval(draw, 80);
})();


// ── DOM refs ──────────────────────────────────
const urlInput    = document.getElementById('urlInput');
const shortenBtn  = document.getElementById('shortenBtn');
const errorMsg    = document.getElementById('errorMsg');
const resultCard  = document.getElementById('resultCard');
const shortLink   = document.getElementById('shortLink');
const origUrl     = document.getElementById('origUrl');
const copyBtn     = document.getElementById('copyBtn');
const statsRow    = document.getElementById('statsRow');
const statClicks  = document.getElementById('statClicks');
const statDate    = document.getElementById('statDate');
const historyList = document.getElementById('historyList');
const refreshBtn  = document.getElementById('refreshBtn');
const totalLinks  = document.getElementById('totalLinks');
const totalClicks = document.getElementById('totalClicks');


// ── Tab switching ─────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    if (btn.dataset.tab === 'history') loadHistory();
  });
});


// ── Shorten ───────────────────────────────────
shortenBtn.addEventListener('click', doShorten);
urlInput.addEventListener('keydown', e => { if (e.key === 'Enter') doShorten(); });

async function doShorten() {
  const url = urlInput.value.trim();
  if (!url) { showError('Please enter a URL.'); return; }

  setLoading(true);
  hideError();

  try {
    const res  = await fetch('/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    const data = await res.json();

    if (!res.ok) { showError(data.error || 'Something went wrong.'); return; }

    // Show result
    shortLink.textContent = data.short_url;
    shortLink.href        = data.short_url;
    origUrl.textContent   = url.length > 70 ? url.slice(0, 67) + '…' : url;
    resultCard.classList.remove('hidden');
    statsRow.classList.add('hidden');

    // Fetch stats for this code
    fetchCodeStats(data.code);

    // Update global stats bar
    loadGlobalStats();

    // Scroll to result
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  } catch (err) {
    showError('Network error. Is the server running?');
  } finally {
    setLoading(false);
  }
}

async function fetchCodeStats(code) {
  try {
    const res  = await fetch('/api/stats/' + code);
    const data = await res.json();
    statClicks.textContent = data.clicks;
    statDate.textContent   = formatDate(data.created_at);
    statsRow.classList.remove('hidden');
  } catch (_) { /* silent */ }
}


// ── Copy ──────────────────────────────────────
copyBtn.addEventListener('click', () => {
  const text = shortLink.textContent;
  navigator.clipboard.writeText(text).then(() => {
    copyBtn.classList.add('copied');
    copyBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
    setTimeout(() => {
      copyBtn.classList.remove('copied');
      copyBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    }, 2000);
  });
});


// ── History ───────────────────────────────────
refreshBtn.addEventListener('click', loadHistory);

async function loadHistory() {
  historyList.innerHTML = '<div class="loading-state">Loading…</div>';
  try {
    const res  = await fetch('/api/stats');
    const data = await res.json();

    if (!data.length) {
      historyList.innerHTML = '<div class="empty-state">No links yet. Shorten one!</div>';
      return;
    }

    historyList.innerHTML = '';
    data.forEach((item, i) => {
      const el = document.createElement('div');
      el.className = 'history-item';
      el.style.animationDelay = (i * 0.04) + 's';
      const host = window.location.origin;
      el.innerHTML = `
        <span class="history-code">${escHtml(item.code)}</span>
        <span class="history-url" title="${escHtml(item.long_url)}">${escHtml(item.long_url)}</span>
        <div class="history-meta">
          <span class="history-clicks">${item.clicks} clicks</span>
          <span class="history-date">${formatDate(item.created_at)}</span>
        </div>
      `;
      el.querySelector('.history-code').style.cursor = 'pointer';
      el.querySelector('.history-code').addEventListener('click', () => {
        navigator.clipboard.writeText(`${host}/${item.code}`);
        el.querySelector('.history-code').textContent = '✓ Copied!';
        setTimeout(() => { el.querySelector('.history-code').textContent = item.code; }, 1500);
      });
      historyList.appendChild(el);
    });

  } catch (_) {
    historyList.innerHTML = '<div class="empty-state">Could not load history.</div>';
  }
}


// ── Global stats ──────────────────────────────
async function loadGlobalStats() {
  try {
    const res  = await fetch('/api/stats');
    const data = await res.json();
    totalLinks.textContent  = data.length;
    totalClicks.textContent = data.reduce((s, r) => s + r.clicks, 0);
  } catch (_) { /* silent */ }
}

loadGlobalStats();


// ── Helpers ───────────────────────────────────
function setLoading(on) {
  shortenBtn.classList.toggle('loading', on);
  shortenBtn.disabled = on;
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
}

function hideError() {
  errorMsg.classList.add('hidden');
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + (iso.endsWith('Z') ? '' : 'Z'));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

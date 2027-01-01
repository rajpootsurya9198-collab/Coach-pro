/* ============================================================
   COACHINGPRO v3 — Modern Clean SaaS SVG Charts & Heatmap
   Indigo (#4F46E5) & Soft Slate (#CBD5E1) palette
   ============================================================ */

function renderRevenueExpenseChart(months) {
  const rows = months.map((ym) => {
    const f = monthFinancials(ym);
    return { ym, label: monthLabel(ym).split(' ')[0], collected: f.collected, expenses: f.expenses };
  });
  const maxVal = Math.max(1000, ...rows.map((r) => Math.max(r.collected, r.expenses)));
  const W = 540, H = 205, padL = 50, padR = 14, padT = 16, padB = 30;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const groupW = chartW / Math.max(1, rows.length);
  const barW = Math.min(24, groupW * 0.30);

  const gridLines = [0, 0.5, 1].map((t) => {
    const y = padT + chartH - t * chartH;
    const val = Math.round((maxVal * t) / 100) * 100;
    const txt = val >= 1000 ? `${(val / 1000).toFixed(val % 1000 ? 1 : 0)}k` : `${val}`;
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${t === 0 ? '#E2E8F0' : '#F1F5F9'}" stroke-width="1"/>
            <text x="${padL - 8}" y="${y + 3.5}" text-anchor="end" font-size="10.5" fill="#94A3B8" font-family="JetBrains Mono, monospace">${txt}</text>`;
  }).join('');

  const bars = rows.map((r, i) => {
    const cx = padL + i * groupW + groupW / 2;
    const hCol = (r.collected / maxVal) * chartH;
    const hExp = (r.expenses / maxVal) * chartH;
    const yCol = padT + chartH - hCol;
    const yExp = padT + chartH - hExp;
    return `<g>
      <rect x="${cx - barW - 2.5}" y="${yCol}" width="${barW}" height="${Math.max(0, hCol)}" rx="5" fill="#4F46E5">
        <title>${esc(monthLabel(r.ym))} Collected: ${esc(fmtMoney(r.collected))}</title>
      </rect>
      <rect x="${cx + 2.5}" y="${yExp}" width="${barW}" height="${Math.max(0, hExp)}" rx="5" fill="#CBD5E1">
        <title>${esc(monthLabel(r.ym))} Expenses: ${esc(fmtMoney(r.expenses))}</title>
      </rect>
      <text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="11" fill="#64748B" font-weight="500" font-family="Inter, sans-serif">${esc(r.label)}</text>
    </g>`;
  }).join('');

  return `<div class="chart-box">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly fee collection versus expenses chart">
      ${gridLines}
      ${bars}
    </svg>
    <div class="chart-legend">
      <span><span class="sw" style="background:#4F46E5;"></span>Fees Collected</span>
      <span><span class="sw" style="background:#CBD5E1;"></span>Expenses</span>
    </div>
  </div>`;
}

function renderScoreTrendChart(history) {
  if (!history || !history.length) {
    return `<div class="empty-state" style="padding:18px;"><div class="sub">No scored tests yet to plot progress.</div></div>`;
  }
  const W = 460, H = 160, padL = 42, padR = 36, padT = 20, padB = 30;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const n = history.length;

  const xOf = (i) => n === 1 ? padL + chartW / 2 : padL + (i / (n - 1)) * chartW;
  const yOf = (pct) => padT + chartH - (Math.max(0, Math.min(100, pct)) / 100) * chartH;

  const grid = [0, 50, 100].map((v) => {
    const y = yOf(v);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${v === 0 ? '#E2E8F0' : '#F1F5F9'}" stroke-width="1"/>
            <text x="${padL - 8}" y="${y + 3.5}" text-anchor="end" font-size="10" fill="#94A3B8" font-family="JetBrains Mono, monospace">${v}%</text>`;
  }).join('');

  const pts = history.map((h, i) => `${xOf(i).toFixed(1)},${yOf(h.pct).toFixed(1)}`);
  const gradId = 'cpScoreGrad';
  const area = n > 1
    ? `<defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4F46E5" stop-opacity="0.18"/><stop offset="100%" stop-color="#4F46E5" stop-opacity="0"/></linearGradient></defs>
       <polygon points="${xOf(0).toFixed(1)},${padT + chartH} ${pts.join(' ')} ${xOf(n - 1).toFixed(1)},${padT + chartH}" fill="url(#${gradId})"/>
       <polyline fill="none" stroke="#4F46E5" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}"/>`
    : '';

  const nodes = history.map((h, i) => {
    const cx = xOf(i), cy = yOf(h.pct);
    const raw = String(h.name || 'Test').split('—')[0].trim();
    const shortName = raw.length > 13 ? raw.slice(0, 12).trim() + '…' : raw;
    const color = h.pct >= 80 ? '#059669' : h.pct < 50 ? '#DC2626' : '#4F46E5';
    return `<g>
      <circle cx="${cx}" cy="${cy}" r="5" fill="${color}" stroke="#FFFFFF" stroke-width="2">
        <title>${esc(h.name)}: ${h.pct}% (${fmtDate(h.date)})</title>
      </circle>
      <text x="${cx}" y="${cy - 10}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#0F172A" font-family="JetBrains Mono, monospace">${h.pct}%</text>
      <text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="#64748B" font-family="Inter, sans-serif">${esc(shortName)}</text>
    </g>`;
  }).join('');

  return `<div class="chart-box">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Student test score progress chart">
      ${grid}${area}${nodes}
    </svg>
  </div>`;
}

function renderTopicAvgBars(topicStats) {
  if (!topicStats || !topicStats.length) return '';
  return `<div style="display:grid;gap:12px;">
    ${topicStats.map((tp) => {
      const cls = tp.avgPct >= 80 ? 'sage' : tp.avgPct >= 50 ? '' : 'rust';
      return `<div>
        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px;">
          <span style="font-weight:600;color:var(--ink);">${esc(tp.name)}</span>
          <span class="mono" style="color:var(--ink-muted);">${tp.avgPct}% avg</span>
        </div>
        <div class="progress ${cls}"><span style="width:${tp.avgPct}%;"></span></div>
      </div>`;
    }).join('')}
  </div>`;
}

function renderHeatmap(batchId, year, month) {
  if (!batchId) return emptyState(ic('layers', 24), 'No batch selected', 'Create a batch to view the attendance heatmap.');
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = firstDay.getDay();
  const headers = WEEKDAYS.map((w) => `<div>${w}</div>`).join('');
  let cells = '';
  for (let i = 0; i < startOffset; i++) cells += `<div class="heat-cell heat-empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const hol = getHoliday(dateStr, batchId);
    if (hol) {
      cells += `<div class="heat-cell holiday" title="${esc(dateStr)} — Holiday: ${esc(hol.reason)}">${d}</div>`;
      continue;
    }
    const pct = dayBatchPct(batchId, dateStr);
    if (pct === null) {
      cells += `<div class="heat-cell no-data" title="${esc(dateStr)} — no attendance marked">${d}</div>`;
    } else {
      const bg = pct >= 85 ? '#059669' : pct >= 60 ? '#F59E0B' : '#EF4444';
      const fg = '#FFFFFF';
      cells += `<div class="heat-cell" style="background:${bg};color:${fg};" title="${esc(dateStr)} — ${pct}%">${d}</div>`;
    }
  }
  return `<div class="heatmap-weekdays">${headers}</div><div class="heatmap">${cells}</div>`;
}

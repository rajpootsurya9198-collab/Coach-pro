/* ============================================================
   COACHINGPRO v2 — Zero-dependency SVG Charts & Heatmap
   ============================================================ */

function renderRevenueExpenseChart(months) {
  const rows = months.map((ym) => {
    const f = monthFinancials(ym);
    return { ym, label: monthLabel(ym).split(' ')[0], collected: f.collected, expenses: f.expenses };
  });
  const maxVal = Math.max(1000, ...rows.map((r) => Math.max(r.collected, r.expenses)));
  const W = 520, H = 195, padL = 52, padR = 14, padT = 16, padB = 30;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const groupW = chartW / Math.max(1, rows.length);
  const barW = Math.min(26, groupW * 0.31);

  const gridLines = [0, 0.5, 1].map((t) => {
    const y = padT + chartH - t * chartH;
    const val = Math.round((maxVal * t) / 100) * 100;
    const txt = val >= 1000 ? `${(val / 1000).toFixed(val % 1000 ? 1 : 0)}k` : `${val}`;
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#EAE2CE" stroke-dasharray="3 3"/>
            <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#7C8090" font-family="JetBrains Mono, monospace">${txt}</text>`;
  }).join('');

  const bars = rows.map((r, i) => {
    const cx = padL + i * groupW + groupW / 2;
    const hCol = (r.collected / maxVal) * chartH;
    const hExp = (r.expenses / maxVal) * chartH;
    const yCol = padT + chartH - hCol;
    const yExp = padT + chartH - hExp;
    return `<g>
      <rect x="${cx - barW - 2}" y="${yCol}" width="${barW}" height="${Math.max(0, hCol)}" rx="4" fill="#3F7D5D">
        <title>${esc(monthLabel(r.ym))} Collected: ${esc(fmtMoney(r.collected))}</title>
      </rect>
      <rect x="${cx + 2}" y="${yExp}" width="${barW}" height="${Math.max(0, hExp)}" rx="4" fill="#C6553D" opacity="0.88">
        <title>${esc(monthLabel(r.ym))} Expenses: ${esc(fmtMoney(r.expenses))}</title>
      </rect>
      <text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="11" fill="#595D6D" font-weight="600">${esc(r.label)}</text>
    </g>`;
  }).join('');

  return `<div class="chart-box">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly fee collection versus expenses chart">
      ${gridLines}
      ${bars}
    </svg>
    <div class="chart-legend">
      <span><span class="sw" style="background:#3F7D5D;"></span>Fees Collected</span>
      <span><span class="sw" style="background:#C6553D;"></span>Expenses</span>
    </div>
  </div>`;
}

function renderScoreTrendChart(history) {
  if (!history || !history.length) {
    return `<div class="empty-state" style="padding:18px;"><div class="sub">No scored tests yet to plot progress.</div></div>`;
  }
  const W = 460, H = 158, padL = 42, padR = 36, padT = 18, padB = 30;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const n = history.length;

  const xOf = (i) => n === 1 ? padL + chartW / 2 : padL + (i / (n - 1)) * chartW;
  const yOf = (pct) => padT + chartH - (Math.max(0, Math.min(100, pct)) / 100) * chartH;

  const grid = [0, 50, 100].map((v) => {
    const y = yOf(v);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#EAE2CE" stroke-dasharray="3 3"/>
            <text x="${padL - 7}" y="${y + 3.5}" text-anchor="end" font-size="10" fill="#7C8090" font-family="JetBrains Mono, monospace">${v}%</text>`;
  }).join('');

  const pts = history.map((h, i) => `${xOf(i).toFixed(1)},${yOf(h.pct).toFixed(1)}`);
  const area = n > 1
    ? `<polygon points="${padL},${padT + chartH} ${pts.join(' ')} ${xOf(n - 1).toFixed(1)},${padT + chartH}" fill="rgba(232,163,61,0.16)"/>
       <polyline fill="none" stroke="#1F3D33" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}"/>`
    : '';

  const nodes = history.map((h, i) => {
    const cx = xOf(i), cy = yOf(h.pct);
    const raw = String(h.name || 'Test').split('—')[0].trim();
    const shortName = raw.length > 13 ? raw.slice(0, 12).trim() + '…' : raw;
    const color = h.pct >= 80 ? '#3F7D5D' : h.pct < 50 ? '#C6553D' : '#E8A33D';
    return `<g>
      <circle cx="${cx}" cy="${cy}" r="5" fill="${color}" stroke="#fff" stroke-width="2">
        <title>${esc(h.name)}: ${h.pct}% (${fmtDate(h.date)})</title>
      </circle>
      <text x="${cx}" y="${cy - 9}" text-anchor="middle" font-size="10" font-weight="700" fill="#1F3D33" font-family="JetBrains Mono, monospace">${h.pct}%</text>
      <text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#595D6D">${esc(shortName)}</text>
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
  return `<div style="display:grid;gap:10px;">
    ${topicStats.map((tp) => {
      const cls = tp.avgPct >= 80 ? '' : tp.avgPct >= 50 ? 'amber' : 'rust';
      return `<div>
        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
          <span style="font-weight:600;color:var(--ink);">${esc(tp.name)}</span>
          <span class="mono" style="color:var(--ink-soft);">${tp.avgPct}% avg</span>
        </div>
        <div class="progress ${cls}"><span style="width:${tp.avgPct}%;"></span></div>
      </div>`;
    }).join('')}
  </div>`;
}

function renderHeatmap(batchId, year, month) {
  if (!batchId) return emptyState('◌', 'No batch selected', 'Create a batch to view the attendance heatmap.');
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
      const bg = pct >= 85 ? 'var(--sage)' : pct >= 60 ? 'var(--amber)' : 'var(--rust)';
      const fg = pct >= 60 && pct < 85 ? 'var(--board-dark)' : '#fff';
      cells += `<div class="heat-cell" style="background:${bg};color:${fg};" title="${esc(dateStr)} — ${pct}%">${d}</div>`;
    }
  }
  return `<div class="heatmap-weekdays">${headers}</div><div class="heatmap">${cells}</div>`;
}

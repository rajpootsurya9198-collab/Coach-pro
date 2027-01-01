/* ============================================================
   COACHINGPRO v3 — Operations Views (Modern Clean SaaS UI)
   Fees & Expenses, Attendance, Homework, Tests & Analytics
   ============================================================ */

/* ---------------- FEES, LEDGER & EXPENSES ---------------- */
function renderFees() {
  const a = acct();
  const q = ui.feeSearch.toLowerCase();
  const enriched = a.students.map((s) => ({ s, f: studentFeeSummary(s) }));
  const paidList = enriched.filter((x) => x.f.status === 'paid');
  const pendingList = enriched.filter((x) => x.f.status !== 'paid');
  const pendingAmt = pendingList.reduce((sum, x) => sum + x.f.balance, 0);
  const fin = monthFinancials(ui.expenseMonth);
  const txList = allPayments().filter((p) => !q || p.studentName.toLowerCase().includes(q) || (p.receiptNo || '').toLowerCase().includes(q) || (p.mode || '').toLowerCase().includes(q));
  const expList = a.expenses.filter((e) => monthKeyOf(e.date) === ui.expenseMonth).sort((x, y) => (y.date || '').localeCompare(x.date || ''));

  const listMatches = (x) => !q || x.s.name.toLowerCase().includes(q) || (x.s.rollNo || '').toLowerCase().includes(q);
  const monShort = monthLabel(ui.expenseMonth).split(' ')[0];

  return `
  <div class="topbar">
    <div><h1>Fees &amp; Expenses</h1><div class="subtitle">Partial payments, receipt ledger, UPI reminders &amp; monthly profit</div></div>
    <div class="topbar-actions">
      <button class="btn btn-ghost btn-sm" id="exportFeesCsv">${ic('download', 14)} Ledger CSV</button>
      ${a.settings.gstEnabled ? `<button class="btn btn-ghost btn-sm" id="exportGstr1Btn">${ic('fileText', 14)} GSTR-1 CSV</button>` : ''}
      <button class="btn btn-ghost btn-sm" id="addExpenseBtn">${ic('plus', 14)} Expense</button>
      ${pendingList.length ? `<button class="btn btn-primary btn-sm" id="sendAllPendingBtn">${ic('wa', 14)} Remind Pending (${pendingList.length})</button>` : ''}
    </div>
  </div>

  <div class="grid grid-4 section-gap">
    ${statCard(`Collected (${monShort})`, fmtMoney(fin.collected), `${fin.txCount} transaction${fin.txCount === 1 ? '' : 's'}`, 'wallet', 'success')}
    ${statCard('Pending Dues', fmtMoney(pendingAmt), `${pendingList.length} student${pendingList.length === 1 ? '' : 's'}`, 'alert', 'danger')}
    ${statCard(`Expenses (${monShort})`, fmtMoney(fin.expenses), `${expList.length} item${expList.length === 1 ? '' : 's'}`, 'receipt', 'slate')}
    ${statCard('Net Profit', fmtMoney(fin.profit), fin.collected ? `${Math.round((fin.profit / fin.collected) * 100)}% margin` : '—', fin.profit >= 0 ? 'trendUp' : 'trendDown', fin.profit >= 0 ? '' : 'danger')}
  </div>

  <div class="tabbar">
    <div class="tab ${ui.feeTab === 'pending' ? 'active' : ''}" data-feetab="pending">Pending &amp; Partial (${pendingList.length})</div>
    <div class="tab ${ui.feeTab === 'paid' ? 'active' : ''}" data-feetab="paid">Paid (${paidList.length})</div>
    <div class="tab ${ui.feeTab === 'ledger' ? 'active' : ''}" data-feetab="ledger">Transactions (${allPayments().length})</div>
    <div class="tab ${ui.feeTab === 'expenses' ? 'active' : ''}" data-feetab="expenses">Expenses &amp; Profit</div>
  </div>

  ${(ui.feeTab === 'pending' || ui.feeTab === 'paid' || ui.feeTab === 'ledger') ? `
    <div class="filter-bar">
      <input class="search-box" id="feeSearchInput" placeholder="Search student, receipt, mode..." value="${esc(ui.feeSearch)}"/>
    </div>
  ` : ''}

  ${ui.feeTab === 'pending' ? `
    <div class="card">
      ${pendingList.filter(listMatches).map(({ s, f }) => `
        <div class="list-row">
          <div class="who clickable" data-openstudent="${s.id}">
            <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
            <div>
              <div class="name">${esc(s.name)}</div>
              <div class="submeta">${esc(batchById(s.batchId)?.name || 'Unassigned')} · Net ${fmtMoney(f.netFee)} · Paid ${fmtMoney(f.totalPaid)} · <strong style="color:var(--danger);">Due ${fmtMoney(f.balance)}</strong>${s.deadlineDate ? ' · ' + (f.expired ? 'was due ' : 'due ') + fmtDateShort(s.deadlineDate) : ''}</div>
            </div>
          </div>
          <div class="row-actions">
            <span class="stamp ${f.status === 'partial' ? 'stamp-partial' : 'stamp-unpaid'}">${f.status}</span>
            <button class="btn btn-primary btn-xs" data-recordpay="${s.id}">${ic('plus', 12)} Record Payment</button>
            <button class="icon-btn wa" title="WhatsApp reminder with UPI link" data-wa-student="${s.id}">${ic('wa', 14)}</button>
            ${f.latestPayment ? `<button class="icon-btn" title="Latest Receipt PDF" data-openreceipt="${s.id}:${f.latestPayment.id}">${ic('receipt', 14)}</button>` : ''}
          </div>
        </div>
      `).join('') || emptyState(ic('check', 26), 'No pending fees', 'Everyone is paid up for this cycle.')}
    </div>
  ` : ''}

  ${ui.feeTab === 'paid' ? `
    <div class="card">
      ${paidList.filter(listMatches).map(({ s, f }) => `
        <div class="list-row">
          <div class="who clickable" data-openstudent="${s.id}">
            <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
            <div>
              <div class="name">${esc(s.name)}</div>
              <div class="submeta">${esc(batchById(s.batchId)?.name || 'Unassigned')} · Paid ${fmtMoney(f.totalPaid)}${f.discount ? ' (disc ' + fmtMoney(f.discount) + ')' : ''}${s.deadlineDate ? ' · valid till ' + fmtDate(s.deadlineDate) : ''}</div>
            </div>
          </div>
          <div class="row-actions">
            <span class="stamp stamp-paid">paid</span>
            <button class="btn btn-ghost btn-xs" data-recordpay="${s.id}">${ic('plus', 12)} Renew</button>
            ${f.latestPayment ? `<button class="icon-btn" title="Receipt PDF" data-openreceipt="${s.id}:${f.latestPayment.id}">${ic('receipt', 14)}</button>` : ''}
            <button class="icon-btn wa" title="WhatsApp reminder" data-wa-student="${s.id}">${ic('wa', 14)}</button>
          </div>
        </div>
      `).join('') || emptyState(ic('wallet', 26), 'No paid students yet', 'Record a fee payment to see students here.')}
    </div>
  ` : ''}

  ${ui.feeTab === 'ledger' ? `
    <div class="card">
      ${txList.length ? `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>Receipt</th><th>Date</th><th>Student</th><th>Mode</th><th>Amount</th><th>Note</th><th style="text-align:right;">Actions</th></tr></thead>
        <tbody>
          ${txList.map((p) => `<tr>
            <td class="mono" style="font-weight:600;color:var(--ink);">${esc(p.receiptNo || '—')}</td>
            <td class="mono">${fmtDateShort(p.date)}</td>
            <td><span style="cursor:pointer;font-weight:600;color:var(--brand);" data-openstudent="${p.studentId}">${esc(p.studentName)}</span></td>
            <td><span class="pill-chip slate">${esc(p.mode || 'Cash')}</span></td>
            <td class="mono" style="font-weight:600;color:var(--success);">${fmtMoney(p.amount)}</td>
            <td style="font-size:12px;">${esc(p.note || '—')}</td>
            <td style="text-align:right;white-space:nowrap;">
              <button class="btn btn-ghost btn-xs" data-openreceipt="${p.studentId}:${p.id}">PDF</button>
              <button class="btn btn-rust btn-xs" data-delpayment="${p.studentId}:${p.id}">Void</button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table></div>` : emptyState(ic('receipt', 26), 'No transactions yet', 'Every payment recorded will appear here with a receipt number.')}
    </div>
  ` : ''}

  ${ui.feeTab === 'expenses' ? `
    <div class="grid grid-main-side section-gap">
      <div class="card">
        <div class="card-title"><span>Revenue vs Expenses (6 Months)</span></div>
        ${renderRevenueExpenseChart(lastNMonths(6))}
      </div>
      <div class="card">
        <div class="card-title"><span>Filter Month</span></div>
        <div class="field"><label>Select Month</label><input type="month" id="expenseMonthPick" value="${ui.expenseMonth}"/></div>
        <div class="list-row"><span class="submeta">Collected</span><strong class="mono" style="color:var(--success);">${fmtMoney(fin.collected)}</strong></div>
        <div class="list-row"><span class="submeta">Total Expenses</span><strong class="mono" style="color:var(--danger);">${fmtMoney(fin.expenses)}</strong></div>
        <div class="list-row"><span class="submeta">Net Profit</span><strong class="mono" style="color:${fin.profit >= 0 ? 'var(--ink)' : 'var(--danger)'};">${fmtMoney(fin.profit)}</strong></div>
        <button class="btn btn-ghost btn-sm btn-full" id="exportExpensesCsv" style="margin-top:10px;">${ic('download', 14)} Export Expenses CSV</button>
      </div>
    </div>
    <div class="card">
      <div class="card-title">
        <span>Expenses — ${monthLabel(ui.expenseMonth)}</span>
        <button class="btn btn-primary btn-sm" id="addExpenseBtn2">${ic('plus', 14)} Add Expense</button>
      </div>
      ${expList.length ? `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th></th></tr></thead>
        <tbody>
          ${expList.map((e) => `<tr>
            <td class="mono">${fmtDateShort(e.date)}</td>
            <td><span class="pill-chip">${esc(e.category)}</span></td>
            <td><strong style="color:var(--ink);">${esc(e.title)}</strong>${e.note ? `<div style="font-size:11.5px;color:var(--ink-muted);">${esc(e.note)}</div>` : ''}</td>
            <td class="mono" style="font-weight:600;color:var(--danger);">${fmtMoney(e.amount)}</td>
            <td style="text-align:right;white-space:nowrap;">
              <button class="icon-btn" data-editexpense="${e.id}" title="Edit">${ic('edit', 14)}</button>
              <button class="icon-btn danger" data-delexpense="${e.id}" title="Delete">${ic('trash', 14)}</button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table></div>` : emptyState(ic('receipt', 26), 'No expenses recorded', `Add rent, salaries, or bills for ${monthLabel(ui.expenseMonth)}.`)}
    </div>
  ` : ''}`;
}

/* ---------------- ATTENDANCE ---------------- */
function renderAttendance() {
  const as = autoSend();
  return `
  <div class="topbar">
    <div><h1>Attendance</h1><div class="subtitle">Daily roll-call, holiday exclusions, heatmaps &amp; parent alerts</div></div>
    <div class="topbar-actions">
      <button class="btn btn-ghost btn-sm" id="printRegisterBtn">${ic('printer', 14)} Print Register</button>
      <button class="btn btn-ghost btn-sm" id="markHolidayBtn">${ic('sun', 14)} Mark Holiday</button>
      <button class="btn btn-ghost btn-sm" id="exportAttCsv">${ic('download', 14)} Month CSV</button>
    </div>
  </div>
  <div class="card section-gap">
    <div class="card-title" style="margin-bottom:8px;"><span class="ct-left"><span class="stat-ic" style="width:26px;height:26px;">${ic('clock', 14)}</span> Scheduled Daily Report Reminder</span></div>
    <p style="font-size:12.5px;color:var(--ink-muted);margin:0 0 12px;">While this tab is open, CoachingPro opens a one-tap WhatsApp send queue at your chosen time for today's marked students.</p>
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
      <label style="display:flex;align-items:center;gap:7px;font-size:13px;cursor:pointer;font-weight:500;">
        <input type="checkbox" id="autoSendEnabled" ${as.enabled ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--brand);"/> Enable
      </label>
      <input type="time" id="autoSendTime" class="input-inline" value="${esc(as.time)}" style="width:auto;"/>
      <button class="btn btn-primary btn-sm" id="saveAutoSend">Save</button>
      ${as.enabled ? `<span class="pill-chip sage">Active · ${esc(as.time)} daily</span>` : ''}
    </div>
  </div>
  <div class="tabbar">
    <div class="tab ${ui.attTab === 'mark' ? 'active' : ''}" data-atttab="mark">Mark Attendance</div>
    <div class="tab ${ui.attTab === 'qr' ? 'active' : ''}" data-atttab="qr">${ic('qr', 13)} Scan QR</div>
    <div class="tab ${ui.attTab === 'reports' ? 'active' : ''}" data-atttab="reports">Batch Reports &amp; Heatmap</div>
    <div class="tab ${ui.attTab === 'holidays' ? 'active' : ''}" data-atttab="holidays">Holidays (${Object.keys(acct().holidays || {}).length})</div>
  </div>
  ${ui.attTab === 'mark' ? renderAttMark() : ui.attTab === 'qr' ? renderQrScanTab() : ui.attTab === 'reports' ? renderAttReports() : renderHolidaysTab()}`;
}

function renderAttMark() {
  const batches = visibleBatches();
  const bId = (ui.reportBatch && batches.some((b) => b.id === ui.reportBatch)) ? ui.reportBatch : (batches[0] ? batches[0].id : '');
  const batchOptions = batches.map((b) => `<option value="${b.id}" ${bId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
  const studs = bId ? studentsInBatch(bId) : [];
  const day = acct().attendance[ui.attDate] || {};
  const marked = studs.filter((s) => day[s.id]).length;
  const hol = getHoliday(ui.attDate, bId);

  return `
  <div class="card section-gap">
    <div class="field-row">
      <div class="field" style="margin-bottom:0;"><label>Date</label><input type="date" id="attDatePick" value="${ui.attDate}"/></div>
      <div class="field" style="margin-bottom:0;"><label>Batch</label><select id="attBatchPick">${batchOptions || '<option value="">No batches yet</option>'}</select></div>
    </div>
    ${hol ? `<div class="list-row" style="margin-top:12px;background:var(--surface-2);border-color:var(--border-strong);">
      <span><strong>Holiday / Class Cancelled:</strong> ${esc(hol.reason)} — excluded from attendance %.</span>
      <button class="btn btn-ghost btn-xs" data-delholiday="${ui.attDate}">Remove Holiday</button>
    </div>` : ''}
  </div>
  ${studs.length ? `
    <div class="card">
      <div class="card-title">
        <span>${fmtDate(ui.attDate)} — ${marked}/${studs.length} marked</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-sage btn-xs" id="markAllPresentBtn" data-batch="${bId}">${ic('check', 12)} Mark All Present</button>
          <button class="btn btn-ghost btn-xs" id="clearDayAttBtn" data-batch="${bId}">Clear</button>
        </div>
      </div>
      ${studs.map((s) => {
        const v = day[s.id];
        return `<div class="list-row">
          <div class="who">
            <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
            <div><div class="name">${esc(s.name)}</div><div class="submeta">${s.rollNo ? 'Roll ' + esc(s.rollNo) : esc(batchById(s.batchId)?.name || '')}</div></div>
          </div>
          <div class="status-btns">
            <button type="button" class="${v === 'present' ? 'active-present' : ''}" data-mark="${s.id}" data-val="present">Present</button>
            <button type="button" class="${v === 'absent' ? 'active-absent' : ''}" data-mark="${s.id}" data-val="absent">Absent</button>
            <button type="button" class="${v === 'late' ? 'active-late' : ''}" data-mark="${s.id}" data-val="late">Late</button>
          </div>
        </div>`;
      }).join('')}
    </div>
    <div style="margin-top:14px;display:flex;gap:9px;flex-wrap:wrap;">
      <button class="btn btn-primary" id="sendDailyReportBtn">${ic('wa', 14)} Send Daily Report Queue</button>
      <button class="btn btn-rust" id="sendAbsentOnlyBtn">${ic('alert', 14)} Alert Absent Parents Only</button>
      <button class="btn btn-ghost" id="exportAttBtn">${ic('share', 14)} Share Text Summary</button>
    </div>
  ` : emptyState(ic('users', 26), 'No students in this batch', 'Add students to this batch before marking attendance.')}`;
}

function renderAttReports() {
  const batches = visibleBatches();
  const bId = (ui.reportBatch && batches.some((b) => b.id === ui.reportBatch)) ? ui.reportBatch : (batches[0] ? batches[0].id : '');
  const batchOptions = batches.map((b) => `<option value="${b.id}" ${bId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
  const studs = bId ? studentsInBatch(bId) : [];
  const monthKey = `${ui.heatYear}-${String(ui.heatMonth + 1).padStart(2, '0')}`;
  const flags = bId ? attendanceTrendFlags(bId) : [];

  return `
  <div class="card section-gap">
    <div class="field-row">
      <div class="field" style="margin-bottom:0;"><label>Batch</label><select id="reportBatchPick">${batchOptions || '<option value="">No batches yet</option>'}</select></div>
      <div class="field" style="margin-bottom:0;"><label>Month</label><input type="month" id="reportMonthPick" value="${monthKey}"/></div>
    </div>
  </div>
  ${flags.length ? `<div class="alert-banner section-gap">
    <h3><span class="stat-ic danger" style="width:26px;height:26px;">${ic('alert', 14)}</span> Attendance Dropping — ${flags.length} student${flags.length === 1 ? '' : 's'}</h3>
    ${flags.map((f) => `<div class="alert-item"><span><strong>${esc(f.name)}</strong></span><span class="mono" style="font-weight:600;color:var(--danger);">${f.priorPct !== null ? f.priorPct + '% → ' : ''}${f.recentPct}%</span></div>`).join('')}
  </div>` : ''}
  <div class="grid grid-2">
    <div class="card">
      <div class="card-title">Student Attendance — ${monthLabel(monthKey)}</div>
      ${studs.map((s) => {
        const stat = monthAttendanceStats(s.id, ui.heatYear, ui.heatMonth);
        return `<div class="list-row">
          <div class="who clickable" data-openstudent="${s.id}">
            <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
            <div><div class="name">${esc(s.name)}</div><div class="submeta">P:${stat.present} · A:${stat.absent} · L:${stat.late}</div></div>
          </div>
          <span class="pct-badge ${stat.pct >= 85 ? 'pct-good' : stat.pct >= 60 ? 'pct-mid' : 'pct-low'}">${stat.pct}%</span>
        </div>`;
      }).join('') || emptyState(ic('users', 26), 'No students in this batch', '')}
    </div>
    <div class="card">
      <div class="card-title">Monthly Heatmap</div>
      ${renderHeatmap(bId, ui.heatYear, ui.heatMonth)}
      <div class="chart-legend" style="margin-top:12px;">
        <span><span class="sw" style="background:#059669;"></span>≥85%</span>
        <span><span class="sw" style="background:#F59E0B;"></span>60–84%</span>
        <span><span class="sw" style="background:#EF4444;"></span>&lt;60%</span>
        <span><span class="sw" style="background:#CBD5E1;"></span>Holiday</span>
      </div>
    </div>
  </div>`;
}

function renderHolidaysTab() {
  const hols = acct().holidays || {};
  const entries = Object.entries(hols).sort((a, b) => b[0].localeCompare(a[0]));
  return `<div class="card">
    <div class="card-title">
      <span>Holidays &amp; Cancelled Classes</span>
      <button class="btn btn-primary btn-sm" id="markHolidayBtn2">${ic('plus', 14)} Add Holiday</button>
    </div>
    <p style="font-size:12.5px;color:var(--ink-muted);margin:0 0 12px;">Marked holidays are excluded from attendance percentages, drop warnings, and shown distinctly on the monthly heatmap.</p>
    ${entries.length ? entries.map(([ds, h]) => {
      const scope = (!h.batchIds || !h.batchIds.length)
        ? 'All batches'
        : h.batchIds.map((id) => batchById(id)?.name || 'Batch').join(', ');
      return `<div class="list-row">
        <div>
          <div class="name">${esc(h.reason)}</div>
          <div class="submeta mono">${fmtDate(ds)} · ${esc(scope)}</div>
        </div>
        <button class="btn btn-rust btn-xs" data-delholiday="${ds}">Remove</button>
      </div>`;
    }).join('') : emptyState(ic('sun', 26), 'No holidays added', 'Add festival holidays or cancelled classes to keep stats accurate.')}
  </div>`;
}

/* ---------------- HOMEWORK TRACKER ---------------- */
function renderHomework() {
  const a = acct();
  const batches = visibleBatches();
  const allowedIds = new Set(batches.map((b) => b.id));
  const list = a.homework
    .filter((h) => allowedIds.has(h.batchId))
    .filter((h) => !ui.hwBatchFilter || h.batchId === ui.hwBatchFilter)
    .sort((x, y) => (y.dueDate || '').localeCompare(x.dueDate || ''));

  const active = ui.hwActiveId ? a.homework.find((h) => h.id === ui.hwActiveId) : null;
  if (active && allowedIds.has(active.batchId)) {
    const studs = studentsInBatch(active.batchId);
    const doneCount = studs.filter((s) => active.status && active.status[s.id] === 'done').length;
    const pct = studs.length ? Math.round((doneCount / studs.length) * 100) : 0;
    return `
    <div class="topbar">
      <div>
        <div class="back-link" id="backToHw">${ic('arrowLeft', 14)} All Homework</div>
        <h1>${esc(active.title)}</h1>
        <div class="subtitle">${esc(batchById(active.batchId)?.name || '')} · ${esc(active.subject || 'General')} · Due ${fmtDate(active.dueDate)}</div>
      </div>
      <div class="topbar-actions">
        <button class="btn btn-ghost btn-sm" id="editHwBtn" data-edithw="${active.id}">${ic('edit', 14)} Edit</button>
        <button class="btn btn-rust btn-sm" id="delHwBtn" data-delhw="${active.id}">${ic('trash', 14)} Delete</button>
        <button class="btn btn-primary btn-sm" id="remindPendingHwBtn">${ic('wa', 14)} Remind Pending</button>
      </div>
    </div>
    ${active.description ? `<div class="card section-gap"><p style="margin:0;color:var(--ink-soft);">${esc(active.description)}</p></div>` : ''}
    <div class="card">
      <div class="card-title">
        <span>Submission Status — ${doneCount}/${studs.length} done (${pct}%)</span>
        <button class="btn btn-sage btn-xs" id="markAllHwDoneBtn">${ic('check', 12)} Mark All Done</button>
      </div>
      <div class="progress ${pct >= 80 ? 'sage' : ''} section-gap"><span style="width:${pct}%;"></span></div>
      ${studs.map((s) => {
        const st = (active.status && active.status[s.id]) || 'pending';
        return `<div class="list-row">
          <div class="who">
            <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
            <div><div class="name">${esc(s.name)}</div><div class="submeta">${s.rollNo ? 'Roll ' + esc(s.rollNo) : ''}</div></div>
          </div>
          <div class="status-btns">
            <button type="button" class="${st === 'done' ? 'active-done' : ''}" data-hwmark="${s.id}" data-val="done">Done</button>
            <button type="button" class="${st === 'late' ? 'active-late' : ''}" data-hwmark="${s.id}" data-val="late">Late</button>
            <button type="button" class="${st === 'pending' ? 'active-pending' : ''}" data-hwmark="${s.id}" data-val="pending">Pending</button>
          </div>
        </div>`;
      }).join('') || emptyState(ic('users', 26), 'No students in this batch', 'Add students to track homework.')}
    </div>`;
  }

  return `
  <div class="topbar">
    <div><h1>Homework</h1><div class="subtitle">Assign daily work, tick submissions &amp; nudge parents on pending tasks</div></div>
    <button class="btn btn-primary btn-sm" id="addHwBtn">${ic('plus', 14)} New Assignment</button>
  </div>
  <div class="filter-bar">
    <select id="hwBatchFilter">
      <option value="">All Batches</option>
      ${batches.map((b) => `<option value="${b.id}" ${ui.hwBatchFilter === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
    </select>
  </div>
  <div class="grid grid-3">
    ${list.map((h) => {
      const studs = studentsInBatch(h.batchId);
      const done = studs.filter((s) => h.status && h.status[s.id] === 'done').length;
      const pct = studs.length ? Math.round((done / studs.length) * 100) : 0;
      const overdue = h.dueDate && h.dueDate < todayStr() && done < studs.length;
      return `<div class="entity-card" data-openhw="${h.id}">
        <div class="swatch-row">
          <div class="swatch">${esc((h.subject || h.title || 'H')[0].toUpperCase())}</div>
          ${overdue ? `<span class="stamp stamp-unpaid">overdue</span>` : `<span class="stamp ${pct === 100 ? 'stamp-paid' : 'stamp-due'}">${pct}%</span>`}
        </div>
        <h3>${esc(h.title)}</h3>
        <div class="meta">${esc(batchById(h.batchId)?.name || '—')} · ${esc(h.subject || 'General')}</div>
        <div class="meta">Due ${fmtDate(h.dueDate)}</div>
        <div class="progress ${pct >= 80 ? 'sage' : pct >= 40 ? '' : 'rust'}"><span style="width:${pct}%;"></span></div>
        <div class="foot-row"><span>${done}/${studs.length} done</span></div>
      </div>`;
    }).join('') || `<div style="grid-column:1/-1;">${emptyState(ic('book', 28), 'No assignments yet', 'Click "New Assignment" to track homework completion.')}</div>`}
  </div>`;
}

/* ---------------- TESTS & ANALYTICS ---------------- */
function renderTests() {
  const batches = visibleBatches();
  const allowed = new Set(batches.map((b) => b.id));
  const list = tests().filter((t) => allowed.has(t.batchId)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return `
  <div class="topbar">
    <div><h1>Tests &amp; Analytics</h1><div class="subtitle">${list.length} test${list.length === 1 ? '' : 's'} with topic breakdowns, ranks &amp; PDF reports</div></div>
    <button class="btn btn-primary btn-sm" id="addTestBtn">${ic('plus', 14)} New Test</button>
  </div>
  <div class="grid grid-3">
    ${list.map((t) => {
      const b = batchById(t.batchId);
      const an = testAnalytics(t.id);
      return `<div class="entity-card" data-test="${t.id}">
        <div class="swatch-row">
          <div class="swatch">${esc((t.name[0] || 'T').toUpperCase())}</div>
          <span class="pct-badge ${an.count ? (an.avg >= 75 ? 'pct-good' : an.avg >= 50 ? 'pct-mid' : 'pct-low') : ''}">${an.count ? an.avg + '% avg' : 'New'}</span>
        </div>
        <h3>${esc(t.name)}</h3>
        <div class="meta">${esc(b ? b.name : 'Unassigned')} · ${fmtDate(t.date)}</div>
        <div class="foot-row">
          <span>${t.topics.length} topic${t.topics.length === 1 ? '' : 's'}</span>
          <span>${an.maxTotal} max</span>
          <span>${an.count} scored</span>
        </div>
      </div>`;
    }).join('') || `<div style="grid-column:1/-1;">${emptyState(ic('award', 28), 'No tests yet', 'Click "New Test" to add topics, enter marks, and generate PDF reports.')}</div>`}
  </div>`;
}

function renderTestDetail(testId) {
  const t = testById(testId);
  if (!t) { ui.activeTest = null; return renderTests(); }
  const studs = studentsInBatch(t.batchId);
  const an = testAnalytics(testId);
  const weakRecurring = recurringWeakTopics(t.batchId, true).slice(0, 5);

  return `
  <div class="topbar">
    <div>
      <div class="back-link" id="backToTests">${ic('arrowLeft', 14)} All Tests</div>
      <h1>${esc(t.name)}</h1>
      <div class="subtitle">${esc(batchById(t.batchId)?.name || 'Unassigned')} · ${fmtDate(t.date)} · Max ${an.maxTotal} marks</div>
    </div>
    <div class="topbar-actions">
      <button class="btn btn-ghost btn-sm" id="exportTestCsv">${ic('download', 14)} CSV</button>
      <button class="btn btn-rust btn-sm" id="delTestBtn" data-deltest="${t.id}">${ic('trash', 14)} Delete</button>
    </div>
  </div>

  <div class="grid grid-4 section-gap">
    ${statCard('Class Average', an.count ? an.avg + '%' : '—', '', 'award', '')}
    ${statCard('Highest', an.count ? `${an.high}/${an.maxTotal}` : '—', '', 'trendUp', 'success')}
    ${statCard('Lowest', an.count ? `${an.low}/${an.maxTotal}` : '—', '', 'trendDown', 'danger')}
    ${statCard('Pass Rate (≥40%)', an.count ? an.passRate + '%' : '—', '', 'checkSquare', 'warning')}
  </div>

  <div class="tabbar">
    <div class="tab ${ui.testTab === 'scores' ? 'active' : ''}" data-testtab="scores">Enter Marks &amp; Reports</div>
    <div class="tab ${ui.testTab === 'analytics' ? 'active' : ''}" data-testtab="analytics">Leaderboard &amp; Topics</div>
  </div>

  ${ui.testTab === 'scores' ? `
    <div class="card">
      ${studs.map((s) => {
        const sc = scoresFor(t.id, s.id);
        const pct = sc && an.maxTotal ? Math.round((sc.total / an.maxTotal) * 100) : null;
        return `<div class="list-row">
          <div class="who clickable" data-openstudent="${s.id}">
            <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
            <div>
              <div class="name">${esc(s.name)}</div>
              <div class="submeta">${sc ? `${sc.total} / ${an.maxTotal} marks` : 'Not scored yet'}</div>
            </div>
          </div>
          <div class="row-actions">
            ${pct !== null ? `<span class="pct-badge ${pct >= 80 ? 'pct-good' : pct >= 50 ? 'pct-mid' : 'pct-low'}">${pct}%</span>` : ''}
            <button class="btn btn-ghost btn-sm" data-entermarks="${s.id}">${sc ? 'Edit Marks' : 'Enter Marks'}</button>
            ${sc ? `<button class="btn btn-primary btn-sm" data-genreport="${s.id}">${ic('receipt', 13)} Report</button>` : ''}
          </div>
        </div>`;
      }).join('') || emptyState(ic('users', 26), 'No students in this batch', 'Add students to this batch first.')}
    </div>
  ` : `
    <div class="grid grid-2">
      <div class="card">
        <div class="card-title">Ranked Leaderboard</div>
        ${an.entries.length ? an.entries.map((e) => `<div class="list-row">
          <div class="who">
            <div class="avatar" style="${e.rank === 1 ? 'background:var(--brand);color:#fff;' : ''}">#${e.rank}</div>
            <div><div class="name">${esc(e.name)}</div><div class="submeta mono">${e.total} / ${e.maxTotal}</div></div>
          </div>
          <span class="pct-badge ${e.pct >= 80 ? 'pct-good' : e.pct >= 50 ? 'pct-mid' : 'pct-low'}">${e.pct}%</span>
        </div>`).join('') : emptyState(ic('award', 26), 'No marks entered yet', 'Score students on the first tab to build the leaderboard.')}
      </div>
      <div style="display:grid;gap:16px;align-content:start;">
        <div class="card">
          <div class="card-title">Topic-wise Class Average</div>
          ${an.count ? renderTopicAvgBars(an.topicStats) : emptyState(ic('award', 22), 'Waiting for scores', '')}
        </div>
        <div class="card">
          <div class="card-title">Recurring Weak Topics (Batch)</div>
          ${weakRecurring.length ? weakRecurring.map((w) => `<div class="list-row">
            <span><strong>${esc(w.topic)}</strong> <span class="submeta">· ${w.hits} hit${w.hits === 1 ? '' : 's'}</span></span>
            <span class="pct-badge pct-low">${w.avgPct}%</span>
          </div>`).join('') : emptyState(ic('check', 22), 'None flagged yet', '')}
        </div>
      </div>
    </div>
  `}`;
}

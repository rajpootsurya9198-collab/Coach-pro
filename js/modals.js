/* ============================================================
   COACHINGPRO v3 — Interactive Modals (Modern Clean SaaS UI)
   ============================================================ */

function modalWrap(title, bodyHtml, wide = false) {
  return `<div class="modal-overlay" id="modalOverlay" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal ${wide ? 'wide' : ''}">
      <div class="modal-head">
        <h2>${esc(title)}</h2>
        <button type="button" class="modal-close" id="closeModal" aria-label="Close modal">${ic('x', 16)}</button>
      </div>
      ${bodyHtml}
    </div>
  </div>`;
}

function renderModals() {
  switch (ui.modal) {
    case 'addBatch': return modalBatch(null);
    case 'editBatch': return modalBatch(ui.editingBatch);
    case 'addStudent': return modalStudent(null);
    case 'editStudent': return modalStudent(ui.editingStudent);
    case 'studentProfile': return modalStudentProfile(ui.activeStudent);
    case 'recordPayment': return modalRecordPayment(ui.paymentStudentId);
    case 'receipt': return modalReceiptView();
    case 'expense': return modalExpense(ui.editingExpense);
    case 'holiday': return modalHoliday();
    case 'homework': return modalHomework(ui.editingHomework);
    case 'newTest': return modalNewTest();
    case 'enterMarks': return modalEnterMarks();
    case 'testReport': return modalTestReport();
    case 'lead': return modalLead(ui.editingLead);
    case 'staff': return modalStaff(ui.editingStaff);
    case 'bulkSend': return modalBulkSend();
    default: return '';
  }
}

function modalBatch(editing) {
  const a = acct();
  const isEdit = !!editing;
  const days = editing ? (editing.days || []) : [];
  return modalWrap(isEdit ? 'Edit Batch' : 'New Batch', `
    <form id="batchForm">
      <div class="field-row">
        <div class="field"><label>Batch Name</label><input id="batchNameInput" required placeholder="e.g. Class 10 — Morning" value="${esc(editing ? editing.name : '')}"/></div>
        <div class="field"><label>Subject / Stream</label><input id="batchSubjectInput" placeholder="e.g. Maths & Science" value="${esc(editing ? editing.subject : '')}"/></div>
      </div>
      <div class="field">
        <label>Weekly Class Days</label>
        <div class="pill-group">
          ${WEEKDAYS.map((d) => `<span class="pill ${days.includes(d) ? 'selected' : ''}" data-daypill="${d}">${d}</span>`).join('')}
        </div>
      </div>
      <div class="field-row-3">
        <div class="field"><label>Start Time</label><input id="batchStartInput" type="time" value="${esc(editing ? editing.startTime : '16:00')}"/></div>
        <div class="field"><label>End Time</label><input id="batchEndInput" type="time" value="${esc(editing ? editing.endTime : '17:30')}"/></div>
        <div class="field"><label>Room / Hall</label><input id="batchRoomInput" placeholder="Room A" value="${esc(editing ? editing.room : '')}"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Assigned Teacher</label>
          <select id="batchTeacherInput">
            <option value="">Unassigned</option>
            ${a.staff.map((st) => `<option value="${st.id}" ${editing && editing.teacherId === st.id ? 'selected' : ''}>${esc(st.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Default Monthly Fee (${esc(currency())})</label><input id="batchFeeInput" type="number" min="0" placeholder="2500" value="${editing && editing.monthlyFee ? esc(editing.monthlyFee) : ''}"/></div>
      </div>
      <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Save Batch' : 'Create Batch'}</button>
    </form>
  `);
}

function modalStudent(editing) {
  const isEdit = !!editing;
  const batches = visibleBatches();
  const leadPrefill = (!isEdit && ui.convertLeadId) ? acct().leads.find((l) => l.id === ui.convertLeadId) : null;
  const selBatchId = editing ? editing.batchId : (leadPrefill && leadPrefill.targetBatchId ? leadPrefill.targetBatchId : (ui.preselectBatch || (batches[0] ? batches[0].id : '')));
  const durations = [1, 3, 6, 12];
  const selBatchObj = batchById(selBatchId);
  const defFee = editing ? (editing.feeAmount || '') : (selBatchObj && selBatchObj.monthlyFee ? selBatchObj.monthlyFee : '');

  return modalWrap(isEdit ? 'Edit Student' : (leadPrefill ? 'Convert Enquiry to Student' : 'Add Student'), `
    <form id="studentForm">
      <div class="field-row">
        <div class="field" style="flex:2;"><label>Full Name</label><input id="sName" required value="${esc(editing ? editing.name : (leadPrefill ? leadPrefill.name : ''))}"/></div>
        <div class="field" style="flex:1;"><label>Roll No</label><input id="sRoll" placeholder="e.g. 10-05" value="${esc(editing ? editing.rollNo : '')}"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Batch</label>
          <select id="sBatch">
            ${batches.map((b) => `<option value="${b.id}" ${selBatchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('') || '<option value="">No batches — create one first</option>'}
          </select>
        </div>
        <div class="field"><label>Class / School</label><input id="sClass" placeholder="e.g. Class 10 CBSE" value="${esc(editing ? editing.classLevel : (leadPrefill ? leadPrefill.classInterest : ''))}"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Parent Name</label><input id="sParentName" placeholder="e.g. Rajesh Sharma" value="${esc(editing ? editing.parentName : (leadPrefill ? leadPrefill.parentName : ''))}"/></div>
        <div class="field"><label>Parent WhatsApp (with country code)</label><input id="sWhatsapp" placeholder="919876543210" value="${esc(editing ? editing.parentWhatsapp : (leadPrefill ? leadPrefill.phone : ''))}"/></div>
      </div>
      <div class="field-row-3">
        <div class="field"><label>Tags (comma separated)</label><input id="sTags" placeholder="Morning, Board Exam" value="${esc(editing ? (editing.tags || []).join(', ') : '')}"/></div>
        <div class="field"><label>Date of Birth (for wishes)</label><input id="sDob" type="date" value="${esc(editing ? (editing.dob || '') : '')}"/></div>
        <div class="field"><label>Referred By</label>
          <select id="sReferredBy">
            <option value="">— None —</option>
            ${acct().students.filter((x) => !editing || x.id !== editing.id).map((x) => `<option value="${x.id}" ${editing && editing.referredBy === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      ${!isTeacherMode() ? `
        <div class="field-row-3">
          <div class="field"><label>Course Fee (${esc(currency())})</label><input id="sFee" type="number" min="0" value="${esc(defFee)}"/></div>
          <div class="field"><label>Discount (${esc(currency())})</label><input id="sDiscount" type="number" min="0" value="${esc(editing ? (editing.discount || 0) : 0)}"/></div>
          <div class="field"><label>Next Deadline</label><input id="sDeadline" type="date" value="${esc(editing ? editing.deadlineDate : '')}"/></div>
        </div>
        <div class="field">
          <label>Fee Duration (auto-fills deadline from payment date)</label>
          <div class="pill-group" id="durationPills">
            ${durations.map((m) => `<span class="pill ${editing && Number(editing.durationMonths) === m ? 'selected' : ''}" data-dur="${m}">${m} mo</span>`).join('')}
          </div>
        </div>
        ${!isEdit ? `<div class="field-row-3" style="background:var(--bg);border:1px solid var(--border);padding:12px 12px 0;border-radius:10px;margin-bottom:14px;">
          <div class="field"><label>Initial Paid Now (${esc(currency())})</label><input id="sInitPaid" type="number" min="0" placeholder="0 = pending"/></div>
          <div class="field"><label>Payment Date</label><input id="sPayDate" type="date" value="${todayStr()}"/></div>
          <div class="field"><label>Mode</label><select id="sPayMode">${PAYMENT_MODES.map((m) => `<option value="${m}">${m}</option>`).join('')}</select></div>
        </div>` : `<input type="hidden" id="sPayDate" value="${esc(editing.paymentDate || todayStr())}"/>`}
      ` : ''}
      <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Save Changes' : (leadPrefill ? 'Enroll Student' : 'Add Student')}</button>
    </form>
  `, true);
}

function modalStudentProfile(id) {
  const s = studentById(id);
  if (!s) return '';
  const a = acct();
  const teacher = isTeacherMode();
  const f = studentFeeSummary(s);
  const b = batchById(s.batchId);
  const att = overallAttendanceStats(s.id);
  const hist = studentTestHistory(s.id);
  const weakRec = recurringWeakTopics(s.id, false).slice(0, 5);
  const strip30 = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = toDateStr(d);
    if (isHoliday(ds, s.batchId)) strip30.push({ cls: 'dot-holiday', title: ds + ' (Holiday)' });
    else {
      const v = a.attendance[ds] ? a.attendance[ds][s.id] : null;
      strip30.push({ cls: v === 'present' ? 'dot-present' : v === 'absent' ? 'dot-absent' : v === 'late' ? 'dot-late' : 'dot-none', title: ds + ': ' + (v || 'not marked') });
    }
  }
  const snap = buildParentSnapshot(s.id);
  const baseUrl = window.location.href.split('#')[0];
  const portalUrl = snap ? `${baseUrl}#parent=${encodeSnapshot(snap)}` : '';

  const siblings = (typeof getSiblings === 'function') ? getSiblings(s) : [];
  const family = (typeof familyFeeSummary === 'function') ? familyFeeSummary(s) : { members: [s], totalBalance: f.balance };
  const stuCalls = (a.callLogs || []).filter((c) => c.studentId === s.id).sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  const referredByStu = s.referredBy ? studentById(s.referredBy) : null;

  const tabs = [
    { id: 'overview', label: 'Overview' },
    ...(!teacher ? [{ id: 'payments', label: `Payments (${f.payments.length})` }] : []),
    { id: 'tests', label: `Tests (${hist.length})` },
    { id: 'calls', label: `Calls (${stuCalls.length})` },
    { id: 'portal', label: 'Parent Link' }
  ];
  if (teacher && ui.profileTab === 'payments') ui.profileTab = 'overview';

  return modalWrap(s.name, `
    <div style="display:flex;align-items:center;gap:12px;margin-top:-8px;margin-bottom:16px;">
      <div class="avatar lg">${esc((s.name[0] || 'S').toUpperCase())}</div>
      <div>
        <div style="font-size:13px;color:var(--ink-soft);">
          ${esc(b ? b.name : 'Unassigned')}${s.rollNo ? ' · Roll ' + esc(s.rollNo) : ''}${s.classLevel ? ' · ' + esc(s.classLevel) : ''}
        </div>
        <div style="font-size:12px;color:var(--ink-muted);">
          ${s.parentName ? 'Parent: ' + esc(s.parentName) : ''}${s.parentWhatsapp ? ' · ' + esc(s.parentWhatsapp) : ''}${s.dob ? ' · DOB ' + fmtDateShort(s.dob) : ''}${referredByStu ? ' · Ref: ' + esc(referredByStu.name) : ''}
        </div>
        ${(s.tags && s.tags.length) ? `<div class="tags-inline">${s.tags.map((tg) => `<span class="pill-chip">${esc(tg)}</span>`).join('')}</div>` : ''}
      </div>
    </div>

    <div class="tabbar">
      ${tabs.map((tb) => `<div class="tab ${ui.profileTab === tb.id ? 'active' : ''}" data-proftab="${tb.id}">${tb.label}</div>`).join('')}
    </div>

    ${ui.profileTab === 'overview' ? `
      <div class="grid grid-3 section-gap">
        ${statCard('Present', att.present, '', 'check', 'success')}
        ${statCard('Absent', att.absent, '', 'x', 'danger')}
        ${statCard('Attendance', `${att.pct}%`, '', 'checkSquare', '')}
      </div>
      ${siblings.length ? `<div class="list-row" style="margin-bottom:14px;background:var(--brand-soft);border-color:#C7D2FE;">
        <div>
          <div class="name" style="color:var(--brand-dark);">Family / Siblings Linked (${family.members.length})</div>
          <div class="submeta">${esc(family.members.map((m) => m.name).join(' · '))}${!teacher ? ` · Combined balance: <strong>${fmtMoney(family.totalBalance)}</strong>` : ''}</div>
        </div>
        ${(!teacher && s.parentWhatsapp) ? `<a class="btn btn-wa btn-xs" href="${waLink(s.parentWhatsapp, 'Namaste ' + (s.parentName || 'Parent') + ', combined fee update for ' + family.members.map((m) => m.name + ' (' + fmtMoney(studentFeeSummary(m).balance) + ')').join(', ') + '. Total pending: ' + fmtMoney(family.totalBalance) + '. — ' + a.name)}" target="_blank" rel="noopener">${ic('wa', 12)} Family Reminder</a>` : ''}
      </div>` : ''}
      <div style="margin-bottom:14px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-muted);margin-bottom:7px;">Last 30 Days</div>
        <div class="strip">${strip30.map((x) => `<div class="dot ${x.cls}" title="${esc(x.title)}"></div>`).join('')}</div>
      </div>
      ${!teacher ? `<div class="list-row" style="margin-bottom:16px;background:var(--bg);">
        <div><div class="submeta">Fee Status</div><div style="margin-top:4px;"><span class="stamp ${f.status === 'paid' ? 'stamp-paid' : f.status === 'partial' ? 'stamp-partial' : 'stamp-unpaid'}">${f.status}</span> ${s.deadlineDate ? `<span style="font-size:12px;color:var(--ink-muted);margin-left:6px;">${f.expired ? 'was due' : 'valid till'} ${fmtDate(s.deadlineDate)}</span>` : ''}</div></div>
        <div style="text-align:right;"><div class="submeta">Balance Due</div><div class="mono" style="font-size:17px;font-weight:600;color:${f.balance > 0 ? 'var(--danger)' : 'var(--success)'};">${fmtMoney(f.balance)}</div></div>
      </div>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${!teacher ? `<button class="btn btn-primary btn-sm" data-recordpay="${s.id}">${ic('wallet', 14)} Record Payment</button>` : ''}
        <button class="btn btn-ghost btn-sm" data-progresspdf="${s.id}:${monthKeyOf(todayStr())}">${ic('receipt', 14)} Progress Card PDF</button>
        <button class="btn btn-wa btn-sm" data-wa-student="${s.id}">${ic('wa', 14)} WhatsApp Reminder</button>
        <button class="btn btn-ghost btn-sm" data-editstudent="${s.id}">${ic('edit', 14)} Edit Details</button>
      </div>
    ` : ''}

    ${ui.profileTab === 'payments' && !teacher ? `
      <div class="grid grid-3 section-gap">
        ${statCard('Net Fee', fmtMoney(f.netFee), '', 'wallet', 'slate')}
        ${statCard('Paid', fmtMoney(f.totalPaid), '', 'check', 'success')}
        ${statCard('Balance', fmtMoney(f.balance), '', 'receipt', f.balance > 0 ? 'danger' : 'success')}
      </div>
      <div style="margin-bottom:12px;">
        <button class="btn btn-primary btn-sm" data-recordpay="${s.id}">${ic('plus', 14)} Record Payment / Installment</button>
      </div>
      ${f.payments.length ? f.payments.map((p) => `<div class="list-row">
        <div>
          <div class="name mono">${fmtMoney(p.amount)} <span class="pill-chip slate" style="margin-left:4px;">${esc(p.mode || 'Cash')}</span></div>
          <div class="submeta">${esc(p.receiptNo || '—')} · ${fmtDate(p.date)}${p.note ? ' · ' + esc(p.note) : ''}</div>
        </div>
        <div class="row-actions">
          <button class="btn btn-ghost btn-xs" data-openreceipt="${s.id}:${p.id}">PDF Receipt</button>
          <button class="btn btn-rust btn-xs" data-delpayment="${s.id}:${p.id}">Void</button>
        </div>
      </div>`).join('') : emptyState(ic('receipt', 24), 'No payments recorded yet', 'Record full or partial installments to build a payment ledger.')}

      <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-muted);">Installment / EMI Plan</div>
          ${f.balance > 0 ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span style="font-size:11.5px;color:var(--ink-muted);align-self:center;">Split balance:</span>
            ${[2, 3, 4].map((n) => `<button type="button" class="btn btn-ghost btn-xs" data-splitinst="${s.id}:${n}">${n} EMIs</button>`).join('')}
          </div>` : ''}
        </div>
        ${(s.installments && s.installments.length) ? s.installments.map((inst) => `<div class="list-row">
          <div>
            <div class="name">${esc(inst.label)} <span class="mono" style="margin-left:6px;">${fmtMoney(inst.amount)}</span></div>
            <div class="submeta">Due ${fmtDate(inst.dueDate)}${inst.paid && inst.paidDate ? ' · Paid ' + fmtDate(inst.paidDate) : ''}</div>
          </div>
          <div class="row-actions">
            ${inst.paid
              ? `<span class="stamp stamp-paid">Paid</span>`
              : `<button type="button" class="btn btn-sage btn-xs" data-payinst="${s.id}:${inst.id}">${ic('check', 12)} Mark Paid</button>`}
            <button type="button" class="icon-btn danger" title="Delete installment" data-delinst="${s.id}:${inst.id}">${ic('trash', 13)}</button>
          </div>
        </div>`).join('') : `<div style="font-size:12.5px;color:var(--ink-muted);">No installment schedule set.${f.balance > 0 ? ' Split the remaining balance into 2, 3, or 4 monthly EMIs above.' : ''}</div>`}
      </div>
    ` : ''}

    ${ui.profileTab === 'tests' ? `
      <div class="card section-gap" style="padding:14px;box-shadow:none;">
        <div class="card-title" style="font-size:14px;margin-bottom:8px;">Score Trend Across Tests</div>
        ${renderScoreTrendChart(hist)}
      </div>
      ${weakRec.length ? `<div class="section-gap">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--danger);margin-bottom:6px;">Recurring Weak Topics</div>
        <div class="pill-group">${weakRec.map((w) => `<span class="pill-chip rust">${esc(w.topic)} · ${w.hits}× (${w.avgPct}%)</span>`).join('')}</div>
      </div>` : ''}
      ${hist.slice().reverse().map((h) => `<div class="list-row">
        <div><div class="name">${esc(h.name)}</div><div class="submeta">${fmtDate(h.date)} · ${h.total}/${h.maxTotal}</div></div>
        <span class="pct-badge ${h.pct >= 80 ? 'pct-good' : h.pct >= 50 ? 'pct-mid' : 'pct-low'}">${h.pct}%</span>
      </div>`).join('')}
    ` : ''}

    ${ui.profileTab === 'calls' ? `
      <form id="callLogForm" style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:14px;">
        <div class="field-row">
          <div class="field" style="margin-bottom:8px;"><label>Log Type</label>
            <select id="clKind"><option>Call</option><option>PTM</option><option>Fee Promise</option><option>Complaint</option><option>Praise</option></select>
          </div>
          <div class="field" style="margin-bottom:8px;"><label>Follow-up Date (optional)</label><input id="clFollow" type="date"/></div>
        </div>
        <div class="field" style="margin-bottom:8px;"><label>Summary / Promise Note</label><input id="clSummary" required placeholder="e.g. Father will clear ₹2,500 on Friday..."/></div>
        <button type="submit" class="btn btn-primary btn-sm" data-clstudent="${s.id}">${ic('plus', 13)} Save Call / PTM Note</button>
      </form>
      ${stuCalls.length ? stuCalls.map((c) => `<div class="list-row">
        <div style="min-width:0;flex:1;">
          <div class="name">${esc(c.kind)} <span style="font-size:11.5px;color:var(--ink-muted);font-weight:400;">· ${fmtDateShort(c.date)}</span></div>
          <div class="submeta">${esc(c.summary)}${c.followUpDate ? ` · Follow-up: ${fmtDateShort(c.followUpDate)}` : ''}</div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn ${c.resolved ? 'btn-ghost' : 'btn-sage'} btn-xs" data-togglecall="${c.id}">${c.resolved ? 'Reopen' : 'Done'}</button>
          <button type="button" class="icon-btn danger" data-delcall="${c.id}">${ic('trash', 13)}</button>
        </div>
      </div>`).join('') : emptyState(ic('phone', 22), 'No calls or PTM notes yet', 'Log parent conversations, fee promises, or meeting feedback here.')}
    ` : ''}

    ${ui.profileTab === 'portal' ? `
      <p style="font-size:13px;color:var(--ink-soft);margin-top:0;">Share this read-only snapshot link with parents — it works <strong>without a backend</strong> by encoding only this student's summary into the URL.</p>
      <div class="field">
        <label>Shareable Parent Link</label>
        <textarea id="portalLinkText" readonly rows="3" style="font-family:'JetBrains Mono',monospace;font-size:11.5px;">${esc(portalUrl)}</textarea>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" id="copyPortalLink">${ic('copy', 14)} Copy Link</button>
        <a class="btn btn-ghost btn-sm" href="${esc(portalUrl)}" target="_blank" rel="noopener">Open Preview</a>
        ${s.parentWhatsapp ? `<a class="btn btn-wa btn-sm" href="${waLink(s.parentWhatsapp, 'Hello ' + (s.parentName || 'Parent') + ', view ' + s.name + "'s progress report, attendance & fee summary here:\n" + portalUrl)}" target="_blank" rel="noopener">${ic('wa', 14)} Send via WhatsApp</a>` : ''}
      </div>
    ` : ''}
  `, true);
}

function modalRecordPayment(studentId) {
  const s = studentById(studentId);
  if (!s) return '';
  const f = studentFeeSummary(s);
  const a = acct();
  const defAmt = f.balance > 0 ? f.balance : (f.netFee || '');
  const dur = Number(s.durationMonths) || 1;
  const upiHref = upiUri(defAmt, `${s.name} fee`);
  const qrData = upiHref ? generateQrDataUrl(upiHref, 4, 2) : null;

  return modalWrap(`Record Payment — ${s.name}`, `
    <div class="grid grid-3 section-gap">
      ${statCard('Net Fee', fmtMoney(f.netFee), '', 'wallet', 'slate')}
      ${statCard('Paid', fmtMoney(f.totalPaid), '', 'check', 'success')}
      ${statCard('Balance', fmtMoney(f.balance), '', 'receipt', 'danger')}
    </div>
    <form id="recordPayForm">
      <div class="field-row">
        <div class="field"><label>Amount Received (${esc(currency())})</label><input id="payAmt" type="number" step="0.01" min="1" required value="${esc(defAmt)}"/></div>
        <div class="field"><label>Payment Date</label><input id="payDate" type="date" required value="${todayStr()}"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Payment Mode</label>
          <select id="payMode">${PAYMENT_MODES.map((m) => `<option value="${m}">${m}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Next Fee Deadline</label><input id="payDeadline" type="date" value="${esc(s.deadlineDate && !f.expired ? s.deadlineDate : addMonths(todayStr(), dur))}"/></div>
      </div>
      <div class="field">
        <label>Extend Validity From Payment Date</label>
        <div class="pill-group">
          ${[1, 3, 6, 12].map((m) => `<span class="pill ${m === dur ? 'selected' : ''}" data-paydur="${m}">${m} mo</span>`).join('')}
        </div>
      </div>
      <div class="field"><label>Note (optional)</label><input id="payNote" placeholder="e.g. April installment, ref #1234"/></div>
      <label style="display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:10px;cursor:pointer;">
        <input type="checkbox" id="payResetCycle" ${f.expired ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--brand);"/>
        Start fresh billing cycle
      </label>
      <label style="display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:14px;cursor:pointer;">
        <input type="checkbox" id="payOpenReceipt" checked style="width:16px;height:16px;accent-color:var(--brand);"/>
        Open PDF receipt immediately after saving
      </label>
      ${qrData ? `<div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;padding:12px;background:var(--bg);border:1px solid var(--border);border-radius:12px;">
        <img src="${qrData}" alt="UPI QR" style="width:84px;height:84px;border-radius:8px;border:1px solid var(--border);background:#fff;"/>
        <div style="font-size:12.5px;color:var(--ink-soft);">
          <strong style="color:var(--ink);display:block;margin-bottom:2px;">UPI QR Ready</strong>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">${esc(a.settings.upiId)}</div>
          <a href="${upiHref}" class="btn btn-ghost btn-xs" style="margin-top:8px;">Open UPI App</a>
        </div>
      </div>` : ''}
      <button type="submit" class="btn btn-primary btn-full">Save Payment &amp; Generate Receipt</button>
    </form>
  `);
}

function modalReceiptView() {
  const d = ui.receiptModal;
  if (!d) return '';
  const s = studentById(d.studentId);
  const p = s ? (s.payments || []).find((x) => x.id === d.paymentId) : null;
  if (!s || !p) return '';
  const f = studentFeeSummary(s);
  const a = acct();
  const upiHref = f.balance > 0 ? upiUri(f.balance, `${s.name} balance fee`) : '';
  const qrData = upiHref ? generateQrDataUrl(upiHref, 4, 2) : null;
  const waMsg = fillTemplate('receipt', {
    centre: a.name,
    parent: s.parentName || 'Parent',
    student: s.name,
    batch: batchById(s.batchId)?.name || 'Unassigned',
    receipt_no: p.receiptNo || '—',
    amount: fmtMoney(p.amount),
    balance: fmtMoney(f.balance),
    deadline: fmtDate(p.deadlineAfter || s.deadlineDate)
  });

  return modalWrap(`Receipt #${p.receiptNo || '—'}`, `
    <div class="card section-gap" style="box-shadow:none;background:var(--bg);">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;gap:8px;">
        <div>
          <div style="font-weight:700;font-size:15.5px;color:var(--ink);">${esc(s.name)}</div>
          <div class="submeta">${esc(batchById(s.batchId)?.name || 'Unassigned')} · ${fmtDate(p.date)}</div>
        </div>
        <span class="stamp ${f.balance === 0 ? 'stamp-paid' : 'stamp-partial'}">${f.balance === 0 ? 'Paid' : 'Partial'}</span>
      </div>
      <div class="list-row"><span class="submeta">Paid This Receipt (${esc(p.mode)})</span><strong class="mono" style="color:var(--success);">${fmtMoney(p.amount)}</strong></div>
      <div class="list-row"><span class="submeta">Total Paid / Net Fee</span><strong class="mono">${fmtMoney(f.totalPaid)} / ${fmtMoney(f.netFee)}</strong></div>
      <div class="list-row"><span class="submeta">Balance Remaining</span><strong class="mono" style="color:${f.balance > 0 ? 'var(--danger)' : 'var(--success)'};">${fmtMoney(f.balance)}</strong></div>
    </div>
    ${qrData ? `<div style="text-align:center;margin-bottom:14px;">
      <div class="qr-preview"><img src="${qrData}" alt="Balance UPI QR" style="width:120px;height:120px;"/><span class="mono" style="font-size:11px;color:var(--ink-muted);">Pay balance: ${esc(a.settings.upiId)}</span></div>
    </div>` : ''}
    <div style="display:grid;gap:8px;">
      <button class="btn btn-primary btn-full" id="downloadReceiptPdfBtn">${ic('download', 14)} Download Receipt PDF</button>
      <button class="btn btn-ghost btn-full" id="shareReceiptPdfBtn">${ic('share', 14)} Share Receipt PDF</button>
      ${s.parentWhatsapp ? `<a class="btn btn-wa btn-full" href="${waLink(s.parentWhatsapp, waMsg)}" target="_blank" rel="noopener">${ic('wa', 14)} Send Confirmation on WhatsApp</a>` : ''}
    </div>
  `);
}

function modalExpense(editing) {
  const isEdit = !!editing;
  return modalWrap(isEdit ? 'Edit Expense' : 'Add Expense', `
    <form id="expenseForm">
      <div class="field-row">
        <div class="field"><label>Category</label>
          <select id="expCat">${EXPENSE_CATEGORIES.map((c) => `<option value="${c}" ${editing && editing.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Date</label><input id="expDate" type="date" required value="${esc(editing ? editing.date : todayStr())}"/></div>
      </div>
      <div class="field-row">
        <div class="field" style="flex:2;"><label>Description</label><input id="expTitle" required placeholder="e.g. Monthly Classroom Rent" value="${esc(editing ? editing.title : '')}"/></div>
        <div class="field" style="flex:1;"><label>Amount (${esc(currency())})</label><input id="expAmount" type="number" min="1" step="0.01" required value="${esc(editing ? editing.amount : '')}"/></div>
      </div>
      <div class="field"><label>Note (optional)</label><input id="expNote" value="${esc(editing ? editing.note : '')}"/></div>
      <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Save Expense' : 'Add Expense'}</button>
    </form>
  `);
}

function modalHoliday() {
  const batches = visibleBatches();
  return modalWrap('Mark Holiday / Cancelled Class', `
    <form id="holidayForm">
      <div class="field-row">
        <div class="field"><label>Date</label><input id="holDate" type="date" required value="${ui.attDate || todayStr()}"/></div>
        <div class="field"><label>Reason</label><input id="holReason" required placeholder="e.g. Diwali, Teacher Leave"/></div>
      </div>
      <div class="field">
        <label>Applies To (leave unchecked for ALL batches)</label>
        <div class="pill-group">
          ${batches.map((b) => `<label class="pill" style="display:inline-flex;align-items:center;gap:6px;"><input type="checkbox" class="hol-batch-cb" value="${b.id}" style="margin:0;"/>${esc(b.name)}</label>`).join('')}
        </div>
      </div>
      <button type="submit" class="btn btn-primary btn-full">Save Holiday</button>
    </form>
  `);
}

function modalHomework(editing) {
  const isEdit = !!editing;
  const batches = visibleBatches();
  return modalWrap(isEdit ? 'Edit Homework' : 'New Homework Assignment', `
    <form id="homeworkForm">
      <div class="field"><label>Title</label><input id="hwTitle" required placeholder="e.g. Quadratic Equations Ex 4.2" value="${esc(editing ? editing.title : '')}"/></div>
      <div class="field-row">
        <div class="field"><label>Batch</label>
          <select id="hwBatch" required>${batches.map((b) => `<option value="${b.id}" ${(editing ? editing.batchId : ui.hwBatchFilter) === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Subject</label><input id="hwSubject" placeholder="Maths" value="${esc(editing ? editing.subject : '')}"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Assigned Date</label><input id="hwAssigned" type="date" value="${esc(editing ? editing.assignedDate : todayStr())}"/></div>
        <div class="field"><label>Due Date</label><input id="hwDue" type="date" required value="${esc(editing ? editing.dueDate : shiftDate(2))}"/></div>
      </div>
      <div class="field"><label>Instructions / Description</label><textarea id="hwDesc" rows="3" placeholder="Questions or workbook page numbers...">${esc(editing ? editing.description : '')}</textarea></div>
      <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Save Assignment' : 'Create Assignment'}</button>
    </form>
  `);
}

function modalNewTest() {
  const batches = visibleBatches();
  const draft = ui.newTestDraft || { name: '', batchId: (batches[0] && batches[0].id) || '', date: todayStr(), topics: [{ name: '', max: 10 }] };
  return modalWrap('New Test', `
    <div class="field"><label>Test Name</label><input id="testNameInput" value="${esc(draft.name)}" placeholder="e.g. Unit Test 1 — Algebra"/></div>
    <div class="field-row">
      <div class="field"><label>Batch</label><select id="testBatchInput">${batches.map((b) => `<option value="${b.id}" ${draft.batchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('') || '<option value="">No batches yet</option>'}</select></div>
      <div class="field"><label>Date</label><input id="testDateInput" type="date" value="${esc(draft.date)}"/></div>
    </div>
    <div class="field">
      <label>Topics &amp; Max Marks</label>
      <div id="topicRows">
        ${draft.topics.map((tp, i) => `
          <div class="field-row" style="margin-bottom:8px;flex-direction:row;align-items:center;" data-topicrow="${i}">
            <input class="topic-name input-inline" placeholder="Topic name" value="${esc(tp.name)}" style="flex:2;"/>
            <input class="topic-max input-inline" type="number" min="1" placeholder="Max" value="${esc(tp.max)}" style="flex:1;"/>
            <button type="button" class="icon-btn danger" data-removetopic="${i}">${ic('x', 14)}</button>
          </div>
        `).join('')}
      </div>
      <button type="button" class="btn btn-ghost btn-xs" id="addTopicRow">${ic('plus', 12)} Add Topic</button>
    </div>
    <button type="button" class="btn btn-primary btn-full" id="saveTestBtn">Create Test</button>
  `);
}

function modalEnterMarks() {
  const d = ui.enterMarksDraft;
  if (!d) return '';
  const t = testById(d.testId);
  const s = studentById(d.studentId);
  if (!t || !s) return '';
  const existing = scoresFor(t.id, s.id);
  return modalWrap(`${s.name} — Marks`, `
    <p style="font-size:12.5px;color:var(--ink-muted);margin:-10px 0 14px;">${esc(t.name)} · ${fmtDate(t.date)}</p>
    ${t.topics.map((tp) => `
      <div class="field">
        <label>${esc(tp.name)} (out of ${tp.max})</label>
        <input class="mark-input" data-topic="${esc(tp.name)}" type="number" min="0" max="${tp.max}" value="${existing && existing.topicScores[tp.name] != null ? existing.topicScores[tp.name] : ''}"/>
      </div>
    `).join('')}
    <button type="button" class="btn btn-primary btn-full" id="saveMarksBtn">Save Marks</button>
  `);
}

function modalTestReport() {
  const d = ui.testReport;
  if (!d) return '';
  const aiLang = d.aiLang || 'English';
  return modalWrap('Test Report', `
    ${d.status === 'generating' ? `<p style="color:var(--ink-muted);">${esc(d.statusText || 'Building PDF…')}</p>` : ''}
    ${d.status === 'ready' ? `
      <p style="font-size:13.5px;color:var(--ink-soft);margin-top:-8px;">Report ready for <strong style="color:var(--ink);">${esc(d.studentName)}</strong> (${d.total}/${d.maxTotal} · ${d.pct}%).</p>
      <div class="grid grid-2 section-gap">
        ${statCard('Strong Topics', d.strong.length, '', 'check', 'success')}
        ${statCard('Weak Topics', d.weak.length, '', 'alert', 'danger')}
      </div>
      <div class="card section-gap" style="padding:12px;background:var(--bg);box-shadow:none;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <span style="font-size:12px;font-weight:700;color:var(--brand);display:inline-flex;align-items:center;gap:5px;">${ic('sparkles', 14)} AI Feedback &amp; 2-Week Plan</span>
          <select id="repAiLang" class="input-inline" style="padding:5px 8px;font-size:12px;width:auto;">
            ${['English', 'Hinglish', 'Hindi'].map((l) => `<option value="${l}" ${aiLang === l ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-ghost btn-sm btn-full" id="genAiFeedbackBtn" ${d.aiBusy ? 'disabled' : ''}>${d.aiBusy ? 'Generating AI Plan…' : `${ic('sparkles', 13)} ${d.aiFeedback ? 'Regenerate' : 'Generate'} AI 2-Week Plan`}</button>
        ${d.aiFeedback ? `<div style="margin-top:10px;padding:10px;border-radius:8px;background:var(--surface);border:1px solid var(--border);max-height:170px;overflow-y:auto;white-space:pre-wrap;font-size:12px;line-height:1.5;color:var(--ink-soft);">${esc(d.aiFeedback)}</div>` : `<div style="font-size:11.5px;color:var(--ink-muted);margin-top:6px;">${isAiConfigured() ? 'Includes personalized Gemini notes directly inside the downloaded PDF.' : 'Connect a Gemini key in AI Studio → Setup for AI-written plans, or generates a structured local study plan offline.'}</div>`}
      </div>
      <div style="display:grid;gap:8px;">
        <button class="btn btn-primary btn-full" id="downloadReportBtn">${ic('download', 14)} Download PDF</button>
        <button class="btn btn-ghost btn-full" id="shareReportBtn">${ic('share', 14)} Share PDF to WhatsApp</button>
      </div>
    ` : ''}
    ${d.status === 'error' ? `<div class="err-box show">${esc(d.errorText || 'Failed to build PDF.')}</div>` : ''}
  `, true);
}

function modalLead(editing) {
  const isEdit = !!editing;
  const batches = acct().batches;
  return modalWrap(isEdit ? 'Edit Enquiry' : 'New Enquiry / Lead', `
    <form id="leadForm">
      <div class="field-row">
        <div class="field"><label>Student Name</label><input id="lName" required value="${esc(editing ? editing.name : '')}"/></div>
        <div class="field"><label>Parent Name</label><input id="lParent" value="${esc(editing ? editing.parentName : '')}"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Phone / WhatsApp</label><input id="lPhone" placeholder="919876543210" value="${esc(editing ? editing.phone : '')}"/></div>
        <div class="field"><label>Class / Interest</label><input id="lClass" placeholder="e.g. Class 10 Maths" value="${esc(editing ? editing.classInterest : '')}"/></div>
      </div>
      <div class="field-row-3">
        <div class="field"><label>Target Batch</label>
          <select id="lBatch"><option value="">Undecided</option>${batches.map((b) => `<option value="${b.id}" ${editing && editing.targetBatchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Source</label>
          <select id="lSource">${LEAD_SOURCES.map((src) => `<option value="${src}" ${editing && editing.source === src ? 'selected' : ''}>${src}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Status</label>
          <select id="lStatus">${LEAD_STATUSES.map((st) => `<option value="${st}" ${editing && editing.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select>
        </div>
      </div>
      <div class="field-row">
        <div class="field"><label>Demo Class Date</label><input id="lDemo" type="date" value="${esc(editing ? editing.demoDate : '')}"/></div>
        <div class="field"><label>Next Follow-Up Date</label><input id="lFollow" type="date" value="${esc(editing ? editing.followUpDate : todayStr())}"/></div>
      </div>
      <div class="field"><label>Notes</label><textarea id="lNotes" rows="2">${esc(editing ? editing.notes : '')}</textarea></div>
      <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Save Enquiry' : 'Add Enquiry'}</button>
    </form>
  `, true);
}

function modalStaff(editing) {
  const isEdit = !!editing;
  const batches = acct().batches;
  const assigned = editing ? (editing.batchIds || []) : [];
  return modalWrap(isEdit ? 'Edit Teacher / Staff' : 'Add Teacher / Staff', `
    <form id="staffForm">
      <div class="field-row">
        <div class="field"><label>Full Name</label><input id="stName" required value="${esc(editing ? editing.name : '')}"/></div>
        <div class="field"><label>Role</label><input id="stRole" placeholder="Faculty / Coordinator" value="${esc(editing ? editing.role : 'Faculty')}"/></div>
      </div>
      <div class="field-row-3">
        <div class="field"><label>Subject</label><input id="stSubject" placeholder="Physics" value="${esc(editing ? editing.subject : '')}"/></div>
        <div class="field"><label>Phone</label><input id="stPhone" placeholder="91..." value="${esc(editing ? editing.phone : '')}"/></div>
        <div class="field"><label>Pay Structure</label>
          <select id="stPayType">
            <option value="monthly" ${!editing || (editing.payType || 'monthly') === 'monthly' ? 'selected' : ''}>Fixed Monthly</option>
            <option value="lecture" ${editing && editing.payType === 'lecture' ? 'selected' : ''}>Per Lecture</option>
          </select>
        </div>
      </div>
      <div class="field-row">
        <div class="field"><label>Monthly Salary (${esc(currency())})</label><input id="stSalary" type="number" min="0" value="${esc(editing && editing.salary ? editing.salary : '')}"/></div>
        <div class="field"><label>Per-Lecture Rate (${esc(currency())})</label><input id="stLecRate" type="number" min="0" value="${esc(editing && editing.perLectureRate ? editing.perLectureRate : '')}"/></div>
      </div>
      <div class="field">
        <label>Assigned Batches (for Teacher preview mode)</label>
        <div class="pill-group">
          ${batches.map((b) => `<label class="pill" style="display:inline-flex;align-items:center;gap:6px;"><input type="checkbox" class="st-batch-cb" value="${b.id}" ${assigned.includes(b.id) ? 'checked' : ''} style="margin:0;"/>${esc(b.name)}</label>`).join('') || '<span class="submeta">No batches yet</span>'}
        </div>
      </div>
      <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Save Teacher' : 'Add Teacher'}</button>
    </form>
  `);
}

function modalBulkSend() {
  const q = ui.bulkQueue;
  if (!q || !q.list || q.idx >= q.list.length) {
    return modalWrap('All Done', `
      <div style="text-align:center;padding:12px 0;">
        <div class="stat-ic success" style="width:44px;height:44px;margin:0 auto 12px;border-radius:50%;">${ic('check', 22)}</div>
        <p style="color:var(--ink-soft);">Processed ${q ? q.list.length : 0} recipient(s) in the WhatsApp queue.</p>
        <button type="button" class="btn btn-primary" id="closeModal2">Close</button>
      </div>
    `);
  }
  const s = q.list[q.idx];
  const msg = q.buildMessage(s);
  const pct = Math.round(((q.idx + 1) / q.list.length) * 100);
  const link = waLink(s.parentWhatsapp || s.phone, msg);
  return modalWrap(q.title || 'WhatsApp Queue', `
    <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-muted);margin:-8px 0 6px;">
      <span>Recipient ${q.idx + 1} of ${q.list.length}</span><span class="mono">${pct}%</span>
    </div>
    <div class="progress section-gap"><span style="width:${pct}%;"></span></div>
    <div class="card section-gap" style="padding:14px;background:var(--bg);box-shadow:none;">
      <div style="font-weight:600;margin-bottom:6px;color:var(--ink);">${esc(s.name)} ${(s.parentWhatsapp || s.phone) ? `<span class="mono" style="font-size:11.5px;color:var(--ink-muted);font-weight:500;">· ${esc(s.parentWhatsapp || s.phone)}</span>` : ''}</div>
      <div style="font-size:13px;color:var(--ink-soft);white-space:pre-wrap;line-height:1.55;">${esc(msg)}</div>
    </div>
    ${(s.parentWhatsapp || s.phone)
      ? `<a class="btn btn-wa btn-full" href="${link}" target="_blank" rel="noopener" id="bulkSendOpen" style="margin-bottom:8px;">${ic('wa', 15)} Open WhatsApp &amp; Send</a>`
      : `<div class="err-box show">No WhatsApp number saved for this recipient.</div>`}
    <div style="display:flex;gap:8px;">
      <button type="button" class="btn btn-ghost" style="flex:1;" id="bulkCopyMsg">${ic('copy', 14)} Copy Text</button>
      <button type="button" class="btn btn-primary" style="flex:1;" id="bulkNext">${q.idx + 1 >= q.list.length ? 'Finish' : 'Skip / Next →'}</button>
    </div>
  `);
}

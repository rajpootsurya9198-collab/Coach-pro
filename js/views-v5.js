/* ============================================================
   COACHINGPRO v5 — Centre Ops, QR Attendance, Quiz Link Runner
                    & Ctrl+K Global Command Palette
   Zero-Backend Competitor Features:
     Payroll · Study Kits · Leaves & Extra Classes · Notes Library
     Shareable MCQ Quiz (#quiz=...) · Certificates/Forms · CSV Import
   ============================================================ */

function renderCentreOps() {
  const teacher = isTeacherMode();
  if (teacher && ['payroll', 'import'].includes(ui.opsTab)) ui.opsTab = 'notes';
  const a = acct();
  const pendingLeaves = (a.leaves || []).filter((l) => l.toDate >= todayStr()).length;
  const lowKits = (a.kitItems || []).filter((k) => kitStockRemaining(k.id) <= 5).length;

  return `
  <div class="topbar">
    <div>
      <h1>Centre Ops &amp; Tools</h1>
      <div class="subtitle">Faculty payroll, study kit stock, leaves, notes library, MCQ quizzes, certificates &amp; CSV import</div>
    </div>
    <div class="topbar-actions">
      <button class="btn btn-ghost btn-sm" id="openCmdBtn">${ic('search', 14)} Search (Ctrl+K)</button>
    </div>
  </div>

  <div class="tabbar">
    ${!teacher ? `<div class="tab ${ui.opsTab === 'payroll' ? 'active' : ''}" data-opstab="payroll">Payroll</div>` : ''}
    <div class="tab ${ui.opsTab === 'kits' ? 'active' : ''}" data-opstab="kits">Study Kits${lowKits ? ` (${lowKits})` : ''}</div>
    <div class="tab ${ui.opsTab === 'leaves' ? 'active' : ''}" data-opstab="leaves">Leaves &amp; Classes${pendingLeaves ? ` (${pendingLeaves})` : ''}</div>
    <div class="tab ${ui.opsTab === 'notes' ? 'active' : ''}" data-opstab="notes">Notes Library</div>
    <div class="tab ${ui.opsTab === 'quiz' ? 'active' : ''}" data-opstab="quiz">Quiz Links</div>
    <div class="tab ${ui.opsTab === 'certs' ? 'active' : ''}" data-opstab="certs">Certificates &amp; Forms</div>
    ${!teacher ? `<div class="tab ${ui.opsTab === 'import' ? 'active' : ''}" data-opstab="import">CSV Import</div>` : ''}
  </div>

  ${ui.opsTab === 'payroll' && !teacher ? renderOpsPayroll() : ''}
  ${ui.opsTab === 'kits' ? renderOpsKits() : ''}
  ${ui.opsTab === 'leaves' ? renderOpsLeaves() : ''}
  ${ui.opsTab === 'notes' ? renderOpsNotes() : ''}
  ${ui.opsTab === 'quiz' ? renderOpsQuiz() : ''}
  ${ui.opsTab === 'certs' ? renderOpsCerts() : ''}
  ${ui.opsTab === 'import' && !teacher ? renderOpsImport() : ''}`;
}

/* ---------- 1. Faculty Payroll (Monthly + Per-Lecture) ---------- */
function renderOpsPayroll() {
  const a = acct();
  const ym = ui.opsMonth || monthKeyOf(todayStr());
  const totalLectures = (a.lectures || []).filter((l) => monthKeyOf(l.date) === ym).reduce((s, l) => s + (Number(l.count) || 1), 0);
  const totalPayable = a.staff.reduce((s, st) => s + facultyMonthStats(st.id, ym).gross, 0);
  const totalPaid = (a.payroll || []).filter((p) => p.month === ym).reduce((s, p) => s + (Number(p.netPay) || 0), 0);

  return `
  <div class="grid grid-3 section-gap">
    ${statCard(`Projected Payroll (${monthLabel(ym).split(' ')[0]})`, fmtMoney(totalPayable), `${a.staff.length} staff member${a.staff.length === 1 ? '' : 's'}`, 'wallet', 'slate')}
    ${statCard('Paid This Month', fmtMoney(totalPaid), `${(a.payroll || []).filter((p) => p.month === ym).length} slip(s) generated`, 'check', 'success')}
    ${statCard('Lectures Logged', totalLectures, `Month: ${monthLabel(ym)}`, 'calendar', '')}
  </div>

  <div class="grid grid-main-side section-gap">
    <div class="card">
      <div class="card-title">
        <span>Staff Payout Summary</span>
        <input type="month" id="opsMonthPick" class="input-inline" style="width:auto;" value="${ym}"/>
      </div>
      ${a.staff.length ? a.staff.map((st) => {
        const fs = facultyMonthStats(st.id, ym);
        const typeLabel = st.payType === 'lecture' ? `${fmtMoney(st.perLectureRate || 0)}/lec` : `${fmtMoney(st.salary || 0)}/mo`;
        return `<div class="list-row">
          <div class="who">
            <div class="avatar">${esc((st.name[0] || 'T').toUpperCase())}</div>
            <div style="min-width:0;flex:1;">
              <div class="name">${esc(st.name)} <span class="pill-chip slate" style="margin-left:4px;">${esc(typeLabel)}</span></div>
              <div class="submeta">${fs.lectureCount} lecture(s) logged (${fmtMoney(fs.lecturePay)}) · Base ${fmtMoney(fs.basePay)} · <strong>Gross ${fmtMoney(fs.gross)}</strong></div>
            </div>
          </div>
          <div class="row-actions">
            ${fs.paid
              ? `<span class="stamp stamp-paid">Paid ${fmtMoney(fs.paid.netPay)}</span>
                 <button class="btn btn-ghost btn-xs" data-salslip="${fs.paid.id}">${ic('receipt', 12)} Slip PDF</button>`
              : `<button class="btn btn-primary btn-xs" data-paystaff="${st.id}">${ic('wallet', 12)} Pay &amp; Record</button>`}
          </div>
        </div>`;
      }).join('') : emptyState(ic('users', 26), 'No faculty added yet', 'Add teachers under Settings → Staff & Teachers.')}
    </div>

    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('plus', 15)} Log Lecture Taken</span></div>
      <form id="lectureForm">
        <div class="field"><label>Faculty</label>
          <select id="lecStaff" required>${a.staff.map((st) => `<option value="${st.id}">${esc(st.name)} (${st.payType === 'lecture' ? fmtMoney(st.perLectureRate || 0) + '/lec' : 'Monthly'})</option>`).join('') || '<option value="">Add staff first</option>'}</select>
        </div>
        <div class="field-row">
          <div class="field"><label>Batch</label>
            <select id="lecBatch">${a.batches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select>
          </div>
          <div class="field"><label>Date</label><input id="lecDate" type="date" value="${todayStr()}" required/></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Classes Count</label><input id="lecCount" type="number" min="1" max="10" value="1" required/></div>
          <div class="field"><label>Rate / Class (${esc(currency())})</label><input id="lecRate" type="number" min="0" placeholder="Auto from staff"/></div>
        </div>
        <div class="field"><label>Topic Covered</label><input id="lecTopic" placeholder="e.g. Ray Optics Numericals"/></div>
        <button type="submit" class="btn btn-primary btn-full" ${a.staff.length ? '' : 'disabled'}>Save Lecture</button>
      </form>
    </div>
  </div>

  <div class="card">
    <div class="card-title"><span>Lecture Log — ${monthLabel(ym)}</span></div>
    ${(a.lectures || []).filter((l) => monthKeyOf(l.date) === ym).length ? `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Date</th><th>Faculty</th><th>Batch</th><th>Count</th><th>Rate</th><th>Topic</th><th></th></tr></thead>
      <tbody>
        ${(a.lectures || []).filter((l) => monthKeyOf(l.date) === ym).sort((x, y) => (y.date || '').localeCompare(x.date || '')).map((l) => `<tr>
          <td class="mono">${fmtDateShort(l.date)}</td>
          <td><strong>${esc(staffById(l.staffId)?.name || '—')}</strong></td>
          <td>${esc(batchById(l.batchId)?.name || '—')}</td>
          <td class="mono">${l.count}</td>
          <td class="mono">${fmtMoney(l.rate || 0)}</td>
          <td>${esc(l.topic || '—')}</td>
          <td style="text-align:right;"><button class="icon-btn danger" data-dellecture="${l.id}">${ic('trash', 13)}</button></td>
        </tr>`).join('')}
      </tbody>
    </table></div>` : emptyState(ic('calendar', 24), 'No lectures logged for this month', 'Log per-lecture classes above to calculate faculty payouts accurately.')}
  </div>`;
}

/* ---------- 2. Study Material / Kit Inventory ---------- */
function renderOpsKits() {
  const a = acct();
  const items = a.kitItems || [];
  const selItemId = (ui.kitSelItem && items.some((x) => x.id === ui.kitSelItem)) ? ui.kitSelItem : (items[0] ? items[0].id : '');
  const selItem = items.find((x) => x.id === selItemId);
  const studs = visibleStudents();

  return `
  <div class="grid grid-main-side section-gap">
    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('pkg', 16)} Inventory Stock (${items.length})</span></div>
      ${items.length ? items.map((it) => {
        const rem = kitStockRemaining(it.id);
        const pct = it.totalStock ? Math.round((rem / it.totalStock) * 100) : 0;
        return `<div class="list-row">
          <div class="who clickable" data-selkit="${it.id}">
            <div class="stat-ic ${rem <= 5 ? 'danger' : 'slate'}" style="width:34px;height:34px;">${ic('pkg', 16)}</div>
            <div style="min-width:0;flex:1;">
              <div class="name">${esc(it.name)} <span class="pill-chip ${it.id === selItemId ? 'brand' : 'slate'}" style="margin-left:4px;">${esc(it.category || 'Kit')}</span></div>
              <div class="submeta">${rem} left of ${it.totalStock} total${it.unitCost ? ' · Cost ' + fmtMoney(it.unitCost) : ''}</div>
              <div class="progress ${rem <= 5 ? 'rust' : 'sage'}" style="margin-top:5px;"><span style="width:${pct}%;"></span></div>
            </div>
          </div>
          <div class="row-actions">
            <button class="btn btn-ghost btn-xs" data-selkit="${it.id}">Issue List</button>
            ${!isTeacherMode() ? `<button class="icon-btn danger" data-delkit="${it.id}">${ic('trash', 13)}</button>` : ''}
          </div>
        </div>`;
      }).join('') : emptyState(ic('pkg', 26), 'No kit items added', 'Add books, printed modules, bags, or uniforms.')}
    </div>

    ${!isTeacherMode() ? `<div class="card">
      <div class="card-title"><span class="ct-left">${ic('plus', 15)} Add Kit / Material Item</span></div>
      <form id="kitItemForm">
        <div class="field"><label>Item Name</label><input id="kitName" required placeholder="e.g. Class 10 Science Module"/></div>
        <div class="field-row">
          <div class="field"><label>Category</label>
            <select id="kitCat"><option>Books</option><option>Notes</option><option>Uniform / Kit</option><option>Bag / ID</option><option>Other</option></select>
          </div>
          <div class="field"><label>Total Stock</label><input id="kitStock" type="number" min="1" value="20" required/></div>
        </div>
        <div class="field"><label>Unit Cost (${esc(currency())}, optional)</label><input id="kitCost" type="number" min="0" placeholder="300"/></div>
        <button type="submit" class="btn btn-primary btn-full">Add Item</button>
      </form>
    </div>` : ''}
  </div>

  ${selItem ? `<div class="card">
    <div class="card-title">
      <span>Issue Tracker — ${esc(selItem.name)}</span>
      <span class="pill-chip ${kitStockRemaining(selItem.id) <= 5 ? 'rust' : 'sage'}">${kitStockRemaining(selItem.id)} in stock</span>
    </div>
    ${studs.map((s) => {
      const issuedRec = (a.kitIssues || []).find((x) => x.itemId === selItem.id && x.studentId === s.id && x.status === 'issued');
      return `<div class="list-row">
        <div class="who">
          <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
          <div><div class="name">${esc(s.name)}</div><div class="submeta">${esc(batchById(s.batchId)?.name || 'Unassigned')}${issuedRec ? ' · Issued ' + fmtDateShort(issuedRec.date) : ''}</div></div>
        </div>
        <div class="row-actions">
          ${issuedRec
            ? `<span class="stamp stamp-paid">Issued</span><button class="btn btn-ghost btn-xs" data-unissuekit="${issuedRec.id}">Return</button>`
            : `<button class="btn btn-primary btn-xs" data-issuekit="${selItem.id}:${s.id}" ${kitStockRemaining(selItem.id) <= 0 ? 'disabled' : ''}>Mark Issued</button>`}
        </div>
      </div>`;
    }).join('')}
  </div>` : ''}`;
}

/* ---------- 3. Planned Leaves & Extra / Substitute Classes ---------- */
function renderOpsLeaves() {
  const a = acct();
  const studs = visibleStudents();
  const batches = visibleBatches();
  const leaves = (a.leaves || []).slice().sort((x, y) => (y.fromDate || '').localeCompare(x.fromDate || ''));
  const extras = (a.extraClasses || []).slice().sort((x, y) => (y.date || '').localeCompare(x.date || ''));

  return `
  <div class="grid grid-2 section-gap">
    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('calendar', 16)} Log Student Leave</span></div>
      <p style="font-size:12.5px;color:var(--ink-muted);margin:0 0 12px;">Approved leaves prevent false attendance warnings in <strong>Risk Radar</strong> during the leave window.</p>
      <form id="leaveForm">
        <div class="field"><label>Student</label>
          <select id="lvStudent" required>${studs.map((s) => `<option value="${s.id}">${esc(s.name)} (${esc(batchById(s.batchId)?.name || 'Unassigned')})</option>`).join('')}</select>
        </div>
        <div class="field-row">
          <div class="field"><label>From</label><input id="lvFrom" type="date" value="${todayStr()}" required/></div>
          <div class="field"><label>To</label><input id="lvTo" type="date" value="${todayStr()}" required/></div>
        </div>
        <div class="field"><label>Reason</label><input id="lvReason" required placeholder="e.g. Fever / School tour / Family function"/></div>
        <button type="submit" class="btn btn-primary btn-full">Save Approved Leave</button>
      </form>
      <div style="margin-top:14px;">
        ${leaves.map((lv) => {
          const s = studentById(lv.studentId);
          return `<div class="list-row">
            <div><div class="name">${esc(s ? s.name : 'Student')}</div><div class="submeta">${fmtDateShort(lv.fromDate)} → ${fmtDateShort(lv.toDate)} · ${esc(lv.reason)}</div></div>
            <div class="row-actions"><span class="stamp stamp-paid">Approved</span><button class="icon-btn danger" data-delleave="${lv.id}">${ic('trash', 13)}</button></div>
          </div>`;
        }).join('') || `<div class="submeta">No planned leaves logged yet.</div>`}
      </div>
    </div>

    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('clock', 16)} Extra / Substitute / Cancelled Classes</span></div>
      <form id="extraClassForm">
        <div class="field-row">
          <div class="field"><label>Batch</label><select id="exBatch">${batches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Type</label><select id="exType"><option>Extra Revision</option><option>Substitute</option><option>Makeup Class</option><option>Cancelled</option></select></div>
        </div>
        <div class="field-row-3">
          <div class="field"><label>Date</label><input id="exDate" type="date" value="${todayStr()}" required/></div>
          <div class="field"><label>Time</label><input id="exTime" type="time" value="10:00"/></div>
          <div class="field"><label>Faculty</label><select id="exStaff"><option value="">—</option>${a.staff.map((st) => `<option value="${st.id}">${esc(st.name)}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label>Topic / Note</label><input id="exTopic" placeholder="e.g. Board PYQ session"/></div>
        <button type="submit" class="btn btn-primary btn-full">Schedule / Log Class</button>
      </form>
      <div style="margin-top:14px;">
        ${extras.map((ex) => {
          const b = batchById(ex.batchId);
          const msg = `Notice from ${a.name}: ${ex.type} for ${b ? b.name : 'your batch'} on ${fmtDate(ex.date)}${ex.startTime ? ' at ' + ex.startTime : ''}. ${ex.topic || ''}`;
          return `<div class="list-row">
            <div><div class="name">${esc(ex.type)} · ${esc(b ? b.name : '')}</div><div class="submeta">${fmtDateShort(ex.date)}${ex.startTime ? ' ' + esc(ex.startTime) : ''}${ex.topic ? ' · ' + esc(ex.topic) : ''}</div></div>
            <div class="row-actions">
              <a class="icon-btn wa" href="${waLink('', msg)}" target="_blank" rel="noopener" title="Share on WhatsApp">${ic('wa', 14)}</a>
              <button class="icon-btn danger" data-delextra="${ex.id}">${ic('trash', 13)}</button>
            </div>
          </div>`;
        }).join('') || `<div class="submeta">No extra or substitute classes logged yet.</div>`}
      </div>
    </div>
  </div>`;
}

/* ---------- 4. Batch Notes & Lecture Links Library ---------- */
function renderOpsNotes() {
  const batches = visibleBatches();
  const filterB = ui.notesBatch || '';
  const notes = (acct().notes || []).filter((n) => (!filterB || n.batchId === filterB) && batches.some((b) => b.id === n.batchId));

  return `
  <div class="grid grid-main-side">
    <div class="card">
      <div class="card-title">
        <span>Notes &amp; Video Library (${notes.length})</span>
        <select id="notesBatchFilter" class="input-inline" style="width:auto;">
          <option value="">All Batches</option>
          ${batches.map((b) => `<option value="${b.id}" ${filterB === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
        </select>
      </div>
      ${notes.length ? notes.map((n) => {
        const b = batchById(n.batchId);
        const waTxt = `Study Material (${acct().name})\nBatch: ${b ? b.name : ''}\nChapter: ${n.chapter}\n${n.title}\nLink: ${n.url}`;
        return `<div class="list-row">
          <div class="who">
            <div class="stat-ic slate" style="width:34px;height:34px;">${ic('link', 15)}</div>
            <div style="min-width:0;flex:1;">
              <div class="name">${esc(n.title)} <span class="pill-chip brand" style="margin-left:4px;">${esc(n.type || 'PDF')}</span></div>
              <div class="submeta">${esc(b ? b.name : '')} · ${esc(n.chapter)} · Added ${fmtDateShort(n.addedDate)}</div>
            </div>
          </div>
          <div class="row-actions">
            <a class="btn btn-ghost btn-xs" href="${esc(n.url)}" target="_blank" rel="noopener">Open</a>
            <a class="icon-btn wa" title="Share link on WhatsApp" href="${waLink('', waTxt)}" target="_blank" rel="noopener">${ic('wa', 14)}</a>
            <button class="icon-btn danger" data-delnote="${n.id}">${ic('trash', 13)}</button>
          </div>
        </div>`;
      }).join('') : emptyState(ic('book', 26), 'No notes uploaded yet', 'Link Drive PDFs, worksheets, or YouTube revision videos for students.')}
    </div>

    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('plus', 15)} Add Material Link</span></div>
      <form id="noteForm">
        <div class="field"><label>Batch</label><select id="ntBatch" required>${batches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></div>
        <div class="field-row">
          <div class="field"><label>Chapter</label><input id="ntChapter" required placeholder="e.g. Quadratic Equations"/></div>
          <div class="field"><label>Type</label><select id="ntType"><option>PDF / Drive</option><option>Video</option><option>Worksheet</option><option>Formula Sheet</option></select></div>
        </div>
        <div class="field"><label>Title</label><input id="ntTitle" required placeholder="e.g. Chapter Revision Notes"/></div>
        <div class="field"><label>URL (Drive / YouTube / PDF)</label><input id="ntUrl" type="url" required placeholder="https://..."/></div>
        <button type="submit" class="btn btn-primary btn-full">Save to Library</button>
      </form>
    </div>
  </div>`;
}

/* ---------- 5. Shareable Self-Grading MCQ Quiz Builder (#quiz=...) ---------- */
function renderOpsQuiz() {
  const a = acct();
  const batches = visibleBatches();
  const quizzes = (a.quizzes || []).filter((q) => batches.some((b) => b.id === q.batchId));
  const baseUrl = window.location.href.split('#')[0];

  return `
  <div class="grid grid-main-side">
    <div class="card">
      <div class="card-title"><span>Shareable Quizzes (${quizzes.length})</span></div>
      <p style="font-size:12.5px;color:var(--ink-muted);margin:0 0 12px;">Zero-backend MCQ quizzes encoded in the link (<code>#quiz=...</code>). Students open on WhatsApp, see instant scores + solutions, and send back their result code.</p>
      ${quizzes.length ? quizzes.map((qz) => {
        const b = batchById(qz.batchId);
        const snap = { c: a.name, t: qz.title, b: b ? b.name : '', d: qz.durationMin || 10, qs: qz.questions };
        const qUrl = `${baseUrl}#quiz=${encodeSnapshot(snap)}`;
        return `<div class="list-row">
          <div class="who">
            <div class="stat-ic" style="width:34px;height:34px;">${ic('award', 16)}</div>
            <div style="min-width:0;flex:1;">
              <div class="name">${esc(qz.title)}</div>
              <div class="submeta">${esc(b ? b.name : '')} · ${qz.questions.length} Qs · ${qz.durationMin || 10} min</div>
            </div>
          </div>
          <div class="row-actions">
            <a class="btn btn-ghost btn-xs" href="${esc(qUrl)}" target="_blank" rel="noopener">Preview</a>
            <button class="btn btn-primary btn-xs" data-copyquiz="${esc(qUrl)}">${ic('copy', 12)} Copy Link</button>
            <a class="icon-btn wa" href="${waLink('', 'Attempt this quiz from ' + a.name + ' (' + qz.title + ', ' + qz.questions.length + ' Qs):\n' + qUrl)}" target="_blank" rel="noopener">${ic('wa', 14)}</a>
            <button class="icon-btn danger" data-delquiz="${qz.id}">${ic('trash', 13)}</button>
          </div>
        </div>`;
      }).join('') : emptyState(ic('award', 26), 'No quizzes created yet', 'Build your first self-grading MCQ quiz on the right.')}
    </div>

    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('plus', 15)} Quick Quiz Builder</span></div>
      <form id="quizForm">
        <div class="field-row">
          <div class="field"><label>Batch</label><select id="qzBatch" required>${batches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Timer (min)</label><input id="qzMin" type="number" min="2" max="60" value="10"/></div>
        </div>
        <div class="field"><label>Quiz Title</label><input id="qzTitle" required placeholder="e.g. Algebra MCQ Drill"/></div>
        <div class="field">
          <label>Questions (one per line: <code>Question | OptA | OptB | OptC | OptD | CorrectIndex(1-4) | Explanation</code>)</label>
          <textarea id="qzBulk" rows="6" placeholder="What is 2+2? | 3 | 4 | 5 | 6 | 2 | Basic addition&#10;Square root of 49? | 6 | 7 | 8 | 9 | 2 | 7x7=49" required></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Create Shareable Quiz</button>
      </form>
    </div>
  </div>`;
}

/* ---------- 6. Certificates & Admission Form PDFs ---------- */
function renderOpsCerts() {
  const studs = visibleStudents();
  return `
  <div class="grid grid-2">
    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('fileText', 16)} Student Certificates (PDF)</span></div>
      <form id="certForm">
        <div class="field"><label>Select Student</label><select id="certStudent" required>${studs.map((s) => `<option value="${s.id}">${esc(s.name)} (${esc(batchById(s.batchId)?.name || 'Unassigned')})</option>`).join('')}</select></div>
        <div class="field"><label>Document Type</label>
          <select id="certType">
            <option value="Course Completion Certificate">Course Completion Certificate</option>
            <option value="Merit & Achievement Certificate">Merit &amp; Achievement Certificate</option>
            <option value="Bonafide Study Certificate">Bonafide Study Certificate</option>
          </select>
        </div>
        <div class="field"><label>Remark / Achievement (optional)</label><input id="certRemark" placeholder="e.g. Scored 94% in Mock Board Exams 2026–27"/></div>
        <button type="submit" class="btn btn-primary btn-full">${ic('download', 14)} Download Certificate PDF</button>
      </form>
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('printer', 16)} Admission Form PDF</span></div>
      <p style="font-size:13px;color:var(--ink-muted);margin:0 0 14px;">Generate a printable A4 student admission form — either blank for walk-in enquiries at the desk, or pre-filled for an enrolled student.</p>
      <div class="field">
        <label>Pre-fill Student (leave blank for empty form)</label>
        <select id="admFormStudent">
          <option value="">— Blank Walk-in Admission Form —</option>
          ${studs.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}
        </select>
      </div>
      <button type="button" class="btn btn-primary btn-full" id="downloadAdmFormBtn">${ic('download', 14)} Download Admission Form PDF</button>
    </div>
  </div>`;
}

/* ---------- 7. Bulk CSV Student Import ---------- */
function renderOpsImport() {
  const prev = ui.importPreview;
  return `
  <div class="card">
    <div class="card-title">
      <span class="ct-left">${ic('upload', 16)} Bulk Student CSV Import</span>
      <button type="button" class="btn btn-ghost btn-xs" id="downloadCsvTplBtn">${ic('download', 12)} Sample CSV</button>
    </div>
    <p style="font-size:12.5px;color:var(--ink-muted);margin:0 0 12px;">Columns supported (header row): <code>Name, RollNo, Batch, Class, ParentName, ParentWhatsapp, FeeAmount, Discount, DOB</code>. Missing batches default to the first batch.</p>
    <div class="field">
      <input type="file" id="csvImportInput" accept=".csv,text/csv"/>
    </div>
    ${prev && prev.length ? `
      <div class="table-wrap section-gap"><table class="data-table">
        <thead><tr><th>Name</th><th>Roll</th><th>Batch</th><th>Parent Phone</th><th>Fee</th></tr></thead>
        <tbody>
          ${prev.slice(0, 15).map((r) => `<tr><td><strong>${esc(r.name)}</strong></td><td class="mono">${esc(r.rollNo)}</td><td>${esc(r.batchName)}</td><td class="mono">${esc(r.parentWhatsapp)}</td><td class="mono">${fmtMoney(r.feeAmount)}</td></tr>`).join('')}
        </tbody>
      </table></div>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <span style="font-size:13px;color:var(--ink-soft);">Ready to import <strong>${prev.length}</strong> student(s).</span>
        <button type="button" class="btn btn-sage btn-sm" id="confirmCsvImportBtn">${ic('check', 14)} Import All Now</button>
        <button type="button" class="btn btn-ghost btn-sm" id="clearCsvImportBtn">Cancel</button>
      </div>
    ` : emptyState(ic('upload', 24), 'No CSV loaded', 'Download the sample CSV template, fill it in Excel/Sheets, and upload it here.')}
  </div>`;
}

/* ---------- QR Code Attendance Scanner Tab (under Attendance) ---------- */
function renderQrScanTab() {
  const hasDetector = typeof window.BarcodeDetector === 'function';
  const log = ui.qrScanLog || [];
  return `
  <div class="grid grid-main-side">
    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('qr', 16)} Scan Student ID Card QR</span></div>
      <div class="field-row">
        <div class="field"><label>Mark Status As</label>
          <select id="qrStatusSel">
            <option value="present" ${ui.qrStatus === 'present' ? 'selected' : ''}>Present</option>
            <option value="late" ${ui.qrStatus === 'late' ? 'selected' : ''}>Late</option>
            <option value="absent" ${ui.qrStatus === 'absent' ? 'selected' : ''}>Absent</option>
          </select>
        </div>
        <div class="field" style="display:flex;flex-direction:column;justify-content:flex-end;">
          <label>&nbsp;</label>
          <button type="button" class="btn btn-primary btn-full" id="qrCameraBtn" ${hasDetector ? '' : 'disabled'}>${ic('camera', 14)} ${hasDetector ? 'Start Camera Scan' : 'Camera Detector Unavailable'}</button>
        </div>
      </div>
      <video id="qrVideo" autoplay playsinline muted style="display:none;width:100%;max-height:240px;border-radius:12px;background:#0f172a;margin-bottom:12px;"></video>
      <div class="field" style="margin-top:8px;">
        <label>Fast Roll No / USB QR Scanner Input (Press Enter)</label>
        <form id="qrManualForm" style="display:flex;gap:8px;">
          <input id="qrManualInput" class="input-inline" style="flex:1;" placeholder="Type Roll No (e.g. 10-01) or scan ID card QR..." autofocus/>
          <button type="submit" class="btn btn-sage">Mark</button>
        </form>
      </div>
      <p class="field-hint">Works directly with ID Cards generated under <strong>Batches → ID Cards PDF</strong>.</p>
    </div>

    <div class="card">
      <div class="card-title"><span>Live Scan Feed (${log.length})</span>${log.length ? `<button class="btn btn-ghost btn-xs" id="qrClearLog">Clear</button>` : ''}</div>
      ${log.length ? log.slice().reverse().slice(0, 12).map((item) => `<div class="list-row">
        <div><div class="name">${esc(item.name)}</div><div class="submeta">${esc(item.time)} · Roll ${esc(item.rollNo || '—')}</div></div>
        <span class="stamp ${item.status === 'present' ? 'stamp-paid' : item.status === 'late' ? 'stamp-partial' : 'stamp-unpaid'}">${esc(item.status)}</span>
      </div>`).join('') : emptyState(ic('qr', 24), 'Waiting for scans', 'Each scanned student will appear here immediately.')}
    </div>
  </div>`;
}

/* ---------- Standalone Student Self-Grading MCQ Quiz Runner (#quiz=...) ---------- */
function renderStandaloneQuiz(snap) {
  if (!snap || !Array.isArray(snap.qs) || !snap.qs.length) {
    return `<div class="portal-wrap"><div class="portal-card"><div class="portal-hero"><div class="eyebrow">CoachingPro Quiz</div><h1>Invalid Quiz Link</h1></div><div class="portal-body"><p>This quiz link looks incomplete. Please ask your teacher for a fresh link.</p></div></div></div>`;
  }
  const run = ui.quizRun || { name: '', answers: {}, submitted: false };
  let score = 0;
  if (run.submitted) {
    snap.qs.forEach((q, idx) => { if (Number(run.answers[idx]) === Number(q.ans)) score++; });
  }
  const pct = Math.round((score / snap.qs.length) * 100);
  const resCode = run.submitted ? `QUIZ:${snap.t.slice(0, 16)}|${(run.name || 'Student').slice(0, 18)}|${score}/${snap.qs.length}(${pct}%)` : '';

  return `<div class="portal-wrap"><div class="portal-card">
    <div class="portal-hero">
      <div class="eyebrow">${esc(snap.c || 'CoachingPro')} · ${esc(snap.b || 'MCQ Quiz')}</div>
      <h1>${esc(snap.t)}</h1>
      <div class="meta">${snap.qs.length} Questions · ${snap.d || 10} min recommended · Self-grading</div>
    </div>
    <div class="portal-body">
      ${!run.submitted ? `
        <div class="field"><label>Your Name</label><input id="qzStudentName" placeholder="Enter full name" value="${esc(run.name || '')}"/></div>
        ${snap.qs.map((q, idx) => `<div class="card" style="padding:14px;box-shadow:none;">
          <div style="font-weight:600;color:var(--ink);margin-bottom:8px;">Q${idx + 1}. ${esc(q.q)}</div>
          <div style="display:grid;gap:6px;">
            ${(q.opts || []).map((opt, oi) => `<label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:8px;cursor:pointer;background:${Number(run.answers[idx]) === oi ? 'var(--brand-soft)' : 'var(--surface)'};">
              <input type="radio" name="qz_${idx}" value="${oi}" ${Number(run.answers[idx]) === oi ? 'checked' : ''} data-qzans="${idx}:${oi}"/>
              <span>${esc(opt)}</span>
            </label>`).join('')}
          </div>
        </div>`).join('')}
        <button type="button" class="btn btn-primary btn-full" id="qzSubmitBtn">Submit Quiz &amp; Check Score</button>
      ` : `
        <div class="grid grid-2">
          ${statCard('Score', `${score} / ${snap.qs.length}`, esc(run.name || 'Student'), 'award', pct >= 80 ? 'success' : pct < 50 ? 'danger' : '')}
          ${statCard('Percentage', `${pct}%`, pct >= 80 ? 'Excellent!' : pct >= 50 ? 'Good effort' : 'Needs revision', 'checkSquare', pct >= 80 ? 'success' : pct < 50 ? 'danger' : 'warning')}
        </div>
        <div class="card" style="padding:12px;background:var(--bg);box-shadow:none;">
          <div class="submeta" style="margin-bottom:4px;">Result code to share with teacher on WhatsApp:</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <code style="font-size:12px;font-weight:600;">${esc(resCode)}</code>
            <a class="btn btn-wa btn-xs" href="${waLink('', resCode)}" target="_blank" rel="noopener">${ic('wa', 12)} Send Result</a>
          </div>
        </div>
        ${snap.qs.map((q, idx) => {
          const picked = Number(run.answers[idx]);
          const ok = picked === Number(q.ans);
          return `<div class="card" style="padding:14px;box-shadow:none;border-color:${ok ? 'var(--success-border)' : 'var(--danger-border)'};">
            <div style="font-weight:600;color:var(--ink);">Q${idx + 1}. ${esc(q.q)}</div>
            <div class="submeta" style="margin-top:4px;color:${ok ? 'var(--success)' : 'var(--danger)'};">Your answer: ${esc(q.opts[picked] || 'Skipped')} · Correct: <strong>${esc(q.opts[q.ans] || '')}</strong></div>
            ${q.exp ? `<div style="font-size:12px;color:var(--ink-soft);margin-top:4px;">${esc(q.exp)}</div>` : ''}
          </div>`;
        }).join('')}
        <button type="button" class="btn btn-ghost btn-full" id="qzRetryBtn">Retry Quiz</button>
      `}
    </div>
  </div></div>`;
}

/* ---------- Ctrl+K Global Command Palette ---------- */
function renderCommandPalette() {
  if (!ui.cmdOpen) return '';
  const q = (ui.cmdQuery || '').toLowerCase().trim();
  const a = acct();
  const items = [];
  const pushNav = (label, meta, nav, extra = '') => items.push({ kind: 'Nav', label, meta, attr: `data-cmdnav="${nav}" ${extra}` });

  pushNav('Dashboard', 'Overview & birthdays', 'dashboard');
  pushNav('QR Attendance Scanner', 'Scan student ID cards', 'attendance', 'data-cmdsub="qr"');
  pushNav('AI Studio', 'Ask Data, Risk Radar, OCR, Voice', 'ai');
  pushNav('Centre Ops — Payroll', 'Faculty salaries & lectures', 'ops', 'data-cmdsub="payroll"');
  pushNav('Centre Ops — Study Kits', 'Inventory & issue status', 'ops', 'data-cmdsub="kits"');
  pushNav('Centre Ops — Quiz Links', 'Shareable MCQ quizzes', 'ops', 'data-cmdsub="quiz"');
  pushNav('Centre Ops — Certificates', 'Bonafide, Completion & Admission Form', 'ops', 'data-cmdsub="certs"');
  pushNav('Centre Ops — CSV Import', 'Bulk add students', 'ops', 'data-cmdsub="import"');
  if (!isTeacherMode()) {
    pushNav('Fees & Expenses', 'Dues, receipts, GSTR-1 export', 'fees');
    pushNav('Settings & GST', 'Branding, UPI, GSTIN, Backup', 'settings');
  }
  visibleStudents().forEach((s) => {
    items.push({ kind: 'Student', label: s.name, meta: `${batchById(s.batchId)?.name || 'Unassigned'} · Roll ${s.rollNo || '—'}`, attr: `data-cmdstudent="${s.id}"` });
  });
  visibleBatches().forEach((b) => {
    items.push({ kind: 'Batch', label: b.name, meta: `${studentsInBatch(b.id).length} students · ${b.subject || ''}`, attr: `data-cmdbatch="${b.id}"` });
  });
  (a.leads || []).forEach((l) => {
    if (!isTeacherMode()) items.push({ kind: 'Lead', label: l.name, meta: `${l.status} · ${l.phone || ''}`, attr: `data-cmdnav="leads"` });
  });

  const shown = items.filter((it) => !q || it.label.toLowerCase().includes(q) || it.meta.toLowerCase().includes(q) || it.kind.toLowerCase().includes(q)).slice(0, 12);

  return `<div class="modal-overlay" id="cmdOverlay" role="dialog" aria-modal="true" aria-label="Quick search">
    <div class="modal" style="padding:14px;max-width:540px;">
      <div style="display:flex;align-items:center;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--border);">
        ${ic('search', 16)}
        <input id="cmdSearchInput" value="${esc(ui.cmdQuery || '')}" placeholder="Search students, batches, or jump to a screen..." style="border:none;outline:none;flex:1;font-size:14px;background:transparent;" autofocus/>
        <span class="pill-chip slate" style="font-size:10px;">ESC</span>
      </div>
      <div style="max-height:320px;overflow-y:auto;margin-top:8px;">
        ${shown.map((it) => `<div class="list-row" style="cursor:pointer;margin-bottom:4px;padding:8px 10px;" ${it.attr}>
          <div><div class="name">${esc(it.label)}</div><div class="submeta">${esc(it.meta)}</div></div>
          <span class="pill-chip ${it.kind === 'Student' ? 'brand' : 'slate'}">${esc(it.kind)}</span>
        </div>`).join('') || `<div class="submeta" style="padding:18px;text-align:center;">No matches found.</div>`}
      </div>
    </div>
  </div>`;
}

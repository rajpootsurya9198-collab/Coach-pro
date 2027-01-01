/* ============================================================
   COACHINGPRO v3 — Growth & Settings Views (Modern Clean SaaS)
   Enquiries CRM, Broadcast Queue, Settings & Templates
   ============================================================ */

/* ---------------- ENQUIRIES / LEAD CRM ---------------- */
function renderLeads() {
  const a = acct();
  const counts = {};
  LEAD_STATUSES.forEach((st) => { counts[st] = 0; });
  a.leads.forEach((l) => { counts[l.status] = (counts[l.status] || 0) + 1; });
  const filtered = a.leads
    .filter((l) => ui.leadStatusFilter === 'All' || l.status === ui.leadStatusFilter)
    .sort((x, y) => (x.followUpDate || '9999').localeCompare(y.followUpDate || '9999'));

  return `
  <div class="topbar">
    <div><h1>Enquiries &amp; Leads</h1><div class="subtitle">Track walk-ins, demos &amp; follow-ups — convert to a student in one click</div></div>
    <div class="topbar-actions">
      <button class="btn btn-ghost btn-sm" id="exportLeadsCsv">${ic('download', 14)} CSV</button>
      <button class="btn btn-primary btn-sm" id="addLeadBtn">${ic('plus', 14)} New Enquiry</button>
    </div>
  </div>

  <div class="grid grid-6 section-gap">
    ${LEAD_STATUSES.map((st) => `
      <div class="stat-card" style="cursor:pointer;padding:14px 16px;${ui.leadStatusFilter === st ? 'border-color:var(--brand);box-shadow:0 0 0 3px var(--brand-ring);' : ''}" data-leadfilter="${st}">
        <div class="label" style="font-size:10.5px;">${st}</div>
        <div class="value" style="font-size:22px;">${counts[st] || 0}</div>
      </div>
    `).join('')}
  </div>

  <div class="filter-bar">
    <div class="pill-group">
      ${['All', ...LEAD_STATUSES].map((st) => `<span class="pill ${ui.leadStatusFilter === st ? 'selected' : ''}" data-leadfilter="${st}">${st}</span>`).join('')}
    </div>
  </div>

  <div class="card">
    ${filtered.length ? filtered.map((l) => {
      const overdue = !['Enrolled', 'Lost'].includes(l.status) && l.followUpDate && l.followUpDate < todayStr();
      const b = batchById(l.targetBatchId);
      return `<div class="list-row">
        <div class="who">
          <div class="avatar">${esc((l.name[0] || 'L').toUpperCase())}</div>
          <div>
            <div class="name">${esc(l.name)} ${overdue ? `<span class="pill-chip rust" style="font-size:10.5px;margin-left:5px;">Overdue</span>` : ''}</div>
            <div class="submeta">
              ${esc(l.classInterest || (b ? b.name : 'General'))} · ${esc(l.source || 'Walk-in')}
              ${l.parentName ? ' · Parent: ' + esc(l.parentName) : ''}
              ${l.demoDate ? ' · Demo ' + fmtDateShort(l.demoDate) : ''}
              ${l.followUpDate ? ' · Follow-up ' + fmtDateShort(l.followUpDate) : ''}
            </div>
            ${l.notes ? `<div class="submeta" style="color:var(--ink-faint);margin-top:2px;">${esc(l.notes)}</div>` : ''}
          </div>
        </div>
        <div class="row-actions">
          <select class="input-inline" style="width:auto;padding:5.5px 9px;font-size:12px;" data-leadstatus="${l.id}">
            ${LEAD_STATUSES.map((st) => `<option value="${st}" ${l.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
          ${l.status !== 'Enrolled' ? `<button class="btn btn-sage btn-xs" data-convertlead="${l.id}">Convert ${ic('arrowRight', 12)}</button>` : `<span class="stamp stamp-paid">Enrolled</span>`}
          ${l.phone ? `<a class="icon-btn wa" title="WhatsApp follow-up" href="${waLink(l.phone, 'Hello ' + (l.parentName || l.name) + ', following up from ' + a.name + ' regarding ' + (l.classInterest || 'admission') + '. Let us know a good time to connect!')}" target="_blank" rel="noopener">${ic('wa', 14)}</a>` : ''}
          <button class="icon-btn" title="Edit" data-editlead="${l.id}">${ic('edit', 14)}</button>
          <button class="icon-btn danger" title="Delete" data-dellead="${l.id}">${ic('trash', 14)}</button>
        </div>
      </div>`;
    }).join('') : emptyState(ic('target', 26), 'No enquiries in this stage', 'Add walk-in, Instagram, or phone enquiries to grow admissions.')}
  </div>`;
}

/* ---------------- BROADCAST QUEUE ---------------- */
function renderBroadcast() {
  const a = acct();
  const d = ui.broadcastDraft;
  const recipients = getBroadcastRecipients();
  const quickPresets = [
    { label: 'Holiday Notice', text: 'Classes will remain closed on [Date] due to [Reason]. Regular schedule resumes next day.' },
    { label: 'Extra Class', text: 'There will be a special extra revision class on [Date] at [Time]. Please ensure attendance.' },
    { label: 'PTM Invite', text: 'You are invited to our Parent-Teacher Meeting on [Date] between [Time] to discuss progress.' },
    { label: 'Exam Schedule', text: 'Upcoming unit test is scheduled on [Date]. Syllabus: [Chapters]. Please revise thoroughly.' }
  ];

  return `
  <div class="topbar">
    <div><h1>Broadcast Messages</h1><div class="subtitle">Queue announcements, notices &amp; exam updates on WhatsApp</div></div>
  </div>
  <div class="grid grid-main-side">
    <div class="card">
      <div class="card-title">Compose Announcement</div>
      <div class="field-row">
        <div class="field">
          <label>Audience</label>
          <select id="bcAudience">
            <option value="all" ${d.audience === 'all' ? 'selected' : ''}>All Students (${a.students.length})</option>
            <option value="batch" ${d.audience === 'batch' ? 'selected' : ''}>Specific Batch</option>
            <option value="pending_fees" ${d.audience === 'pending_fees' ? 'selected' : ''}>Fees Pending / Partial</option>
            <option value="low_att" ${d.audience === 'low_att' ? 'selected' : ''}>Low Attendance (&lt;75%)</option>
            <option value="leads" ${d.audience === 'leads' ? 'selected' : ''}>Active Enquiries</option>
          </select>
        </div>
        ${d.audience === 'batch' ? `<div class="field">
          <label>Select Batch</label>
          <select id="bcBatch">
            ${a.batches.map((b) => `<option value="${b.id}" ${d.batchId === b.id ? 'selected' : ''}>${esc(b.name)} (${studentsInBatch(b.id).length})</option>`).join('')}
          </select>
        </div>` : ''}
      </div>
      <div class="field">
        <label>Quick Starter Notice</label>
        <div class="pill-group">
          ${quickPresets.map((p, i) => `<span class="pill" data-bcpreset="${i}">${esc(p.label)}</span>`).join('')}
        </div>
      </div>
      <div class="field">
        <label>Message Body</label>
        <textarea id="bcMessage" rows="5" placeholder="Type your notice here...">${esc(d.message)}</textarea>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <span style="font-size:13px;color:var(--ink-muted);">Ready to queue for <strong style="color:var(--ink);">${recipients.length}</strong> recipient${recipients.length === 1 ? '' : 's'}</span>
        <button class="btn btn-primary" id="launchBroadcastBtn">${ic('send', 14)} Launch WhatsApp Queue</button>
      </div>
    </div>
    <div class="card">
      <div class="card-title">Live Message Preview</div>
      <div id="bcPreviewBox" style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:15px;font-size:13px;white-space:pre-wrap;line-height:1.55;color:var(--ink-soft);">
${esc(fillTemplate('broadcast', {
  centre: a.name,
  parent: recipients[0] ? (recipients[0].parentName || recipients[0].name) : 'Parent',
  student: recipients[0] ? recipients[0].name : 'Student',
  message: d.message || '[Your notice text will appear here]'
}))}
      </div>
      <p class="field-hint" style="margin-top:10px;">Opens one pre-filled WhatsApp chat at a time inside the queue modal with Copy + Skip controls.</p>
    </div>
  </div>`;
}

function getBroadcastRecipients() {
  const a = acct();
  const d = ui.broadcastDraft;
  if (d.audience === 'batch') {
    const bId = d.batchId || (a.batches[0] && a.batches[0].id);
    return studentsInBatch(bId);
  }
  if (d.audience === 'pending_fees') return a.students.filter((s) => computeStatus(s) !== 'paid');
  if (d.audience === 'low_att') return a.students.filter((s) => { const st = overallAttendanceStats(s.id); return st.total > 0 && st.pct < 75; });
  if (d.audience === 'leads') return a.leads.filter((l) => !['Enrolled', 'Lost'].includes(l.status)).map((l) => ({ id: l.id, name: l.name, parentName: l.parentName, parentWhatsapp: l.phone }));
  return a.students;
}

/* ---------------- SETTINGS, TEMPLATES, STAFF & BACKUP ---------------- */
function renderSettings() {
  const a = acct();
  const s = a.settings;
  const usedBytes = SafeStorage.approxUsageBytes();
  const usedKB = (usedBytes / 1024).toFixed(1);
  const quotaPct = Math.min(100, Math.round((usedBytes / (5 * 1024 * 1024)) * 100));
  const chips = ['{centre}', '{parent}', '{student}', '{batch}', '{amount}', '{balance}', '{deadline}', '{receipt_no}', '{date}', '{status}', '{homework}', '{upi}'];
  const tplFields = [
    { key: 'feeReminder', label: 'Fee Reminder' },
    { key: 'receipt', label: 'Payment Receipt Confirmation' },
    { key: 'attendance', label: 'Daily Attendance Update' },
    { key: 'absence', label: 'Absence Alert' },
    { key: 'homework', label: 'Homework Alert' },
    { key: 'broadcast', label: 'General Broadcast Notice' }
  ];

  return `
  <div class="topbar">
    <div><h1>Settings &amp; Backup</h1><div class="subtitle">Centre branding, UPI details, message templates, staff &amp; local backup</div></div>
  </div>

  <div class="grid grid-2 section-gap">
    <div class="card">
      <div class="card-title">Centre Profile &amp; Payments</div>
      <form id="settingsForm">
        <div class="field-row">
          <div class="field"><label>Centre Name</label><input id="setName" value="${esc(a.name)}" required/></div>
          <div class="field"><label>Currency Symbol</label><input id="setCurrency" value="${esc(s.currency || '₹')}" maxlength="4"/></div>
        </div>
        <div class="field"><label>Tagline (on receipts)</label><input id="setTagline" value="${esc(s.tagline || '')}" placeholder="CBSE · ICSE · JEE Foundation"/></div>
        <div class="field-row">
          <div class="field"><label>Contact Phone / WhatsApp</label><input id="setPhone" value="${esc(s.phone || '')}" placeholder="919876543210"/></div>
          <div class="field"><label>Email</label><input id="setEmail" type="email" value="${esc(s.email || '')}"/></div>
        </div>
        <div class="field"><label>Address</label><input id="setAddress" value="${esc(s.address || '')}" placeholder="Street, Area, City"/></div>
        <div class="field-row">
          <div class="field"><label>UPI ID (for QR &amp; reminders)</label><input id="setUpi" value="${esc(s.upiId || '')}" placeholder="yourcentre@upi"/></div>
          <div class="field"><label>Receipt Prefix</label><input id="setPrefix" value="${esc(s.receiptPrefix || 'CP-')}" maxlength="8"/></div>
        </div>
        <div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:14px;">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer;margin-bottom:${s.gstEnabled ? '10px' : '0'};">
            <input type="checkbox" id="setGstEnabled" ${s.gstEnabled ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--brand);"/> Enable GST Tax Invoices (SAC 9992)
          </label>
          ${s.gstEnabled ? `
            <div class="field-row">
              <div class="field" style="margin-bottom:8px;"><label>GSTIN</label><input id="setGstin" value="${esc(s.gstin || '')}" placeholder="27AABCU9603R1ZM"/></div>
              <div class="field" style="margin-bottom:8px;"><label>SAC Code</label><input id="setSac" value="${esc(s.sacCode || '9992')}"/></div>
            </div>
            <div class="field-row">
              <div class="field" style="margin-bottom:0;"><label>GST Rate %</label><input id="setGstRate" type="number" min="0" max="28" value="${esc(s.gstRate != null ? s.gstRate : 18)}"/></div>
              <div class="field" style="margin-bottom:0;"><label>Tax Split</label>
                <select id="setGstMode">
                  <option value="CGST+SGST" ${(s.gstMode || 'CGST+SGST') === 'CGST+SGST' ? 'selected' : ''}>CGST + SGST</option>
                  <option value="IGST" ${s.gstMode === 'IGST' ? 'selected' : ''}>IGST</option>
                </select>
              </div>
            </div>
          ` : ''}
        </div>
        <div class="field">
          <label>Centre Logo (optional PNG/JPG)</label>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <input type="file" id="setLogoFile" accept="image/*" style="max-width:240px;"/>
            ${s.logoDataUrl ? `<button type="button" class="btn btn-rust btn-xs" id="clearLogoBtn">Remove Logo</button>` : ''}
          </div>
        </div>
        <button type="submit" class="btn btn-primary">Save Centre Settings</button>
      </form>
    </div>

    <div style="display:grid;gap:16px;align-content:start;">
      <div class="card">
        <div class="card-title"><span class="ct-left">${ic('database', 16)} Backup, Restore &amp; Exports</span></div>
        <p style="font-size:12.5px;color:var(--ink-muted);margin:0 0 12px;">All records stay in browser storage during testing. Export a JSON backup regularly to keep your data safe.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <button class="btn btn-primary btn-sm" id="exportBackupBtn">${ic('download', 14)} Export JSON Backup</button>
          <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
            ${ic('upload', 14)} Import (Replace)
            <input type="file" id="importReplaceInput" accept=".json,application/json" hidden/>
          </label>
          <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
            ${ic('upload', 14)} Import (Merge)
            <input type="file" id="importMergeInput" accept=".json,application/json" hidden/>
          </label>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
          <button class="btn btn-ghost btn-xs" id="setExpStudentsCsv">Students CSV</button>
          <button class="btn btn-ghost btn-xs" id="setExpFeesCsv">Payments CSV</button>
          <button class="btn btn-ghost btn-xs" id="setExpExpensesCsv">Expenses CSV</button>
          <button class="btn btn-ghost btn-xs" id="setExpLeadsCsv">Leads CSV</button>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--ink-muted);margin-bottom:5px;">
            <span>Local Storage Usage</span><span class="mono">${usedKB} KB (~${quotaPct}% of 5 MB)</span>
          </div>
          <div class="progress ${quotaPct > 75 ? 'rust' : quotaPct > 45 ? 'amber' : 'sage'}"><span style="width:${Math.max(2, quotaPct)}%;"></span></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
          <button class="btn btn-ghost btn-xs" id="seedDemoBtn">Load Demo Sample Data</button>
          <button class="btn btn-rust btn-xs" id="resetDataBtn">Reset Account Data</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title"><span class="ct-left">${ic('shield', 16)} Role Preview (Testing Mode)</span></div>
        <p style="font-size:12.5px;color:var(--ink-muted);margin:0 0 10px;">Simulate a Teacher login — finance, enquiries &amp; settings are hidden and batches are scoped to the selected teacher.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select id="previewStaffPick" class="input-inline" style="flex:1;min-width:160px;">
            ${a.staff.length
              ? a.staff.map((st) => `<option value="${st.id}">${esc(st.name)} (${(st.batchIds || []).length} batches)</option>`).join('')
              : '<option value="">Add a teacher below first (or preview all batches)</option>'}
          </select>
          <button class="btn btn-primary btn-sm" id="enterTeacherModeBtn">Preview Teacher View</button>
        </div>
      </div>
    </div>
  </div>

  <div class="card section-gap">
    <div class="card-title">
      <span>Staff &amp; Teachers (${a.staff.length})</span>
      <button class="btn btn-primary btn-sm" id="addStaffBtn">${ic('plus', 14)} Add Teacher</button>
    </div>
    ${a.staff.length ? a.staff.map((st) => {
      const assigned = (st.batchIds || []).map((id) => batchById(id)?.name).filter(Boolean);
      return `<div class="list-row">
        <div class="who">
          <div class="avatar">${esc((st.name[0] || 'T').toUpperCase())}</div>
          <div>
            <div class="name">${esc(st.name)} <span class="pill-chip brand" style="margin-left:5px;">${esc(st.role || 'Faculty')}</span></div>
            <div class="submeta">${esc(st.subject || 'General')}${st.phone ? ' · ' + esc(st.phone) : ''}${st.salary ? ' · ' + fmtMoney(st.salary) + '/mo' : ''} · ${assigned.length ? esc(assigned.join(', ')) : 'All batches'}</div>
          </div>
        </div>
        <div class="row-actions">
          <button class="icon-btn" data-editstaff="${st.id}" title="Edit">${ic('edit', 14)}</button>
          <button class="icon-btn danger" data-delstaff="${st.id}" title="Remove">${ic('trash', 14)}</button>
        </div>
      </div>`;
    }).join('') : emptyState(ic('users', 26), 'No staff added yet', 'Add faculty members to assign batches and preview Teacher view.')}
  </div>

  <div class="card">
    <div class="card-title">
      <span>WhatsApp Message Templates</span>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="btn btn-ghost btn-xs" data-presetlang="en">English Preset</button>
        <button class="btn btn-ghost btn-xs" data-presetlang="hinglish">Hinglish Preset</button>
        <button class="btn btn-ghost btn-xs" data-presetlang="hi">हिन्दी Preset</button>
      </div>
    </div>
    <p style="font-size:12px;color:var(--ink-muted);margin:0 0 8px;">Placeholders (click to copy):</p>
    <div class="pill-group section-gap">
      ${chips.map((c) => `<span class="var-chip" data-copychip="${c}">${c}</span>`).join('')}
    </div>
    <form id="templatesForm">
      <div class="grid grid-2">
        ${tplFields.map((tf) => `
          <div class="field">
            <label>${tf.label}</label>
            <textarea name="tpl_${tf.key}" rows="3">${esc(a.templates[tf.key] || '')}</textarea>
          </div>
        `).join('')}
      </div>
      <button type="submit" class="btn btn-primary">Save Templates</button>
    </form>
  </div>`;
}

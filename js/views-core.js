/* ============================================================
   COACHINGPRO v2 — Core Views: Login, Parent Portal, Shell,
   Dashboard, Batches (Timetable/Syllabus/Analytics), Students
   ============================================================ */

function emptyState(icon, title, sub, ctaHtml = '') {
  return `<div class="empty-state">
    <div class="ic">${icon || '◌'}</div>
    <div class="title">${esc(title)}</div>
    ${sub ? `<div class="sub">${esc(sub)}</div>` : ''}
    ${ctaHtml ? `<div style="margin-top:14px;">${ctaHtml}</div>` : ''}
  </div>`;
}

function renderLogin() {
  const isSignup = ui.loginMode === 'signup';
  const lastName = isSignup ? '' : (SafeStorage.get('cp_last_name') || '');
  return `
  <div class="login-wrap">
    <div class="login-grid">
      <div class="login-aside">
        <div>
          <div class="chalk-badge">CP</div>
          <h2>CoachingPro</h2>
          <p>A calm, fast workspace built for coaching centres — manage batches, fees, receipts, attendance, homework, tests &amp; enquiries in one place.</p>
          <div class="login-features">
            <div class="login-feat"><span class="dot-ic">₹</span> Partial fee ledger, PDF receipts &amp; UPI QR reminders</div>
            <div class="login-feat"><span class="dot-ic">✓</span> Attendance heatmap, holidays &amp; drop alerts</div>
            <div class="login-feat"><span class="dot-ic">✎</span> Tests, leaderboards, recurring weak topics &amp; syllabus</div>
            <div class="login-feat"><span class="dot-ic">◈</span> Lead CRM, WhatsApp templates &amp; parent portal links</div>
          </div>
        </div>
        <div class="login-note">
          <strong>Testing Mode (No Backend):</strong> All data stays privately in this browser's storage. Use Settings → Backup to export/restore JSON anytime.
        </div>
      </div>
      <div class="login-card">
        <h1>${isSignup ? 'Create your centre' : 'Welcome back'}</h1>
        <p class="sub">${isSignup ? 'Set up a local testing workspace for your coaching centre.' : 'Sign in to open your coaching centre workspace.'}</p>
        <div class="err-box" id="loginErr"></div>
        <form id="loginForm">
          <div class="field">
            <label for="centreName">Coaching Centre Name</label>
            <input id="centreName" type="text" placeholder="e.g. Bright Minds Academy" required value="${esc(lastName)}" autocomplete="organization"/>
          </div>
          <div class="field">
            <label for="centrePass">Password</label>
            <input id="centrePass" type="password" placeholder="Enter password" required autocomplete="${isSignup ? 'new-password' : 'current-password'}"/>
          </div>
          <button type="submit" class="btn btn-primary btn-full">${isSignup ? 'Create Account' : 'Sign In'}</button>
        </form>
        <div class="login-divider">or explore instantly</div>
        <button type="button" class="btn btn-amber btn-full" id="tryDemoBtn">Try Demo Centre (Pre-loaded Data)</button>
        <div class="login-toggle">
          ${isSignup
            ? `Already have an account? <a id="toSignin">Sign in</a>`
            : `New here? <a id="toSignup">Create an account</a>`}
        </div>
      </div>
    </div>
  </div>`;
}

function renderParentPortal(snap) {
  if (!snap || !snap.s) {
    return `<div class="portal-wrap"><div class="portal-card"><div class="portal-body">
      ${emptyState('!', 'Invalid parent link', 'This shareable link appears damaged or incomplete. Ask the coaching centre to send a fresh link.')}
      <div style="text-align:center;"><a href="./" class="btn btn-primary">Open CoachingPro</a></div>
    </div></div></div>`;
  }
  const cur = snap.cur || '₹';
  const fm = (v) => `${cur}${Number(v || 0).toLocaleString('en-IN')}`;
  const feeCls = snap.fee.st === 'paid' ? 'stamp-paid' : snap.fee.st === 'partial' ? 'stamp-partial' : 'stamp-unpaid';
  const dots = String(snap.att.d30 || '').split('').map((ch) => {
    const cls = ch === 'P' ? 'dot-present' : ch === 'A' ? 'dot-absent' : ch === 'L' ? 'dot-late' : ch === 'H' ? 'dot-holiday' : 'dot-none';
    const lbl = ch === 'P' ? 'Present' : ch === 'A' ? 'Absent' : ch === 'L' ? 'Late' : ch === 'H' ? 'Holiday' : '—';
    return `<div class="dot ${cls}" title="${lbl}"></div>`;
  }).join('');
  const upiHref = snap.upi && snap.fee.bal > 0
    ? `upi://pay?pa=${encodeURIComponent(snap.upi)}&pn=${encodeURIComponent(snap.c)}&am=${Number(snap.fee.bal).toFixed(2)}&cu=INR&tn=${encodeURIComponent(snap.s.n + ' fee')}`
    : '';
  return `<div class="portal-wrap">
    <div class="portal-card">
      <div class="portal-hero">
        <div class="eyebrow">${esc(snap.c)} · Parent Summary</div>
        <h1>${esc(snap.s.n)}</h1>
        <div class="meta">${esc(snap.s.b)}${snap.s.r ? ' · Roll ' + esc(snap.s.r) : ''} · Snapshot from ${fmtDate(snap.gen)}</div>
      </div>
      <div class="portal-body">
        <div class="grid grid-3">
          <div class="stat-card"><div class="stripe stripe-sage"></div><div class="label">Attendance</div><div class="value">${snap.att.pct}%</div><div class="sub">P:${snap.att.p} A:${snap.att.a} L:${snap.att.l}</div></div>
          <div class="stat-card"><div class="stripe stripe-amber"></div><div class="label">Fee Status</div><div style="margin-top:8px;"><span class="stamp ${feeCls}">${esc(snap.fee.st)}</span></div><div class="sub">Paid ${fm(snap.fee.paid)} / ${fm(snap.fee.net)}</div></div>
          <div class="stat-card"><div class="stripe ${snap.fee.bal > 0 ? 'stripe-rust' : 'stripe-sage'}"></div><div class="label">Balance Due</div><div class="value">${fm(snap.fee.bal)}</div><div class="sub">${snap.fee.due ? 'Due ' + fmtDate(snap.fee.due) : '—'}</div></div>
        </div>
        <div>
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-soft);margin-bottom:7px;">Last 30 Days Attendance</div>
          <div class="strip">${dots}</div>
        </div>
        ${snap.tests && snap.tests.length ? `<div>
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-soft);margin-bottom:8px;">Recent Test Scores</div>
          ${snap.tests.map((t) => `<div class="list-row">
            <div><div class="name">${esc(t.n)}</div><div class="submeta">${fmtDate(t.d)}</div></div>
            <div class="row-actions"><span class="mono" style="font-weight:700;">${t.t}/${t.m}</span><span class="pct-badge ${t.p >= 80 ? 'pct-good' : t.p >= 50 ? 'pct-mid' : 'pct-low'}">${t.p}%</span></div>
          </div>`).join('')}
        </div>` : ''}
        ${snap.weak && snap.weak.length ? `<div>
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--rust);margin-bottom:6px;">Topics to Revise</div>
          <div class="pill-group">${snap.weak.map((w) => `<span class="pill-chip rust">${esc(w.t)} · ${w.p}%</span>`).join('')}</div>
        </div>` : ''}
        ${snap.hw && snap.hw.length ? `<div>
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-soft);margin-bottom:8px;">Recent Homework</div>
          ${snap.hw.map((h) => `<div class="list-row">
            <div><div class="name">${esc(h.t)}</div><div class="submeta">Due ${fmtDate(h.d)}</div></div>
            <span class="stamp ${h.st === 'done' ? 'stamp-paid' : h.st === 'late' ? 'stamp-partial' : 'stamp-unpaid'}">${esc(h.st)}</span>
          </div>`).join('')}
        </div>` : ''}
        <div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--line);">
          ${upiHref ? `<a class="btn btn-amber" href="${upiHref}">Pay Balance via UPI</a>` : ''}
          ${snap.cp ? `<a class="btn btn-wa" href="${waLink(snap.cp, 'Hello, regarding ' + snap.s.n + ' (' + snap.s.b + ')...')}" target="_blank" rel="noopener">Message Centre on WhatsApp</a>` : ''}
          <span style="margin-left:auto;font-size:11.5px;color:var(--ink-muted);align-self:center;">Read-only view</span>
        </div>
      </div>
    </div>
  </div>`;
}

function getNavGroups() {
  const a = acct();
  const teacher = isTeacherMode();
  const pendingFees = a.students.filter((s) => computeStatus(s) !== 'paid').length;
  const openLeads = a.leads.filter((l) => !['Enrolled', 'Lost'].includes(l.status)).length;
  const groups = [
    {
      label: 'Main',
      items: [
        { id: 'dashboard', label: 'Dashboard', ic: '●' },
        { id: 'batches', label: 'Batches', ic: '■' },
        { id: 'students', label: 'Students', ic: '◉', badge: visibleStudents().length || '' }
      ]
    },
    {
      label: 'Daily',
      items: [
        { id: 'attendance', label: 'Attendance', ic: '✓' },
        { id: 'homework', label: 'Homework', ic: '▤' },
        { id: 'tests', label: 'Tests', ic: '✎' }
      ]
    }
  ];
  if (!teacher) {
    groups.push({
      label: 'Finance & Growth',
      items: [
        { id: 'fees', label: 'Fees & Expenses', ic: '₹', badge: pendingFees || '' },
        { id: 'leads', label: 'Enquiries', ic: '◎', badge: openLeads || '' }
      ]
    });
    groups.push({
      label: 'Tools',
      items: [
        { id: 'broadcast', label: 'Broadcast', ic: '◈' },
        { id: 'settings', label: 'Settings', ic: '⚙' }
      ]
    });
  }
  return groups;
}

function renderShell() {
  const a = acct();
  const teacher = isTeacherMode();
  const st = activeStaff();
  const groups = getNavGroups();
  const logoHtml = a.settings.logoDataUrl
    ? `<img src="${esc(a.settings.logoDataUrl)}" alt="logo"/>`
    : 'CP';

  const bnavItems = teacher
    ? [
        { id: 'dashboard', label: 'Home', ic: '●' },
        { id: 'attendance', label: 'Attend', ic: '✓' },
        { id: 'homework', label: 'HW', ic: '▤' },
        { id: 'tests', label: 'Tests', ic: '✎' }
      ]
    : [
        { id: 'dashboard', label: 'Home', ic: '●' },
        { id: 'attendance', label: 'Attend', ic: '✓' },
        { id: 'fees', label: 'Fees', ic: '₹' },
        { id: 'students', label: 'Students', ic: '◉' }
      ];

  return `
  <div class="shell">
    ${ui.sidebarOpen ? `<div class="overlay" id="ovl"></div>` : ''}
    <aside class="sidebar ${ui.sidebarOpen ? 'open' : ''}" aria-label="Primary Navigation">
      <div class="brand"><div class="mark">${logoHtml}</div><div class="name">CoachingPro</div></div>
      <div class="centre-pill">
        <div class="centre-name">${esc(a.name)}</div>
        <div class="centre-role">${teacher ? `Teacher View · ${esc(st ? st.name : 'Faculty')}` : 'Owner View'}</div>
      </div>
      ${groups.map((g) => `
        <div class="nav-group-label">${g.label}</div>
        ${g.items.map((n) => `
          <div class="nav-item ${ui.screen === n.id ? 'active' : ''}" data-nav="${n.id}" role="button" tabindex="0">
            <span class="ic">${n.ic}</span>
            <span>${n.label}</span>
            ${n.badge ? `<span class="nav-badge">${n.badge}</span>` : ''}
          </div>
        `).join('')}
      `).join('')}
      <div class="sidebar-foot">
        <div class="testing-chip" id="goBackupBtn" title="Data is stored locally in this browser">Local Testing Mode · Backup</div>
        <button class="btn logout-btn btn-sm" id="logoutBtn">Log Out</button>
      </div>
    </aside>
    <div class="content-wrap">
      <div class="mobile-topbar">
        <div class="brand"><div class="mark">CP</div>${esc(a.name)}</div>
        <button class="btn btn-ghost btn-sm" id="menuBtn" style="color:var(--paper);border-color:rgba(255,255,255,0.28);background:transparent;">☰ Menu</button>
      </div>
      ${teacher ? `<div class="role-banner">
        <span>Previewing as Teacher (${esc(st ? st.name : 'Assigned Batches')}) — Finance, Enquiries &amp; Settings are hidden.</span>
        <button class="btn btn-primary btn-xs" id="exitTeacherMode">Switch back to Owner</button>
      </div>` : ''}
      <main class="main">${renderScreen()}</main>
    </div>
    <nav class="bottom-nav" aria-label="Quick Navigation">
      ${bnavItems.map((n) => `<button type="button" class="bnav-item ${ui.screen === n.id ? 'active' : ''}" data-nav="${n.id}"><span class="ic">${n.ic}</span><span>${n.label}</span></button>`).join('')}
      <button type="button" class="bnav-item" id="bnavMore"><span class="ic">☰</span><span>More</span></button>
    </nav>
  </div>
  ${renderModals()}`;
}

function renderScreen() {
  const teacher = isTeacherMode();
  if (teacher && ['fees', 'leads', 'broadcast', 'settings'].includes(ui.screen)) {
    ui.screen = 'dashboard';
  }
  switch (ui.screen) {
    case 'dashboard': return renderDashboard();
    case 'batches': return ui.activeBatch ? renderBatchDetail(ui.activeBatch) : renderBatches();
    case 'students': return renderStudentsScreen();
    case 'fees': return renderFees();
    case 'attendance': return renderAttendance();
    case 'homework': return renderHomework();
    case 'tests': return ui.activeTest ? renderTestDetail(ui.activeTest) : renderTests();
    case 'leads': return renderLeads();
    case 'broadcast': return renderBroadcast();
    case 'settings': return renderSettings();
    default: return renderDashboard();
  }
}

/* ---------------- DASHBOARD ---------------- */
function renderDashboard() {
  const a = acct();
  const teacher = isTeacherMode();
  const batches = visibleBatches();
  const studs = visibleStudents();
  const thisMonth = monthKeyOf(todayStr());
  const fin = monthFinancials(thisMonth);

  const feeStats = studs.reduce((acc, s) => {
    const f = studentFeeSummary(s);
    if (f.status === 'paid') acc.paid++;
    else acc.pending++;
    acc.pendingAmount += f.balance;
    return acc;
  }, { paid: 0, pending: 0, pendingAmount: 0 });

  const attPcts = studs.map((s) => overallAttendanceStats(s.id)).filter((x) => x.total > 0);
  const avgAtt = attPcts.length ? Math.round(attPcts.reduce((s, x) => s + x.pct, 0) / attPcts.length) : 0;

  const upcomingFees = !teacher ? a.students
    .filter((s) => {
      const d = daysToDeadline(s);
      return computeStatus(s) !== 'unpaid' && d !== null && d <= 7 && d >= 0;
    })
    .sort((x, y) => daysToDeadline(x) - daysToDeadline(y)) : [];

  const overdueLeads = !teacher ? a.leads.filter((l) => (
    !['Enrolled', 'Lost'].includes(l.status) && l.followUpDate && l.followUpDate <= todayStr()
  )) : [];

  const dropFlags = attendanceTrendFlags(null);
  const todayDay = WEEKDAYS[new Date().getDay()];
  const todaysClasses = batches
    .filter((b) => (b.days || []).includes(todayDay))
    .sort((x, y) => (x.startTime || '').localeCompare(y.startTime || ''));

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return `
  <div class="topbar">
    <div>
      <h1>${greeting}</h1>
      <div class="subtitle">${fmtDate(todayStr())} · ${todayDay} · ${batches.length} active batch${batches.length === 1 ? '' : 'es'}</div>
    </div>
    <div class="topbar-actions">
      <button class="btn btn-ghost btn-sm" id="dashMarkAtt">✓ Mark Attendance</button>
      ${!teacher ? `<button class="btn btn-ghost btn-sm" id="dashRecordFee">₹ Record Fee</button>` : ''}
      <button class="btn btn-amber btn-sm" id="dashAddStudent">+ Add Student</button>
    </div>
  </div>

  <div class="grid grid-4 section-gap">
    <div class="stat-card"><div class="stripe stripe-board"></div><div class="label">Students</div><div class="value">${studs.length}</div><div class="sub">${batches.length} batch${batches.length === 1 ? '' : 'es'}</div></div>
    ${teacher
      ? `<div class="stat-card"><div class="stripe stripe-amber"></div><div class="label">Homework Active</div><div class="value">${a.homework.filter((h) => batches.some((b) => b.id === h.batchId)).length}</div><div class="sub">In your batches</div></div>`
      : `<div class="stat-card"><div class="stripe stripe-sage"></div><div class="label">Collected (${monthLabel(thisMonth).split(' ')[0]})</div><div class="value">${fmtMoney(fin.collected)}</div><div class="sub">${fin.txCount} payment${fin.txCount === 1 ? '' : 's'}</div></div>`}
    <div class="stat-card"><div class="stripe ${avgAtt >= 80 ? 'stripe-sage' : avgAtt >= 60 ? 'stripe-amber' : 'stripe-rust'}"></div><div class="label">Avg Attendance</div><div class="value">${avgAtt}%</div><div class="sub">${dropFlags.length ? dropFlags.length + ' dropping' : 'Stable trend'}</div></div>
    ${teacher
      ? `<div class="stat-card"><div class="stripe stripe-sage"></div><div class="label">Tests Logged</div><div class="value">${a.tests.filter((t) => batches.some((b) => b.id === t.batchId)).length}</div><div class="sub">Across assigned batches</div></div>`
      : `<div class="stat-card"><div class="stripe ${fin.profit >= 0 ? 'stripe-amber' : 'stripe-rust'}"></div><div class="label">Net Profit (${monthLabel(thisMonth).split(' ')[0]})</div><div class="value">${fmtMoney(fin.profit)}</div><div class="sub">${feeStats.pending} fee${feeStats.pending === 1 ? '' : 's'} pending (${fmtMoney(feeStats.pendingAmount)})</div></div>`}
  </div>

  ${(upcomingFees.length || overdueLeads.length || dropFlags.length) ? `
  <div class="grid ${(!teacher && (upcomingFees.length || overdueLeads.length) && dropFlags.length) ? 'grid-2' : ''} section-gap">
    ${(upcomingFees.length || overdueLeads.length) ? `<div class="alert-banner">
      <h3>⚠ Action Needed Today</h3>
      ${upcomingFees.slice(0, 4).map((s) => `<div class="alert-item">
        <span><strong>${esc(s.name)}</strong> <span style="color:var(--ink-soft);">· fee due ${fmtDateShort(s.deadlineDate)}</span></span>
        <span class="mono" style="font-size:12px;font-weight:700;color:var(--rust);">${daysToDeadline(s)}d left</span>
      </div>`).join('')}
      ${overdueLeads.slice(0, 3).map((l) => `<div class="alert-item">
        <span><strong>${esc(l.name)}</strong> <span style="color:var(--ink-soft);">· lead follow-up (${esc(l.status)})</span></span>
        <button class="btn btn-ghost btn-xs" data-nav="leads">Open</button>
      </div>`).join('')}
    </div>` : ''}
    ${dropFlags.length ? `<div class="alert-banner rust">
      <h3>↘ Attendance Dropping (${dropFlags.length})</h3>
      ${dropFlags.slice(0, 4).map((f) => `<div class="alert-item">
        <span><strong>${esc(f.name)}</strong> <span style="color:var(--ink-soft);">· ${esc(batchById(f.batchId)?.name || '')}</span></span>
        <span class="mono" style="font-size:12px;font-weight:700;color:var(--rust);">${f.priorPct !== null ? f.priorPct + '% → ' : ''}${f.recentPct}%</span>
      </div>`).join('')}
    </div>` : ''}
  </div>` : ''}

  <div class="grid grid-main-side section-gap">
    ${!teacher
      ? `<div class="card">
          <div class="card-title"><span>Revenue vs Expenses (6 Months)</span><button class="btn btn-ghost btn-xs" data-nav="fees">View Ledger →</button></div>
          ${renderRevenueExpenseChart(lastNMonths(6))}
        </div>`
      : `<div class="card">
          <div class="card-title"><span>Recent Homework</span><button class="btn btn-ghost btn-xs" data-nav="homework">Manage →</button></div>
          ${a.homework.filter((h) => batches.some((b) => b.id === h.batchId)).slice(-4).reverse().map((h) => {
            const st = studentsInBatch(h.batchId);
            const done = st.filter((s) => h.status && h.status[s.id] === 'done').length;
            return `<div class="list-row"><div><div class="name">${esc(h.title)}</div><div class="submeta">${esc(batchById(h.batchId)?.name || '')} · Due ${fmtDateShort(h.dueDate)}</div></div><span class="pct-badge ${st.length && done / st.length >= 0.8 ? 'pct-good' : 'pct-mid'}">${done}/${st.length}</span></div>`;
          }).join('') || emptyState('▤', 'No homework yet', 'Assign homework from the Homework tab.')}
        </div>`}
    <div class="card">
      <div class="card-title"><span>Today's Timetable (${todayDay})</span><button class="btn btn-ghost btn-xs" data-nav="batches">All Batches →</button></div>
      ${todaysClasses.length
        ? todaysClasses.map((b) => {
          const teacherObj = staffById(b.teacherId);
          return `<div class="list-row" style="cursor:pointer;" data-batch="${b.id}">
            <div class="who">
              <div class="avatar">${esc((b.name[0] || 'B').toUpperCase())}</div>
              <div>
                <div class="name">${esc(b.name)}</div>
                <div class="submeta">${esc(b.startTime || '—')}${b.endTime ? '–' + esc(b.endTime) : ''}${b.room ? ' · ' + esc(b.room) : ''}${teacherObj ? ' · ' + esc(teacherObj.name) : ''}</div>
              </div>
            </div>
            <span class="pill-chip">${studentsInBatch(b.id).length} stu</span>
          </div>`;
        }).join('')
        : emptyState('◷', 'No classes scheduled today', `Add class days (${todayDay}) on any batch to see your timetable here.`)}
    </div>
  </div>

  <div class="grid grid-2">
    <div class="card">
      <div class="card-title"><span>Batch Health</span></div>
      ${batches.slice(0, 5).map((b) => {
        const syl = batchSyllabusPct(b);
        const att = batchAvgAttendance(b.id);
        return `<div class="list-row" style="cursor:pointer;" data-batch="${b.id}">
          <div style="flex:1;min-width:140px;">
            <div class="name">${esc(b.name)}</div>
            <div class="submeta">${studentsInBatch(b.id).length} students · Syllabus ${syl}%${att !== null ? ' · Att ' + att + '%' : ''}</div>
            <div class="progress" style="margin-top:6px;"><span style="width:${syl}%;"></span></div>
          </div>
          <span class="pill-chip truncate" title="${esc(b.subject || 'Batch')}">${b.subject ? esc(b.subject) : 'Batch'}</span>
        </div>`;
      }).join('') || emptyState('■', 'No batches yet', 'Create your first batch to organize students.')}
    </div>
    <div class="card">
      <div class="card-title"><span>Recently Added Students</span><button class="btn btn-ghost btn-xs" data-nav="students">View All →</button></div>
      ${studs.slice(-5).reverse().map((s) => {
        const st = computeStatus(s);
        return `<div class="list-row">
          <div class="who clickable" data-openstudent="${s.id}">
            <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
            <div><div class="name">${esc(s.name)}</div><div class="submeta">${esc(batchById(s.batchId)?.name || 'Unassigned')}${s.rollNo ? ' · #' + esc(s.rollNo) : ''}</div></div>
          </div>
          ${!teacher ? `<span class="stamp ${st === 'paid' ? 'stamp-paid' : st === 'partial' ? 'stamp-partial' : 'stamp-unpaid'}">${st}</span>` : ''}
        </div>`;
      }).join('') || emptyState('◉', 'No students yet', 'Add students or try the Demo Centre from login.')}
    </div>
  </div>`;
}

/* ---------------- BATCHES & DETAIL ---------------- */
function renderBatches() {
  const teacher = isTeacherMode();
  const batches = visibleBatches();
  return `
  <div class="topbar">
    <div><h1>Batches</h1><div class="subtitle">${batches.length} batch${batches.length === 1 ? '' : 'es'} with timetables &amp; syllabus tracking</div></div>
    ${!teacher ? `<button class="btn btn-amber" id="addBatchBtn">+ New Batch</button>` : ''}
  </div>
  <div class="grid grid-3">
    ${batches.map((b) => {
      const studs = studentsInBatch(b.id);
      const paid = studs.filter((s) => computeStatus(s) === 'paid').length;
      const pending = studs.length - paid;
      const syl = batchSyllabusPct(b);
      const st = staffById(b.teacherId);
      const schedule = b.days.length ? `${b.days.join(', ')}${b.startTime ? ' · ' + b.startTime : ''}` : 'No schedule set';
      return `<div class="entity-card" data-batch="${b.id}">
        <div class="swatch-row">
          <div class="swatch">${esc((b.name[0] || 'B').toUpperCase())}</div>
          ${b.monthlyFee && !teacher ? `<span class="pill-chip amber">${fmtMoney(b.monthlyFee)}/mo</span>` : ''}
        </div>
        <h3>${esc(b.name)}</h3>
        <div class="meta">${esc(b.subject || 'General')} · ${esc(schedule)}</div>
        <div class="meta">${st ? 'Faculty: ' + esc(st.name) : ''}${b.room ? (st ? ' · ' : '') + esc(b.room) : ''}</div>
        <div style="margin-top:4px;">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--ink-soft);margin-bottom:4px;">
            <span>Syllabus progress</span><span class="mono">${syl}%</span>
          </div>
          <div class="progress ${syl >= 70 ? '' : 'amber'}"><span style="width:${syl}%;"></span></div>
        </div>
        <div class="foot-row">
          <span>${studs.length} student${studs.length === 1 ? '' : 's'}</span>
          ${!teacher ? `<span class="p">● ${paid} paid</span><span class="u">● ${pending} due</span>` : ''}
        </div>
      </div>`;
    }).join('') || `<div style="grid-column:1/-1;">${emptyState('■', 'No batches yet', 'Create your first batch with timings and syllabus.')}</div>`}
  </div>`;
}

function renderBatchDetail(batchId) {
  const b = batchById(batchId);
  if (!b) { ui.activeBatch = null; return renderBatches(); }
  const teacher = isTeacherMode();
  const studs = studentsInBatch(batchId);
  const filtered = studs.filter((s) => (
    s.name.toLowerCase().includes(ui.search.toLowerCase()) ||
    (s.rollNo || '').toLowerCase().includes(ui.search.toLowerCase())
  ));
  const st = staffById(b.teacherId);
  const sylPct = batchSyllabusPct(b);
  const avgAtt = batchAvgAttendance(batchId);
  const weakList = recurringWeakTopics(batchId, true).slice(0, 6);
  const batchTests = tests().filter((t) => t.batchId === batchId);

  return `
  <div class="topbar">
    <div>
      <div class="back-link" id="backToBatches">← All Batches</div>
      <h1>${esc(b.name)}</h1>
      <div class="subtitle">
        ${esc(b.subject || 'General')} · ${studs.length} student${studs.length === 1 ? '' : 's'}
        ${b.days.length ? ' · ' + esc(b.days.join('/')) : ''}${b.startTime ? ' ' + esc(b.startTime) + (b.endTime ? '–' + esc(b.endTime) : '') : ''}
        ${b.room ? ' · ' + esc(b.room) : ''}${st ? ' · ' + esc(st.name) : ''}
      </div>
    </div>
    <div class="topbar-actions">
      ${!teacher ? `<button class="btn btn-ghost btn-sm" id="editBatchBtn" data-editbatch="${b.id}">✎ Edit Batch</button>` : ''}
      ${!teacher ? `<button class="btn btn-rust btn-sm" id="delBatchBtn" data-delbatch="${b.id}">Delete</button>` : ''}
      <button class="btn btn-amber btn-sm" id="addStudentToBatch" data-batch="${b.id}">+ Add Student</button>
    </div>
  </div>

  <div class="tabbar">
    <div class="tab ${ui.batchTab === 'students' ? 'active' : ''}" data-batchtab="students">Students (${studs.length})</div>
    <div class="tab ${ui.batchTab === 'syllabus' ? 'active' : ''}" data-batchtab="syllabus">Timetable &amp; Syllabus (${sylPct}%)</div>
    <div class="tab ${ui.batchTab === 'analytics' ? 'active' : ''}" data-batchtab="analytics">Analytics</div>
  </div>

  ${ui.batchTab === 'students' ? `
    <div class="filter-bar">
      <input class="search-box" placeholder="Search name or roll no..." id="batchSearch" value="${esc(ui.search)}"/>
    </div>
    <div class="card">
      ${filtered.map((s) => studentRowFull(s)).join('') || emptyState('◉', 'No students match', 'Add a student and assign them to this batch.')}
    </div>
  ` : ''}

  ${ui.batchTab === 'syllabus' ? `
    <div class="grid grid-main-side">
      <div class="card">
        <div class="card-title">
          <span>Syllabus Chapters (${b.syllabus.filter((c) => c.done).length}/${b.syllabus.length})</span>
          <span class="pct-badge ${sylPct >= 75 ? 'pct-good' : 'pct-mid'}">${sylPct}%</span>
        </div>
        <div class="progress section-gap"><span style="width:${sylPct}%;"></span></div>
        <form id="addChapterForm" style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
          <input id="newChapterTitle" class="input-inline" style="flex:2;min-width:180px;" placeholder="Add chapter / topic (e.g. Trigonometry)" required/>
          <button type="submit" class="btn btn-primary btn-sm">+ Add</button>
        </form>
        ${b.syllabus.map((c) => `<div class="syllabus-row ${c.done ? 'done' : ''}">
          <input type="checkbox" data-togglechap="${c.id}" ${c.done ? 'checked' : ''} aria-label="Mark ${esc(c.title)} complete"/>
          <div style="flex:1;min-width:0;">
            <div class="chap-title" style="font-weight:600;font-size:13.5px;">${esc(c.title)}</div>
            <div class="submeta" style="font-size:11.5px;color:var(--ink-muted);">${c.done && c.taughtDate ? 'Completed ' + fmtDate(c.taughtDate) : 'Pending'}${c.note ? ' · ' + esc(c.note) : ''}</div>
          </div>
          <button type="button" class="icon-btn danger" data-delchap="${c.id}" title="Remove chapter">✕</button>
        </div>`).join('') || emptyState('▤', 'No syllabus chapters yet', 'Add chapters above to track completion.')}
      </div>
      <div class="card">
        <div class="card-title">Weekly Schedule</div>
        <div class="pill-group section-gap">
          ${WEEKDAYS.map((d) => `<span class="pill-chip ${b.days.includes(d) ? 'sage' : ''}" style="${b.days.includes(d) ? '' : 'opacity:0.45;'}">${d}</span>`).join('')}
        </div>
        <div class="list-row"><span class="submeta">Timing</span><strong class="mono">${esc(b.startTime || '—')} – ${esc(b.endTime || '—')}</strong></div>
        <div class="list-row"><span class="submeta">Room</span><strong>${esc(b.room || '—')}</strong></div>
        <div class="list-row"><span class="submeta">Faculty</span><strong>${esc(st ? st.name : 'Unassigned')}</strong></div>
        ${!teacher ? `<div class="list-row"><span class="submeta">Monthly Fee</span><strong class="mono">${b.monthlyFee ? fmtMoney(b.monthlyFee) : '—'}</strong></div>` : ''}
      </div>
    </div>
  ` : ''}

  ${ui.batchTab === 'analytics' ? `
    <div class="grid grid-3 section-gap">
      <div class="stat-card"><div class="stripe stripe-sage"></div><div class="label">Avg Attendance</div><div class="value">${avgAtt !== null ? avgAtt + '%' : '—'}</div></div>
      <div class="stat-card"><div class="stripe stripe-amber"></div><div class="label">Tests Taken</div><div class="value">${batchTests.length}</div></div>
      <div class="stat-card"><div class="stripe stripe-board"></div><div class="label">Syllabus Done</div><div class="value">${sylPct}%</div></div>
    </div>
    <div class="grid grid-2">
      <div class="card">
        <div class="card-title">Recurring Weak Topics (&lt;50%)</div>
        ${weakList.length ? weakList.map((w) => `<div class="list-row">
          <div><div class="name">${esc(w.topic)}</div><div class="submeta">Flagged ${w.hits} time${w.hits === 1 ? '' : 's'} across tests</div></div>
          <span class="pct-badge pct-low">${w.avgPct}% avg</span>
        </div>`).join('') : emptyState('✓', 'No recurring weak topics', 'Once tests are scored, repeat weak topics show up here.')}
      </div>
      <div class="card">
        <div class="card-title">Batch Tests</div>
        ${batchTests.map((t) => {
          const an = testAnalytics(t.id);
          return `<div class="list-row" style="cursor:pointer;" data-jumptest="${t.id}">
            <div><div class="name">${esc(t.name)}</div><div class="submeta">${fmtDate(t.date)} · ${an.count} scored</div></div>
            <span class="pct-badge ${an.avg >= 75 ? 'pct-good' : an.avg >= 50 ? 'pct-mid' : 'pct-low'}">${an.avg}% avg</span>
          </div>`;
        }).join('') || emptyState('✎', 'No tests for this batch', 'Create a test from the Tests tab.')}
      </div>
    </div>
  ` : ''}`;
}

/* ---------------- STUDENTS SCREEN ---------------- */
function studentRowFull(s) {
  const teacher = isTeacherMode();
  const f = studentFeeSummary(s);
  const att = overallAttendanceStats(s.id);
  const b = batchById(s.batchId);
  return `<div class="list-row">
    <div class="who clickable" data-openstudent="${s.id}">
      <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
      <div style="min-width:0;">
        <div class="name">${esc(s.name)} ${s.rollNo ? `<span class="mono" style="font-size:11.5px;color:var(--ink-muted);font-weight:500;">#${esc(s.rollNo)}</span>` : ''}</div>
        <div class="submeta">
          ${esc(b ? b.name : 'Unassigned')}
          ${s.classLevel ? ' · ' + esc(s.classLevel) : ''}
          ${att.total ? ` · Att ${att.pct}%` : ''}
          ${!teacher && s.deadlineDate ? ` · ${f.expired ? 'was due ' : 'due '}${fmtDateShort(s.deadlineDate)}` : ''}
        </div>
        ${(s.tags && s.tags.length) ? `<div class="tags-inline">${s.tags.map((tg) => `<span class="pill-chip">${esc(tg)}</span>`).join('')}</div>` : ''}
      </div>
    </div>
    <div class="row-actions">
      ${!teacher ? `<span class="stamp ${f.status === 'paid' ? 'stamp-paid' : f.status === 'partial' ? 'stamp-partial' : 'stamp-unpaid'}">${f.status}</span>` : ''}
      ${!teacher ? `<button class="icon-btn" title="Record Payment" data-recordpay="${s.id}">₹</button>` : ''}
      <button class="icon-btn wa" title="WhatsApp Fee Reminder" data-wa-student="${s.id}">◈</button>
      <button class="icon-btn" title="Edit" data-editstudent="${s.id}">✎</button>
      ${!teacher ? `<button class="icon-btn danger" title="Delete" data-delstudent="${s.id}">✕</button>` : ''}
    </div>
  </div>`;
}

function renderStudentsScreen() {
  const teacher = isTeacherMode();
  const batches = visibleBatches();
  const all = visibleStudents();
  const allTags = [...new Set(all.flatMap((s) => s.tags || []))].sort();
  const q = ui.search.toLowerCase();
  const filtered = all.filter((s) => {
    if (ui.studentBatchFilter && s.batchId !== ui.studentBatchFilter) return false;
    if (ui.studentStatusFilter !== 'all' && computeStatus(s) !== ui.studentStatusFilter) return false;
    if (ui.studentTagFilter && !(s.tags || []).includes(ui.studentTagFilter)) return false;
    if (q && !(
      s.name.toLowerCase().includes(q) ||
      (s.rollNo || '').toLowerCase().includes(q) ||
      (s.parentWhatsapp || '').includes(q) ||
      (s.parentName || '').toLowerCase().includes(q)
    )) return false;
    return true;
  });

  return `
  <div class="topbar">
    <div><h1>Students</h1><div class="subtitle">${filtered.length} of ${all.length} student${all.length === 1 ? '' : 's'}</div></div>
    <div class="topbar-actions">
      <button class="btn btn-ghost btn-sm" id="exportStudentsCsv">⭳ CSV</button>
      <button class="btn btn-amber btn-sm" id="addStudentBtn">+ Add Student</button>
    </div>
  </div>
  <div class="filter-bar">
    <input class="search-box" placeholder="Search name, roll, phone..." id="studentsSearch" value="${esc(ui.search)}"/>
    <select id="stuBatchFilter">
      <option value="">All Batches</option>
      ${batches.map((b) => `<option value="${b.id}" ${ui.studentBatchFilter === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
    </select>
    ${!teacher ? `<select id="stuStatusFilter">
      <option value="all" ${ui.studentStatusFilter === 'all' ? 'selected' : ''}>All Fee Status</option>
      <option value="paid" ${ui.studentStatusFilter === 'paid' ? 'selected' : ''}>Paid</option>
      <option value="partial" ${ui.studentStatusFilter === 'partial' ? 'selected' : ''}>Partial</option>
      <option value="unpaid" ${ui.studentStatusFilter === 'unpaid' ? 'selected' : ''}>Pending / Unpaid</option>
    </select>` : ''}
    ${allTags.length ? `<select id="stuTagFilter">
      <option value="">All Tags</option>
      ${allTags.map((tg) => `<option value="${esc(tg)}" ${ui.studentTagFilter === tg ? 'selected' : ''}>${esc(tg)}</option>`).join('')}
    </select>` : ''}
  </div>
  <div class="card">
    ${filtered.map((s) => studentRowFull(s)).join('') || emptyState('◉', 'No students found', all.length ? 'Try clearing filters or search terms.' : 'Click "Add Student" to enroll your first student.')}
  </div>`;
}

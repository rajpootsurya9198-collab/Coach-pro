/* ============================================================
   COACHINGPRO v3 — Core Views (Modern Clean SaaS UI)
   Matches Figma: "CoachingPro v3 — Modern SaaS UI"
   ============================================================ */

function emptyState(iconHtml, title, sub, ctaHtml = '') {
  return `<div class="empty-state">
    <div class="ic">${iconHtml || ic('layers', 26)}</div>
    <div class="title">${esc(title)}</div>
    ${sub ? `<div class="sub">${esc(sub)}</div>` : ''}
    ${ctaHtml ? `<div style="margin-top:14px;">${ctaHtml}</div>` : ''}
  </div>`;
}

function statCard(label, value, sub, iconName, iconTone = '') {
  return `<div class="stat-card">
    <div class="stat-head">
      <div class="label">${esc(label)}</div>
      <div class="stat-ic ${iconTone}">${ic(iconName, 15)}</div>
    </div>
    <div class="value">${value}</div>
    ${sub ? `<div class="sub">${esc(sub)}</div>` : ''}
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
          <div class="login-brand-row">
            <div class="chalk-badge">${ic('brand', 21)}</div>
            <span style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:17px;color:#fff;">CoachingPro</span>
          </div>
          <h2>Run your coaching centre without the spreadsheets.</h2>
          <p>A crisp, modern workspace for batches, fees, receipts, attendance, homework, tests, enquiries &amp; parent updates.</p>
          <div class="login-features">
            <div class="login-feat"><span class="dot-ic">${ic('wallet', 14)}</span> Partial fee ledger, PDF receipts &amp; UPI QR reminders</div>
            <div class="login-feat"><span class="dot-ic">${ic('checkSquare', 14)}</span> Attendance heatmap, holidays &amp; drop alerts</div>
            <div class="login-feat"><span class="dot-ic">${ic('award', 14)}</span> Tests, leaderboards, weak topics &amp; syllabus tracker</div>
            <div class="login-feat"><span class="dot-ic">${ic('send', 14)}</span> Lead CRM, WhatsApp templates &amp; parent links</div>
          </div>
        </div>
        <div class="login-note">
          <strong>Testing Mode (No Backend):</strong> All data stays privately in this browser. Export JSON backups anytime from Settings.
        </div>
      </div>
      <div class="login-card">
        <h1>${isSignup ? 'Create your centre' : 'Welcome back'}</h1>
        <p class="sub">${isSignup ? 'Set up a local testing workspace in seconds.' : 'Sign in to open your coaching centre workspace.'}</p>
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
        <button type="button" class="btn btn-ghost btn-full" id="tryDemoBtn">${ic('brand', 15)} Try Demo Centre (Pre-loaded Data)</button>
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
      ${emptyState(ic('alert', 28), 'Invalid parent link', 'This shareable link appears damaged or incomplete. Ask the coaching centre for a fresh link.')}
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
          ${statCard('Attendance', `${snap.att.pct}%`, `P:${snap.att.p} · A:${snap.att.a} · L:${snap.att.l}`, 'checkSquare', 'success')}
          <div class="stat-card">
            <div class="stat-head"><div class="label">Fee Status</div><div class="stat-ic warning">${ic('wallet', 15)}</div></div>
            <div style="margin:6px 0 4px;"><span class="stamp ${feeCls}">${esc(snap.fee.st)}</span></div>
            <div class="sub">Paid ${fm(snap.fee.paid)} / ${fm(snap.fee.net)}</div>
          </div>
          ${statCard('Balance Due', fm(snap.fee.bal), snap.fee.due ? 'Due ' + fmtDate(snap.fee.due) : '—', 'receipt', snap.fee.bal > 0 ? 'danger' : 'success')}
        </div>
        <div>
          <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-muted);margin-bottom:8px;">Last 30 Days Attendance</div>
          <div class="strip">${dots}</div>
        </div>
        ${snap.tests && snap.tests.length ? `<div>
          <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-muted);margin-bottom:8px;">Recent Test Scores</div>
          ${snap.tests.map((t) => `<div class="list-row">
            <div><div class="name">${esc(t.n)}</div><div class="submeta">${fmtDate(t.d)}</div></div>
            <div class="row-actions"><span class="mono" style="font-weight:600;color:var(--ink);">${t.t}/${t.m}</span><span class="pct-badge ${t.p >= 80 ? 'pct-good' : t.p >= 50 ? 'pct-mid' : 'pct-low'}">${t.p}%</span></div>
          </div>`).join('')}
        </div>` : ''}
        ${snap.weak && snap.weak.length ? `<div>
          <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--danger);margin-bottom:6px;">Topics to Revise</div>
          <div class="pill-group">${snap.weak.map((w) => `<span class="pill-chip rust">${esc(w.t)} · ${w.p}%</span>`).join('')}</div>
        </div>` : ''}
        ${snap.hw && snap.hw.length ? `<div>
          <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-muted);margin-bottom:8px;">Recent Homework</div>
          ${snap.hw.map((h) => `<div class="list-row">
            <div><div class="name">${esc(h.t)}</div><div class="submeta">Due ${fmtDate(h.d)}</div></div>
            <span class="stamp ${h.st === 'done' ? 'stamp-paid' : h.st === 'late' ? 'stamp-partial' : 'stamp-unpaid'}">${esc(h.st)}</span>
          </div>`).join('')}
        </div>` : ''}
        <div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:12px;border-top:1px solid var(--border);">
          ${upiHref ? `<a class="btn btn-primary" href="${upiHref}">${ic('wallet', 15)} Pay Balance via UPI</a>` : ''}
          ${snap.cp ? `<a class="btn btn-wa" href="${waLink(snap.cp, 'Hello, regarding ' + snap.s.n + ' (' + snap.s.b + ')...')}" target="_blank" rel="noopener">${ic('wa', 15)} Message Centre</a>` : ''}
          <span style="margin-left:auto;font-size:11.5px;color:var(--ink-faint);align-self:center;">Read-only view</span>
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
  const highRiskCount = (typeof computeStudentRisks === 'function')
    ? computeStudentRisks().filter((r) => r.level === 'High Risk').length
    : 0;
  const groups = [
    {
      label: 'Workspace',
      items: [
        { id: 'dashboard', label: 'Dashboard', ic: 'grid' },
        { id: 'batches', label: 'Batches', ic: 'layers', badge: visibleBatches().length || '' },
        { id: 'students', label: 'Students', ic: 'users', badge: visibleStudents().length || '' }
      ]
    },
    {
      label: 'Daily',
      items: [
        { id: 'attendance', label: 'Attendance', ic: 'checkSquare' },
        { id: 'homework', label: 'Homework', ic: 'book' },
        { id: 'tests', label: 'Tests', ic: 'award' },
        { id: 'ops', label: 'Centre Ops', ic: 'briefcase' },
        { id: 'ai', label: 'AI Studio', ic: 'sparkles', badge: highRiskCount || '' }
      ]
    }
  ];
  if (!teacher) {
    groups.push({
      label: 'Finance & Growth',
      items: [
        { id: 'fees', label: 'Fees & Expenses', ic: 'wallet', badge: pendingFees || '' },
        { id: 'leads', label: 'Enquiries', ic: 'target', badge: openLeads || '' },
        { id: 'broadcast', label: 'Broadcast', ic: 'send' },
        { id: 'settings', label: 'Settings', ic: 'settings' }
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
  const initials = (a.name || 'CP').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase() || 'CP';
  const logoHtml = a.settings.logoDataUrl
    ? `<img src="${esc(a.settings.logoDataUrl)}" alt="logo"/>`
    : ic('brand', 17);

  const bnavItems = teacher
    ? [
        { id: 'dashboard', label: 'Home', ic: 'grid' },
        { id: 'attendance', label: 'Attend', ic: 'checkSquare' },
        { id: 'homework', label: 'HW', ic: 'book' },
        { id: 'tests', label: 'Tests', ic: 'award' }
      ]
    : [
        { id: 'dashboard', label: 'Home', ic: 'grid' },
        { id: 'attendance', label: 'Attend', ic: 'checkSquare' },
        { id: 'fees', label: 'Fees', ic: 'wallet' },
        { id: 'students', label: 'Students', ic: 'users' }
      ];

  const isDash = ui.screen === 'dashboard';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const todayDay = WEEKDAYS[new Date().getDay()];

  return `
  <div class="shell">
    ${ui.sidebarOpen ? `<div class="overlay" id="ovl"></div>` : ''}
    <aside class="sidebar ${ui.sidebarOpen ? 'open' : ''}" aria-label="Primary Navigation">
      <div class="brand-header">
        <div class="brand-mark">${logoHtml}</div>
        <div class="brand-text">
          <div class="brand-name">CoachingPro <span style="font-size:10px;font-weight:700;color:var(--brand);background:var(--brand-soft);padding:1px 5px;border-radius:6px;vertical-align:middle;">v5.0</span></div>
          <div class="centre-name">${esc(a.name)}</div>
        </div>
      </div>
      ${groups.map((g) => `
        <div class="nav-group-label">${g.label}</div>
        ${g.items.map((n) => `
          <div class="nav-item ${ui.screen === n.id ? 'active' : ''}" data-nav="${n.id}" role="button" tabindex="0">
            <span class="nav-ic">${ic(n.ic, 16)}</span>
            <span>${n.label}</span>
            ${n.badge ? `<span class="nav-badge">${n.badge}</span>` : ''}
          </div>
        `).join('')}
      `).join('')}
      <div class="sidebar-foot">
        <div class="user-card" id="goBackupBtn" title="Open Settings & Backup">
          <div class="u-av">${esc(initials)}</div>
          <div style="min-width:0;">
            <div class="u-role">${teacher ? esc(st ? st.name : 'Teacher') : 'Owner'}</div>
            <div class="u-mode">${teacher ? 'Teacher preview' : 'Local Mode · v5.0'}</div>
          </div>
        </div>
        <button class="btn btn-ghost btn-sm logout-btn" id="logoutBtn">${ic('logout', 14)} Log Out</button>
      </div>
    </aside>

    <div class="content-wrap">
      <div class="mobile-topbar">
        <div class="brand"><div class="mark">${ic('brand', 15)}</div>${esc(a.name)}</div>
        <div style="display:flex;gap:6px;align-items:center;">
          <button class="btn btn-ghost btn-sm" id="openCmdBtnMob" aria-label="Search">${ic('search', 15)}</button>
          <button class="btn btn-ghost btn-sm" id="menuBtn" aria-label="Open Menu">${ic('menu', 16)}</button>
        </div>
      </div>
      ${teacher ? `<div class="role-banner">
        <span>Previewing as Teacher (${esc(st ? st.name : 'Assigned Batches')}) — Finance, Enquiries &amp; Settings are hidden.</span>
        <button class="btn btn-dark btn-xs" id="exitTeacherMode">Switch back to Owner</button>
      </div>` : ''}
      ${isDash ? `<header class="app-topbar">
        <div>
          <h1>${greeting}</h1>
          <div class="subtitle">${fmtDate(todayStr())} · ${todayDay} · ${visibleBatches().length} active batch${visibleBatches().length === 1 ? '' : 'es'}</div>
        </div>
        <div class="topbar-actions">
          <button class="btn btn-ghost btn-sm" id="openCmdBtn">${ic('search', 14)} Search <span style="opacity:.55;font-size:11px;margin-left:2px;">⌘K</span></button>
          <button class="btn btn-ghost btn-sm" id="dashMarkAtt">${ic('checkSquare', 14)} Mark Attendance</button>
          ${!teacher ? `<button class="btn btn-ghost btn-sm" id="dashRecordFee">${ic('wallet', 14)} Record Fee</button>` : ''}
          <button class="btn btn-primary btn-sm" id="dashAddStudent">${ic('plus', 14)} Add Student</button>
        </div>
      </header>` : ''}
      <main class="main">${renderScreen()}</main>
    </div>

    <nav class="bottom-nav" aria-label="Quick Navigation">
      ${bnavItems.map((n) => `<button type="button" class="bnav-item ${ui.screen === n.id ? 'active' : ''}" data-nav="${n.id}">${ic(n.ic, 19)}<span>${n.label}</span></button>`).join('')}
      <button type="button" class="bnav-item" id="bnavMore">${ic('menu', 19)}<span>More</span></button>
    </nav>
  </div>
  ${renderModals()}
  ${renderCommandPalette()}`;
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
    case 'ops': return renderCentreOps();
    case 'ai': return renderAiStudio();
    case 'leads': return renderLeads();
    case 'broadcast': return renderBroadcast();
    case 'settings': return renderSettings();
    default: return renderDashboard();
  }
}

/* ---------------- DASHBOARD (matches Figma exactly) ---------------- */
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
  const bdays = (typeof todaysBirthdays === 'function') ? todaysBirthdays() : [];
  const callDues = !teacher && (typeof pendingFollowUpCalls === 'function') ? pendingFollowUpCalls() : [];
  const todayDay = WEEKDAYS[new Date().getDay()];
  const todaysClasses = batches
    .filter((b) => (b.days || []).includes(todayDay))
    .sort((x, y) => (x.startTime || '').localeCompare(y.startTime || ''));

  return `
  <div class="grid grid-4 section-gap">
    ${statCard('Students', studs.length, `${batches.length} active batch${batches.length === 1 ? '' : 'es'}`, 'users', '')}
    ${teacher
      ? statCard('Homework Active', a.homework.filter((h) => batches.some((b) => b.id === h.batchId)).length, 'In your assigned batches', 'book', 'warning')
      : statCard(`Collected (${monthLabel(thisMonth).split(' ')[0]})`, fmtMoney(fin.collected), `${fin.txCount} payment${fin.txCount === 1 ? '' : 's'} recorded`, 'wallet', 'success')}
    ${statCard('Avg Attendance', `${avgAtt}%`, dropFlags.length ? `${dropFlags.length} student${dropFlags.length === 1 ? '' : 's'} dropping` : 'Stable trend', 'checkSquare', avgAtt >= 80 ? 'success' : avgAtt >= 60 ? 'warning' : 'danger')}
    ${teacher
      ? statCard('Tests Logged', a.tests.filter((t) => batches.some((b) => b.id === t.batchId)).length, 'Across assigned batches', 'award', '')
      : statCard(`Net Profit (${monthLabel(thisMonth).split(' ')[0]})`, fmtMoney(fin.profit), `${fmtMoney(feeStats.pendingAmount)} fees pending`, fin.profit >= 0 ? 'trendUp' : 'trendDown', fin.profit >= 0 ? '' : 'danger')}
  </div>

  ${(upcomingFees.length || overdueLeads.length || dropFlags.length || bdays.length || callDues.length) ? `
  <div class="grid ${((upcomingFees.length || overdueLeads.length || callDues.length) && (dropFlags.length || bdays.length)) ? 'grid-2' : ''} section-gap">
    ${(upcomingFees.length || overdueLeads.length || callDues.length) ? `<div class="alert-banner">
      <h3><span class="stat-ic warning" style="width:26px;height:26px;">${ic('alert', 14)}</span> Action Needed Today</h3>
      ${upcomingFees.slice(0, 4).map((s) => `<div class="alert-item">
        <span><strong>${esc(s.name)}</strong> <span style="color:var(--ink-muted);">· fee due ${fmtDateShort(s.deadlineDate)}</span></span>
        <span class="mono" style="font-size:12px;font-weight:600;color:var(--warning);">${daysToDeadline(s)}d left</span>
      </div>`).join('')}
      ${callDues.slice(0, 3).map((c) => {
        const st = studentById(c.studentId);
        return `<div class="alert-item">
          <span><strong>${esc(st ? st.name : 'Student')}</strong> <span style="color:var(--ink-muted);">· ${esc(c.kind)}: ${esc(String(c.summary || '').slice(0, 42))}</span></span>
          <button class="btn btn-ghost btn-xs" data-openstudent="${c.studentId}">Open</button>
        </div>`;
      }).join('')}
      ${overdueLeads.slice(0, 3).map((l) => `<div class="alert-item">
        <span><strong>${esc(l.name)}</strong> <span style="color:var(--ink-muted);">· ${esc(l.status)}</span></span>
        <button class="btn btn-ghost btn-xs" data-nav="leads">Open ${ic('arrowRight', 12)}</button>
      </div>`).join('')}
    </div>` : ''}
    ${(dropFlags.length || bdays.length) ? `<div class="alert-banner">
      ${bdays.length ? `
        <h3 style="margin-bottom:8px;"><span class="stat-ic" style="width:26px;height:26px;">${ic('gift', 14)}</span> Birthdays Today (${bdays.length})</h3>
        ${bdays.map((s) => `<div class="alert-item">
          <span><strong>${esc(s.name)}</strong> <span style="color:var(--ink-muted);">· ${esc(batchById(s.batchId)?.name || '')}</span></span>
          ${s.parentWhatsapp ? `<a class="btn btn-wa btn-xs" href="${waLink(s.parentWhatsapp, 'Happy Birthday ' + s.name + '! Wishing you a wonderful year of learning and success. — ' + a.name)}" target="_blank" rel="noopener">${ic('wa', 12)} Wish</a>` : `<span class="pill-chip brand">Today</span>`}
        </div>`).join('')}
      ` : ''}
      ${dropFlags.length ? `
        <h3 style="${bdays.length ? 'margin-top:12px;' : ''}"><span class="stat-ic danger" style="width:26px;height:26px;">${ic('alert', 14)}</span> Attendance Dropping (${dropFlags.length})</h3>
        ${dropFlags.slice(0, 4).map((f) => `<div class="alert-item">
          <span><strong>${esc(f.name)}</strong> <span style="color:var(--ink-muted);">· ${esc(batchById(f.batchId)?.name || '')}</span></span>
          <span class="mono" style="font-size:12px;font-weight:600;color:var(--danger);">${f.priorPct !== null ? f.priorPct + '% → ' : ''}${f.recentPct}%</span>
        </div>`).join('')}
      ` : ''}
    </div>` : ''}
  </div>` : ''}

  <div class="grid grid-main-side section-gap">
    ${!teacher
      ? `<div class="card">
          <div class="card-title"><span>Revenue vs Expenses (6 Months)</span><button class="btn btn-ghost btn-xs" data-nav="fees">View Ledger ${ic('arrowRight', 12)}</button></div>
          ${renderRevenueExpenseChart(lastNMonths(6))}
        </div>`
      : `<div class="card">
          <div class="card-title"><span>Recent Homework</span><button class="btn btn-ghost btn-xs" data-nav="homework">Manage ${ic('arrowRight', 12)}</button></div>
          ${a.homework.filter((h) => batches.some((b) => b.id === h.batchId)).slice(-4).reverse().map((h) => {
            const st = studentsInBatch(h.batchId);
            const done = st.filter((s) => h.status && h.status[s.id] === 'done').length;
            return `<div class="list-row"><div><div class="name">${esc(h.title)}</div><div class="submeta">${esc(batchById(h.batchId)?.name || '')} · Due ${fmtDateShort(h.dueDate)}</div></div><span class="pct-badge ${st.length && done / st.length >= 0.8 ? 'pct-good' : 'pct-mid'}">${done}/${st.length}</span></div>`;
          }).join('') || emptyState(ic('book', 26), 'No homework yet', 'Assign homework from the Homework tab.')}
        </div>`}
    <div class="card">
      <div class="card-title"><span>Today's Timetable (${todayDay})</span><button class="btn btn-ghost btn-xs" data-nav="batches">All Batches ${ic('arrowRight', 12)}</button></div>
      ${todaysClasses.length
        ? todaysClasses.map((b) => {
          const teacherObj = staffById(b.teacherId);
          return `<div class="list-row" style="cursor:pointer;background:var(--bg);" data-batch="${b.id}">
            <div class="who">
              <div class="stat-ic" style="width:34px;height:34px;">${ic('clock', 16)}</div>
              <div style="min-width:0;">
                <div class="name">${esc(b.name)}</div>
                <div class="submeta">${esc(b.startTime || '—')}${b.endTime ? '–' + esc(b.endTime) : ''}${b.room ? ' · ' + esc(b.room) : ''}${teacherObj ? ' · ' + esc(teacherObj.name) : ''}</div>
              </div>
            </div>
            <span class="pill-chip" style="background:var(--surface);border-color:var(--border);">${studentsInBatch(b.id).length} stu</span>
          </div>`;
        }).join('')
        : emptyState(ic('clock', 26), 'No classes scheduled today', `Add class days (${todayDay}) on any batch to see your timetable here.`)}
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
            <div class="progress ${syl >= 75 ? 'sage' : ''}" style="margin-top:6px;"><span style="width:${syl}%;"></span></div>
          </div>
          <span class="pill-chip truncate" title="${esc(b.subject || 'Batch')}">${b.subject ? esc(b.subject) : 'Batch'}</span>
        </div>`;
      }).join('') || emptyState(ic('layers', 26), 'No batches yet', 'Create your first batch to organize students.')}
    </div>
    <div class="card">
      <div class="card-title"><span>Recently Added Students</span><button class="btn btn-ghost btn-xs" data-nav="students">View All ${ic('arrowRight', 12)}</button></div>
      ${studs.slice(-5).reverse().map((s) => {
        const st = computeStatus(s);
        return `<div class="list-row">
          <div class="who clickable" data-openstudent="${s.id}">
            <div class="avatar">${esc((s.name[0] || 'S').toUpperCase())}</div>
            <div><div class="name">${esc(s.name)}</div><div class="submeta">${esc(batchById(s.batchId)?.name || 'Unassigned')}${s.rollNo ? ' · #' + esc(s.rollNo) : ''}</div></div>
          </div>
          ${!teacher ? `<span class="stamp ${st === 'paid' ? 'stamp-paid' : st === 'partial' ? 'stamp-partial' : 'stamp-unpaid'}">${st}</span>` : ''}
        </div>`;
      }).join('') || emptyState(ic('users', 26), 'No students yet', 'Add students or try the Demo Centre from login.')}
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
    ${!teacher ? `<button class="btn btn-primary" id="addBatchBtn">${ic('plus', 15)} New Batch</button>` : ''}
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
          ${b.monthlyFee && !teacher ? `<span class="pill-chip brand">${fmtMoney(b.monthlyFee)}/mo</span>` : ''}
        </div>
        <h3>${esc(b.name)}</h3>
        <div class="meta">${esc(b.subject || 'General')} · ${esc(schedule)}</div>
        <div class="meta">${st ? 'Faculty: ' + esc(st.name) : ''}${b.room ? (st ? ' · ' : '') + esc(b.room) : ''}</div>
        <div style="margin-top:4px;">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--ink-muted);margin-bottom:5px;">
            <span>Syllabus progress</span><span class="mono">${syl}%</span>
          </div>
          <div class="progress ${syl >= 75 ? 'sage' : ''}"><span style="width:${syl}%;"></span></div>
        </div>
        <div class="foot-row">
          <span>${studs.length} student${studs.length === 1 ? '' : 's'}</span>
          ${!teacher ? `<span class="p">${paid} paid</span><span class="u">${pending} due</span>` : ''}
        </div>
      </div>`;
    }).join('') || `<div style="grid-column:1/-1;">${emptyState(ic('layers', 28), 'No batches yet', 'Create your first batch with timings and syllabus.')}</div>`}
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
      <div class="back-link" id="backToBatches">${ic('arrowLeft', 14)} All Batches</div>
      <h1>${esc(b.name)}</h1>
      <div class="subtitle">
        ${esc(b.subject || 'General')} · ${studs.length} student${studs.length === 1 ? '' : 's'}
        ${b.days.length ? ' · ' + esc(b.days.join('/')) : ''}${b.startTime ? ' ' + esc(b.startTime) + (b.endTime ? '–' + esc(b.endTime) : '') : ''}
        ${b.room ? ' · ' + esc(b.room) : ''}${st ? ' · ' + esc(st.name) : ''}
      </div>
    </div>
    <div class="topbar-actions">
      <button class="btn btn-ghost btn-sm" id="batchIdCardsBtn" data-idbatch="${b.id}">${ic('idCard', 14)} ID Cards PDF</button>
      <button class="btn btn-ghost btn-sm" id="printRegisterBatchBtn" data-regbatch="${b.id}">${ic('printer', 14)} Print Register</button>
      ${!teacher ? `<button class="btn btn-ghost btn-sm" id="editBatchBtn" data-editbatch="${b.id}">${ic('edit', 14)} Edit Batch</button>` : ''}
      ${!teacher ? `<button class="btn btn-rust btn-sm" id="delBatchBtn" data-delbatch="${b.id}">${ic('trash', 14)} Delete</button>` : ''}
      <button class="btn btn-primary btn-sm" id="addStudentToBatch" data-batch="${b.id}">${ic('plus', 14)} Add Student</button>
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
      ${filtered.map((s) => studentRowFull(s)).join('') || emptyState(ic('users', 26), 'No students match', 'Add a student and assign them to this batch.')}
    </div>
  ` : ''}

  ${ui.batchTab === 'syllabus' ? `
    <div class="grid grid-main-side">
      <div class="card">
        <div class="card-title">
          <span>Syllabus Chapters (${b.syllabus.filter((c) => c.done).length}/${b.syllabus.length})</span>
          <span class="pct-badge ${sylPct >= 75 ? 'pct-good' : 'pct-mid'}">${sylPct}%</span>
        </div>
        <div class="progress ${sylPct >= 75 ? 'sage' : ''} section-gap"><span style="width:${sylPct}%;"></span></div>
        <form id="addChapterForm" style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
          <input id="newChapterTitle" class="input-inline" style="flex:2;min-width:180px;" placeholder="Add chapter / topic (e.g. Trigonometry)" required/>
          <button type="submit" class="btn btn-primary btn-sm">${ic('plus', 14)} Add</button>
        </form>
        ${b.syllabus.map((c) => `<div class="syllabus-row ${c.done ? 'done' : ''}">
          <input type="checkbox" data-togglechap="${c.id}" ${c.done ? 'checked' : ''} aria-label="Mark ${esc(c.title)} complete"/>
          <div style="flex:1;min-width:0;">
            <div class="chap-title" style="font-weight:600;font-size:13.5px;color:var(--ink);">${esc(c.title)}</div>
            <div class="submeta" style="font-size:11.5px;color:var(--ink-muted);">${c.done && c.taughtDate ? 'Completed ' + fmtDate(c.taughtDate) : 'Pending'}${c.note ? ' · ' + esc(c.note) : ''}</div>
          </div>
          <button type="button" class="icon-btn danger" data-delchap="${c.id}" title="Remove chapter">${ic('x', 14)}</button>
        </div>`).join('') || emptyState(ic('book', 26), 'No syllabus chapters yet', 'Add chapters above to track completion.')}
      </div>
      <div class="card">
        <div class="card-title">Weekly Schedule</div>
        <div class="pill-group section-gap">
          ${WEEKDAYS.map((d) => `<span class="pill-chip ${b.days.includes(d) ? 'brand' : ''}" style="${b.days.includes(d) ? '' : 'opacity:0.45;'}">${d}</span>`).join('')}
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
      ${statCard('Avg Attendance', avgAtt !== null ? avgAtt + '%' : '—', '', 'checkSquare', 'success')}
      ${statCard('Tests Taken', batchTests.length, '', 'award', '')}
      ${statCard('Syllabus Done', `${sylPct}%`, '', 'book', 'warning')}
    </div>
    <div class="grid grid-2">
      <div class="card">
        <div class="card-title">Recurring Weak Topics (&lt;50%)</div>
        ${weakList.length ? weakList.map((w) => `<div class="list-row">
          <div><div class="name">${esc(w.topic)}</div><div class="submeta">Flagged ${w.hits} time${w.hits === 1 ? '' : 's'} across tests</div></div>
          <span class="pct-badge pct-low">${w.avgPct}% avg</span>
        </div>`).join('') : emptyState(ic('check', 26), 'No recurring weak topics', 'Once tests are scored, repeat weak topics show up here.')}
      </div>
      <div class="card">
        <div class="card-title">Batch Tests</div>
        ${batchTests.map((t) => {
          const an = testAnalytics(t.id);
          return `<div class="list-row" style="cursor:pointer;" data-jumptest="${t.id}">
            <div><div class="name">${esc(t.name)}</div><div class="submeta">${fmtDate(t.date)} · ${an.count} scored</div></div>
            <span class="pct-badge ${an.avg >= 75 ? 'pct-good' : an.avg >= 50 ? 'pct-mid' : 'pct-low'}">${an.avg}% avg</span>
          </div>`;
        }).join('') || emptyState(ic('award', 26), 'No tests for this batch', 'Create a test from the Tests tab.')}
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
        <div class="name">${esc(s.name)} ${s.rollNo ? `<span class="mono" style="font-size:11.5px;color:var(--ink-faint);font-weight:500;">#${esc(s.rollNo)}</span>` : ''}</div>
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
      ${!teacher ? `<button class="icon-btn" title="Record Payment" data-recordpay="${s.id}">${ic('wallet', 14)}</button>` : ''}
      <button class="icon-btn wa" title="WhatsApp Fee Reminder" data-wa-student="${s.id}">${ic('wa', 14)}</button>
      <button class="icon-btn" title="Edit" data-editstudent="${s.id}">${ic('edit', 14)}</button>
      ${!teacher ? `<button class="icon-btn danger" title="Delete" data-delstudent="${s.id}">${ic('trash', 14)}</button>` : ''}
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
      <button class="btn btn-ghost btn-sm" id="exportStudentsCsv">${ic('download', 14)} CSV</button>
      <button class="btn btn-primary btn-sm" id="addStudentBtn">${ic('plus', 14)} Add Student</button>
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
    ${filtered.map((s) => studentRowFull(s)).join('') || emptyState(ic('users', 26), 'No students found', all.length ? 'Try clearing filters or search terms.' : 'Click "Add Student" to enroll your first student.')}
  </div>`;
}

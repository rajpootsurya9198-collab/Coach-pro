/* ============================================================
   COACHINGPRO v2 — Root Renderer, Events, Router & Scheduler
   ============================================================ */

function checkParentPortalHash() {
  const hash = window.location.hash || '';
  if (hash.startsWith('#parent=')) {
    try {
      ui.portalSnapshot = decodeSnapshot(hash.slice(8));
    } catch (e) {
      ui.portalSnapshot = { invalid: true };
    }
    return true;
  }
  ui.portalSnapshot = null;
  return false;
}

function checkQuizHash() {
  const hash = window.location.hash || '';
  if (hash.startsWith('#quiz=')) {
    try {
      ui.quizSnapshot = decodeSnapshot(hash.slice(6));
    } catch (e) {
      ui.quizSnapshot = { invalid: true };
    }
    return true;
  }
  ui.quizSnapshot = null;
  return false;
}

function attachQuizHandlers() {
  const nameInp = document.getElementById('qzStudentName');
  if (nameInp) nameInp.oninput = (e) => {
    if (!ui.quizRun) ui.quizRun = { name: '', answers: {}, submitted: false };
    ui.quizRun.name = e.target.value;
  };
  document.querySelectorAll('[data-qzans]').forEach((el) => {
    el.onchange = () => {
      if (!ui.quizRun) ui.quizRun = { name: '', answers: {}, submitted: false };
      const [qi, oi] = el.dataset.qzans.split(':');
      ui.quizRun.answers[Number(qi)] = Number(oi);
      render();
    };
  });
  const sub = document.getElementById('qzSubmitBtn');
  if (sub) sub.onclick = () => {
    if (!ui.quizRun) ui.quizRun = { name: '', answers: {}, submitted: false };
    ui.quizRun.name = (document.getElementById('qzStudentName')?.value || ui.quizRun.name || 'Student').trim();
    ui.quizRun.submitted = true;
    render();
  };
  const retry = document.getElementById('qzRetryBtn');
  if (retry) retry.onclick = () => {
    ui.quizRun = { name: (ui.quizRun && ui.quizRun.name) || '', answers: {}, submitted: false };
    render();
  };
}

function render() {
  const app = document.getElementById('app');
  if (checkParentPortalHash()) {
    app.innerHTML = renderParentPortal(ui.portalSnapshot.invalid ? null : ui.portalSnapshot);
    return;
  }
  if (checkQuizHash()) {
    app.innerHTML = renderStandaloneQuiz(ui.quizSnapshot.invalid ? null : ui.quizSnapshot);
    attachQuizHandlers();
    return;
  }
  if (!acct()) {
    app.innerHTML = renderLogin();
    attachLoginHandlers();
    return;
  }
  app.innerHTML = renderShell();
  attachShellHandlers();
}

/* ---------- Login / Signup / Demo ---------- */
function attachLoginHandlers() {
  const toSignup = document.getElementById('toSignup');
  const toSignin = document.getElementById('toSignin');
  if (toSignup) toSignup.onclick = () => { ui.loginMode = 'signup'; render(); };
  if (toSignin) toSignin.onclick = () => { ui.loginMode = 'signin'; render(); };

  const tryDemo = document.getElementById('tryDemoBtn');
  if (tryDemo) tryDemo.onclick = () => {
    const key = 'bright minds academy (demo)';
    if (!state.accounts[key]) {
      const demo = ensureAccountShape({ name: 'Bright Minds Academy', pass: 'demo' });
      seedDemoDataIntoAccount(demo);
      state.accounts[key] = demo;
    }
    state.currentKey = key;
    ui.screen = 'dashboard';
    DB.save();
    SafeStorage.set('cp_last_name', state.accounts[key].name);
    toast('Loaded Demo Centre with sample data', 'success');
    render();
  };

  const form = document.getElementById('loginForm');
  if (form) form.onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('centreName').value.trim();
    const pass = document.getElementById('centrePass').value;
    const errBox = document.getElementById('loginErr');
    const showErr = (msg) => { errBox.textContent = msg; errBox.classList.add('show'); };
    if (!name || !pass) { showErr('Please fill in both fields.'); return; }
    const key = name.toLowerCase();
    if (ui.loginMode === 'signup') {
      if (state.accounts[key]) {
        showErr('An account with this centre name already exists. Please sign in instead.');
        return;
      }
      state.accounts[key] = ensureAccountShape({ name, pass });
      state.currentKey = key;
      DB.save();
      SafeStorage.set('cp_last_name', name);
      ui.screen = 'dashboard';
      toast('Centre workspace created!', 'success');
      render();
    } else {
      const found = state.accounts[key];
      if (!found) { showErr('No account found with that centre name. Create one or click Try Demo Centre.'); return; }
      if (found.pass !== pass) { showErr('Incorrect centre name or password.'); return; }
      state.currentKey = key;
      DB.save();
      SafeStorage.set('cp_last_name', found.name);
      ui.screen = 'dashboard';
      render();
    }
  };
}

function closeModal() {
  ui.modal = null;
  ui.editingStudent = null;
  ui.editingBatch = null;
  ui.editingLead = null;
  ui.editingExpense = null;
  ui.editingHomework = null;
  ui.editingStaff = null;
  ui.convertLeadId = null;
  ui.enterMarksDraft = null;
  ui.testReport = null;
  ui.receiptModal = null;
  ui.paymentStudentId = null;
  render();
}

function copyText(text, okMsg = 'Copied to clipboard') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast(okMsg, 'success')).catch(() => fallbackCopy(text, okMsg));
  } else {
    fallbackCopy(text, okMsg);
  }
}
function fallbackCopy(text, okMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); toast(okMsg, 'success'); }
  catch (e) { toast('Select and copy manually', 'error'); }
  ta.remove();
}

/* ---------- Shell Event Wiring ---------- */
function attachShellHandlers() {
  const a = acct();

  // Navigation
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.onclick = () => {
      ui.screen = el.dataset.nav;
      ui.activeBatch = null;
      ui.activeTest = null;
      ui.hwActiveId = null;
      ui.search = '';
      ui.sidebarOpen = false;
      render();
    };
  });
  const menuBtn = document.getElementById('menuBtn');
  if (menuBtn) menuBtn.onclick = () => { ui.sidebarOpen = true; render(); };
  const bnavMore = document.getElementById('bnavMore');
  if (bnavMore) bnavMore.onclick = () => { ui.sidebarOpen = true; render(); };
  const ovl = document.getElementById('ovl');
  if (ovl) ovl.onclick = () => { ui.sidebarOpen = false; render(); };
  const goBackupBtn = document.getElementById('goBackupBtn');
  if (goBackupBtn) goBackupBtn.onclick = () => {
    if (isTeacherMode()) return;
    ui.screen = 'settings'; ui.sidebarOpen = false; render();
  };
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.onclick = () => {
    state.currentKey = null;
    ui.screen = 'login';
    ui.sidebarOpen = false;
    DB.save(); // Fix: persist logout so refresh doesn't log back in
    render();
  };
  const exitTeacher = document.getElementById('exitTeacherMode');
  if (exitTeacher) exitTeacher.onclick = () => {
    a.rolePreview = { mode: 'owner', staffId: null };
    DB.save(); toast('Switched back to Owner view', 'success'); render();
  };

  // Dashboard quick actions
  const dashMarkAtt = document.getElementById('dashMarkAtt');
  if (dashMarkAtt) dashMarkAtt.onclick = () => { ui.screen = 'attendance'; ui.attTab = 'mark'; ui.attDate = todayStr(); render(); };
  const dashRecordFee = document.getElementById('dashRecordFee');
  if (dashRecordFee) dashRecordFee.onclick = () => { ui.screen = 'fees'; ui.feeTab = 'pending'; render(); };
  const dashAddStudent = document.getElementById('dashAddStudent');
  if (dashAddStudent) dashAddStudent.onclick = () => { ui.preselectBatch = null; ui.modal = 'addStudent'; render(); };

  // Batches
  document.querySelectorAll('[data-batch]').forEach((el) => {
    if (el.id === 'addStudentToBatch' || el.id === 'markAllPresentBtn' || el.id === 'clearDayAttBtn') return;
    el.onclick = () => { ui.screen = 'batches'; ui.activeBatch = el.dataset.batch; ui.batchTab = 'students'; ui.search = ''; render(); };
  });
  const backToBatches = document.getElementById('backToBatches');
  if (backToBatches) backToBatches.onclick = () => { ui.activeBatch = null; render(); };
  const addBatchBtn = document.getElementById('addBatchBtn');
  if (addBatchBtn) addBatchBtn.onclick = () => { ui.editingBatch = null; ui.modal = 'addBatch'; render(); };
  document.querySelectorAll('[data-editbatch]').forEach((el) => {
    el.onclick = () => { ui.editingBatch = batchById(el.dataset.editbatch); ui.modal = 'editBatch'; render(); };
  });
  document.querySelectorAll('[data-delbatch]').forEach((el) => {
    el.onclick = () => {
      if (!confirm('Delete this batch? Students in it will become Unassigned.')) return;
      const bid = el.dataset.delbatch;
      a.batches = a.batches.filter((b) => b.id !== bid);
      a.students.forEach((s) => { if (s.batchId === bid) s.batchId = ''; });
      ui.activeBatch = null;
      DB.save(); toast('Batch deleted'); render();
    };
  });
  document.querySelectorAll('[data-batchtab]').forEach((el) => {
    el.onclick = () => { ui.batchTab = el.dataset.batchtab; render(); };
  });
  const addChapForm = document.getElementById('addChapterForm');
  if (addChapForm) addChapForm.onsubmit = (e) => {
    e.preventDefault();
    const b = batchById(ui.activeBatch);
    const title = document.getElementById('newChapterTitle').value.trim();
    if (!b || !title) return;
    b.syllabus.push({ id: uid(), title, done: false, taughtDate: '', note: '' });
    DB.save(); toast('Chapter added', 'success'); render();
  };
  document.querySelectorAll('[data-togglechap]').forEach((el) => {
    el.onchange = () => {
      const b = batchById(ui.activeBatch);
      const ch = b && b.syllabus.find((c) => c.id === el.dataset.togglechap);
      if (!ch) return;
      ch.done = el.checked;
      ch.taughtDate = ch.done ? todayStr() : '';
      DB.save(); render();
    };
  });
  document.querySelectorAll('[data-delchap]').forEach((el) => {
    el.onclick = () => {
      const b = batchById(ui.activeBatch);
      if (!b) return;
      b.syllabus = b.syllabus.filter((c) => c.id !== el.dataset.delchap);
      DB.save(); render();
    };
  });
  document.querySelectorAll('[data-jumptest]').forEach((el) => {
    el.onclick = () => { ui.screen = 'tests'; ui.activeTest = el.dataset.jumptest; ui.testTab = 'analytics'; render(); };
  });

  // Students
  const keepFocusSearch = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.oninput = (e) => {
      const pos = e.target.selectionStart;
      ui[key] = e.target.value;
      render();
      const next = document.getElementById(id);
      if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (err) {} }
    };
  };
  keepFocusSearch('batchSearch', 'search');
  keepFocusSearch('studentsSearch', 'search');
  keepFocusSearch('feeSearchInput', 'feeSearch');

  const bindSelect = (id, key) => {
    const el = document.getElementById(id);
    if (el) el.onchange = (e) => { ui[key] = e.target.value; render(); };
  };
  bindSelect('stuBatchFilter', 'studentBatchFilter');
  bindSelect('stuStatusFilter', 'studentStatusFilter');
  bindSelect('stuTagFilter', 'studentTagFilter');
  bindSelect('hwBatchFilter', 'hwBatchFilter');

  const addStudentBtn = document.getElementById('addStudentBtn');
  if (addStudentBtn) addStudentBtn.onclick = () => { ui.preselectBatch = null; ui.convertLeadId = null; ui.modal = 'addStudent'; render(); };
  const addStudentToBatch = document.getElementById('addStudentToBatch');
  if (addStudentToBatch) addStudentToBatch.onclick = () => { ui.preselectBatch = addStudentToBatch.dataset.batch; ui.convertLeadId = null; ui.modal = 'addStudent'; render(); };

  document.querySelectorAll('[data-openstudent]').forEach((el) => {
    el.onclick = () => { ui.activeStudent = el.dataset.openstudent; ui.profileTab = 'overview'; ui.modal = 'studentProfile'; render(); };
  });
  document.querySelectorAll('[data-proftab]').forEach((el) => {
    el.onclick = () => { ui.profileTab = el.dataset.proftab; render(); };
  });
  document.querySelectorAll('[data-editstudent]').forEach((el) => {
    el.onclick = () => { ui.editingStudent = studentById(el.dataset.editstudent); ui.modal = 'editStudent'; render(); };
  });
  document.querySelectorAll('[data-delstudent]').forEach((el) => {
    el.onclick = () => {
      if (!confirm('Remove this student and their payment history?')) return;
      a.students = a.students.filter((s) => s.id !== el.dataset.delstudent);
      DB.save(); toast('Student removed'); render();
    };
  });
  document.querySelectorAll('[data-wa-student]').forEach((el) => {
    el.onclick = (e) => { e.preventDefault(); sendFeeReminder(el.dataset.waStudent); };
  });
  document.querySelectorAll('[data-recordpay]').forEach((el) => {
    el.onclick = () => { ui.paymentStudentId = el.dataset.recordpay; ui.modal = 'recordPayment'; render(); };
  });
  document.querySelectorAll('[data-openreceipt]').forEach((el) => {
    el.onclick = () => {
      const [studentId, paymentId] = el.dataset.openreceipt.split(':');
      ui.receiptModal = { studentId, paymentId };
      ui.modal = 'receipt';
      render();
    };
  });
  document.querySelectorAll('[data-delpayment]').forEach((el) => {
    el.onclick = () => {
      if (!confirm('Void and delete this payment record?')) return;
      const [sid, pid] = el.dataset.delpayment.split(':');
      const s = studentById(sid);
      if (!s) return;
      s.payments = (s.payments || []).filter((p) => p.id !== pid);
      const latest = s.payments.slice().sort((x, y) => (y.date || '').localeCompare(x.date || ''))[0];
      s.paymentDate = latest ? latest.date : '';
      DB.save(); toast('Payment voided'); render();
    };
  });

  // Fees & Expenses
  document.querySelectorAll('[data-feetab]').forEach((el) => {
    el.onclick = () => { ui.feeTab = el.dataset.feetab; render(); };
  });
  const expMonthPick = document.getElementById('expenseMonthPick');
  if (expMonthPick) expMonthPick.onchange = (e) => { ui.expenseMonth = e.target.value || monthKeyOf(todayStr()); render(); };
  ['addExpenseBtn', 'addExpenseBtn2'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.onclick = () => { ui.editingExpense = null; ui.modal = 'expense'; render(); };
  });
  document.querySelectorAll('[data-editexpense]').forEach((el) => {
    el.onclick = () => { ui.editingExpense = a.expenses.find((x) => x.id === el.dataset.editexpense); ui.modal = 'expense'; render(); };
  });
  document.querySelectorAll('[data-delexpense]').forEach((el) => {
    el.onclick = () => {
      if (!confirm('Delete this expense?')) return;
      a.expenses = a.expenses.filter((x) => x.id !== el.dataset.delexpense);
      DB.save(); toast('Expense deleted'); render();
    };
  });
  const sendAllPendingBtn = document.getElementById('sendAllPendingBtn');
  if (sendAllPendingBtn) sendAllPendingBtn.onclick = () => {
    const pending = a.students.filter((s) => computeStatus(s) !== 'paid');
    if (!pending.length) { toast('No pending students'); return; }
    ui.bulkQueue = {
      idx: 0, list: pending, title: 'Pending Fee Reminders',
      buildMessage: (s) => buildFeeReminderMessage(s)
    };
    ui.modal = 'bulkSend'; render();
  };

  // CSV Exports
  const expStudents = () => downloadCsv(`students-${todayStr()}.csv`,
    ['Roll', 'Name', 'Batch', 'Class', 'Parent', 'WhatsApp', 'Tags', 'Net Fee', 'Paid', 'Balance', 'Status', 'Deadline'],
    a.students.map((s) => {
      const f = studentFeeSummary(s);
      return [s.rollNo, s.name, batchById(s.batchId)?.name || '', s.classLevel, s.parentName, s.parentWhatsapp, (s.tags || []).join('; '), f.netFee, f.totalPaid, f.balance, f.status, s.deadlineDate || ''];
    })
  );
  const expFees = () => downloadCsv(`fee-payments-${todayStr()}.csv`,
    ['Receipt', 'Date', 'Student', 'Batch', 'Mode', 'Amount', 'Valid Until', 'Note'],
    allPayments().map((p) => [p.receiptNo, p.date, p.studentName, batchById(p.batchId)?.name || '', p.mode, p.amount, p.deadlineAfter || '', p.note || ''])
  );
  const expExpenses = () => downloadCsv(`expenses-${todayStr()}.csv`,
    ['Date', 'Category', 'Description', 'Amount', 'Note'],
    a.expenses.map((e) => [e.date, e.category, e.title, e.amount, e.note || ''])
  );
  const expLeads = () => downloadCsv(`enquiries-${todayStr()}.csv`,
    ['Name', 'Parent', 'Phone', 'Class Interest', 'Source', 'Status', 'Demo Date', 'Follow-Up', 'Notes'],
    a.leads.map((l) => [l.name, l.parentName, l.phone, l.classInterest, l.source, l.status, l.demoDate || '', l.followUpDate || '', l.notes || ''])
  );
  ['exportStudentsCsv', 'setExpStudentsCsv'].forEach((id) => { const el = document.getElementById(id); if (el) el.onclick = expStudents; });
  ['exportFeesCsv', 'setExpFeesCsv'].forEach((id) => { const el = document.getElementById(id); if (el) el.onclick = expFees; });
  ['exportExpensesCsv', 'setExpExpensesCsv'].forEach((id) => { const el = document.getElementById(id); if (el) el.onclick = expExpenses; });
  ['exportLeadsCsv', 'setExpLeadsCsv'].forEach((id) => { const el = document.getElementById(id); if (el) el.onclick = expLeads; });

  const exportAttCsv = document.getElementById('exportAttCsv');
  if (exportAttCsv) exportAttCsv.onclick = () => {
    const ym = `${ui.heatYear}-${String(ui.heatMonth + 1).padStart(2, '0')}`;
    const batches = visibleBatches();
    const bId = ui.reportBatch || (batches[0] && batches[0].id);
    const studs = bId ? studentsInBatch(bId) : visibleStudents();
    downloadCsv(`attendance-${ym}.csv`,
      ['Student', 'Batch', 'Present', 'Absent', 'Late', 'Attendance %'],
      studs.map((s) => {
        const st = monthAttendanceStats(s.id, ui.heatYear, ui.heatMonth);
        return [s.name, batchById(s.batchId)?.name || '', st.present, st.absent, st.late, `${st.pct}%`];
      })
    );
  };

  // Attendance
  document.querySelectorAll('[data-atttab]').forEach((el) => {
    el.onclick = () => { ui.attTab = el.dataset.atttab; render(); };
  });
  const saveAutoSend = document.getElementById('saveAutoSend');
  if (saveAutoSend) saveAutoSend.onclick = () => {
    const as = autoSend();
    as.enabled = document.getElementById('autoSendEnabled').checked;
    as.time = document.getElementById('autoSendTime').value || '18:00';
    DB.save(); toast('Scheduled reminder saved', 'success'); render();
  };
  const attDatePick = document.getElementById('attDatePick');
  if (attDatePick) attDatePick.onchange = (e) => { ui.attDate = e.target.value || todayStr(); render(); };
  const attBatchPick = document.getElementById('attBatchPick');
  if (attBatchPick) attBatchPick.onchange = (e) => { ui.reportBatch = e.target.value; render(); };
  const reportBatchPick = document.getElementById('reportBatchPick');
  if (reportBatchPick) reportBatchPick.onchange = (e) => { ui.reportBatch = e.target.value; render(); };
  const reportMonthPick = document.getElementById('reportMonthPick');
  if (reportMonthPick) reportMonthPick.onchange = (e) => {
    const [y, m] = e.target.value.split('-');
    ui.heatYear = Number(y); ui.heatMonth = Number(m) - 1; render();
  };
  document.querySelectorAll('[data-mark]').forEach((el) => {
    el.onclick = () => {
      const sid = el.dataset.mark, val = el.dataset.val;
      if (!a.attendance[ui.attDate]) a.attendance[ui.attDate] = {};
      if (a.attendance[ui.attDate][sid] === val) delete a.attendance[ui.attDate][sid];
      else a.attendance[ui.attDate][sid] = val;
      DB.save(); render();
    };
  });
  const markAllPresentBtn = document.getElementById('markAllPresentBtn');
  if (markAllPresentBtn) markAllPresentBtn.onclick = () => {
    const studs = studentsInBatch(markAllPresentBtn.dataset.batch);
    if (!a.attendance[ui.attDate]) a.attendance[ui.attDate] = {};
    studs.forEach((s) => { a.attendance[ui.attDate][s.id] = 'present'; });
    DB.save(); toast('Marked all present', 'success'); render();
  };
  const clearDayAttBtn = document.getElementById('clearDayAttBtn');
  if (clearDayAttBtn) clearDayAttBtn.onclick = () => {
    const day = a.attendance[ui.attDate];
    if (!day) return;
    studentsInBatch(clearDayAttBtn.dataset.batch).forEach((s) => { delete day[s.id]; });
    DB.save(); toast('Cleared attendance for batch'); render();
  };
  ['markHolidayBtn', 'markHolidayBtn2'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.onclick = () => { ui.modal = 'holiday'; render(); };
  });
  document.querySelectorAll('[data-delholiday]').forEach((el) => {
    el.onclick = () => { delete a.holidays[el.dataset.delholiday]; DB.save(); toast('Holiday removed'); render(); };
  });
  const sendDailyReportBtn = document.getElementById('sendDailyReportBtn');
  if (sendDailyReportBtn) sendDailyReportBtn.onclick = () => {
    const batches = visibleBatches();
    const bId = ui.reportBatch || (batches[0] && batches[0].id);
    const day = a.attendance[ui.attDate] || {};
    const studs = studentsInBatch(bId).filter((s) => day[s.id]);
    if (!studs.length) { toast('Mark attendance first', 'error'); return; }
    ui.bulkQueue = {
      idx: 0, list: studs, title: 'Daily Attendance Report',
      buildMessage: (s) => {
        const v = day[s.id];
        return fillTemplate(v === 'absent' ? 'absence' : 'attendance', {
          centre: a.name,
          parent: s.parentName || 'Parent',
          student: s.name,
          batch: batchById(s.batchId)?.name || '',
          date: fmtDate(ui.attDate),
          status: v === 'present' ? 'Present' : v === 'absent' ? 'Absent' : 'Late'
        });
      }
    };
    ui.modal = 'bulkSend'; render();
  };
  const sendAbsentOnlyBtn = document.getElementById('sendAbsentOnlyBtn');
  if (sendAbsentOnlyBtn) sendAbsentOnlyBtn.onclick = () => {
    const batches = visibleBatches();
    const bId = ui.reportBatch || (batches[0] && batches[0].id);
    const day = a.attendance[ui.attDate] || {};
    const absent = studentsInBatch(bId).filter((s) => day[s.id] === 'absent');
    if (!absent.length) { toast('No students marked absent today'); return; }
    ui.bulkQueue = {
      idx: 0, list: absent, title: 'Absence Alerts',
      buildMessage: (s) => fillTemplate('absence', {
        centre: a.name, parent: s.parentName || 'Parent', student: s.name,
        batch: batchById(s.batchId)?.name || '', date: fmtDate(ui.attDate), status: 'Absent'
      })
    };
    ui.modal = 'bulkSend'; render();
  };
  const exportAttBtn = document.getElementById('exportAttBtn');
  if (exportAttBtn) exportAttBtn.onclick = () => {
    const batches = visibleBatches();
    const bId = ui.reportBatch || (batches[0] && batches[0].id);
    const studs = studentsInBatch(bId);
    const day = a.attendance[ui.attDate] || {};
    const present = studs.filter((s) => day[s.id] === 'present').map((s) => s.name);
    const absent = studs.filter((s) => day[s.id] === 'absent').map((s) => s.name);
    const late = studs.filter((s) => day[s.id] === 'late').map((s) => s.name);
    const msg = `Attendance Summary — ${fmtDate(ui.attDate)}\n${batchById(bId)?.name || ''}\n\nPresent (${present.length}): ${present.join(', ') || '—'}\nAbsent (${absent.length}): ${absent.join(', ') || '—'}\nLate (${late.length}): ${late.join(', ') || '—'}\n\n— ${a.name}`;
    window.open(waLink('', msg), '_blank');
  };

  // Homework
  const addHwBtn = document.getElementById('addHwBtn');
  if (addHwBtn) addHwBtn.onclick = () => { ui.editingHomework = null; ui.modal = 'homework'; render(); };
  document.querySelectorAll('[data-openhw]').forEach((el) => {
    el.onclick = () => { ui.hwActiveId = el.dataset.openhw; render(); };
  });
  const backToHw = document.getElementById('backToHw');
  if (backToHw) backToHw.onclick = () => { ui.hwActiveId = null; render(); };
  document.querySelectorAll('[data-edithw]').forEach((el) => {
    el.onclick = () => { ui.editingHomework = a.homework.find((h) => h.id === el.dataset.edithw); ui.modal = 'homework'; render(); };
  });
  document.querySelectorAll('[data-delhw]').forEach((el) => {
    el.onclick = () => {
      if (!confirm('Delete this homework assignment?')) return;
      a.homework = a.homework.filter((h) => h.id !== el.dataset.delhw);
      ui.hwActiveId = null; DB.save(); toast('Assignment deleted'); render();
    };
  });
  document.querySelectorAll('[data-hwmark]').forEach((el) => {
    el.onclick = () => {
      const hw = a.homework.find((h) => h.id === ui.hwActiveId);
      if (!hw) return;
      if (!hw.status) hw.status = {};
      hw.status[el.dataset.hwmark] = el.dataset.val;
      DB.save(); render();
    };
  });
  const markAllHwDone = document.getElementById('markAllHwDoneBtn');
  if (markAllHwDone) markAllHwDone.onclick = () => {
    const hw = a.homework.find((h) => h.id === ui.hwActiveId);
    if (!hw) return;
    if (!hw.status) hw.status = {};
    studentsInBatch(hw.batchId).forEach((s) => { hw.status[s.id] = 'done'; });
    DB.save(); toast('All marked done', 'success'); render();
  };
  const remindPendingHw = document.getElementById('remindPendingHwBtn');
  if (remindPendingHw) remindPendingHw.onclick = () => {
    const hw = a.homework.find((h) => h.id === ui.hwActiveId);
    if (!hw) return;
    const pending = studentsInBatch(hw.batchId).filter((s) => ((hw.status && hw.status[s.id]) || 'pending') !== 'done');
    if (!pending.length) { toast('Everyone finished this assignment!', 'success'); return; }
    ui.bulkQueue = {
      idx: 0, list: pending, title: 'Pending Homework Alerts',
      buildMessage: (s) => fillTemplate('homework', {
        centre: a.name, parent: s.parentName || 'Parent', student: s.name,
        batch: batchById(s.batchId)?.name || '', homework: hw.title,
        deadline: fmtDate(hw.dueDate), status: (hw.status && hw.status[s.id]) || 'Pending'
      })
    };
    ui.modal = 'bulkSend'; render();
  };

  // Tests
  document.querySelectorAll('[data-test]').forEach((el) => {
    el.onclick = () => { ui.activeTest = el.dataset.test; ui.testTab = 'scores'; render(); };
  });
  const backToTests = document.getElementById('backToTests');
  if (backToTests) backToTests.onclick = () => { ui.activeTest = null; render(); };
  document.querySelectorAll('[data-testtab]').forEach((el) => {
    el.onclick = () => { ui.testTab = el.dataset.testtab; render(); };
  });
  const addTestBtn = document.getElementById('addTestBtn');
  if (addTestBtn) addTestBtn.onclick = () => {
    const batches = visibleBatches();
    ui.newTestDraft = { name: '', batchId: (batches[0] && batches[0].id) || '', date: todayStr(), topics: [{ name: '', max: 10 }] };
    ui.modal = 'newTest'; render();
  };
  document.querySelectorAll('[data-deltest]').forEach((el) => {
    el.onclick = () => {
      if (!confirm('Delete this test and all entered marks?')) return;
      const tid = el.dataset.deltest;
      a.tests = a.tests.filter((t) => t.id !== tid);
      delete a.testScores[tid];
      ui.activeTest = null; DB.save(); toast('Test deleted'); render();
    };
  });
  const exportTestCsv = document.getElementById('exportTestCsv');
  if (exportTestCsv) exportTestCsv.onclick = () => {
    const t = testById(ui.activeTest);
    if (!t) return;
    const an = testAnalytics(t.id);
    downloadCsv(`${t.name.replace(/[^a-z0-9]/gi, '_')}-scores.csv`,
      ['Rank', 'Student', ...t.topics.map((tp) => `${tp.name} (/${tp.max})`), `Total (/${an.maxTotal})`, 'Pct %'],
      an.entries.map((e) => [e.rank, e.name, ...t.topics.map((tp) => e.topicScores[tp.name] ?? ''), e.total, `${e.pct}%`])
    );
  };
  const addTopicRow = document.getElementById('addTopicRow');
  if (addTopicRow) addTopicRow.onclick = () => { syncNewTestDraftFromDOM(); ui.newTestDraft.topics.push({ name: '', max: 10 }); render(); };
  document.querySelectorAll('[data-removetopic]').forEach((el) => {
    el.onclick = () => {
      syncNewTestDraftFromDOM();
      ui.newTestDraft.topics.splice(Number(el.dataset.removetopic), 1);
      if (!ui.newTestDraft.topics.length) ui.newTestDraft.topics = [{ name: '', max: 10 }];
      render();
    };
  });
  const saveTestBtn = document.getElementById('saveTestBtn');
  if (saveTestBtn) saveTestBtn.onclick = () => {
    const name = document.getElementById('testNameInput').value.trim();
    const batchId = document.getElementById('testBatchInput').value;
    const date = document.getElementById('testDateInput').value || todayStr();
    const topics = readTopicRowsFromDOM().filter((tp) => tp.name && tp.max > 0);
    if (!name || !batchId || !topics.length) { toast('Add a test name, batch, and at least one topic with max marks', 'error'); return; }
    a.tests.push({ id: uid(), name, batchId, date, topics });
    DB.save(); closeModal(); toast('Test created', 'success');
  };
  document.querySelectorAll('[data-entermarks]').forEach((el) => {
    el.onclick = () => { ui.enterMarksDraft = { testId: ui.activeTest, studentId: el.dataset.entermarks }; ui.modal = 'enterMarks'; render(); };
  });
  const saveMarksBtn = document.getElementById('saveMarksBtn');
  if (saveMarksBtn) saveMarksBtn.onclick = () => {
    const d = ui.enterMarksDraft;
    const inputs = [...document.querySelectorAll('.mark-input')];
    const topicScores = {};
    let total = 0;
    inputs.forEach((inp) => { const v = Math.max(0, Number(inp.value) || 0); topicScores[inp.dataset.topic] = v; total += v; });
    if (!a.testScores[d.testId]) a.testScores[d.testId] = {};
    a.testScores[d.testId][d.studentId] = { topicScores, total };
    DB.save(); closeModal(); toast('Marks saved', 'success');
  };
  document.querySelectorAll('[data-genreport]').forEach((el) => {
    el.onclick = () => generateTestReport(ui.activeTest, el.dataset.genreport);
  });

  // Leads / Enquiries CRM
  const addLeadBtn = document.getElementById('addLeadBtn');
  if (addLeadBtn) addLeadBtn.onclick = () => { ui.editingLead = null; ui.modal = 'lead'; render(); };
  document.querySelectorAll('[data-leadfilter]').forEach((el) => {
    el.onclick = () => { ui.leadStatusFilter = el.dataset.leadfilter; render(); };
  });
  document.querySelectorAll('[data-leadstatus]').forEach((el) => {
    el.onchange = () => {
      const l = a.leads.find((x) => x.id === el.dataset.leadstatus);
      if (l) { l.status = el.value; DB.save(); toast(`Status → ${l.status}`); render(); }
    };
  });
  document.querySelectorAll('[data-editlead]').forEach((el) => {
    el.onclick = () => { ui.editingLead = a.leads.find((x) => x.id === el.dataset.editlead); ui.modal = 'lead'; render(); };
  });
  document.querySelectorAll('[data-dellead]').forEach((el) => {
    el.onclick = () => {
      if (!confirm('Delete this enquiry?')) return;
      a.leads = a.leads.filter((x) => x.id !== el.dataset.dellead);
      DB.save(); toast('Enquiry deleted'); render();
    };
  });
  document.querySelectorAll('[data-convertlead]').forEach((el) => {
    el.onclick = () => { ui.convertLeadId = el.dataset.convertlead; ui.editingStudent = null; ui.modal = 'addStudent'; render(); };
  });

  // Broadcast
  const bcAudience = document.getElementById('bcAudience');
  if (bcAudience) bcAudience.onchange = (e) => { ui.broadcastDraft.audience = e.target.value; render(); };
  const bcBatch = document.getElementById('bcBatch');
  if (bcBatch) bcBatch.onchange = (e) => { ui.broadcastDraft.batchId = e.target.value; render(); };
  const bcMessage = document.getElementById('bcMessage');
  if (bcMessage) bcMessage.oninput = (e) => {
    ui.broadcastDraft.message = e.target.value;
    const prev = document.getElementById('bcPreviewBox');
    if (prev) {
      const recs = getBroadcastRecipients();
      prev.textContent = fillTemplate('broadcast', {
        centre: a.name,
        parent: recs[0] ? (recs[0].parentName || recs[0].name) : 'Parent',
        student: recs[0] ? recs[0].name : 'Student',
        message: ui.broadcastDraft.message || '[Your notice text will appear here]'
      });
    }
  };
  const presets = [
    'Classes will remain closed on [Date] due to [Reason]. Regular schedule resumes next day.',
    'There will be a special extra revision class on [Date] at [Time]. Please ensure attendance.',
    'You are invited to our Parent-Teacher Meeting on [Date] between [Time] to discuss progress.',
    'Upcoming unit test is scheduled on [Date]. Syllabus: [Chapters]. Please revise thoroughly.'
  ];
  document.querySelectorAll('[data-bcpreset]').forEach((el) => {
    el.onclick = () => { ui.broadcastDraft.message = presets[Number(el.dataset.bcpreset)] || ''; render(); };
  });
  const launchBroadcast = document.getElementById('launchBroadcastBtn');
  if (launchBroadcast) launchBroadcast.onclick = () => {
    const body = (document.getElementById('bcMessage')?.value || ui.broadcastDraft.message || '').trim();
    if (!body) { toast('Write a notice message first', 'error'); return; }
    ui.broadcastDraft.message = body;
    const list = getBroadcastRecipients();
    if (!list.length) { toast('No recipients match that audience', 'error'); return; }
    ui.bulkQueue = {
      idx: 0, list, title: 'Broadcast Announcement',
      buildMessage: (s) => fillTemplate('broadcast', {
        centre: a.name, parent: s.parentName || s.name, student: s.name, message: body
      })
    };
    ui.modal = 'bulkSend'; render();
  };

  // Settings
  const setGstEnabled = document.getElementById('setGstEnabled');
  if (setGstEnabled) setGstEnabled.onchange = (e) => {
    a.settings.gstEnabled = e.target.checked;
    DB.save();
    render();
  };
  const settingsForm = document.getElementById('settingsForm');
  if (settingsForm) settingsForm.onsubmit = (e) => {
    e.preventDefault();
    a.name = document.getElementById('setName').value.trim() || a.name;
    a.settings.currency = document.getElementById('setCurrency').value.trim() || '₹';
    a.settings.tagline = document.getElementById('setTagline').value.trim();
    a.settings.phone = document.getElementById('setPhone').value.trim();
    a.settings.email = document.getElementById('setEmail').value.trim();
    a.settings.address = document.getElementById('setAddress').value.trim();
    a.settings.upiId = document.getElementById('setUpi').value.trim();
    a.settings.receiptPrefix = document.getElementById('setPrefix').value.trim() || 'CP-';
    a.settings.gstEnabled = Boolean(document.getElementById('setGstEnabled')?.checked);
    if (a.settings.gstEnabled) {
      a.settings.gstin = (document.getElementById('setGstin')?.value || '').trim();
      a.settings.sacCode = (document.getElementById('setSac')?.value || '9992').trim();
      a.settings.gstRate = Math.max(0, Math.min(28, Number(document.getElementById('setGstRate')?.value) || 18));
      a.settings.gstMode = document.getElementById('setGstMode')?.value || 'CGST+SGST';
    }
    DB.save(); toast('Centre settings saved', 'success'); render();
  };
  const setLogoFile = document.getElementById('setLogoFile');
  if (setLogoFile) setLogoFile.onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 350 * 1024) { toast('Please pick a smaller image (under 350 KB)', 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => { a.settings.logoDataUrl = reader.result; DB.save(); toast('Logo updated', 'success'); render(); };
    reader.readAsDataURL(file);
  };
  const clearLogoBtn = document.getElementById('clearLogoBtn');
  if (clearLogoBtn) clearLogoBtn.onclick = () => { a.settings.logoDataUrl = ''; DB.save(); render(); };

  const exportBackupBtn = document.getElementById('exportBackupBtn');
  if (exportBackupBtn) exportBackupBtn.onclick = exportBackupJson;
  const bindImport = (id, mode) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (mode === 'replace' && !confirm('Replace ALL current account data with this backup?')) { e.target.value = ''; return; }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const res = importBackupJson(reader.result, mode);
          toast(`Backup ${res} successfully!`, 'success');
          render();
        } catch (err) {
          toast('Import failed: ' + err.message, 'error');
        }
      };
      reader.readAsText(file);
    };
  };
  bindImport('importReplaceInput', 'replace');
  bindImport('importMergeInput', 'merge');

  const seedDemoBtn = document.getElementById('seedDemoBtn');
  if (seedDemoBtn) seedDemoBtn.onclick = () => {
    if (!confirm('Load sample coaching centre data into this account? This replaces current lists.')) return;
    seedDemoDataIntoAccount(a);
    DB.save(); toast('Sample data loaded', 'success'); render();
  };
  const resetDataBtn = document.getElementById('resetDataBtn');
  if (resetDataBtn) resetDataBtn.onclick = () => {
    if (!confirm('Clear ALL batches, students, fees, tests, and enquiries in this account?')) return;
    const keepName = a.name, keepPass = a.pass;
    state.accounts[state.currentKey] = ensureAccountShape({ name: keepName, pass: keepPass });
    DB.save(); toast('Account reset to blank'); render();
  };

  const enterTeacherBtn = document.getElementById('enterTeacherModeBtn');
  if (enterTeacherBtn) enterTeacherBtn.onclick = () => {
    const staffId = document.getElementById('previewStaffPick')?.value || null;
    a.rolePreview = { mode: 'teacher', staffId };
    ui.screen = 'dashboard';
    DB.save(); toast('Entered Teacher preview mode'); render();
  };
  const addStaffBtn = document.getElementById('addStaffBtn');
  if (addStaffBtn) addStaffBtn.onclick = () => { ui.editingStaff = null; ui.modal = 'staff'; render(); };
  document.querySelectorAll('[data-editstaff]').forEach((el) => {
    el.onclick = () => { ui.editingStaff = staffById(el.dataset.editstaff); ui.modal = 'staff'; render(); };
  });
  document.querySelectorAll('[data-delstaff]').forEach((el) => {
    el.onclick = () => {
      if (!confirm('Remove this staff member?')) return;
      a.staff = a.staff.filter((x) => x.id !== el.dataset.delstaff);
      DB.save(); toast('Staff removed'); render();
    };
  });

  document.querySelectorAll('[data-presetlang]').forEach((el) => {
    el.onclick = () => {
      const lang = el.dataset.presetlang;
      if (!TEMPLATE_PRESETS[lang]) return;
      a.templates = Object.assign({}, TEMPLATE_PRESETS[lang]);
      DB.save(); toast(`Loaded ${lang.toUpperCase()} message templates`, 'success'); render();
    };
  });
  document.querySelectorAll('[data-copychip]').forEach((el) => {
    el.onclick = () => copyText(el.dataset.copychip, `Copied ${el.dataset.copychip}`);
  });
  const templatesForm = document.getElementById('templatesForm');
  if (templatesForm) templatesForm.onsubmit = (e) => {
    e.preventDefault();
    ['feeReminder', 'receipt', 'attendance', 'absence', 'homework', 'broadcast'].forEach((k) => {
      const field = templatesForm.querySelector(`[name="tpl_${k}"]`);
      if (field) a.templates[k] = field.value;
    });
    DB.save(); toast('WhatsApp templates saved', 'success');
  };

  /* ---------- Modal Chrome & Forms ---------- */
  const modalOverlay = document.getElementById('modalOverlay');
  if (modalOverlay) modalOverlay.onclick = (e) => { if (e.target.id === 'modalOverlay') closeModal(); };
  const closeBtn = document.getElementById('closeModal');
  if (closeBtn) closeBtn.onclick = closeModal;
  const closeBtn2 = document.getElementById('closeModal2');
  if (closeBtn2) closeBtn2.onclick = closeModal;

  document.querySelectorAll('[data-daypill]').forEach((el) => {
    el.onclick = () => el.classList.toggle('selected');
  });
  const batchForm = document.getElementById('batchForm');
  if (batchForm) batchForm.onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('batchNameInput').value.trim();
    if (!name) return;
    const days = [...document.querySelectorAll('[data-daypill].selected')].map((p) => p.dataset.daypill);
    const data = {
      name,
      subject: document.getElementById('batchSubjectInput').value.trim(),
      days,
      startTime: document.getElementById('batchStartInput').value,
      endTime: document.getElementById('batchEndInput').value,
      room: document.getElementById('batchRoomInput').value.trim(),
      teacherId: document.getElementById('batchTeacherInput').value,
      monthlyFee: Number(document.getElementById('batchFeeInput').value) || 0
    };
    if (ui.editingBatch) { Object.assign(ui.editingBatch, data); toast('Batch updated', 'success'); }
    else { a.batches.push(Object.assign({ id: uid(), syllabus: [] }, data)); toast('Batch created', 'success'); }
    DB.save(); closeModal();
  };

  document.querySelectorAll('[data-dur]').forEach((el) => {
    el.onclick = () => {
      document.querySelectorAll('[data-dur]').forEach((p) => p.classList.remove('selected'));
      el.classList.add('selected');
      const payDate = document.getElementById('sPayDate')?.value || todayStr();
      const dl = document.getElementById('sDeadline');
      if (dl) dl.value = addMonths(payDate, el.dataset.dur);
    };
  });
  document.querySelectorAll('[data-paydur]').forEach((el) => {
    el.onclick = () => {
      document.querySelectorAll('[data-paydur]').forEach((p) => p.classList.remove('selected'));
      el.classList.add('selected');
      const payDate = document.getElementById('payDate')?.value || todayStr();
      const dl = document.getElementById('payDeadline');
      if (dl) dl.value = addMonths(payDate, el.dataset.paydur);
    };
  });

  const sBatchSel = document.getElementById('sBatch');
  if (sBatchSel && !ui.editingStudent) {
    sBatchSel.onchange = () => {
      const feeInp = document.getElementById('sFee');
      const bObj = batchById(sBatchSel.value);
      if (feeInp && bObj && bObj.monthlyFee) feeInp.value = bObj.monthlyFee;
    };
  }
  const studentForm = document.getElementById('studentForm');
  if (studentForm) studentForm.onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('sName').value.trim();
    if (!name) return;
    const tagsRaw = document.getElementById('sTags').value;
    const tags = tagsRaw.split(',').map((t) => t.trim()).filter(Boolean);
    const common = {
      name,
      rollNo: document.getElementById('sRoll').value.trim(),
      batchId: document.getElementById('sBatch').value,
      classLevel: document.getElementById('sClass').value.trim(),
      parentName: document.getElementById('sParentName').value.trim(),
      parentWhatsapp: document.getElementById('sWhatsapp').value.trim(),
      tags,
      dob: (document.getElementById('sDob')?.value || '').trim(),
      referredBy: document.getElementById('sReferredBy')?.value || ''
    };
    if (!isTeacherMode()) {
      const durEl = document.querySelector('[data-dur].selected');
      common.feeAmount = Number(document.getElementById('sFee').value) || 0;
      common.discount = Number(document.getElementById('sDiscount').value) || 0;
      common.deadlineDate = document.getElementById('sDeadline').value || '';
      if (durEl) common.durationMonths = Number(durEl.dataset.dur);
    }
    if (ui.editingStudent) {
      Object.assign(ui.editingStudent, common);
      toast('Student updated', 'success');
    } else {
      const newStu = ensureStudent(Object.assign({ id: uid(), joinDate: todayStr(), payments: [] }, common));
      if (!isTeacherMode()) {
        const initPaid = Number(document.getElementById('sInitPaid')?.value) || 0;
        const pDate = document.getElementById('sPayDate')?.value || todayStr();
        const mode = document.getElementById('sPayMode')?.value || 'Cash';
        if (initPaid > 0) {
          const dur = newStu.durationMonths || 1;
          const dl = newStu.deadlineDate || addMonths(pDate, dur);
          newStu.paymentDate = pDate;
          newStu.deadlineDate = dl;
          newStu.payments.push({
            id: uid(), receiptNo: formatReceiptNo(a), amount: initPaid,
            date: pDate, mode, periodMonths: dur, deadlineAfter: dl, note: 'Initial enrollment fee'
          });
        }
      }
      a.students.push(newStu);
      if (ui.convertLeadId) {
        const lead = a.leads.find((l) => l.id === ui.convertLeadId);
        if (lead) lead.status = 'Enrolled';
        toast('Lead converted to student!', 'success');
      } else {
        toast('Student added', 'success');
      }
    }
    DB.save(); closeModal();
  };

  const recordPayForm = document.getElementById('recordPayForm');
  if (recordPayForm) recordPayForm.onsubmit = (e) => {
    e.preventDefault();
    const s = studentById(ui.paymentStudentId);
    if (!s) return;
    const amt = Number(document.getElementById('payAmt').value) || 0;
    const date = document.getElementById('payDate').value || todayStr();
    const mode = document.getElementById('payMode').value || 'UPI';
    const deadlineAfter = document.getElementById('payDeadline').value || '';
    const note = document.getElementById('payNote').value.trim();
    const durEl = document.querySelector('[data-paydur].selected');
    const periodMonths = durEl ? Number(durEl.dataset.paydur) : (Number(s.durationMonths) || 1);
    const resetCycle = document.getElementById('payResetCycle').checked;
    const openRec = document.getElementById('payOpenReceipt').checked;
    if (amt <= 0) { toast('Enter a valid amount', 'error'); return; }

    if (resetCycle) s.payments = [];
    const payment = {
      id: uid(), receiptNo: formatReceiptNo(a), amount: amt, date, mode,
      periodMonths, deadlineAfter, note: note || (resetCycle ? 'Renewal payment' : 'Fee payment')
    };
    s.payments.push(payment);
    s.paymentDate = date;
    s.durationMonths = periodMonths;
    if (deadlineAfter) s.deadlineDate = deadlineAfter;
    DB.save();
    toast(`Recorded ${fmtMoney(amt)} (${payment.receiptNo})`, 'success');
    if (openRec) {
      ui.receiptModal = { studentId: s.id, paymentId: payment.id };
      ui.modal = 'receipt';
      render();
    } else {
      closeModal();
    }
  };

  const dlReceipt = document.getElementById('downloadReceiptPdfBtn');
  if (dlReceipt) dlReceipt.onclick = () => {
    try {
      if (!window.jspdf) throw new Error('PDF library not loaded yet — check connection and retry.');
      const s = studentById(ui.receiptModal.studentId);
      const p = s.payments.find((x) => x.id === ui.receiptModal.paymentId);
      const blob = buildFeeReceiptPdf(s, p);
      downloadBlob(blob, `${(p.receiptNo || 'receipt')}_${s.name.replace(/[^a-z0-9]/gi, '_')}.pdf`);
      toast('Receipt PDF downloaded', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  const shReceipt = document.getElementById('shareReceiptPdfBtn');
  if (shReceipt) shReceipt.onclick = async () => {
    try {
      if (!window.jspdf) throw new Error('PDF library not loaded yet.');
      const s = studentById(ui.receiptModal.studentId);
      const p = s.payments.find((x) => x.id === ui.receiptModal.paymentId);
      const blob = buildFeeReceiptPdf(s, p);
      const file = new File([blob], `${p.receiptNo || 'receipt'}.pdf`, { type: 'application/pdf' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `Receipt ${p.receiptNo}`, text: `Fee receipt for ${s.name}` });
      } else {
        downloadBlob(blob, `${p.receiptNo || 'receipt'}.pdf`);
        toast('Share sheet unavailable — downloaded PDF instead');
      }
    } catch (err) { /* ignore user cancel */ }
  };

  const expenseForm = document.getElementById('expenseForm');
  if (expenseForm) expenseForm.onsubmit = (e) => {
    e.preventDefault();
    const data = {
      category: document.getElementById('expCat').value,
      date: document.getElementById('expDate').value || todayStr(),
      title: document.getElementById('expTitle').value.trim(),
      amount: Number(document.getElementById('expAmount').value) || 0,
      note: document.getElementById('expNote').value.trim()
    };
    if (!data.title || data.amount <= 0) return;
    if (ui.editingExpense) { Object.assign(ui.editingExpense, data); toast('Expense updated', 'success'); }
    else { a.expenses.push(Object.assign({ id: uid() }, data)); toast('Expense added', 'success'); }
    ui.expenseMonth = monthKeyOf(data.date);
    DB.save(); closeModal();
  };

  const holidayForm = document.getElementById('holidayForm');
  if (holidayForm) holidayForm.onsubmit = (e) => {
    e.preventDefault();
    const date = document.getElementById('holDate').value;
    const reason = document.getElementById('holReason').value.trim();
    const batchIds = [...document.querySelectorAll('.hol-batch-cb:checked')].map((c) => c.value);
    if (!date || !reason) return;
    a.holidays[date] = { reason, batchIds };
    DB.save(); toast(`Marked holiday: ${reason}`, 'success'); closeModal();
  };

  const homeworkForm = document.getElementById('homeworkForm');
  if (homeworkForm) homeworkForm.onsubmit = (e) => {
    e.preventDefault();
    const data = {
      title: document.getElementById('hwTitle').value.trim(),
      batchId: document.getElementById('hwBatch').value,
      subject: document.getElementById('hwSubject').value.trim(),
      assignedDate: document.getElementById('hwAssigned').value || todayStr(),
      dueDate: document.getElementById('hwDue').value || todayStr(),
      description: document.getElementById('hwDesc').value.trim()
    };
    if (!data.title || !data.batchId) return;
    if (ui.editingHomework) { Object.assign(ui.editingHomework, data); toast('Homework updated', 'success'); }
    else { a.homework.push(Object.assign({ id: uid(), status: {} }, data)); toast('Assignment created', 'success'); }
    DB.save(); closeModal();
  };

  const leadForm = document.getElementById('leadForm');
  if (leadForm) leadForm.onsubmit = (e) => {
    e.preventDefault();
    const data = {
      name: document.getElementById('lName').value.trim(),
      parentName: document.getElementById('lParent').value.trim(),
      phone: document.getElementById('lPhone').value.trim(),
      classInterest: document.getElementById('lClass').value.trim(),
      targetBatchId: document.getElementById('lBatch').value,
      source: document.getElementById('lSource').value,
      status: document.getElementById('lStatus').value,
      demoDate: document.getElementById('lDemo').value,
      followUpDate: document.getElementById('lFollow').value,
      notes: document.getElementById('lNotes').value.trim()
    };
    if (!data.name) return;
    if (ui.editingLead) { Object.assign(ui.editingLead, data); toast('Enquiry updated', 'success'); }
    else { a.leads.push(Object.assign({ id: uid(), createdAt: todayStr() }, data)); toast('Enquiry added', 'success'); }
    DB.save(); closeModal();
  };

  const staffForm = document.getElementById('staffForm');
  if (staffForm) staffForm.onsubmit = (e) => {
    e.preventDefault();
    const data = {
      name: document.getElementById('stName').value.trim(),
      role: document.getElementById('stRole').value.trim() || 'Faculty',
      subject: document.getElementById('stSubject').value.trim(),
      phone: document.getElementById('stPhone').value.trim(),
      payType: document.getElementById('stPayType')?.value || 'monthly',
      salary: Number(document.getElementById('stSalary').value) || 0,
      perLectureRate: Number(document.getElementById('stLecRate')?.value) || 0,
      batchIds: [...document.querySelectorAll('.st-batch-cb:checked')].map((c) => c.value)
    };
    if (!data.name) return;
    if (ui.editingStaff) { Object.assign(ui.editingStaff, data); toast('Teacher updated', 'success'); }
    else { a.staff.push(Object.assign({ id: uid() }, data)); toast('Teacher added', 'success'); }
    DB.save(); closeModal();
  };

  const copyPortal = document.getElementById('copyPortalLink');
  if (copyPortal) copyPortal.onclick = () => copyText(document.getElementById('portalLinkText').value, 'Parent portal link copied!');

  const bulkNext = document.getElementById('bulkNext');
  if (bulkNext) bulkNext.onclick = () => { ui.bulkQueue.idx++; render(); };
  const bulkCopy = document.getElementById('bulkCopyMsg');
  if (bulkCopy) bulkCopy.onclick = () => {
    const q = ui.bulkQueue;
    if (q && q.list[q.idx]) copyText(q.buildMessage(q.list[q.idx]), 'Message copied!');
  };

  const dlRep = document.getElementById('downloadReportBtn');
  if (dlRep) dlRep.onclick = () => {
    const d = ui.testReport;
    downloadBlob(d.pdfBlob, `${(d.studentName + '_' + d.testName).replace(/[^a-z0-9]/gi, '_')}_report.pdf`);
  };
  const shRep = document.getElementById('shareReportBtn');
  if (shRep) shRep.onclick = async () => {
    const d = ui.testReport;
    const file = new File([d.pdfBlob], `${d.studentName.replace(/[^a-z0-9]/gi, '_')}_report.pdf`, { type: 'application/pdf' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Test Report', text: `${d.studentName} — ${d.testName}` }); }
      catch (e) {}
    } else {
      downloadBlob(d.pdfBlob, `${d.studentName.replace(/[^a-z0-9]/gi, '_')}_report.pdf`);
      toast('Direct share unavailable — downloaded PDF instead');
    }
  };

  // ---------- v4: Option A Printable Register, ID Cards, Progress Card, EMIs ----------
  const printRegBtn = document.getElementById('printRegisterBtn');
  if (printRegBtn) printRegBtn.onclick = () => {
    const batches = visibleBatches();
    const bId = (ui.reportBatch && batches.some((b) => b.id === ui.reportBatch)) ? ui.reportBatch : (batches[0] && batches[0].id);
    if (!bId) { toast('Create a batch first', 'error'); return; }
    openPrintableRegister(bId, ui.heatYear, ui.heatMonth);
  };
  const printRegBatchBtn = document.getElementById('printRegisterBatchBtn');
  if (printRegBatchBtn) printRegBatchBtn.onclick = () => {
    openPrintableRegister(printRegBatchBtn.dataset.regbatch, ui.heatYear, ui.heatMonth);
  };
  const batchIdCardsBtn = document.getElementById('batchIdCardsBtn');
  if (batchIdCardsBtn) batchIdCardsBtn.onclick = () => {
    try {
      if (!window.jspdf) throw new Error('PDF library not loaded yet — check connection and retry.');
      const bId = batchIdCardsBtn.dataset.idbatch;
      const b = batchById(bId);
      const blob = buildIdCardsPdf(bId);
      downloadBlob(blob, `${(b ? b.name : 'students').replace(/[^a-z0-9]/gi, '_')}_ID_Cards.pdf`);
      toast('ID Cards PDF downloaded', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  document.querySelectorAll('[data-progresspdf]').forEach((el) => {
    el.onclick = () => {
      try {
        if (!window.jspdf) throw new Error('PDF library not loaded yet — check connection and retry.');
        const [sid, ym] = el.dataset.progresspdf.split(':');
        const s = studentById(sid);
        if (!s) return;
        const blob = buildMonthlyProgressCardPdf(sid, ym);
        downloadBlob(blob, `${s.name.replace(/[^a-z0-9]/gi, '_')}_Progress_${ym || monthKeyOf(todayStr())}.pdf`);
        toast('Monthly Progress Card PDF downloaded', 'success');
      } catch (err) { toast(err.message, 'error'); }
    };
  });

  // Fee Installment / EMI Plans
  document.querySelectorAll('[data-splitinst]').forEach((el) => {
    el.onclick = () => {
      if (isTeacherMode()) return;
      const [sid, nStr] = el.dataset.splitinst.split(':');
      const count = Math.max(2, Math.min(12, Number(nStr) || 2));
      const s = studentById(sid);
      if (!s) return;
      const f = studentFeeSummary(s);
      if (f.balance <= 0) { toast('No remaining balance to split', 'error'); return; }
      if (s.installments && s.installments.some((i) => !i.paid) && !confirm('Replace existing unpaid installments with a new EMI schedule?')) return;
      const base = Math.floor((f.balance / count) * 100) / 100;
      const list = [];
      let allocated = 0;
      for (let i = 0; i < count; i++) {
        const amt = i === count - 1 ? Math.round((f.balance - allocated) * 100) / 100 : base;
        allocated += amt;
        list.push({
          id: uid(),
          label: `EMI ${i + 1} of ${count}`,
          amount: amt,
          dueDate: i === 0 ? todayStr() : addMonths(todayStr(), i),
          paid: false,
          paidDate: ''
        });
      }
      s.installments = list;
      DB.save();
      toast(`Split ${fmtMoney(f.balance)} into ${count} EMIs`, 'success');
      render();
    };
  });
  document.querySelectorAll('[data-payinst]').forEach((el) => {
    el.onclick = () => {
      if (isTeacherMode()) return;
      const [sid, iid] = el.dataset.payinst.split(':');
      const s = studentById(sid);
      if (!s || !Array.isArray(s.installments)) return;
      const inst = s.installments.find((x) => x.id === iid);
      if (!inst || inst.paid) return;
      const today = todayStr();
      const dl = s.deadlineDate && s.deadlineDate >= today ? s.deadlineDate : addMonths(today, 1);
      const payment = {
        id: uid(),
        receiptNo: formatReceiptNo(a),
        amount: Number(inst.amount) || 0,
        date: today,
        mode: 'UPI',
        periodMonths: 1,
        deadlineAfter: dl,
        note: `Paid ${inst.label}`
      };
      s.payments.push(payment);
      s.paymentDate = today;
      s.deadlineDate = dl;
      inst.paid = true;
      inst.paidDate = today;
      inst.paymentId = payment.id;
      DB.save();
      toast(`Marked ${inst.label} paid (${payment.receiptNo})`, 'success');
      render();
    };
  });
  document.querySelectorAll('[data-delinst]').forEach((el) => {
    el.onclick = () => {
      if (isTeacherMode()) return;
      const [sid, iid] = el.dataset.delinst.split(':');
      const s = studentById(sid);
      if (!s || !Array.isArray(s.installments)) return;
      s.installments = s.installments.filter((x) => x.id !== iid);
      DB.save();
      toast('Installment removed');
      render();
    };
  });

  // Test Report AI Feedback & 2-Week Study Plan
  const repAiLang = document.getElementById('repAiLang');
  if (repAiLang) repAiLang.onchange = (e) => {
    if (ui.testReport) ui.testReport.aiLang = e.target.value;
  };
  const genAiFeedbackBtn = document.getElementById('genAiFeedbackBtn');
  if (genAiFeedbackBtn) genAiFeedbackBtn.onclick = async () => {
    const d = ui.testReport;
    if (!d || d.status !== 'ready') return;
    const t = testById(d.testId);
    const s = studentById(d.studentId);
    if (!t || !s) return;
    const lang = document.getElementById('repAiLang')?.value || d.aiLang || 'English';
    d.aiLang = lang;
    d.aiBusy = true;
    render();
    try {
      let feedback = '';
      if (isAiConfigured()) {
        const prompt = `Write concise parent-friendly test feedback and a practical 2-week daily study plan in ${lang} (plain text, no markdown asterisks) for:
Student: ${s.name}
Test: ${t.name} (${d.total}/${d.maxTotal}, ${d.pct}%)
Weak topics: ${d.weak.map((w) => `${w.name} (${w.pct}%)`).join(', ') || 'None'}
Strong topics: ${d.strong.map((x) => `${x.name} (${x.pct}%)`).join(', ') || 'None'}
Keep under 180 words so it fits cleanly inside a PDF report.`;
        feedback = await callGemini({
          prompt,
          systemInstruction: 'You are an encouraging Indian coaching centre academic mentor. Avoid emojis and markdown symbols.'
        });
      } else {
        feedback = buildOfflineStudyPlan(t, s, d.weak, d.strong, lang);
      }
      d.aiFeedback = feedback;
      d.pdfBlob = buildTestReportPdf(t, s, d.topicResults, d.weak, d.strong, feedback);
      toast(isAiConfigured() ? 'AI study plan added to PDF' : 'Offline study plan added to PDF', 'success');
    } catch (err) {
      toast('AI plan failed: ' + err.message, 'error');
    } finally {
      d.aiBusy = false;
      render();
    }
  };

  // ---------- v4: AI Studio Tabs & Handlers ----------
  document.querySelectorAll('[data-aitab]').forEach((el) => {
    el.onclick = () => { ui.aiTab = el.dataset.aitab; render(); };
  });

  // Ask CoachingPro
  const aiChatClear = document.getElementById('aiChatClear');
  if (aiChatClear) aiChatClear.onclick = () => { ui.aiChat = []; render(); };
  const submitAiQuestion = async (q) => {
    const question = String(q || '').trim();
    if (!question || ui.aiBusy) return;
    if (!Array.isArray(ui.aiChat)) ui.aiChat = [];
    ui.aiChat.push({ role: 'user', text: question });
    ui.aiBusy = true;
    render();
    try {
      if (isAiConfigured()) {
        const ctx = buildCentreContextSummary();
        const ans = await callGemini({
          prompt: `Centre Data:\n${ctx}\n\nUser Question: ${question}`,
          systemInstruction: 'You are CoachingPro AI Assistant for a coaching institute owner/teacher. Answer strictly using the provided data. Be concise, practical, and accurate with currency and percentages.'
        });
        ui.aiChat.push({ role: 'assistant', source: `Gemini · ${loadAiConfig().model}`, text: ans || 'No answer returned.' });
      } else {
        ui.aiChat.push({ role: 'assistant', source: 'Zero-Key Analytics', text: answerDataLocally(question) });
      }
    } catch (err) {
      ui.aiChat.push({ role: 'assistant', source: 'Fallback Analytics', text: `Gemini error: ${err.message}\n\nHere is the local answer:\n${answerDataLocally(question)}` });
    } finally {
      ui.aiBusy = false;
      render();
      const log = document.getElementById('aiChatLog');
      if (log) log.scrollTop = log.scrollHeight;
    }
  };
  document.querySelectorAll('[data-aiquick]').forEach((el) => {
    el.onclick = () => submitAiQuestion(el.dataset.aiquick);
  });
  const aiAskForm = document.getElementById('aiAskForm');
  if (aiAskForm) aiAskForm.onsubmit = (e) => {
    e.preventDefault();
    const inp = document.getElementById('aiAskInput');
    if (inp) submitAiQuestion(inp.value);
  };

  // Risk Radar filter
  document.querySelectorAll('[data-riskfilter]').forEach((el) => {
    el.onclick = () => { ui.aiRiskFilter = el.dataset.riskfilter; render(); };
  });

  // Worksheet Generator
  const ensureWsState = () => {
    const batches = visibleBatches();
    if (!ui.aiWorksheet) ui.aiWorksheet = { batchId: (batches[0] && batches[0].id) || '', topic: '', difficulty: 'Board Exam', count: 10, lang: 'English', result: '', answers: '' };
    return ui.aiWorksheet;
  };
  document.querySelectorAll('[data-wschip]').forEach((el) => {
    el.onclick = () => { const ws = ensureWsState(); ws.topic = el.dataset.wschip; render(); };
  });
  const wsBatch = document.getElementById('wsBatch');
  if (wsBatch) wsBatch.onchange = (e) => { ensureWsState().batchId = e.target.value; render(); };
  const wsDiff = document.getElementById('wsDiff');
  if (wsDiff) wsDiff.onchange = (e) => { ensureWsState().difficulty = e.target.value; };
  const wsLang = document.getElementById('wsLang');
  if (wsLang) wsLang.onchange = (e) => { ensureWsState().lang = e.target.value; };
  const wsCount = document.getElementById('wsCount');
  if (wsCount) wsCount.oninput = (e) => { ensureWsState().count = Number(e.target.value) || 10; };
  const wsTopic = document.getElementById('wsTopic');
  if (wsTopic) wsTopic.oninput = (e) => { ensureWsState().topic = e.target.value; };
  const aiWorksheetForm = document.getElementById('aiWorksheetForm');
  if (aiWorksheetForm) aiWorksheetForm.onsubmit = async (e) => {
    e.preventDefault();
    const ws = ensureWsState();
    ws.batchId = document.getElementById('wsBatch')?.value || ws.batchId;
    ws.difficulty = document.getElementById('wsDiff')?.value || ws.difficulty;
    ws.topic = document.getElementById('wsTopic')?.value.trim() || ws.topic;
    ws.count = Math.max(3, Math.min(25, Number(document.getElementById('wsCount')?.value) || 10));
    ws.lang = document.getElementById('wsLang')?.value || ws.lang;
    if (!ws.topic) { toast('Enter a topic or chapter name', 'error'); return; }
    if (!isAiConfigured()) { toast('Add a Gemini API key in AI Setup to generate worksheets', 'error'); return; }
    ui.aiBusy = true; render();
    try {
      const b = batchById(ws.batchId);
      const out = await callGemini({
        prompt: `Generate a ${ws.count}-question practice worksheet in ${ws.lang} for batch "${b ? b.name : 'General'}" (${b ? b.subject : ''}) on topic "${ws.topic}" at difficulty "${ws.difficulty}".
Include a mix of MCQ, short answer, and application questions.
Put the exact delimiter ---ANSWER_KEY--- on its own line between the student worksheet and the teacher's step-by-step answer key. Do not use emojis.`,
        systemInstruction: 'You are an expert Indian coaching faculty member creating clean, printable exam worksheets.'
      });
      const parts = String(out || '').split('---ANSWER_KEY---');
      ws.result = (parts[0] || out || '').trim();
      ws.answers = (parts[1] || 'Answer key not separated — see worksheet output.').trim();
      toast('Worksheet & answer key generated!', 'success');
    } catch (err) {
      toast('Worksheet error: ' + err.message, 'error');
    } finally {
      ui.aiBusy = false; render();
    }
  };
  const wsDownloadPdf = document.getElementById('wsDownloadPdf');
  if (wsDownloadPdf) wsDownloadPdf.onclick = () => {
    try {
      const ws = ensureWsState();
      const b = batchById(ws.batchId);
      const blob = buildWorksheetPdf(`${ws.topic} — Practice Worksheet`, `${b ? b.name : ''} · ${ws.difficulty} · ${ws.count} Qs`, ws.result);
      downloadBlob(blob, `${ws.topic.replace(/[^a-z0-9]/gi, '_')}_Worksheet.pdf`);
      toast('Worksheet PDF downloaded', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  const wsDownloadKeyPdf = document.getElementById('wsDownloadKeyPdf');
  if (wsDownloadKeyPdf) wsDownloadKeyPdf.onclick = () => {
    try {
      const ws = ensureWsState();
      const b = batchById(ws.batchId);
      const blob = buildWorksheetPdf(`${ws.topic} — Answer Key`, `${b ? b.name : ''} · Teacher Copy`, ws.answers || ws.result);
      downloadBlob(blob, `${ws.topic.replace(/[^a-z0-9]/gi, '_')}_AnswerKey.pdf`);
      toast('Answer Key PDF downloaded', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  const wsSaveHw = document.getElementById('wsSaveHw');
  if (wsSaveHw) wsSaveHw.onclick = () => {
    const ws = ensureWsState();
    const b = batchById(ws.batchId);
    if (!ws.batchId || !ws.result) { toast('Select a batch first', 'error'); return; }
    a.homework.push({
      id: uid(),
      title: `${ws.topic} (${ws.count} Qs Worksheet)`,
      batchId: ws.batchId,
      subject: b ? b.subject : '',
      assignedDate: todayStr(),
      dueDate: addDaysLocal(todayStr(), 2),
      description: ws.result.slice(0, 1800),
      status: {}
    });
    DB.save();
    toast('Saved worksheet to Homework!', 'success');
  };

  // Photo OCR Scanner
  const ensureOcrState = () => {
    const allTests = tests().filter((t) => visibleBatches().some((b) => b.id === t.batchId));
    if (!ui.aiOcr) ui.aiOcr = { mode: 'attendance', preview: '', base64: '', mime: 'image/jpeg', rows: [], testId: (allTests[0] && allTests[0].id) || '', rawText: '' };
    return ui.aiOcr;
  };
  const ocrMode = document.getElementById('ocrMode');
  if (ocrMode) ocrMode.onchange = (e) => { const o = ensureOcrState(); o.mode = e.target.value; o.rows = []; render(); };
  const ocrTestId = document.getElementById('ocrTestId');
  if (ocrTestId) ocrTestId.onchange = (e) => { ensureOcrState().testId = e.target.value; };
  const ocrFileInput = document.getElementById('ocrFileInput');
  if (ocrFileInput) ocrFileInput.onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const data = await readImageAsBase64(file);
      const o = ensureOcrState();
      o.base64 = data.base64; o.mime = data.mime; o.preview = data.preview; o.rows = []; o.rawText = '';
      render();
    } catch (err) { toast('Could not load image: ' + err.message, 'error'); }
  };
  const ocrRunBtn = document.getElementById('ocrRunBtn');
  if (ocrRunBtn) ocrRunBtn.onclick = async () => {
    const o = ensureOcrState();
    if (!o.base64) { toast('Upload a photo first', 'error'); return; }
    if (!isAiConfigured()) { toast('Connect a Gemini API key in AI Setup for Vision OCR', 'error'); return; }
    ui.aiBusy = true; render();
    try {
      const t = o.mode === 'marks' ? testById(o.testId) : null;
      const candidateStuds = t ? studentsInBatch(t.batchId) : visibleStudents();
      const prompt = o.mode === 'attendance'
        ? 'Read this attendance register photo. Return ONLY a JSON array of objects like [{"name":"Student Name","status":"present"}] where status is "present", "absent", or "late". No extra text.'
        : 'Read this test marks sheet photo. Return ONLY a JSON array of objects like [{"name":"Student Name","score":18}] where score is the numeric total marks shown. No extra text.';
      const raw = await callGemini({
        prompt,
        systemInstruction: 'You are an accurate OCR engine for handwritten Indian coaching sheets. Always return valid JSON array only.',
        imageBase64: o.base64,
        imageMime: o.mime
      });
      o.rawText = raw;
      const parsed = safeJsonFromAi(raw);
      const rows = Array.isArray(parsed) ? parsed : [];
      o.rows = rows.map((r) => {
        const nm = String(r.name || '').trim().toLowerCase();
        const match = candidateStuds.find((s) => s.name.toLowerCase() === nm)
          || candidateStuds.find((s) => nm && (s.name.toLowerCase().includes(nm) || nm.includes(s.name.toLowerCase().split(' ')[0])));
        return Object.assign({}, r, {
          studentId: match ? match.id : '',
          matchedName: match ? match.name : '',
          status: ['present', 'absent', 'late'].includes(String(r.status || '').toLowerCase()) ? String(r.status).toLowerCase() : 'present',
          score: r.score != null ? Number(r.score) : null
        });
      });
      toast(`Extracted ${o.rows.length} row(s)`, 'success');
    } catch (err) {
      toast('OCR scan failed: ' + err.message, 'error');
    } finally {
      ui.aiBusy = false; render();
    }
  };
  const ocrApplyBtn = document.getElementById('ocrApplyBtn');
  if (ocrApplyBtn) ocrApplyBtn.onclick = () => {
    const o = ensureOcrState();
    let count = 0;
    if (o.mode === 'attendance') {
      const ds = todayStr();
      if (!a.attendance[ds]) a.attendance[ds] = {};
      o.rows.forEach((r) => {
        if (!r.studentId) return;
        a.attendance[ds][r.studentId] = r.status;
        count++;
      });
      if (count) { DB.save(); toast(`Marked attendance for ${count} student(s)`, 'success'); }
      else toast('No matched students to apply', 'error');
    } else {
      const t = testById(o.testId);
      if (!t) { toast('Select a target test', 'error'); return; }
      if (!a.testScores[t.id]) a.testScores[t.id] = {};
      const maxTotal = t.topics.reduce((sum, tp) => sum + (Number(tp.max) || 0), 0) || 1;
      o.rows.forEach((r) => {
        if (!r.studentId || r.score == null || Number.isNaN(r.score)) return;
        const topicScores = {};
        let remaining = Math.max(0, r.score);
        t.topics.forEach((tp, idx) => {
          if (t.topics.length === 1) topicScores[tp.name] = Math.min(tp.max, r.score);
          else if (idx === t.topics.length - 1) topicScores[tp.name] = Math.max(0, Math.min(tp.max, Math.round(remaining)));
          else {
            const share = Math.min(tp.max, Math.round((r.score * tp.max) / maxTotal));
            topicScores[tp.name] = share; remaining -= share;
          }
        });
        const total = Object.values(topicScores).reduce((sum, v) => sum + v, 0);
        a.testScores[t.id][r.studentId] = { topicScores, total };
        count++;
      });
      if (count) { DB.save(); toast(`Saved marks for ${count} student(s)`, 'success'); }
      else toast('No matched scores to apply', 'error');
    }
    render();
  };

  // Smart WhatsApp Copywriter
  const ensureCopyState = () => {
    if (!ui.aiCopy) ui.aiCopy = { studentId: '', recipientName: '', phone: '', type: 'Fee Reminder', tone: 'Polite', lang: 'English', detail: '', output: '' };
    return ui.aiCopy;
  };
  const cpStudentPick = document.getElementById('cpStudentPick');
  if (cpStudentPick) cpStudentPick.onchange = (e) => {
    const cp = ensureCopyState();
    cp.studentId = e.target.value;
    const s = studentById(cp.studentId);
    if (s) {
      cp.recipientName = s.parentName || s.name;
      cp.phone = s.parentWhatsapp || '';
      const f = studentFeeSummary(s);
      if (cp.type === 'Fee Reminder' && f.balance > 0) {
        cp.detail = `${s.name} — balance ${fmtMoney(f.balance)}${s.deadlineDate ? ', due ' + fmtDate(s.deadlineDate) : ''}`;
      }
    }
    render();
  };
  ['cpName:recipientName', 'cpDetail:detail'].forEach((pair) => {
    const [id, key] = pair.split(':');
    const el = document.getElementById(id);
    if (el) el.oninput = (e) => { ensureCopyState()[key] = e.target.value; };
  });
  ['cpType:type', 'cpTone:tone', 'cpLang:lang'].forEach((pair) => {
    const [id, key] = pair.split(':');
    const el = document.getElementById(id);
    if (el) el.onchange = (e) => { ensureCopyState()[key] = e.target.value; };
  });
  const aiCopyForm = document.getElementById('aiCopyForm');
  if (aiCopyForm) aiCopyForm.onsubmit = async (e) => {
    e.preventDefault();
    const cp = ensureCopyState();
    cp.recipientName = document.getElementById('cpName')?.value.trim() || cp.recipientName;
    cp.type = document.getElementById('cpType')?.value || cp.type;
    cp.tone = document.getElementById('cpTone')?.value || cp.tone;
    cp.lang = document.getElementById('cpLang')?.value || cp.lang;
    cp.detail = document.getElementById('cpDetail')?.value.trim() || cp.detail;
    ui.aiBusy = true; render();
    try {
      if (isAiConfigured()) {
        cp.output = await callGemini({
          prompt: `Draft a crisp WhatsApp message from coaching centre "${a.name}" to "${cp.recipientName || 'Parent'}".
Purpose: ${cp.type}
Tone: ${cp.tone}
Language: ${cp.lang}
Context/Details: ${cp.detail || 'General update'}
Return ONLY the message text ready to send.`,
          systemInstruction: 'You write respectful, clear WhatsApp messages for Indian coaching institutes.'
        });
      } else {
        cp.output = draftSmartMessageLocally(cp);
      }
      toast(isAiConfigured() ? 'Message drafted with Gemini' : 'Drafted with smart offline template', 'success');
    } catch (err) {
      cp.output = draftSmartMessageLocally(cp);
      toast('Gemini error — used offline template', 'error');
    } finally {
      ui.aiBusy = false; render();
    }
  };
  const cpCopyBtn = document.getElementById('cpCopyBtn');
  if (cpCopyBtn) cpCopyBtn.onclick = () => {
    const txt = document.getElementById('cpOutput')?.value || ensureCopyState().output;
    if (txt) copyText(txt, 'WhatsApp message copied!');
  };

  // Voice-to-Action Command Bar
  const ensureVoiceState = () => {
    if (!ui.aiVoice) ui.aiVoice = { transcript: '', listening: false, parsed: [] };
    return ui.aiVoice;
  };
  const voiceTextInput = document.getElementById('voiceTextInput');
  if (voiceTextInput) voiceTextInput.oninput = (e) => { ensureVoiceState().transcript = e.target.value; };
  const voiceMicBtn = document.getElementById('voiceMicBtn');
  if (voiceMicBtn) voiceMicBtn.onclick = () => {
    const v = ensureVoiceState();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('Speech recognition unavailable in this browser', 'error'); return; }
    if (v.listening && window.__cpRec) {
      window.__cpRec.stop();
      v.listening = false;
      render();
      return;
    }
    const rec = new SR();
    window.__cpRec = rec;
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    v.listening = true;
    render();
    rec.onresult = (ev) => {
      const txt = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
      v.transcript = txt;
      v.listening = false;
      render();
    };
    rec.onerror = () => { v.listening = false; toast('Mic error — type the command instead', 'error'); render(); };
    rec.onend = () => { v.listening = false; render(); };
    try { rec.start(); } catch (err) { v.listening = false; render(); }
  };
  const voiceParseBtn = document.getElementById('voiceParseBtn');
  if (voiceParseBtn) voiceParseBtn.onclick = async () => {
    const v = ensureVoiceState();
    const txt = (document.getElementById('voiceTextInput')?.value || v.transcript || '').trim();
    if (!txt) { toast('Speak or type a command first', 'error'); return; }
    v.transcript = txt;
    ui.aiBusy = true; render();
    try {
      let actions = [];
      if (isAiConfigured()) {
        const roster = visibleStudents().map((s) => `${s.id}:${s.name}`).join(', ');
        const raw = await callGemini({
          prompt: `Roster (id:name): ${roster}
Command: "${txt}"
Extract attendance and payment actions. Return ONLY a JSON array:
- For attendance: {"type":"attendance","studentId":"ID","studentName":"Name","status":"present|absent|late"}
- For payment: {"type":"payment","studentId":"ID","studentName":"Name","amount":2500,"mode":"UPI|Cash|Bank Transfer|Card"}`,
          systemInstruction: 'Return only valid JSON array matching exact studentId values from the roster.'
        });
        const parsed = safeJsonFromAi(raw);
        if (Array.isArray(parsed)) {
          actions = parsed.filter((x) => x && studentById(x.studentId)).map((x) => {
            const s = studentById(x.studentId);
            return Object.assign({}, x, { studentName: s.name });
          });
        }
      } else {
        actions = parseVoiceCommandLocally(txt);
      }
      v.parsed = actions;
      if (!actions.length) toast('No matching student actions found — check names and phrase', 'error');
      else toast(`Parsed ${actions.length} action(s) — review and confirm`, 'success');
    } catch (err) {
      v.parsed = parseVoiceCommandLocally(txt);
      toast('Used offline parser (' + err.message + ')', 'error');
    } finally {
      ui.aiBusy = false; render();
    }
  };
  const voiceApplyBtn = document.getElementById('voiceApplyBtn');
  if (voiceApplyBtn) voiceApplyBtn.onclick = () => {
    const v = ensureVoiceState();
    const applied = applyParsedVoiceActions(v.parsed || []);
    if (applied.length) {
      v.parsed = []; v.transcript = '';
      toast(`Applied: ${applied.join(' · ')}`, 'success');
    } else {
      toast('Nothing applied', 'error');
    }
    render();
  };

  // AI Setup tab
  const aiModeSel = document.getElementById('aiModeSel');
  if (aiModeSel) aiModeSel.onchange = (e) => {
    const cfg = loadAiConfig();
    cfg.mode = e.target.value;
    saveAiConfig(cfg);
    render();
  };
  const aiSetupForm = document.getElementById('aiSetupForm');
  if (aiSetupForm) aiSetupForm.onsubmit = (e) => {
    e.preventDefault();
    const cfg = loadAiConfig();
    cfg.mode = document.getElementById('aiModeSel')?.value || cfg.mode;
    if (cfg.mode === 'byok') {
      const k = document.getElementById('aiKeyInput')?.value.trim();
      if (k !== undefined) cfg.apiKey = k;
      cfg.model = document.getElementById('aiModelSel')?.value || 'gemini-helium';
    } else {
      cfg.proxyUrl = (document.getElementById('aiProxyUrl')?.value || '').trim();
      cfg.authToken = (document.getElementById('aiProxyToken')?.value || '').trim();
    }
    saveAiConfig(cfg);
    toast('AI settings saved locally in browser', 'success');
    render();
  };
  const aiTestBtn = document.getElementById('aiTestBtn');
  if (aiTestBtn) aiTestBtn.onclick = async () => {
    try {
      const reply = await callGemini({ prompt: 'Reply with exactly: OK' });
      toast(`Connected! Response: ${String(reply).slice(0, 40)}`, 'success');
    } catch (err) {
      toast('Connection failed: ' + err.message, 'error');
    }
  };
  const aiClearKeyBtn = document.getElementById('aiClearKeyBtn');
  if (aiClearKeyBtn) aiClearKeyBtn.onclick = () => {
    clearAiKey();
    toast('Gemini API key cleared from this browser');
    render();
  };

  // ---------- v5: GSTR-1 Export ----------
  const exportGstr1Btn = document.getElementById('exportGstr1Btn');
  if (exportGstr1Btn) exportGstr1Btn.onclick = () => exportGstr1Csv(ui.expenseMonth);

  // ---------- v5: Student Profile Calls & PTM Log ----------
  const callLogForm = document.getElementById('callLogForm');
  if (callLogForm) callLogForm.onsubmit = (e) => {
    e.preventDefault();
    const sid = callLogForm.querySelector('[data-clstudent]')?.dataset.clstudent || ui.activeStudent;
    const summary = document.getElementById('clSummary')?.value.trim();
    if (!sid || !summary) return;
    a.callLogs.push({
      id: uid(),
      studentId: sid,
      date: todayStr(),
      kind: document.getElementById('clKind')?.value || 'Call',
      summary,
      followUpDate: document.getElementById('clFollow')?.value || '',
      resolved: false
    });
    DB.save(); toast('Call / PTM note saved', 'success'); render();
  };
  document.querySelectorAll('[data-togglecall]').forEach((el) => {
    el.onclick = () => {
      const rec = a.callLogs.find((x) => x.id === el.dataset.togglecall);
      if (rec) { rec.resolved = !rec.resolved; DB.save(); render(); }
    };
  });
  document.querySelectorAll('[data-delcall]').forEach((el) => {
    el.onclick = () => {
      a.callLogs = a.callLogs.filter((x) => x.id !== el.dataset.delcall);
      DB.save(); toast('Note removed'); render();
    };
  });

  // ---------- v5: Ctrl+K Global Command Palette ----------
  ['openCmdBtn', 'openCmdBtnMob'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.onclick = () => {
      ui.cmdOpen = true; ui.cmdQuery = ''; render();
      setTimeout(() => document.getElementById('cmdSearchInput')?.focus(), 20);
    };
  });
  const cmdOverlay = document.getElementById('cmdOverlay');
  if (cmdOverlay) cmdOverlay.onclick = (e) => { if (e.target.id === 'cmdOverlay') { ui.cmdOpen = false; render(); } };
  const cmdSearchInput = document.getElementById('cmdSearchInput');
  if (cmdSearchInput) cmdSearchInput.oninput = (e) => {
    const pos = e.target.selectionStart;
    ui.cmdQuery = e.target.value;
    render();
    const nx = document.getElementById('cmdSearchInput');
    if (nx) { nx.focus(); try { nx.setSelectionRange(pos, pos); } catch (err) {} }
  };
  document.querySelectorAll('[data-cmdnav]').forEach((el) => {
    el.onclick = () => {
      ui.screen = el.dataset.cmdnav;
      if (el.dataset.cmdsub) {
        if (ui.screen === 'ops') ui.opsTab = el.dataset.cmdsub;
        if (ui.screen === 'attendance') ui.attTab = el.dataset.cmdsub;
      }
      ui.activeBatch = null; ui.activeTest = null; ui.cmdOpen = false; ui.sidebarOpen = false;
      render();
    };
  });
  document.querySelectorAll('[data-cmdstudent]').forEach((el) => {
    el.onclick = () => { ui.activeStudent = el.dataset.cmdstudent; ui.profileTab = 'overview'; ui.modal = 'studentProfile'; ui.cmdOpen = false; render(); };
  });
  document.querySelectorAll('[data-cmdbatch]').forEach((el) => {
    el.onclick = () => { ui.screen = 'batches'; ui.activeBatch = el.dataset.cmdbatch; ui.batchTab = 'students'; ui.cmdOpen = false; render(); };
  });

  // ---------- v5: Centre Ops Tabs ----------
  document.querySelectorAll('[data-opstab]').forEach((el) => {
    el.onclick = () => { ui.opsTab = el.dataset.opstab; render(); };
  });
  const opsMonthPick = document.getElementById('opsMonthPick');
  if (opsMonthPick) opsMonthPick.onchange = (e) => { ui.opsMonth = e.target.value || monthKeyOf(todayStr()); render(); };

  // Payroll & Lecture Log
  const lectureForm = document.getElementById('lectureForm');
  if (lectureForm) lectureForm.onsubmit = (e) => {
    e.preventDefault();
    const staffId = document.getElementById('lecStaff')?.value;
    const st = staffById(staffId);
    if (!st) return;
    const rawRate = document.getElementById('lecRate')?.value;
    const rate = rawRate !== '' ? (Number(rawRate) || 0) : (Number(st.perLectureRate) || 0);
    const date = document.getElementById('lecDate')?.value || todayStr();
    a.lectures.push({
      id: uid(),
      staffId,
      batchId: document.getElementById('lecBatch')?.value || '',
      date,
      count: Math.max(1, Number(document.getElementById('lecCount')?.value) || 1),
      rate,
      topic: (document.getElementById('lecTopic')?.value || '').trim()
    });
    ui.opsMonth = monthKeyOf(date);
    DB.save(); toast('Lecture logged', 'success'); render();
  };
  document.querySelectorAll('[data-dellecture]').forEach((el) => {
    el.onclick = () => {
      a.lectures = a.lectures.filter((l) => l.id !== el.dataset.dellecture);
      DB.save(); toast('Lecture entry removed'); render();
    };
  });
  document.querySelectorAll('[data-paystaff]').forEach((el) => {
    el.onclick = () => {
      if (isTeacherMode()) return;
      const sid = el.dataset.paystaff;
      const st = staffById(sid);
      const ym = ui.opsMonth || monthKeyOf(todayStr());
      const fs = facultyMonthStats(sid, ym);
      if (!st) return;
      if (fs.gross <= 0) { toast('Set a monthly salary or log lectures first', 'error'); return; }
      const expId = uid();
      const rec = {
        id: uid(),
        staffId: sid,
        month: ym,
        basePay: fs.basePay,
        lectureCount: fs.lectureCount,
        lecturePay: fs.lecturePay,
        bonus: 0,
        deduction: 0,
        netPay: fs.gross,
        paidDate: todayStr(),
        mode: 'Bank Transfer',
        expenseId: expId,
        note: `Payroll for ${monthLabel(ym)}`
      };
      a.payroll.push(rec);
      a.expenses.push({
        id: expId,
        category: 'Salaries',
        title: `Salary — ${st.name} (${monthLabel(ym)})`,
        amount: rec.netPay,
        date: todayStr(),
        note: `${fs.lectureCount} lecture(s) + base`
      });
      DB.save();
      toast(`Paid ${fmtMoney(rec.netPay)} to ${st.name} & logged in Expenses`, 'success');
      render();
    };
  });
  document.querySelectorAll('[data-salslip]').forEach((el) => {
    el.onclick = () => {
      try {
        if (!window.jspdf) throw new Error('PDF library not loaded yet.');
        const rec = a.payroll.find((x) => x.id === el.dataset.salslip);
        if (!rec) return;
        const st = staffById(rec.staffId);
        const blob = buildSalarySlipPdf(rec, st);
        downloadBlob(blob, `SalarySlip_${(st ? st.name : 'staff').replace(/[^a-z0-9]/gi, '_')}_${rec.month}.pdf`);
        toast('Salary Slip PDF downloaded', 'success');
      } catch (err) { toast(err.message, 'error'); }
    };
  });

  // Study Kits Inventory
  const kitItemForm = document.getElementById('kitItemForm');
  if (kitItemForm) kitItemForm.onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('kitName')?.value.trim();
    if (!name) return;
    const item = {
      id: uid(),
      name,
      category: document.getElementById('kitCat')?.value || 'Books',
      totalStock: Math.max(1, Number(document.getElementById('kitStock')?.value) || 1),
      unitCost: Number(document.getElementById('kitCost')?.value) || 0
    };
    a.kitItems.push(item);
    ui.kitSelItem = item.id;
    DB.save(); toast('Inventory item added', 'success'); render();
  };
  document.querySelectorAll('[data-selkit]').forEach((el) => {
    el.onclick = () => { ui.kitSelItem = el.dataset.selkit; render(); };
  });
  document.querySelectorAll('[data-delkit]').forEach((el) => {
    el.onclick = () => {
      if (!confirm('Delete this kit item and its issue history?')) return;
      const kid = el.dataset.delkit;
      a.kitItems = a.kitItems.filter((x) => x.id !== kid);
      a.kitIssues = a.kitIssues.filter((x) => x.itemId !== kid);
      DB.save(); toast('Kit item removed'); render();
    };
  });
  document.querySelectorAll('[data-issuekit]').forEach((el) => {
    el.onclick = () => {
      const [itemId, studentId] = el.dataset.issuekit.split(':');
      if (kitStockRemaining(itemId) <= 0) { toast('Out of stock', 'error'); return; }
      a.kitIssues.push({ id: uid(), itemId, studentId, date: todayStr(), qty: 1, status: 'issued' });
      DB.save(); toast('Marked issued', 'success'); render();
    };
  });
  document.querySelectorAll('[data-unissuekit]').forEach((el) => {
    el.onclick = () => {
      a.kitIssues = a.kitIssues.filter((x) => x.id !== el.dataset.unissuekit);
      DB.save(); toast('Returned to stock'); render();
    };
  });

  // Planned Leaves & Extra Classes
  const leaveForm = document.getElementById('leaveForm');
  if (leaveForm) leaveForm.onsubmit = (e) => {
    e.preventDefault();
    const studentId = document.getElementById('lvStudent')?.value;
    const fromDate = document.getElementById('lvFrom')?.value || todayStr();
    const toDate = document.getElementById('lvTo')?.value || fromDate;
    const reason = (document.getElementById('lvReason')?.value || '').trim();
    if (!studentId || !reason) return;
    a.leaves.push({ id: uid(), studentId, fromDate, toDate: toDate < fromDate ? fromDate : toDate, reason, approved: true });
    DB.save(); toast('Leave approved & saved', 'success'); render();
  };
  document.querySelectorAll('[data-delleave]').forEach((el) => {
    el.onclick = () => { a.leaves = a.leaves.filter((x) => x.id !== el.dataset.delleave); DB.save(); toast('Leave removed'); render(); };
  });
  const extraClassForm = document.getElementById('extraClassForm');
  if (extraClassForm) extraClassForm.onsubmit = (e) => {
    e.preventDefault();
    a.extraClasses.push({
      id: uid(),
      batchId: document.getElementById('exBatch')?.value || '',
      staffId: document.getElementById('exStaff')?.value || '',
      date: document.getElementById('exDate')?.value || todayStr(),
      type: document.getElementById('exType')?.value || 'Extra Revision',
      startTime: document.getElementById('exTime')?.value || '',
      topic: (document.getElementById('exTopic')?.value || '').trim()
    });
    DB.save(); toast('Class schedule updated', 'success'); render();
  };
  document.querySelectorAll('[data-delextra]').forEach((el) => {
    el.onclick = () => { a.extraClasses = a.extraClasses.filter((x) => x.id !== el.dataset.delextra); DB.save(); render(); };
  });

  // Notes & Lecture Links Library
  const notesBatchFilter = document.getElementById('notesBatchFilter');
  if (notesBatchFilter) notesBatchFilter.onchange = (e) => { ui.notesBatch = e.target.value; render(); };
  const noteForm = document.getElementById('noteForm');
  if (noteForm) noteForm.onsubmit = (e) => {
    e.preventDefault();
    const url = (document.getElementById('ntUrl')?.value || '').trim();
    if (!url || !/^https?:\/\//i.test(url)) { toast('Use a valid https:// or http:// link', 'error'); return; }
    a.notes.push({
      id: uid(),
      batchId: document.getElementById('ntBatch')?.value || '',
      chapter: (document.getElementById('ntChapter')?.value || '').trim(),
      title: (document.getElementById('ntTitle')?.value || '').trim(),
      type: document.getElementById('ntType')?.value || 'PDF / Drive',
      url,
      addedDate: todayStr()
    });
    DB.save(); toast('Material link added', 'success'); render();
  };
  document.querySelectorAll('[data-delnote]').forEach((el) => {
    el.onclick = () => { a.notes = a.notes.filter((x) => x.id !== el.dataset.delnote); DB.save(); render(); };
  });

  // Shareable MCQ Quiz Builder
  const quizForm = document.getElementById('quizForm');
  if (quizForm) quizForm.onsubmit = (e) => {
    e.preventDefault();
    const title = (document.getElementById('qzTitle')?.value || '').trim();
    const batchId = document.getElementById('qzBatch')?.value || '';
    const durationMin = Math.max(2, Number(document.getElementById('qzMin')?.value) || 10);
    const rawLines = (document.getElementById('qzBulk')?.value || '').split('\n').map((l) => l.trim()).filter(Boolean);
    const questions = rawLines.map((line) => {
      const p = line.split('|').map((x) => x.trim());
      if (p.length < 6) return null;
      const ansIdx = Math.max(0, Math.min(3, (Number(p[5]) || 1) - 1));
      return { q: p[0], opts: [p[1], p[2], p[3], p[4]], ans: ansIdx, exp: p[6] || '' };
    }).filter(Boolean);
    if (!title || !questions.length) { toast('Add a title and at least one valid question line', 'error'); return; }
    a.quizzes.push({ id: uid(), batchId, title, durationMin, createdAt: todayStr(), questions });
    DB.save(); toast(`Created quiz (${questions.length} Qs) — ready to share!`, 'success'); render();
  };
  document.querySelectorAll('[data-copyquiz]').forEach((el) => {
    el.onclick = () => copyText(el.dataset.copyquiz, 'Quiz link copied — paste in WhatsApp!');
  });
  document.querySelectorAll('[data-delquiz]').forEach((el) => {
    el.onclick = () => { a.quizzes = a.quizzes.filter((x) => x.id !== el.dataset.delquiz); DB.save(); render(); };
  });

  // Certificates & Admission Form PDFs
  const certForm = document.getElementById('certForm');
  if (certForm) certForm.onsubmit = (e) => {
    e.preventDefault();
    try {
      if (!window.jspdf) throw new Error('PDF library not loaded yet.');
      const sid = document.getElementById('certStudent')?.value;
      const type = document.getElementById('certType')?.value || 'Certificate';
      const remark = (document.getElementById('certRemark')?.value || '').trim();
      const s = studentById(sid);
      if (!s) return;
      const blob = buildCertificatePdf(sid, type, remark);
      downloadBlob(blob, `${s.name.replace(/[^a-z0-9]/gi, '_')}_${type.replace(/[^a-z0-9]/gi, '_')}.pdf`);
      toast('Certificate PDF downloaded', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  const admBtn = document.getElementById('downloadAdmFormBtn');
  if (admBtn) admBtn.onclick = () => {
    try {
      if (!window.jspdf) throw new Error('PDF library not loaded yet.');
      const sid = document.getElementById('admFormStudent')?.value || '';
      const s = sid ? studentById(sid) : null;
      const blob = buildAdmissionFormPdf(s);
      downloadBlob(blob, s ? `AdmissionForm_${s.name.replace(/[^a-z0-9]/gi, '_')}.pdf` : 'AdmissionForm_Blank.pdf');
      toast('Admission Form PDF downloaded', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };

  // Bulk CSV Student Import
  const dlCsvTpl = document.getElementById('downloadCsvTplBtn');
  if (dlCsvTpl) dlCsvTpl.onclick = () => {
    const defBatch = (a.batches[0] && a.batches[0].name) || 'Class 10 — Morning';
    downloadCsv('CoachingPro_Student_Import_Sample.csv',
      ['Name', 'RollNo', 'Batch', 'Class', 'ParentName', 'ParentWhatsapp', 'FeeAmount', 'Discount', 'DOB'],
      [
        ['Riya Sharma', '10-20', defBatch, 'Class 10 CBSE', 'Sanjay Sharma', '919800001111', '2500', '0', '2011-05-12'],
        ['Aman Gupta', '10-21', defBatch, 'Class 10 CBSE', 'Manoj Gupta', '919800002222', '2500', '300', '2011-09-24']
      ]
    );
  };
  const csvInp = document.getElementById('csvImportInput');
  if (csvInp) csvInp.onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsvRows(reader.result);
      if (rows.length < 2) { toast('CSV needs a header row and at least 1 student row', 'error'); return; }
      const header = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
      const col = (...names) => header.findIndex((h) => names.some((n) => h.includes(n)));
      const iName = col('name');
      if (iName < 0) { toast('CSV must include a "Name" column', 'error'); return; }
      const iRoll = col('roll');
      const iBatch = col('batch');
      const iClass = col('class', 'school');
      const iParent = col('parentname', 'guardian');
      const iPhone = col('whatsapp', 'phone', 'mobile');
      const iFee = col('fee');
      const iDisc = col('disc', 'scholar');
      const iDob = col('dob', 'birth');
      ui.importPreview = rows.slice(1).filter((r) => r[iName]).map((r) => {
        const bName = (iBatch >= 0 ? r[iBatch] : '') || '';
        const bObj = a.batches.find((b) => b.name.toLowerCase() === bName.toLowerCase()) || a.batches[0];
        return {
          name: r[iName],
          rollNo: iRoll >= 0 ? (r[iRoll] || '') : '',
          batchId: bObj ? bObj.id : '',
          batchName: bObj ? bObj.name : 'Unassigned',
          classLevel: iClass >= 0 ? (r[iClass] || '') : '',
          parentName: iParent >= 0 ? (r[iParent] || '') : '',
          parentWhatsapp: iPhone >= 0 ? (r[iPhone] || '') : '',
          feeAmount: iFee >= 0 ? (Number(r[iFee]) || 0) : 0,
          discount: iDisc >= 0 ? (Number(r[iDisc]) || 0) : 0,
          dob: iDob >= 0 ? (r[iDob] || '') : ''
        };
      });
      toast(`Preview ready: ${ui.importPreview.length} student(s)`, 'success');
      render();
    };
    reader.readAsText(file);
  };
  const confirmCsvBtn = document.getElementById('confirmCsvImportBtn');
  if (confirmCsvBtn) confirmCsvBtn.onclick = () => {
    const list = ui.importPreview || [];
    if (!list.length) return;
    list.forEach((r) => {
      a.students.push(ensureStudent({
        id: uid(), name: r.name, rollNo: r.rollNo, batchId: r.batchId,
        classLevel: r.classLevel, parentName: r.parentName, parentWhatsapp: r.parentWhatsapp,
        feeAmount: r.feeAmount, discount: r.discount, dob: r.dob, referredBy: '',
        durationMonths: 1, paymentDate: '', deadlineDate: '', joinDate: todayStr(),
        tags: ['Imported'], payments: [], installments: []
      }));
    });
    ui.importPreview = null;
    DB.save(); toast(`Imported ${list.length} student(s)!`, 'success'); render();
  };
  const clearCsvBtn = document.getElementById('clearCsvImportBtn');
  if (clearCsvBtn) clearCsvBtn.onclick = () => { ui.importPreview = null; render(); };

  // ---------- v5: QR Code Attendance Scanner ----------
  const qrStatusSel = document.getElementById('qrStatusSel');
  if (qrStatusSel) qrStatusSel.onchange = (e) => { ui.qrStatus = e.target.value; };
  const qrClearLog = document.getElementById('qrClearLog');
  if (qrClearLog) qrClearLog.onclick = () => { ui.qrScanLog = []; render(); };
  const markFromQrPayload = (rawVal) => {
    const val = String(rawVal || '').trim();
    if (!val) return;
    const rollMatch = val.match(/Roll:([^\s|]+)/i);
    const key = (rollMatch ? rollMatch[1] : val).trim().toLowerCase();
    const studs = visibleStudents();
    const stu = studs.find((s) => (s.rollNo || '').toLowerCase() === key && key !== '-')
      || studs.find((s) => s.name.toLowerCase() === key || val.toLowerCase().includes(s.name.toLowerCase()));
    if (!stu) { toast(`No student matched "${val.slice(0, 28)}"`, 'error'); return; }
    const ds = todayStr();
    if (!a.attendance[ds]) a.attendance[ds] = {};
    const st = ui.qrStatus || 'present';
    a.attendance[ds][stu.id] = st;
    if (!Array.isArray(ui.qrScanLog)) ui.qrScanLog = [];
    ui.qrScanLog.push({ name: stu.name, rollNo: stu.rollNo, status: st, time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) });
    DB.save();
    toast(`${stu.name} marked ${st}!`, 'success');
    render();
    setTimeout(() => document.getElementById('qrManualInput')?.focus(), 20);
  };
  const qrManualForm = document.getElementById('qrManualForm');
  if (qrManualForm) qrManualForm.onsubmit = (e) => {
    e.preventDefault();
    markFromQrPayload(document.getElementById('qrManualInput')?.value || '');
  };
  const qrCameraBtn = document.getElementById('qrCameraBtn');
  if (qrCameraBtn) qrCameraBtn.onclick = async () => {
    const vid = document.getElementById('qrVideo');
    if (!vid || typeof window.BarcodeDetector !== 'function') return;
    try {
      if (window.__qrStream) {
        window.__qrStream.getTracks().forEach((t) => t.stop());
        window.__qrStream = null;
        vid.style.display = 'none';
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      window.__qrStream = stream;
      vid.srcObject = stream;
      vid.style.display = 'block';
      const detector = new BarcodeDetector({ formats: ['qr_code'] });
      let lastHit = '', lastAt = 0;
      const tick = async () => {
        if (!window.__qrStream || !document.getElementById('qrVideo')) {
          if (window.__qrStream) { window.__qrStream.getTracks().forEach((t) => t.stop()); window.__qrStream = null; }
          return;
        }
        try {
          const codes = await detector.detect(vid);
          if (codes && codes.length && codes[0].rawValue) {
            const rv = codes[0].rawValue;
            if (rv !== lastHit || Date.now() - lastAt > 3000) {
              lastHit = rv; lastAt = Date.now();
              markFromQrPayload(rv);
            }
          }
        } catch (err) {}
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch (err) {
      toast('Camera access blocked — use Roll No scanner input instead', 'error');
    }
  };
}

function addDaysLocal(dateStr, days) {
  const d = parseLocalDate(dateStr) || new Date();
  d.setDate(d.getDate() + Number(days || 0));
  return toDateStr(d);
}

function buildOfflineStudyPlan(test, student, weak, strong, lang) {
  const weakList = weak.length ? weak.map((w) => w.name).join(', ') : 'recent mixed concepts';
  const strongList = strong.length ? strong.map((x) => x.name).join(', ') : 'consistent effort';
  if (lang === 'Hinglish') {
    return `${student.name} ke liye ${test.name} feedback:\nStrong areas: ${strongList}.\nFocus areas: ${weakList}.\n\n2-Week Study Plan:\n- Days 1-4: ${weakList} ke core concepts & solved examples revise karein (30 min daily).\n- Days 5-9: Har din 10 practice questions attempt karein aur galat steps notebook me likhein.\n- Days 10-12: Timed mini-quiz solve karke faculty ke saath doubts clear karein.\n- Days 13-14: Full mixed revision aur previous mistakes dobara review karein.`;
  }
  if (lang === 'Hindi') {
    return `${student.name} - ${test.name} Study Plan (Hindi):\nStrong areas: ${strongList}\nFocus areas: ${weakList}\n\n1. Days 1-4: Revise basic concepts & solved examples of ${weakList} (30 min daily).\n2. Days 5-9: Solve 10 targeted practice problems daily and maintain an error log.\n3. Days 10-12: Attempt a timed mini-test and clear doubts with faculty.\n4. Days 13-14: Complete full revision before the next class test.`;
  }
  return `Feedback for ${student.name} (${test.name}):\nStrengths: ${strongList}.\nPriority Revision: ${weakList}.\n\n2-Week Daily Study Plan:\n- Days 1-4: Re-read class notes and solved examples for ${weakList} (30 mins/day).\n- Days 5-9: Solve 10 targeted practice questions daily; review every mistake immediately.\n- Days 10-12: Attempt one timed mini-quiz and book a 15-min doubt session with faculty.\n- Days 13-14: Complete mixed revision covering both strong and weak topics.`;
}

function ensureStudent(s) {
  if (!Array.isArray(s.tags)) s.tags = [];
  if (!Array.isArray(s.payments)) s.payments = [];
  if (!Array.isArray(s.installments)) s.installments = [];
  if (s.discount == null) s.discount = 0;
  return s;
}

function readTopicRowsFromDOM() {
  return [...document.querySelectorAll('#topicRows [data-topicrow]')].map((r) => ({
    name: r.querySelector('.topic-name').value.trim(),
    max: Number(r.querySelector('.topic-max').value) || 0
  }));
}
function syncNewTestDraftFromDOM() {
  if (!ui.newTestDraft) return;
  const n = document.getElementById('testNameInput');
  const b = document.getElementById('testBatchInput');
  const d = document.getElementById('testDateInput');
  if (n) ui.newTestDraft.name = n.value;
  if (b) ui.newTestDraft.batchId = b.value;
  if (d) ui.newTestDraft.date = d.value;
  ui.newTestDraft.topics = readTopicRowsFromDOM();
}

function generateTestReport(testId, studentId) {
  const t = testById(testId);
  const s = studentById(studentId);
  const sc = scoresFor(testId, studentId);
  if (!t || !s || !sc) { toast('Enter marks first', 'error'); return; }
  ui.modal = 'testReport';
  ui.testReport = { status: 'generating', statusText: 'Building PDF report…' };
  render();
  const topicResults = t.topics.map((tp) => {
    const score = sc.topicScores[tp.name] != null ? Number(sc.topicScores[tp.name]) : 0;
    const pct = tp.max ? Math.round((score / tp.max) * 100) : 0;
    return { name: tp.name, max: tp.max, score, pct, status: topicStatus(pct) };
  });
  const weak = topicResults.filter((r) => r.status === 'weak');
  const strong = topicResults.filter((r) => r.status === 'strong');
  const total = topicResults.reduce((sum, r) => sum + r.score, 0);
  const maxTotal = topicResults.reduce((sum, r) => sum + r.max, 0);
  const pct = maxTotal ? Math.round((total / maxTotal) * 100) : 0;
  try {
    if (!window.jspdf) throw new Error('PDF library did not load — check your internet connection and reload.');
    const pdfBlob = buildTestReportPdf(t, s, topicResults, weak, strong, '');
    ui.testReport = {
      status: 'ready',
      testId,
      studentId,
      studentName: s.name,
      testName: t.name,
      topicResults,
      total,
      maxTotal,
      pct,
      weak,
      strong,
      aiFeedback: '',
      aiLang: 'English',
      aiBusy: false,
      pdfBlob
    };
  } catch (e) {
    ui.testReport = { status: 'error', errorText: 'Could not build PDF: ' + e.message };
  }
  render();
}

function sendFeeReminder(studentId) {
  const s = studentById(studentId);
  if (!s) return;
  if (!s.parentWhatsapp) { toast('No WhatsApp number saved for this student', 'error'); return; }
  window.open(waLink(s.parentWhatsapp, buildFeeReminderMessage(s)), '_blank');
}

/* ---------- Scheduled Daily Report (Local Time) ---------- */
function checkScheduledSend() {
  const a = acct();
  if (!a) return;
  const as = autoSend();
  if (!as.enabled) return;
  const today = todayStr();
  if (as.lastTriggeredDate === today) return;
  const now = new Date();
  const nowHM = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  if (nowHM < as.time) return;
  if (ui.modal) return;
  const day = a.attendance[today];
  if (!day) return;
  const studs = visibleStudents().filter((s) => day[s.id]);
  if (!studs.length) return;
  as.lastTriggeredDate = today;
  DB.save();
  ui.bulkQueue = {
    idx: 0, list: studs, title: 'Scheduled Daily Attendance Report',
    buildMessage: (s) => fillTemplate(day[s.id] === 'absent' ? 'absence' : 'attendance', {
      centre: a.name, parent: s.parentName || 'Parent', student: s.name,
      batch: batchById(s.batchId)?.name || '', date: fmtDate(today),
      status: day[s.id] === 'present' ? 'Present' : day[s.id] === 'absent' ? 'Absent' : 'Late'
    })
  };
  ui.modal = 'bulkSend';
  toast("Scheduled time reached — review today's attendance queue");
  render();
}

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && acct()) {
    e.preventDefault();
    ui.cmdOpen = !ui.cmdOpen;
    ui.cmdQuery = '';
    render();
    if (ui.cmdOpen) setTimeout(() => document.getElementById('cmdSearchInput')?.focus(), 20);
    return;
  }
  if (e.key === 'Escape') {
    if (ui.cmdOpen) { ui.cmdOpen = false; render(); return; }
    if (ui.modal) closeModal();
  }
});
window.addEventListener('hashchange', render);
setInterval(checkScheduledSend, 30000);

render();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            toast('Update available — refresh the page for the latest version!', 'success');
          }
        });
      });
    }).catch(() => {});
  });
}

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

function render() {
  const app = document.getElementById('app');
  if (checkParentPortalHash()) {
    app.innerHTML = renderParentPortal(ui.portalSnapshot.invalid ? null : ui.portalSnapshot);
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
      tags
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
      salary: Number(document.getElementById('stSalary').value) || 0,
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
}

function ensureStudent(s) {
  if (!Array.isArray(s.tags)) s.tags = [];
  if (!Array.isArray(s.payments)) s.payments = [];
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
    const pdfBlob = buildTestReportPdf(t, s, topicResults, weak, strong);
    ui.testReport = { status: 'ready', studentName: s.name, testName: t.name, total, maxTotal, pct, weak, strong, pdfBlob };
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
  if (e.key === 'Escape' && ui.modal) closeModal();
});
window.addEventListener('hashchange', render);
setInterval(checkScheduledSend, 30000);

render();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

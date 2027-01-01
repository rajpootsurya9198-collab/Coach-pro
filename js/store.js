/* ============================================================
   COACHINGPRO v2 — Local Store, Migration, Helpers & Analytics
   Zero-backend testing store (localStorage + in-memory fallback)
   ============================================================ */

const SafeStorage = {
  mem: {},
  storageOK: true,
  get(key) {
    try { return localStorage.getItem(key); }
    catch (e) { this.storageOK = false; return (key in this.mem) ? this.mem[key] : null; }
  },
  set(key, val) {
    try { localStorage.setItem(key, val); }
    catch (e) { this.storageOK = false; this.mem[key] = val; }
  },
  approxUsageBytes() {
    try {
      let total = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        total += (k.length + (localStorage.getItem(k) || '').length) * 2;
      }
      return total;
    } catch (e) {
      return JSON.stringify(this.mem).length * 2;
    }
  }
};

const TEMPLATE_PRESETS = {
  en: {
    feeReminder: 'Dear {parent}, this is a reminder from {centre} that {student}\'s fee ({balance} pending{deadline_part}) is due. {upi_part}Thank you.',
    receipt: 'Thank you! Payment received at {centre}.\nReceipt: {receipt_no}\nStudent: {student} ({batch})\nAmount Paid: {amount}\nBalance Due: {balance}\nValid Until: {deadline}',
    attendance: 'Attendance Update — {date}\n{student} ({batch}) was marked *{status}* today at {centre}.\nThank you.',
    absence: 'Absence Alert — {date}\nDear {parent}, {student} was absent from {batch} today at {centre}. Please let us know if everything is alright.',
    homework: 'Homework Reminder — {centre}\nDear {parent}, {student}\'s homework "{homework}" ({batch}, due {deadline}) is currently *{status}*. Please help them complete it on time.',
    broadcast: 'Notice from {centre}\n\nHello {parent},\n{message}\n\n— {centre}'
  },
  hi: {
    feeReminder: 'नमस्ते {parent}, {centre} की ओर से सूचना है कि {student} की फीस ({balance} बकाया{deadline_part}) देय है। {upi_part}धन्यवाद।',
    receipt: 'धन्यवाद! {centre} में भुगतान प्राप्त हुआ।\nरसीद: {receipt_no}\nछात्र: {student} ({batch})\nजमा राशि: {amount}\nशेष राशि: {balance}\nवैधता: {deadline}',
    attendance: 'उपस्थिति सूचना — {date}\nआज {centre} में {student} ({batch}) *{status}* रहा/रही।\nधन्यवाद।',
    absence: 'अनुपस्थिति सूचना — {date}\nनमस्ते {parent}, आज {student} ({batch}) कक्षा में अनुपस्थित रहा/रही। कृपया कारण बताएं। — {centre}',
    homework: 'गृहकार्य सूचना — {centre}\nनमस्ते {parent}, {student} का गृहकार्य "{homework}" (अंतिम तिथि {deadline}) अभी *{status}* है। कृपया इसे पूरा करवाएं।',
    broadcast: '{centre} की ओर से सूचना\n\nनमस्ते {parent},\n{message}\n\n— {centre}'
  },
  hinglish: {
    feeReminder: 'Namaste {parent}, {centre} se reminder hai ki {student} ki fees ({balance} pending{deadline_part}) due hai. {upi_part}Shukriya!',
    receipt: 'Thank you! {centre} me payment receive ho gayi hai.\nReceipt: {receipt_no}\nStudent: {student} ({batch})\nPaid: {amount}\nBalance: {balance}\nValid till: {deadline}',
    attendance: 'Attendance Update — {date}\nAaj {centre} me {student} ({batch}) ko *{status}* mark kiya gaya hai.\nThank you!',
    absence: 'Absence Alert — {date}\nNamaste {parent}, aaj {student} ({batch}) class me absent tha/thi. Please confirm if everything is okay. — {centre}',
    homework: 'Homework Alert — {centre}\nNamaste {parent}, {student} ka homework "{homework}" (due {deadline}) abhi *{status}* hai. Please complete karwa dein.',
    broadcast: 'Notice from {centre}\n\nNamaste {parent},\n{message}\n\n— {centre}'
  }
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EXPENSE_CATEGORIES = ['Rent', 'Salaries', 'Electricity', 'Study Material', 'Marketing', 'Software / Tech', 'Other'];
const PAYMENT_MODES = ['UPI', 'Cash', 'Bank Transfer', 'Card', 'Other'];
const LEAD_STATUSES = ['New', 'Contacted', 'Demo Scheduled', 'Follow-Up', 'Enrolled', 'Lost'];
const LEAD_SOURCES = ['Walk-in', 'Referral', 'Phone Call', 'Instagram', 'Google', 'Pamphlet', 'Other'];

const DB = {
  key: 'coachingpro_data_v1',
  load() {
    try {
      const raw = SafeStorage.get(this.key);
      if (!raw) return this.fresh();
      const parsed = JSON.parse(raw);
      // Legacy pre-multi-account migration
      if (parsed && parsed.auth && !parsed.accounts) {
        const key = (parsed.auth.name || 'centre').trim().toLowerCase();
        const migrated = {
          accounts: {
            [key]: ensureAccountShape({
              name: parsed.auth.name,
              pass: parsed.auth.pass,
              batches: parsed.batches || [],
              students: parsed.students || [],
              attendance: parsed.attendance || {}
            })
          },
          currentKey: null
        };
        return migrated;
      }
      if (parsed && parsed.accounts) {
        Object.keys(parsed.accounts).forEach((k) => {
          parsed.accounts[k] = ensureAccountShape(parsed.accounts[k]);
        });
        return parsed;
      }
      return this.fresh();
    } catch (e) {
      return this.fresh();
    }
  },
  fresh() {
    return { accounts: {}, currentKey: null };
  },
  save() {
    try { SafeStorage.set(this.key, JSON.stringify(state)); }
    catch (e) { /* keep UI alive if quota exceeded */ }
  }
};

function ensureAccountShape(a) {
  if (!a || typeof a !== 'object') return a;
  if (!Array.isArray(a.batches)) a.batches = [];
  if (!Array.isArray(a.students)) a.students = [];
  if (!a.attendance || typeof a.attendance !== 'object') a.attendance = {};
  if (!a.holidays || typeof a.holidays !== 'object') a.holidays = {};
  if (!Array.isArray(a.homework)) a.homework = [];
  if (!Array.isArray(a.tests)) a.tests = [];
  if (!a.testScores || typeof a.testScores !== 'object') a.testScores = {};
  if (!Array.isArray(a.expenses)) a.expenses = [];
  if (!Array.isArray(a.leads)) a.leads = [];
  if (!Array.isArray(a.staff)) a.staff = [];
  if (!Array.isArray(a.lectures)) a.lectures = [];
  if (!Array.isArray(a.payroll)) a.payroll = [];
  if (!Array.isArray(a.kitItems)) a.kitItems = [];
  if (!Array.isArray(a.kitIssues)) a.kitIssues = [];
  if (!Array.isArray(a.leaves)) a.leaves = [];
  if (!Array.isArray(a.extraClasses)) a.extraClasses = [];
  if (!Array.isArray(a.notes)) a.notes = [];
  if (!Array.isArray(a.quizzes)) a.quizzes = [];
  if (!Array.isArray(a.callLogs)) a.callLogs = [];
  if (!a.autoSend) a.autoSend = { enabled: false, time: '18:00', lastTriggeredDate: null };
  if (!a.settings) a.settings = {};
  a.settings = Object.assign({
    tagline: 'Coaching & Academic Excellence',
    phone: '',
    email: '',
    address: '',
    currency: '₹',
    upiId: '',
    receiptPrefix: 'CP-',
    nextReceiptSeq: 1,
    logoDataUrl: '',
    gstEnabled: false,
    gstin: '',
    gstRate: 18,
    sacCode: '9992',
    gstMode: 'CGST+SGST'
  }, a.settings);
  if (!a.templates) a.templates = Object.assign({}, TEMPLATE_PRESETS.en);
  else a.templates = Object.assign({}, TEMPLATE_PRESETS.en, a.templates);
  if (!a.rolePreview) a.rolePreview = { mode: 'owner', staffId: null };

  // Migrate staff
  a.staff.forEach((st) => {
    if (!st.payType) st.payType = 'monthly';
    if (st.perLectureRate == null) st.perLectureRate = 0;
  });

  // Migrate batches
  a.batches.forEach((b) => {
    if (!Array.isArray(b.days)) b.days = [];
    if (!Array.isArray(b.syllabus)) b.syllabus = [];
    if (b.subject == null) b.subject = '';
    if (b.startTime == null) b.startTime = '';
    if (b.endTime == null) b.endTime = '';
    if (b.room == null) b.room = '';
    if (b.teacherId == null) b.teacherId = '';
    if (b.monthlyFee == null) b.monthlyFee = '';
  });

  // Migrate students + synthesize legacy payment into ledger once
  a.students.forEach((s) => {
    if (!Array.isArray(s.tags)) s.tags = [];
    if (!Array.isArray(s.payments)) {
      s.payments = [];
      if (s.paymentDate && Number(s.feeAmount) > 0) {
        s.payments.push({
          id: uid(),
          receiptNo: formatReceiptNo(a),
          amount: Number(s.feeAmount),
          date: s.paymentDate,
          mode: 'Cash',
          periodMonths: Number(s.durationMonths) || 1,
          deadlineAfter: s.deadlineDate || '',
          note: 'Migrated payment record'
        });
      }
    }
    if (!Array.isArray(s.installments)) s.installments = [];
    if (s.discount == null) s.discount = 0;
    if (s.rollNo == null) s.rollNo = '';
    if (s.classLevel == null) s.classLevel = '';
    if (s.parentName == null) s.parentName = '';
    if (s.joinDate == null) s.joinDate = s.paymentDate || todayStr();
    if (s.dob == null) s.dob = '';
    if (s.referredBy == null) s.referredBy = '';
  });

  return a;
}

function formatReceiptNo(a) {
  const prefix = (a.settings && a.settings.receiptPrefix) || 'CP-';
  const seq = (a.settings && a.settings.nextReceiptSeq) || 1;
  if (a.settings) a.settings.nextReceiptSeq = seq + 1;
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

/* ---------- Core helpers ---------- */
let state = DB.load();
let ui = {
  screen: 'dashboard',
  loginMode: 'signin',
  sidebarOpen: false,
  activeBatch: null,
  batchTab: 'students',
  activeTest: null,
  testTab: 'scores',
  activeStudent: null,
  profileTab: 'overview',
  editingStudent: null,
  editingBatch: null,
  editingLead: null,
  editingExpense: null,
  editingHomework: null,
  editingStaff: null,
  editingTest: null,
  preselectBatch: null,
  convertLeadId: null,
  feeTab: 'pending',
  attTab: 'mark',
  attDate: todayStr(),
  reportBatch: null,
  heatMonth: new Date().getMonth(),
  heatYear: new Date().getFullYear(),
  hwBatchFilter: '',
  hwActiveId: null,
  leadStatusFilter: 'All',
  studentBatchFilter: '',
  studentStatusFilter: 'all',
  studentTagFilter: '',
  search: '',
  feeSearch: '',
  expenseMonth: monthKeyOf(todayStr()),
  bulkQueue: null,
  modal: null,
  newTestDraft: null,
  enterMarksDraft: null,
  testReport: null,
  receiptModal: null,
  paymentStudentId: null,
  broadcastDraft: { audience: 'all', batchId: '', templateKey: 'broadcast', message: '' },
  templateLang: 'en',
  portalSnapshot: null,
  aiTab: 'ask',
  aiBusy: false,
  aiChat: [],
  aiRiskFilter: 'All',
  aiWorksheet: null,
  aiOcr: null,
  aiCopy: null,
  aiVoice: null,
  opsTab: 'payroll',
  opsMonth: monthKeyOf(todayStr()),
  cmdOpen: false,
  cmdQuery: '',
  qrScanLog: [],
  qrStatus: 'present',
  quizSnapshot: null,
  quizRun: null,
  importPreview: null,
  notesBatch: '',
  kitSelItem: '',
  quizDraft: null
};

function acct() { return state.currentKey ? state.accounts[state.currentKey] : null; }
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3); }

function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function todayStr() { return toDateStr(new Date()); }
function parseLocalDate(str) {
  if (!str) return null;
  const parts = String(str).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return new Date(str);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}
function addMonths(dateStr, months) {
  const d = parseLocalDate(dateStr) || new Date();
  const targetDay = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + Number(months || 1));
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(targetDay, lastDay));
  return toDateStr(d);
}
function monthKeyOf(dateStr) { return String(dateStr || todayStr()).slice(0, 7); }
function monthLabel(ym) {
  const [y, m] = String(ym).split('-').map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}
function fmtDate(dstr) {
  if (!dstr) return '—';
  const d = parseLocalDate(dstr);
  if (!d || Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtDateShort(dstr) {
  if (!dstr) return '—';
  const d = parseLocalDate(dstr);
  if (!d || Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}
function daysBetween(a, b) {
  const da = parseLocalDate(a);
  const db = parseLocalDate(b);
  if (!da || !db) return 0;
  return Math.round((db - da) / 86400000);
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
function currency() {
  const a = acct();
  return (a && a.settings && a.settings.currency) || '₹';
}
function fmtMoney(n) {
  const val = Math.round((Number(n) || 0) * 100) / 100;
  return `${currency()}${val.toLocaleString('en-IN')}`;
}
function fmtMoneyPdf(n) {
  const cur = currency() === '₹' ? 'Rs. ' : `${currency()} `;
  const val = Math.round((Number(n) || 0) * 100) / 100;
  return `${cur}${val.toLocaleString('en-IN')}`;
}
function csvSafe(val) {
  let s = String(val == null ? '' : val);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function downloadCsv(filename, headers, rows) {
  const lines = [headers.map(csvSafe).join(',')];
  rows.forEach((r) => lines.push(r.map(csvSafe).join(',')));
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename);
}
function toast(msg, kind = 'info') {
  let stack = document.getElementById('toastStack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'toastStack';
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  stack.appendChild(t);
  setTimeout(() => {
    t.style.opacity = '0';
    t.style.transition = 'opacity 0.2s';
    setTimeout(() => t.remove(), 220);
  }, 2600);
}

/* ---------- Role preview helpers (testing phase) ---------- */
function isTeacherMode() {
  const a = acct();
  return Boolean(a && a.rolePreview && a.rolePreview.mode === 'teacher');
}
function activeStaff() {
  const a = acct();
  if (!a || !isTeacherMode()) return null;
  return a.staff.find((st) => st.id === a.rolePreview.staffId) || a.staff[0] || null;
}
function visibleBatches() {
  const a = acct();
  if (!a) return [];
  if (!isTeacherMode()) return a.batches;
  const st = activeStaff();
  if (!st || !st.batchIds || !st.batchIds.length) return a.batches;
  return a.batches.filter((b) => st.batchIds.includes(b.id));
}
function visibleStudents() {
  const a = acct();
  if (!a) return [];
  if (!isTeacherMode()) return a.students;
  const allowed = new Set(visibleBatches().map((b) => b.id));
  return a.students.filter((s) => allowed.has(s.batchId));
}
function batchById(id) {
  const a = acct();
  return a ? a.batches.find((b) => b.id === id) || null : null;
}
function studentById(id) {
  const a = acct();
  return a ? a.students.find((s) => s.id === id) || null : null;
}
function studentsInBatch(id) {
  const a = acct();
  return a ? a.students.filter((s) => s.batchId === id) : [];
}
function staffById(id) {
  const a = acct();
  return a ? a.staff.find((s) => s.id === id) || null : null;
}
function tests() { const a = acct(); return a ? a.tests : []; }
function testScores() { const a = acct(); return a ? a.testScores : {}; }
function testById(id) { return tests().find((t) => t.id === id) || null; }
function autoSend() {
  const a = acct();
  if (!a) return { enabled: false, time: '18:00', lastTriggeredDate: null };
  return a.autoSend;
}
function scoresFor(testId, studentId) {
  const ts = testScores();
  return (ts[testId] && ts[testId][studentId]) || null;
}
function topicStatus(pct) { return pct >= 80 ? 'strong' : pct < 50 ? 'weak' : 'average'; }

/* ---------- Fee Ledger Calculations ---------- */
function studentFeeSummary(student) {
  const gross = Math.max(0, Number(student.feeAmount) || 0);
  const discount = Math.max(0, Number(student.discount) || 0);
  const netFee = Math.max(0, gross - discount);
  const payments = Array.isArray(student.payments) ? student.payments : [];
  const totalPaid = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const sorted = payments.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const latestPayment = sorted[0] || null;
  const expired = Boolean(student.deadlineDate && todayStr() > student.deadlineDate);

  // If renewal expired, balance should reflect the fee due for the new cycle
  let balance = Math.max(0, netFee - totalPaid);
  let status = 'unpaid';
  if (expired) {
    status = 'unpaid';
    if (balance === 0 && netFee > 0) balance = netFee;
  } else if (netFee === 0 && totalPaid === 0 && !student.paymentDate) {
    status = 'unpaid';
  } else if (totalPaid > 0 && balance === 0) {
    status = 'paid';
  } else if (totalPaid > 0 && balance > 0) {
    status = 'partial';
  } else if (student.paymentDate && !expired && payments.length === 0) {
    status = 'paid';
    balance = 0;
  }
  return { gross, discount, netFee, totalPaid, balance, status, expired, latestPayment, payments: sorted };
}
function computeStatus(student) {
  return studentFeeSummary(student).status;
}
function daysToDeadline(student) {
  if (!student.deadlineDate) return null;
  return daysBetween(todayStr(), student.deadlineDate);
}
function allPayments() {
  const a = acct();
  if (!a) return [];
  const list = [];
  a.students.forEach((s) => {
    (s.payments || []).forEach((p) => {
      list.push(Object.assign({}, p, { studentId: s.id, studentName: s.name, batchId: s.batchId }));
    });
  });
  return list.sort((x, y) => (y.date || '').localeCompare(x.date || ''));
}
function monthFinancials(ym) {
  const a = acct();
  if (!a) return { collected: 0, expenses: 0, profit: 0, txCount: 0 };
  const collected = allPayments()
    .filter((p) => monthKeyOf(p.date) === ym)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const expList = a.expenses.filter((e) => monthKeyOf(e.date) === ym);
  const expenses = expList.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const txCount = allPayments().filter((p) => monthKeyOf(p.date) === ym).length;
  return { collected, expenses, profit: collected - expenses, txCount };
}
function lastNMonths(n) {
  const out = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push(ym);
  }
  return out;
}

/* ---------- Attendance & Holiday Calculations ---------- */
function getHoliday(dateStr, batchId) {
  const a = acct();
  if (!a || !a.holidays) return null;
  const h = a.holidays[dateStr];
  if (!h) return null;
  if (!h.batchIds || !h.batchIds.length) return h;
  if (!batchId) return h;
  return h.batchIds.includes(batchId) ? h : null;
}
function isHoliday(dateStr, batchId) { return Boolean(getHoliday(dateStr, batchId)); }

function monthAttendanceStats(studentId, year, month) {
  const a = acct();
  const s = studentById(studentId);
  let present = 0, absent = 0, late = 0;
  Object.keys(a.attendance).forEach((dateStr) => {
    if (isHoliday(dateStr, s && s.batchId)) return;
    const d = parseLocalDate(dateStr);
    if (d && d.getFullYear() === year && d.getMonth() === month) {
      const v = a.attendance[dateStr][studentId];
      if (v === 'present') present++;
      else if (v === 'absent') absent++;
      else if (v === 'late') late++;
    }
  });
  const total = present + absent + late;
  const pct = total ? Math.round(((present + late * 0.5) / total) * 100) : 0;
  return { present, absent, late, total, pct };
}
function overallAttendanceStats(studentId) {
  const a = acct();
  const s = studentById(studentId);
  let present = 0, absent = 0, late = 0;
  Object.keys(a.attendance).forEach((ds) => {
    if (isHoliday(ds, s && s.batchId)) return;
    const v = a.attendance[ds][studentId];
    if (v === 'present') present++;
    else if (v === 'absent') absent++;
    else if (v === 'late') late++;
  });
  const total = present + absent + late;
  return { present, absent, late, total, pct: total ? Math.round(((present + late * 0.5) / total) * 100) : 0 };
}
function rangeAttendancePct(studentId, daysAgoStart, daysAgoEnd) {
  const a = acct();
  const s = studentById(studentId);
  let present = 0, counted = 0;
  for (let i = daysAgoEnd; i <= daysAgoStart; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = toDateStr(d);
    if (isHoliday(ds, s && s.batchId)) continue;
    const day = a.attendance[ds];
    const v = day ? day[studentId] : null;
    if (v) { counted++; if (v === 'present' || v === 'late') present++; }
  }
  return counted ? Math.round((present / counted) * 100) : null;
}
function attendanceTrendFlags(batchId) {
  const studs = batchId ? studentsInBatch(batchId) : visibleStudents();
  const flags = [];
  studs.forEach((s) => {
    const recentPct = rangeAttendancePct(s.id, 6, 0);
    const priorPct = rangeAttendancePct(s.id, 13, 7);
    if (recentPct !== null && priorPct !== null && (priorPct - recentPct) >= 20) {
      flags.push({ id: s.id, name: s.name, batchId: s.batchId, recentPct, priorPct });
    } else if (recentPct !== null && priorPct === null && recentPct < 50) {
      flags.push({ id: s.id, name: s.name, batchId: s.batchId, recentPct, priorPct: null });
    }
  });
  return flags;
}
function dayBatchPct(batchId, dateStr) {
  if (isHoliday(dateStr, batchId)) return null;
  const studs = studentsInBatch(batchId);
  if (!studs.length) return null;
  const day = acct().attendance[dateStr];
  if (!day) return null;
  let present = 0, counted = 0;
  studs.forEach((s) => {
    const v = day[s.id];
    if (v) { counted++; if (v === 'present' || v === 'late') present++; }
  });
  return counted ? Math.round((present / counted) * 100) : null;
}
function batchAvgAttendance(batchId) {
  const studs = studentsInBatch(batchId);
  if (!studs.length) return null;
  let sum = 0, n = 0;
  studs.forEach((s) => {
    const st = overallAttendanceStats(s.id);
    if (st.total > 0) { sum += st.pct; n++; }
  });
  return n ? Math.round(sum / n) : null;
}
function batchSyllabusPct(batch) {
  if (!batch || !batch.syllabus || !batch.syllabus.length) return 0;
  const done = batch.syllabus.filter((c) => c.done).length;
  return Math.round((done / batch.syllabus.length) * 100);
}

/* ---------- Test Analytics & Recurring Weak Topics ---------- */
function testAnalytics(testId) {
  const t = testById(testId);
  if (!t) return null;
  const maxTotal = t.topics.reduce((s, tp) => s + (Number(tp.max) || 0), 0);
  const ts = testScores()[testId] || {};
  const entries = studentsInBatch(t.batchId)
    .map((s) => {
      const sc = ts[s.id];
      if (!sc) return null;
      const pct = maxTotal ? Math.round((sc.total / maxTotal) * 100) : 0;
      return { studentId: s.id, name: s.name, total: sc.total, maxTotal, pct, topicScores: sc.topicScores };
    })
    .filter(Boolean)
    .sort((a, b) => b.total - a.total);
  let rank = 0;
  entries.forEach((e, i) => {
    if (i === 0 || e.total < entries[i - 1].total) rank = i + 1;
    e.rank = rank;
  });
  const count = entries.length;
  const avg = count ? Math.round(entries.reduce((a, b) => a + b.pct, 0) / count) : 0;
  const high = count ? entries[0].total : 0;
  const low = count ? entries[count - 1].total : 0;
  const passCount = entries.filter((e) => e.pct >= 40).length;
  const passRate = count ? Math.round((passCount / count) * 100) : 0;
  const topicStats = t.topics.map((tp) => {
    const vals = entries.map((e) => Number(e.topicScores[tp.name]) || 0);
    const avgMark = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    const avgPct = tp.max ? Math.round((avgMark / tp.max) * 100) : 0;
    return { name: tp.name, max: tp.max, avgPct };
  });
  return { maxTotal, entries, count, avg, high, low, passRate, topicStats };
}

function studentTestHistory(studentId) {
  const s = studentById(studentId);
  if (!s) return [];
  return tests()
    .filter((t) => scoresFor(t.id, studentId) !== null)
    .map((t) => {
      const sc = scoresFor(t.id, studentId);
      const maxTotal = t.topics.reduce((sum, tp) => sum + (Number(tp.max) || 0), 0);
      const pct = maxTotal ? Math.round((sc.total / maxTotal) * 100) : 0;
      const weak = [];
      t.topics.forEach((tp) => {
        const mark = Number(sc.topicScores[tp.name]) || 0;
        const tPct = tp.max ? Math.round((mark / tp.max) * 100) : 0;
        if (tPct < 50) weak.push({ topic: tp.name, pct: tPct });
      });
      return { testId: t.id, name: t.name, date: t.date, total: sc.total, maxTotal, pct, weak };
    })
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
}

function recurringWeakTopics(id, isBatch) {
  const counts = {};
  const relevantTests = isBatch
    ? tests().filter((t) => t.batchId === id)
    : tests();
  relevantTests.forEach((t) => {
    const studs = isBatch ? studentsInBatch(id) : [studentById(id)].filter(Boolean);
    studs.forEach((s) => {
      const sc = scoresFor(t.id, s.id);
      if (!sc) return;
      t.topics.forEach((tp) => {
        const mark = Number(sc.topicScores[tp.name]) || 0;
        const pct = tp.max ? Math.round((mark / tp.max) * 100) : 0;
        if (pct < 50) {
          const key = tp.name.trim().toLowerCase();
          if (!counts[key]) counts[key] = { topic: tp.name.trim(), hits: 0, sumPct: 0 };
          counts[key].hits++;
          counts[key].sumPct += pct;
        }
      });
    });
  });
  return Object.values(counts)
    .map((c) => ({ topic: c.topic, hits: c.hits, avgPct: Math.round(c.sumPct / c.hits) }))
    .sort((a, b) => b.hits - a.hits || a.avgPct - b.avgPct);
}

/* ---------- Messaging, Templates & UPI ---------- */
function waLink(number, message) {
  const clean = String(number || '').replace(/[^0-9]/g, '');
  return `https://wa.me/${clean}?text=${encodeURIComponent(message || '')}`;
}
function upiUri(amount, note) {
  const a = acct();
  const upi = a && a.settings && a.settings.upiId ? a.settings.upiId.trim() : '';
  if (!upi) return '';
  const pn = encodeURIComponent((a.name || 'CoachingPro').slice(0, 40));
  const tn = encodeURIComponent((note || 'Tuition Fee').slice(0, 50));
  const am = Number(amount) > 0 ? `&am=${Number(amount).toFixed(2)}` : '';
  return `upi://pay?pa=${encodeURIComponent(upi)}&pn=${pn}${am}&cu=INR&tn=${tn}`;
}
function fillTemplate(key, vars) {
  const a = acct();
  const raw = (a && a.templates && a.templates[key]) || TEMPLATE_PRESETS.en[key] || '';
  return raw.replace(/\{([a-z_]+)\}/gi, (_, k) => (vars[k] != null ? String(vars[k]) : ''));
}
function buildFeeReminderMessage(student) {
  const a = acct();
  const f = studentFeeSummary(student);
  const b = batchById(student.batchId);
  const upi = a.settings.upiId ? `UPI: ${a.settings.upiId} (${upiUri(f.balance || f.netFee, student.name + ' fee')})\n` : '';
  return fillTemplate('feeReminder', {
    centre: a.name,
    parent: student.parentName || 'Parent',
    student: student.name,
    batch: b ? b.name : 'your batch',
    amount: fmtMoney(f.netFee),
    balance: fmtMoney(f.balance || f.netFee),
    deadline: student.deadlineDate ? fmtDate(student.deadlineDate) : 'soon',
    deadline_part: student.deadlineDate ? `, ${f.expired ? 'was due' : 'due'} ${fmtDate(student.deadlineDate)}` : '',
    upi: a.settings.upiId || '',
    upi_part: upi
  });
}

/* ---------- Backup & Restore ---------- */
function exportBackupJson() {
  const a = acct();
  if (!a) return;
  const payload = {
    app: 'CoachingPro',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    accountKey: state.currentKey,
    account: a
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `coachingpro-backup-${todayStr()}.json`);
  toast('Backup downloaded', 'success');
}
function importBackupJson(rawText, mode = 'replace') {
  const parsed = JSON.parse(rawText);
  const incoming = parsed.account || (parsed.accounts ? parsed.accounts[Object.keys(parsed.accounts)[0]] : null);
  if (!incoming || !Array.isArray(incoming.students) || !Array.isArray(incoming.batches)) {
    throw new Error('This file is not a valid CoachingPro backup.');
  }
  const clean = ensureAccountShape(incoming);
  if (mode === 'merge') {
    const a = acct();
    const mergeById = (dst, src) => {
      const seen = new Set(dst.map((x) => x.id));
      src.forEach((item) => { if (!seen.has(item.id)) dst.push(item); });
    };
    mergeById(a.batches, clean.batches);
    mergeById(a.students, clean.students);
    mergeById(a.tests, clean.tests);
    mergeById(a.homework, clean.homework);
    mergeById(a.expenses, clean.expenses);
    mergeById(a.leads, clean.leads);
    mergeById(a.staff, clean.staff);
    mergeById(a.lectures, clean.lectures);
    mergeById(a.payroll, clean.payroll);
    mergeById(a.kitItems, clean.kitItems);
    mergeById(a.kitIssues, clean.kitIssues);
    mergeById(a.leaves, clean.leaves);
    mergeById(a.extraClasses, clean.extraClasses);
    mergeById(a.notes, clean.notes);
    mergeById(a.quizzes, clean.quizzes);
    mergeById(a.callLogs, clean.callLogs);
    Object.assign(a.attendance, clean.attendance);
    Object.assign(a.holidays, clean.holidays);
    Object.assign(a.testScores, clean.testScores);
    DB.save();
    return 'merged';
  } else {
    // Preserve current account password & name if omitted
    const cur = acct();
    clean.pass = cur.pass;
    if (!clean.name) clean.name = cur.name;
    state.accounts[state.currentKey] = clean;
    DB.save();
    return 'replaced';
  }
}

/* ---------- Parent Portal Snapshot (hash URL, zero backend) ---------- */
function buildParentSnapshot(studentId) {
  const a = acct();
  const s = studentById(studentId);
  if (!a || !s) return null;
  const f = studentFeeSummary(s);
  const b = batchById(s.batchId);
  const att = overallAttendanceStats(s.id);
  const strip30 = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = toDateStr(d);
    if (isHoliday(ds, s.batchId)) strip30.push('H');
    else {
      const v = a.attendance[ds] ? a.attendance[ds][s.id] : null;
      strip30.push(v === 'present' ? 'P' : v === 'absent' ? 'A' : v === 'late' ? 'L' : '-');
    }
  }
  const testsHist = studentTestHistory(s.id).slice(-6).map((h) => ({ n: h.name, d: h.date, t: h.total, m: h.maxTotal, p: h.pct }));
  const weak = recurringWeakTopics(s.id, false).slice(0, 4).map((w) => ({ t: w.topic, h: w.hits, p: w.avgPct }));
  const hw = a.homework
    .filter((h) => h.batchId === s.batchId)
    .slice(-5)
    .map((h) => ({ t: h.title, d: h.dueDate, st: (h.status && h.status[s.id]) || 'pending' }));
  return {
    v: 2,
    gen: todayStr(),
    c: a.name,
    cp: a.settings.phone || '',
    cur: a.settings.currency || '₹',
    upi: a.settings.upiId || '',
    s: { n: s.name, r: s.rollNo || '', b: b ? b.name : 'Unassigned', cl: s.classLevel || '' },
    fee: { st: f.status, net: f.netFee, paid: f.totalPaid, bal: f.balance, due: s.deadlineDate || '' },
    att: { p: att.present, a: att.absent, l: att.late, pct: att.pct, d30: strip30.join('') },
    tests: testsHist,
    weak,
    hw
  };
}
function encodeSnapshot(obj) {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeSnapshot(b64url) {
  let b64 = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json);
}

/* ---------- Demo Centre Seeder (for testing phase) ---------- */
function seedDemoDataIntoAccount(a) {
  const b1 = 'b_c10m', b2 = 'b_c12p', b3 = 'b_jee';
  const t1 = 'st_anita', t2 = 'st_rahul';
  a.settings = Object.assign(a.settings, {
    tagline: 'CBSE · ICSE · Foundation Coaching',
    phone: '919811223344',
    email: 'office@brightminds.edu.in',
    address: '2nd Floor, Vidya Arcade, Sector 14, Pune',
    currency: '₹',
    upiId: 'brightminds@upi',
    receiptPrefix: 'BM-',
    nextReceiptSeq: 12
  });
  a.staff = [
    { id: t1, name: 'Anita Deshmukh', phone: '919820011122', subject: 'Mathematics', role: 'Senior Faculty', salary: 32000, batchIds: [b1, b3] },
    { id: t2, name: 'Rahul Kulkarni', phone: '919820033344', subject: 'Physics', role: 'Faculty', salary: 28000, batchIds: [b2, b3] }
  ];
  a.batches = [
    {
      id: b1, name: 'Class 10 — Morning', subject: 'Mathematics & Science',
      days: ['Mon', 'Wed', 'Fri'], startTime: '07:00', endTime: '08:30',
      teacherId: t1, room: 'Room A', monthlyFee: 2500,
      syllabus: [
        { id: uid(), title: 'Real Numbers & Polynomials', done: true, taughtDate: shiftDate(-25), note: '' },
        { id: uid(), title: 'Linear Equations in Two Variables', done: true, taughtDate: shiftDate(-16), note: '' },
        { id: uid(), title: 'Quadratic Equations', done: true, taughtDate: shiftDate(-7), note: 'Revision worksheet shared' },
        { id: uid(), title: 'Arithmetic Progressions', done: false, taughtDate: '', note: '' },
        { id: uid(), title: 'Triangles & Trigonometry', done: false, taughtDate: '', note: '' }
      ]
    },
    {
      id: b2, name: 'Class 12 — Physics', subject: 'Physics (Boards)',
      days: ['Tue', 'Thu', 'Sat'], startTime: '17:00', endTime: '18:30',
      teacherId: t2, room: 'Room B', monthlyFee: 3500,
      syllabus: [
        { id: uid(), title: 'Electrostatics & Capacitance', done: true, taughtDate: shiftDate(-22), note: '' },
        { id: uid(), title: 'Current Electricity', done: true, taughtDate: shiftDate(-11), note: '' },
        { id: uid(), title: 'Moving Charges & Magnetism', done: false, taughtDate: '', note: '' },
        { id: uid(), title: 'Ray & Wave Optics', done: false, taughtDate: '', note: '' }
      ]
    },
    {
      id: b3, name: 'JEE Foundation — Evening', subject: 'PCM Integrated',
      days: ['Mon', 'Tue', 'Thu', 'Fri'], startTime: '18:45', endTime: '20:15',
      teacherId: t1, room: 'Hall 1', monthlyFee: 5000,
      syllabus: [
        { id: uid(), title: 'Vectors & Kinematics', done: true, taughtDate: shiftDate(-18), note: '' },
        { id: uid(), title: 'Quadratic & Inequalities', done: false, taughtDate: '', note: '' },
        { id: uid(), title: 'Newton\'s Laws of Motion', done: false, taughtDate: '', note: '' }
      ]
    }
  ];

  const demoStudents = [
    { id: 's1', name: 'Aarav Sharma', rollNo: '10-01', classLevel: 'Class 10', batchId: b1, parentName: 'Rajesh Sharma', parentWhatsapp: '919876543210', tags: ['Morning', 'Board Exam'], feeAmount: 2500, discount: 0, dur: 1, paid: 2500, mode: 'UPI', pDate: shiftDate(-24), due: shiftDate(6), receipt: 'BM-0001' },
    { id: 's2', name: 'Diya Patel', rollNo: '10-02', classLevel: 'Class 10', batchId: b1, parentName: 'Meera Patel', parentWhatsapp: '919876543211', tags: ['Scholarship'], feeAmount: 2500, discount: 500, dur: 1, paid: 1000, mode: 'Cash', pDate: shiftDate(-10), due: shiftDate(20), receipt: 'BM-0002' },
    { id: 's3', name: 'Rohan Verma', rollNo: '10-03', classLevel: 'Class 10', batchId: b1, parentName: 'Sunil Verma', parentWhatsapp: '919876543212', tags: ['Morning'], feeAmount: 2500, discount: 0, dur: 1, paid: 0, mode: '', pDate: '', due: shiftDate(-4), receipt: '' },
    { id: 's4', name: 'Ananya Nair', rollNo: '10-04', classLevel: 'Class 10', batchId: b1, parentName: 'Kavita Nair', parentWhatsapp: '919876543213', tags: ['Board Exam'], feeAmount: 7200, discount: 0, dur: 3, paid: 7200, mode: 'Bank Transfer', pDate: shiftDate(-18), due: shiftDate(72), receipt: 'BM-0003' },
    { id: 's5', name: 'Kabir Mehta', rollNo: '12-01', classLevel: 'Class 12', batchId: b2, parentName: 'Deepak Mehta', parentWhatsapp: '919876543214', tags: ['Board Exam'], feeAmount: 3500, discount: 0, dur: 1, paid: 3500, mode: 'UPI', pDate: shiftDate(-12), due: shiftDate(18), receipt: 'BM-0004' },
    { id: 's6', name: 'Ishita Joshi', rollNo: '12-02', classLevel: 'Class 12', batchId: b2, parentName: 'Neha Joshi', parentWhatsapp: '919876543215', tags: [], feeAmount: 3500, discount: 0, dur: 1, paid: 2000, mode: 'UPI', pDate: shiftDate(-6), due: shiftDate(24), receipt: 'BM-0005' },
    { id: 's7', name: 'Vivaan Rao', rollNo: '12-03', classLevel: 'Class 12', batchId: b2, parentName: 'Prakash Rao', parentWhatsapp: '919876543216', tags: [], feeAmount: 3500, discount: 0, dur: 1, paid: 0, mode: '', pDate: '', due: shiftDate(-8), receipt: '' },
    { id: 's8', name: 'Sneha Iyer', rollNo: 'JF-01', classLevel: 'Class 11', batchId: b3, parentName: 'Ramesh Iyer', parentWhatsapp: '919876543217', tags: ['JEE', 'Scholarship'], feeAmount: 5000, discount: 1000, dur: 1, paid: 4000, mode: 'UPI', pDate: shiftDate(-26), due: shiftDate(4), receipt: 'BM-0006' },
    { id: 's9', name: 'Arjun Singh', rollNo: 'JF-02', classLevel: 'Class 11', batchId: b3, parentName: 'Vikram Singh', parentWhatsapp: '919876543218', tags: ['JEE'], feeAmount: 5000, discount: 0, dur: 1, paid: 5000, mode: 'Card', pDate: shiftDate(-5), due: shiftDate(25), receipt: 'BM-0007' },
    { id: 's10', name: 'Tanvi Kapoor', rollNo: 'JF-03', classLevel: 'Class 11', batchId: b3, parentName: 'Pooja Kapoor', parentWhatsapp: '919876543219', tags: ['JEE'], feeAmount: 5000, discount: 0, dur: 1, paid: 0, mode: '', pDate: '', due: shiftDate(-2), receipt: '' }
  ];

  a.students = demoStudents.map((d) => ({
    id: d.id, name: d.name, rollNo: d.rollNo, classLevel: d.classLevel, batchId: d.batchId,
    parentName: d.parentName, parentWhatsapp: d.parentWhatsapp, joinDate: shiftDate(-60),
    tags: d.tags, feeAmount: d.feeAmount, discount: d.discount, durationMonths: d.dur,
    paymentDate: d.pDate, deadlineDate: d.due,
    payments: d.paid > 0 ? [{
      id: uid(), receiptNo: d.receipt, amount: d.paid, date: d.pDate,
      mode: d.mode, periodMonths: d.dur, deadlineAfter: d.due,
      note: d.paid < (d.feeAmount - d.discount) ? 'First installment' : 'Tuition fee'
    }] : []
  }));

  // 21 days of realistic attendance + 1 holiday
  a.attendance = {};
  a.holidays = {
    [shiftDate(-9)]: { reason: 'Festival Holiday', batchIds: [] }
  };
  for (let i = 20; i >= 0; i--) {
    const ds = shiftDate(-i);
    const dt = parseLocalDate(ds);
    if (dt.getDay() === 0 || ds === shiftDate(-9)) continue;
    a.attendance[ds] = {};
    a.students.forEach((s, idx) => {
      // Give Rohan (s3) and Vivaan (s7) a noticeable attendance drop in the last 7 days
      if ((s.id === 's3' || s.id === 's7') && i < 7) {
        a.attendance[ds][s.id] = (i % 2 === 0) ? 'absent' : 'late';
      } else {
        const mod = (i + idx * 3) % 11;
        a.attendance[ds][s.id] = mod === 0 ? 'absent' : mod === 4 ? 'late' : 'present';
      }
    });
  }

  // Homework
  a.homework = [
    {
      id: 'hw1', batchId: b1, title: 'Quadratic Equations Ex 4.2', subject: 'Maths',
      description: 'Solve Q1 to Q10 in fair notebook with steps.',
      assignedDate: shiftDate(-3), dueDate: shiftDate(-1),
      status: { s1: 'done', s2: 'done', s3: 'pending', s4: 'late' }
    },
    {
      id: 'hw2', batchId: b2, title: 'Kirchhoff Law Numericals', subject: 'Physics',
      description: 'Worksheet #3 — circuit loop problems.',
      assignedDate: shiftDate(-2), dueDate: todayStr(),
      status: { s5: 'done', s6: 'pending', s7: 'pending' }
    },
    {
      id: 'hw3', batchId: b3, title: 'Vector Resolution DPP', subject: 'Physics',
      description: 'Complete 15 MCQs from booklet page 28.',
      assignedDate: shiftDate(-1), dueDate: shiftDate(2),
      status: { s8: 'done', s9: 'done', s10: 'pending' }
    }
  ];

  // Tests & topic scores
  a.tests = [
    { id: 'tst1', name: 'Unit Test 1 — Algebra', batchId: b1, date: shiftDate(-21), topics: [{ name: 'Polynomials', max: 15 }, { name: 'Linear Equations', max: 15 }, { name: 'Word Problems', max: 20 }] },
    { id: 'tst2', name: 'Unit Test 2 — Quadratics', batchId: b1, date: shiftDate(-5), topics: [{ name: 'Factorization', max: 15 }, { name: 'Word Problems', max: 20 }, { name: 'Discriminant', max: 15 }] },
    { id: 'tst3', name: 'Current Electricity Quiz', batchId: b2, date: shiftDate(-4), topics: [{ name: 'Ohm\'s Law', max: 10 }, { name: 'Kirchhoff Laws', max: 20 }, { name: 'Meter Bridge', max: 10 }] }
  ];
  a.testScores = {
    tst1: {
      s1: { topicScores: { 'Polynomials': 13, 'Linear Equations': 14, 'Word Problems': 15 }, total: 42 },
      s2: { topicScores: { 'Polynomials': 12, 'Linear Equations': 11, 'Word Problems': 8 }, total: 31 },
      s3: { topicScores: { 'Polynomials': 9, 'Linear Equations': 7, 'Word Problems': 6 }, total: 22 },
      s4: { topicScores: { 'Polynomials': 15, 'Linear Equations': 13, 'Word Problems': 17 }, total: 45 }
    },
    tst2: {
      s1: { topicScores: { 'Factorization': 14, 'Word Problems': 17, 'Discriminant': 13 }, total: 44 },
      s2: { topicScores: { 'Factorization': 13, 'Word Problems': 9, 'Discriminant': 12 }, total: 34 },
      s3: { topicScores: { 'Factorization': 7, 'Word Problems': 7, 'Discriminant': 6 }, total: 20 },
      s4: { topicScores: { 'Factorization': 14, 'Word Problems': 18, 'Discriminant': 14 }, total: 46 }
    },
    tst3: {
      s5: { topicScores: { "Ohm's Law": 9, 'Kirchhoff Laws': 16, 'Meter Bridge': 8 }, total: 33 },
      s6: { topicScores: { "Ohm's Law": 8, 'Kirchhoff Laws': 9, 'Meter Bridge': 6 }, total: 23 },
      s7: { topicScores: { "Ohm's Law": 6, 'Kirchhoff Laws': 7, 'Meter Bridge': 4 }, total: 17 }
    }
  };

  // Multi-month expenses
  const m0 = lastNMonths(4);
  a.expenses = [
    { id: uid(), category: 'Rent', title: 'Classroom Rent', amount: 12000, date: `${m0[1]}-05`, note: '' },
    { id: uid(), category: 'Salaries', title: 'Faculty Payout', amount: 18000, date: `${m0[1]}-07`, note: '' },
    { id: uid(), category: 'Rent', title: 'Classroom Rent', amount: 12000, date: `${m0[2]}-05`, note: '' },
    { id: uid(), category: 'Salaries', title: 'Faculty Payout', amount: 19500, date: `${m0[2]}-07`, note: '' },
    { id: uid(), category: 'Study Material', title: 'Printed Workbooks', amount: 3400, date: `${m0[2]}-14`, note: 'Class 10 & 12' },
    { id: uid(), category: 'Rent', title: 'Classroom Rent', amount: 12000, date: `${m0[3]}-05`, note: '' },
    { id: uid(), category: 'Electricity', title: 'Electricity & Wi-Fi', amount: 2600, date: `${m0[3]}-10`, note: '' },
    { id: uid(), category: 'Marketing', title: 'Pamphlet Printing', amount: 1500, date: `${m0[3]}-12`, note: 'Local schools' }
  ];

  // Leads / Enquiries
  a.leads = [
    { id: 'l1', name: 'Siddharth Mishra', parentName: 'Anil Mishra', phone: '919811112201', classInterest: 'Class 10', targetBatchId: b1, source: 'Referral', demoDate: shiftDate(1), followUpDate: todayStr(), status: 'Demo Scheduled', notes: 'Referred by Aarav\'s father', createdAt: shiftDate(-2) },
    { id: 'l2', name: 'Prisha Verma', parentName: 'Ritu Verma', phone: '919811112202', classInterest: 'Class 12', targetBatchId: b2, source: 'Instagram', demoDate: '', followUpDate: shiftDate(-1), status: 'Follow-Up', notes: 'Asked about evening slot fees', createdAt: shiftDate(-5) },
    { id: 'l3', name: 'Karan Malhotra', parentName: 'Suresh Malhotra', phone: '919811112203', classInterest: 'JEE Foundation', targetBatchId: b3, source: 'Walk-in', demoDate: '', followUpDate: shiftDate(2), status: 'New', notes: 'Wants scholarship test details', createdAt: todayStr() },
    { id: 'l4', name: 'Nandini Rao', parentName: 'Geeta Rao', phone: '919811112204', classInterest: 'Class 10', targetBatchId: b1, source: 'Phone Call', demoDate: shiftDate(-3), followUpDate: shiftDate(1), status: 'Contacted', notes: 'Will confirm after school exams', createdAt: shiftDate(-7) }
  ];

  // v5 Demo Enhancements: Sibling phone link (Aarav s1 & Ananya s4 share same family number for demo), birthday today, referral
  const todayMD = todayStr().slice(5);
  const sAarav = a.students.find((x) => x.id === 's1');
  const sDiya = a.students.find((x) => x.id === 's2');
  const sRohan = a.students.find((x) => x.id === 's3');
  const sAnanya = a.students.find((x) => x.id === 's4');
  if (sAarav) sAarav.dob = `2011-${todayMD}`;
  if (sAnanya) { sAnanya.parentWhatsapp = '919876543210'; sAnanya.parentName = 'Rajesh Sharma'; sAnanya.dob = '2011-08-19'; }
  if (sDiya) sDiya.referredBy = 's1';
  if (sRohan) sRohan.dob = '2011-03-14';

  // Faculty pay types & lecture logs
  a.staff[0].payType = 'monthly'; a.staff[0].perLectureRate = 0;
  a.staff[1].payType = 'lecture'; a.staff[1].perLectureRate = 650;
  a.lectures = [
    { id: uid(), staffId: t2, batchId: b2, date: todayStr(), count: 2, rate: 650, topic: 'Current Electricity Numericals', note: '' },
    { id: uid(), staffId: t2, batchId: b2, date: todayStr(), count: 1, rate: 650, topic: 'Kirchhoff Loop Rule', note: '' },
    { id: uid(), staffId: t2, batchId: b3, date: shiftDate(0), count: 2, rate: 650, topic: 'Vectors Doubt Session', note: '' },
    { id: uid(), staffId: t2, batchId: b2, date: shiftDate(-1), count: 1, rate: 650, topic: 'Meter Bridge Practical', note: '' }
  ];
  a.payroll = [];

  // Study Kit Inventory & Issued status
  const k1 = 'kit_mod10', k2 = 'kit_phy12', k3 = 'kit_bag';
  a.kitItems = [
    { id: k1, name: 'Class 10 Maths Module Set', category: 'Books', totalStock: 25, unitCost: 320 },
    { id: k2, name: 'Class 12 Physics Booklet', category: 'Books', totalStock: 18, unitCost: 380 },
    { id: k3, name: 'Coaching Backpack / Tote', category: 'Uniform / Kit', totalStock: 12, unitCost: 450 }
  ];
  a.kitIssues = [
    { id: uid(), itemId: k1, studentId: 's1', date: shiftDate(-20), qty: 1, status: 'issued' },
    { id: uid(), itemId: k1, studentId: 's2', date: shiftDate(-18), qty: 1, status: 'issued' },
    { id: uid(), itemId: k2, studentId: 's5', date: shiftDate(-15), qty: 1, status: 'issued' },
    { id: uid(), itemId: k3, studentId: 's1', date: shiftDate(-20), qty: 1, status: 'issued' }
  ];

  // Planned Leaves & Extra Classes
  a.leaves = [
    { id: uid(), studentId: 's8', fromDate: shiftDate(1), toDate: shiftDate(3), reason: 'Family wedding out of station', approved: true }
  ];
  a.extraClasses = [
    { id: uid(), batchId: b1, staffId: t1, date: shiftDate(1), type: 'Extra Revision', startTime: '10:00', topic: 'Quadratics Board PYQs', note: 'Bring previous worksheet' },
    { id: uid(), batchId: b2, staffId: t2, date: shiftDate(-2), type: 'Substitute', startTime: '17:00', topic: 'Optics Intro', note: 'Covered evening slot' }
  ];

  // Batch Notes & Lecture Links Library
  a.notes = [
    { id: uid(), batchId: b1, chapter: 'Quadratic Equations', title: 'Formula Sheet & Solved Examples (PDF)', type: 'PDF / Drive', url: 'https://ncert.nic.in/', addedDate: shiftDate(-7) },
    { id: uid(), batchId: b1, chapter: 'Arithmetic Progressions', title: 'One-Shot Revision Lecture', type: 'Video', url: 'https://www.youtube.com/', addedDate: shiftDate(-3) },
    { id: uid(), batchId: b2, chapter: 'Current Electricity', title: 'Kirchhoff Law Practice Set', type: 'Worksheet', url: 'https://ncert.nic.in/', addedDate: shiftDate(-5) }
  ];

  // Sample Shareable Self-Grading MCQ Quiz
  a.quizzes = [
    {
      id: 'qz_quad',
      batchId: b1,
      title: 'Quadratics Quick Drill',
      durationMin: 10,
      createdAt: todayStr(),
      questions: [
        { q: 'For ax^2 + bx + c = 0, real and equal roots occur when:', opts: ['b^2 - 4ac > 0', 'b^2 - 4ac = 0', 'b^2 - 4ac < 0', 'a = 0'], ans: 1, exp: 'Discriminant D = b^2 - 4ac equals 0 for real and equal roots.' },
        { q: 'What are the roots of x^2 - 5x + 6 = 0?', opts: ['1 and 6', '-2 and -3', '2 and 3', '3 and 4'], ans: 2, exp: '(x - 2)(x - 3) = 0 gives x = 2 or x = 3.' },
        { q: 'Sum of the roots of 2x^2 - 8x + 6 = 0 is:', opts: ['4', '-4', '3', '8'], ans: 0, exp: 'Sum of roots = -b/a = -(-8)/2 = 4.' }
      ]
    }
  ];

  // Parent Call / PTM Log
  a.callLogs = [
    { id: uid(), studentId: 's3', date: shiftDate(-2), kind: 'Fee Promise', summary: 'Father said pending ₹2,500 will be cleared via UPI this Friday.', followUpDate: todayStr(), resolved: false },
    { id: uid(), studentId: 's7', date: shiftDate(-1), kind: 'PTM', summary: 'Discussed recent absences & Physics numericals; suggested extra revision.', followUpDate: shiftDate(3), resolved: false },
    { id: uid(), studentId: 's1', date: shiftDate(-6), kind: 'Praise', summary: 'Appreciated consistent attendance and 44/50 in Quadratics test.', followUpDate: '', resolved: true }
  ];
}

function shiftDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toDateStr(d);
}

/* ---------- v5 Helpers: Siblings, Leaves, Birthdays, Payroll, GST, CSV ---------- */
function normPhone(p) {
  return String(p || '').replace(/[^0-9]/g, '').slice(-10);
}
function getSiblings(student) {
  const a = acct();
  if (!a || !student) return [];
  const ph = normPhone(student.parentWhatsapp);
  if (!ph || ph.length < 7) return [];
  return a.students.filter((s) => s.id !== student.id && normPhone(s.parentWhatsapp) === ph);
}
function familyFeeSummary(student) {
  const members = [student, ...getSiblings(student)];
  const totalBalance = members.reduce((sum, m) => sum + studentFeeSummary(m).balance, 0);
  const totalNet = members.reduce((sum, m) => sum + studentFeeSummary(m).netFee, 0);
  return { members, totalBalance, totalNet };
}
function isOnApprovedLeave(studentId, dateStr) {
  const a = acct();
  if (!a || !Array.isArray(a.leaves)) return false;
  const ds = dateStr || todayStr();
  return a.leaves.some((lv) => lv.studentId === studentId && lv.approved !== false && lv.fromDate <= ds && lv.toDate >= ds);
}
function todaysBirthdays() {
  const a = acct();
  if (!a) return [];
  const md = todayStr().slice(5);
  return visibleStudents().filter((s) => s.dob && String(s.dob).slice(5) === md);
}
function pendingFollowUpCalls() {
  const a = acct();
  if (!a || !Array.isArray(a.callLogs)) return [];
  const today = todayStr();
  return a.callLogs.filter((c) => !c.resolved && c.followUpDate && c.followUpDate <= today);
}
function facultyMonthStats(staffId, ym) {
  const a = acct();
  const st = staffById(staffId);
  if (!a || !st) return { basePay: 0, lectureCount: 0, lecturePay: 0, gross: 0, paid: null };
  const targetYm = ym || monthKeyOf(todayStr());
  const basePay = st.payType === 'lecture' ? 0 : (Number(st.salary) || 0);
  const lecs = (a.lectures || []).filter((l) => l.staffId === staffId && monthKeyOf(l.date) === targetYm);
  const lectureCount = lecs.reduce((sum, l) => sum + (Number(l.count) || 1), 0);
  const lecturePay = lecs.reduce((sum, l) => sum + (Number(l.count) || 1) * (Number(l.rate) || Number(st.perLectureRate) || 0), 0);
  const gross = basePay + lecturePay;
  const paid = (a.payroll || []).find((p) => p.staffId === staffId && p.month === targetYm) || null;
  return { basePay, lectureCount, lecturePay, gross, paid, lectures: lecs };
}
function kitStockRemaining(itemId) {
  const a = acct();
  const it = (a.kitItems || []).find((x) => x.id === itemId);
  if (!it) return 0;
  const issued = (a.kitIssues || []).filter((x) => x.itemId === itemId && x.status === 'issued')
    .reduce((sum, x) => sum + (Number(x.qty) || 1), 0);
  return Math.max(0, (Number(it.totalStock) || 0) - issued);
}
function buildGstBreakdown(amount) {
  const s = (acct() && acct().settings) || {};
  const total = Number(amount) || 0;
  if (!s.gstEnabled) return { enabled: false, total, taxable: total, rate: 0, cgst: 0, sgst: 0, igst: 0, sac: s.sacCode || '9992', mode: s.gstMode || 'CGST+SGST' };
  const rate = Math.max(0, Number(s.gstRate) || 18);
  const taxable = Math.round((total / (1 + rate / 100)) * 100) / 100;
  const tax = Math.round((total - taxable) * 100) / 100;
  const half = Math.round((tax / 2) * 100) / 100;
  const isIgst = s.gstMode === 'IGST';
  return {
    enabled: true, total, taxable, rate, sac: s.sacCode || '9992', mode: s.gstMode || 'CGST+SGST',
    cgst: isIgst ? 0 : half,
    sgst: isIgst ? 0 : Math.round((tax - half) * 100) / 100,
    igst: isIgst ? tax : 0,
    taxTotal: tax
  };
}
function exportGstr1Csv(ym) {
  const targetYm = ym || monthKeyOf(todayStr());
  const rows = allPayments()
    .filter((p) => monthKeyOf(p.date) === targetYm)
    .map((p) => {
      const g = buildGstBreakdown(p.amount);
      return [
        p.receiptNo || '', p.date || '', p.studentName || '', g.sac,
        g.taxable.toFixed(2), `${g.rate}%`, g.cgst.toFixed(2), g.sgst.toFixed(2), g.igst.toFixed(2),
        g.total.toFixed(2), p.mode || ''
      ];
    });
  downloadCsv(`GSTR1-Summary-${targetYm}.csv`,
    ['Invoice No', 'Date', 'Recipient', 'SAC Code', 'Taxable Value', 'GST Rate', 'CGST', 'SGST', 'IGST', 'Total Invoice Value', 'Mode'],
    rows
  );
}
function parseCsvRows(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((l) => l.trim());
  return lines.map((line) => {
    const out = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        out.push(cur.trim()); cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  });
}


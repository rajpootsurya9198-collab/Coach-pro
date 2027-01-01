/* ============================================================
   COACHINGPRO v4 — AI Studio Engine & Option A Risk Radar
   Supports:
     1) Zero-Key Rule-Based Engine (always works offline)
     2) BYO Gemini API Key (localStorage ONLY — never exported/committed)
     3) Production Cloud Run Proxy Backend (Option C URL)
   Uses Gemini Interactions API (v1beta/interactions) with gemini-helium
   ============================================================ */

const AI_CONFIG_KEY = 'cp_ai_config_v1';

const AI_DEFAULT_CONFIG = {
  mode: 'byok', // 'byok' | 'proxy'
  apiKey: '',
  model: 'gemini-helium',
  proxyUrl: '',
  authToken: '',
  defaultLang: 'English'
};

function loadAiConfig() {
  try {
    const raw = SafeStorage.get(AI_CONFIG_KEY);
    if (!raw) return Object.assign({}, AI_DEFAULT_CONFIG);
    return Object.assign({}, AI_DEFAULT_CONFIG, JSON.parse(raw));
  } catch (e) {
    return Object.assign({}, AI_DEFAULT_CONFIG);
  }
}
function saveAiConfig(cfg) {
  SafeStorage.set(AI_CONFIG_KEY, JSON.stringify(cfg));
}
function clearAiKey() {
  const cfg = loadAiConfig();
  cfg.apiKey = '';
  saveAiConfig(cfg);
}
function isAiConfigured() {
  const cfg = loadAiConfig();
  if (cfg.mode === 'proxy') return Boolean(cfg.proxyUrl && cfg.proxyUrl.trim());
  return Boolean(cfg.apiKey && cfg.apiKey.trim());
}

function extractInteractionText(data) {
  if (!data || typeof data !== 'object') return '';
  if (typeof data.output_text === 'string' && data.output_text.trim()) return data.output_text.trim();
  const steps = Array.isArray(data.steps) ? data.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i] && steps[i].type === 'model_output' && Array.isArray(steps[i].content)) {
      const parts = steps[i].content.filter((c) => c && c.type === 'text' && c.text).map((c) => c.text);
      if (parts.length) return parts.join('\n').trim();
    }
  }
  return '';
}

async function callGemini({ prompt, systemInstruction = '', imageBase64 = null, imageMime = 'image/jpeg', modelOverride = null }) {
  const cfg = loadAiConfig();
  const model = modelOverride || cfg.model || 'gemini-helium';
  const input = imageBase64
    ? [
        { type: 'text', text: prompt },
        { type: 'image', data: imageBase64, mime_type: imageMime }
      ]
    : prompt;

  if (cfg.mode === 'proxy') {
    if (!cfg.proxyUrl) throw new Error('Backend proxy URL is not set in Settings → AI Configuration.');
    const endpoint = cfg.proxyUrl.replace(/\/+$/, '') + '/api/ai';
    const headers = { 'Content-Type': 'application/json' };
    if (cfg.authToken) headers['Authorization'] = `Bearer ${cfg.authToken}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model, system_instruction: systemInstruction, input })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Proxy error (${res.status})`);
    return data.text || extractInteractionText(data);
  }

  if (!cfg.apiKey) {
    throw new Error('No Gemini API key saved. Add your own key under AI Studio → Setup, or use the zero-key tools.');
  }
  const body = {
    model,
    store: false,
    input
  };
  if (systemInstruction) body.system_instruction = systemInstruction;

  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cfg.apiKey.trim(),
      'Api-Revision': '2026-05-20'
    },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data.error && (data.error.message || data.error.status)) || `Gemini API returned ${res.status}`;
    throw new Error(msg);
  }
  return extractInteractionText(data);
}

/* ---------- OPTION A: Zero-Key Student Risk & Churn Radar ---------- */
function computeStudentRisks() {
  const a = acct();
  if (!a) return [];
  const studs = visibleStudents();
  return studs.map((s) => {
    let score = 0;
    const reasons = [];
    const att = overallAttendanceStats(s.id);
    const recentPct = rangeAttendancePct(s.id, 6, 0);
    const priorPct = rangeAttendancePct(s.id, 13, 7);
    const f = studentFeeSummary(s);
    const hist = studentTestHistory(s.id);
    const batchHw = a.homework.filter((h) => h.batchId === s.batchId);
    const missedHw = batchHw.filter((h) => ((h.status && h.status[s.id]) || 'pending') !== 'done').length;

    const onLeave = (typeof isOnApprovedLeave === 'function') && isOnApprovedLeave(s.id, todayStr());
    if (att.total >= 3 && att.pct < 65 && !onLeave) { score += 32; reasons.push(`Low attendance (${att.pct}%)`); }
    else if (att.total >= 3 && att.pct < 78 && !onLeave) { score += 15; reasons.push(`Below target att (${att.pct}%)`); }
    else if (onLeave) { reasons.push('On approved leave today'); }

    if (recentPct !== null && priorPct !== null && (priorPct - recentPct) >= 20 && !onLeave) {
      score += 24; reasons.push(`Attendance dropped ${priorPct}%→${recentPct}%`);
    }
    if (!isTeacherMode()) {
      if (f.expired && f.balance > 0) { score += 26; reasons.push(`Overdue fee (${fmtMoney(f.balance)})`); }
      else if (f.status === 'partial') { score += 10; reasons.push(`Partial balance (${fmtMoney(f.balance)})`); }
    }
    if (hist.length > 0) {
      const last = hist[hist.length - 1];
      if (last.pct < 45) { score += 25; reasons.push(`Low test score (${last.pct}%)`); }
      if (hist.length >= 2 && (hist[hist.length - 2].pct - last.pct) >= 12) {
        score += 15; reasons.push(`Test drop (${hist[hist.length - 2].pct}%→${last.pct}%)`);
      }
    }
    if (missedHw >= 2) { score += 16; reasons.push(`${missedHw} pending homework`); }
    else if (missedHw === 1 && batchHw.length <= 2) { score += 8; reasons.push('1 pending homework'); }

    score = Math.min(100, score);
    const level = score >= 50 ? 'High Risk' : score >= 25 ? 'Watch' : 'Healthy';
    const action = f.expired && f.balance > 0
      ? 'Send polite fee reminder + call parent'
      : onLeave
        ? 'Share missed notes while on approved leave'
        : (recentPct !== null && priorPct !== null && priorPct - recentPct >= 20)
          ? 'Call parent to check recent absences'
          : hist.length && hist[hist.length - 1].pct < 50
            ? 'Schedule 15-min doubt revision slot'
            : missedHw >= 2
              ? 'Send homework checklist on WhatsApp'
              : 'Keep up the momentum';
    return {
      student: s,
      batchName: batchById(s.batchId)?.name || 'Unassigned',
      score,
      level,
      reasons,
      action,
      attPct: att.pct,
      missedHw,
      balance: f.balance,
      lastTestPct: hist.length ? hist[hist.length - 1].pct : null
    };
  }).sort((x, y) => y.score - x.score);
}

/* ---------- OPTION A: Zero-Key Local Data Q&A Fallback ---------- */
function buildCentreContextSummary() {
  const a = acct();
  const thisMonth = monthKeyOf(todayStr());
  const fin = monthFinancials(thisMonth);
  const risks = computeStudentRisks().filter((r) => r.level !== 'Healthy').slice(0, 8);
  const stuLines = visibleStudents().slice(0, 40).map((s) => {
    const f = studentFeeSummary(s);
    const att = overallAttendanceStats(s.id);
    const hist = studentTestHistory(s.id);
    const last = hist.length ? `${hist[hist.length - 1].pct}%` : 'none';
    return `- ${s.name} (${batchById(s.batchId)?.name || 'Unassigned'}): att=${att.pct}%, fee=${f.status}(bal ${f.balance}), lastTest=${last}`;
  });
  const weakAll = visibleBatches().map((b) => {
    const w = recurringWeakTopics(b.id, true).slice(0, 3).map((x) => `${x.topic}(${x.avgPct}%)`).join(', ');
    return `- ${b.name}: ${w || 'none'}`;
  });
  const leadsOpen = a.leads.filter((l) => !['Enrolled', 'Lost'].includes(l.status));
  return `Centre: ${a.name} | Date: ${todayStr()} | Currency: ${currency()}
Month (${monthLabel(thisMonth)}): Collected=${fin.collected}, Expenses=${fin.expenses}, NetProfit=${fin.profit}
Students (${visibleStudents().length}):
${stuLines.join('\n')}
Recurring Weak Topics by Batch:
${weakAll.join('\n')}
Open Enquiries (${leadsOpen.length}): ${leadsOpen.map((l) => `${l.name}(${l.status}, followUp=${l.followUpDate || '—'})`).join(', ') || 'none'}
At-Risk Students: ${risks.map((r) => `${r.student.name}[${r.level}:${r.score}]`).join(', ') || 'none'}`;
}

function answerDataLocally(question) {
  const q = String(question || '').toLowerCase();
  const a = acct();
  const thisMonth = monthKeyOf(todayStr());
  const fin = monthFinancials(thisMonth);

  if (/fee|pending|due|unpaid|balance|owe/.test(q)) {
    const list = a.students.map((s) => ({ s, f: studentFeeSummary(s) })).filter((x) => x.f.balance > 0);
    if (!list.length) return 'Everyone is paid up right now — zero pending fee balances!';
    const tot = list.reduce((sum, x) => sum + x.f.balance, 0);
    return `**${list.length} student(s)** have pending fees totaling **${fmtMoney(tot)}**:\n` +
      list.map((x) => `• ${x.s.name} — ${fmtMoney(x.f.balance)} (${x.f.status}${x.s.deadlineDate ? ', due ' + fmtDateShort(x.s.deadlineDate) : ''})`).join('\n');
  }
  if (/profit|revenue|expense|earn|money|income|collect/.test(q)) {
    const prevM = lastNMonths(2)[0];
    const pfin = monthFinancials(prevM);
    return `**${monthLabel(thisMonth)} Financials:**\n• Collected: ${fmtMoney(fin.collected)} (${fin.txCount} payments)\n• Expenses: ${fmtMoney(fin.expenses)}\n• Net Profit: ${fmtMoney(fin.profit)}\n\n**Last month (${monthLabel(prevM)}):** Collected ${fmtMoney(pfin.collected)}, Profit ${fmtMoney(pfin.profit)}.`;
  }
  if (/attend|absent|miss|drop|risk|churn/.test(q)) {
    const risks = computeStudentRisks().filter((r) => r.level !== 'Healthy');
    if (!risks.length) return 'All students look healthy right now — no attendance drops or high-risk flags!';
    return `**${risks.length} student(s) need attention:**\n` +
      risks.map((r) => `• ${r.student.name} (${r.level}, score ${r.score}) — ${r.reasons.join(', ')}. *Action:* ${r.action}`).join('\n');
  }
  if (/weak|topic|chapter|score|test|top|rank/.test(q)) {
    const lines = visibleBatches().map((b) => {
      const w = recurringWeakTopics(b.id, true).slice(0, 3);
      return `• **${b.name}:** ${w.length ? w.map((x) => `${x.topic} (${x.avgPct}% avg)`).join(', ') : 'No weak topics flagged yet'}`;
    });
    return `**Weak Topics Across Batches:**\n${lines.join('\n')}`;
  }
  if (/lead|enquir|demo|follow/.test(q)) {
    const open = a.leads.filter((l) => !['Enrolled', 'Lost'].includes(l.status));
    if (!open.length) return 'No open enquiries right now.';
    return `**${open.length} open enquiries:**\n` + open.map((l) => `• ${l.name} — ${l.status} (Follow-up: ${fmtDateShort(l.followUpDate)})`).join('\n');
  }
  return `Here's a quick snapshot for **${a.name}** (${monthLabel(thisMonth)}):\n• Students: ${visibleStudents().length} across ${visibleBatches().length} batches\n• Collected: ${fmtMoney(fin.collected)} | Expenses: ${fmtMoney(fin.expenses)} | Profit: ${fmtMoney(fin.profit)}\n• Pending fees: ${a.students.filter((s) => computeStatus(s) !== 'paid').length} students\n• Open enquiries: ${a.leads.filter((l) => !['Enrolled', 'Lost'].includes(l.status)).length}\n\n*Tip: Add a Gemini API key in AI Studio → Setup to ask complex open-ended questions!*`;
}

/* ---------- OPTION B: Voice Command Parser (zero-key fallback + Gemini) ---------- */
function parseVoiceCommandLocally(transcript) {
  const txt = String(transcript || '').trim();
  const low = txt.toLowerCase();
  const studs = visibleStudents();
  const actions = [];

  // Payment match: "record 2500 upi payment for diya"
  const payMatch = low.match(/(?:record|add|paid|pay)\s+(?:rs\.?|₹|inr)?\s*(\d+(?:\.\d+)?)\s*(upi|cash|bank|card)?\s*(?:payment|fee|fees)?\s*(?:for|from)\s+([a-z]+)/i);
  if (payMatch) {
    const amt = Number(payMatch[1]);
    const modeRaw = (payMatch[2] || 'UPI').toUpperCase();
    const mode = modeRaw === 'CASH' ? 'Cash' : modeRaw === 'BANK' ? 'Bank Transfer' : modeRaw === 'CARD' ? 'Card' : 'UPI';
    const stu = studs.find((s) => s.name.toLowerCase().includes(payMatch[3].toLowerCase()));
    if (stu && amt > 0) {
      actions.push({ type: 'payment', studentId: stu.id, studentName: stu.name, amount: amt, mode });
    }
  }

  // Attendance matches: "mark rohan absent", "aarav present", "diya late"
  const attRe = /\b([a-z]+)\s+(?:as\s+)?(present|absent|late)\b/gi;
  let m;
  while ((m = attRe.exec(low)) !== null) {
    const nameWord = m[1];
    if (['mark', 'set', 'all', 'make', 'is', 'was', 'today'].includes(nameWord)) continue;
    const stu = studs.find((s) => s.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(nameWord)));
    if (stu) actions.push({ type: 'attendance', studentId: stu.id, studentName: stu.name, status: m[2].toLowerCase() });
  }
  return actions;
}

function applyParsedVoiceActions(actions) {
  const a = acct();
  const applied = [];
  actions.forEach((act) => {
    const s = studentById(act.studentId);
    if (!s) return;
    if (act.type === 'attendance') {
      const ds = todayStr();
      if (!a.attendance[ds]) a.attendance[ds] = {};
      a.attendance[ds][s.id] = act.status;
      applied.push(`${s.name} marked ${act.status}`);
    } else if (act.type === 'payment' && Number(act.amount) > 0 && !isTeacherMode()) {
      const dur = Number(s.durationMonths) || 1;
      const dl = s.deadlineDate || addMonths(todayStr(), dur);
      const p = {
        id: uid(),
        receiptNo: formatReceiptNo(a),
        amount: Number(act.amount),
        date: todayStr(),
        mode: act.mode || 'UPI',
        periodMonths: dur,
        deadlineAfter: dl,
        note: 'Logged via Voice Command'
      };
      s.payments.push(p);
      s.paymentDate = todayStr();
      s.deadlineDate = dl;
      applied.push(`${fmtMoney(p.amount)} (${p.mode}) recorded for ${s.name}`);
    }
  });
  if (applied.length) DB.save();
  return applied;
}

/* ---------- OPTION B: Copywriter Local Fallback ---------- */
function draftSmartMessageLocally({ recipientName, type, tone, lang, detail }) {
  const a = acct();
  const prefix = lang === 'Hinglish' ? 'Namaste' : lang === 'Hindi' ? 'नमस्ते' : 'Dear';
  const closing = lang === 'Hinglish' ? 'Shukriya!' : lang === 'Hindi' ? 'धन्यवाद।' : 'Thank you.';
  const toneLine = tone === 'Urgent'
    ? (lang === 'Hinglish' ? 'Please ise aaj hi urgent priority par clear kar dein.' : 'Please treat this as urgent and resolve today.')
    : tone === 'Firm'
      ? (lang === 'Hinglish' ? 'Kindly pending update jaldi confirm karein.' : 'Kindly confirm and clear this at the earliest.')
      : tone === 'Friendly'
        ? (lang === 'Hinglish' ? 'Just a friendly reminder from our side!' : 'Just a quick, friendly check-in from our team!')
        : (lang === 'Hinglish' ? 'Aapse request hai ki samay par update dein.' : 'We kindly request your attention when convenient.');

  return `${prefix} ${recipientName || 'Parent'},\n\nRegarding ${type}: ${detail || 'your update from ' + a.name}.\n${toneLine}\n\n${closing}\n— ${a.name}`;
}

/* ---------- Helper to read uploaded image file to base64 ---------- */
function readImageAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const parts = dataUrl.split(',');
      if (parts.length < 2) return reject(new Error('Could not read image'));
      resolve({ base64: parts[1], mime: file.type || 'image/jpeg', preview: dataUrl });
    };
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

function safeJsonFromAi(text) {
  const cleaned = String(text || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const start = cleaned.indexOf('[');
  const startObj = cleaned.indexOf('{');
  if (start >= 0 && (startObj === -1 || start < startObj)) {
    const end = cleaned.lastIndexOf(']');
    if (end > start) return JSON.parse(cleaned.slice(start, end + 1));
  }
  if (startObj >= 0) {
    const end = cleaned.lastIndexOf('}');
    if (end > startObj) return JSON.parse(cleaned.slice(startObj, end + 1));
  }
  return JSON.parse(cleaned);
}

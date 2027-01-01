/* ============================================================
   COACHINGPRO v4 — AI Studio Views & Printable Register
   Tabs: Ask Data · Risk Radar · Worksheets · Photo OCR ·
         Smart Copywriter · Voice & Setup
   ============================================================ */

function renderAiStudio() {
  const configured = isAiConfigured();
  const cfg = loadAiConfig();
  const modeLabel = cfg.mode === 'proxy'
    ? (configured ? 'Cloud Run Proxy Connected' : 'Cloud Proxy Not Set')
    : (configured ? `Gemini Ready · ${cfg.model}` : 'Zero-Key Mode (Add Key for Full AI)');

  return `
  <div class="topbar">
    <div>
      <h1>AI Studio &amp; Insights</h1>
      <div class="subtitle">Risk Radar, smart Q&amp;A, worksheets, OCR scanner, copywriter &amp; voice entry</div>
    </div>
    <div class="topbar-actions">
      <span class="stamp ${configured ? 'stamp-paid' : 'stamp-partial'}">${esc(modeLabel)}</span>
      <button class="btn btn-ghost btn-sm" data-aitab="setup">${ic('key', 14)} AI Setup</button>
    </div>
  </div>

  <div class="tabbar">
    <div class="tab ${ui.aiTab === 'ask' ? 'active' : ''}" data-aitab="ask">Ask CoachingPro</div>
    <div class="tab ${ui.aiTab === 'risk' ? 'active' : ''}" data-aitab="risk">Risk Radar</div>
    <div class="tab ${ui.aiTab === 'worksheet' ? 'active' : ''}" data-aitab="worksheet">Worksheets</div>
    <div class="tab ${ui.aiTab === 'ocr' ? 'active' : ''}" data-aitab="ocr">Photo OCR</div>
    <div class="tab ${ui.aiTab === 'copy' ? 'active' : ''}" data-aitab="copy">Copywriter</div>
    <div class="tab ${ui.aiTab === 'voice' ? 'active' : ''}" data-aitab="voice">Voice Log</div>
    <div class="tab ${ui.aiTab === 'setup' ? 'active' : ''}" data-aitab="setup">AI Setup</div>
  </div>

  ${ui.aiTab === 'ask' ? renderAiAskTab() : ''}
  ${ui.aiTab === 'risk' ? renderAiRiskTab() : ''}
  ${ui.aiTab === 'worksheet' ? renderAiWorksheetTab() : ''}
  ${ui.aiTab === 'ocr' ? renderAiOcrTab() : ''}
  ${ui.aiTab === 'copy' ? renderAiCopyTab() : ''}
  ${ui.aiTab === 'voice' ? renderAiVoiceTab() : ''}
  ${ui.aiTab === 'setup' ? renderAiSetupTab() : ''}`;
}

function renderAiAskTab() {
  const starters = [
    'Who has pending fees and how much total?',
    'Which students are at risk or dropping attendance?',
    'Which topics are weakest across batches?',
    'Compare profit this month vs last month',
    'List open enquiry follow-ups'
  ];
  const msgs = ui.aiChat || [];
  return `
  <div class="card">
    <div class="card-title">
      <span class="ct-left">${ic('sparkles', 16)} Ask Anything About Your Centre</span>
      ${msgs.length ? `<button class="btn btn-ghost btn-xs" id="aiChatClear">Clear</button>` : ''}
    </div>
    <div class="pill-group section-gap">
      ${starters.map((q) => `<span class="pill" data-aiquick="${esc(q)}">${esc(q)}</span>`).join('')}
    </div>
    <div id="aiChatLog" style="display:grid;gap:10px;max-height:360px;overflow-y:auto;margin-bottom:14px;">
      ${msgs.length ? msgs.map((m) => `
        <div style="padding:12px 14px;border-radius:12px;background:${m.role === 'user' ? 'var(--brand-soft)' : 'var(--bg)'};border:1px solid ${m.role === 'user' ? '#C7D2FE' : 'var(--border)'};max-width:92%;margin-left:${m.role === 'user' ? 'auto' : '0'};">
          <div style="font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:${m.role === 'user' ? 'var(--brand)' : 'var(--ink-muted)'};margin-bottom:4px;">${m.role === 'user' ? 'You' : esc(m.source || 'CoachingPro AI')}</div>
          <div style="font-size:13.5px;white-space:pre-wrap;color:var(--ink);line-height:1.55;">${esc(m.text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</div>
        </div>
      `).join('') : emptyState(ic('sparkles', 28), 'Ask a question above', isAiConfigured() ? 'Connected to Gemini for open-ended insights.' : 'Works offline with instant built-in analytics — add a Gemini key in AI Setup for deep open-ended answers.')}
    </div>
    <form id="aiAskForm" style="display:flex;gap:8px;flex-wrap:wrap;">
      <input id="aiAskInput" class="input-inline" style="flex:1;min-width:220px;" placeholder="e.g. Who missed classes this month and owes fees?" required/>
      <button type="submit" class="btn btn-primary" ${ui.aiBusy ? 'disabled' : ''}>${ui.aiBusy ? 'Thinking…' : `${ic('send', 14)} Ask`}</button>
    </form>
  </div>`;
}

function renderAiRiskTab() {
  const all = computeStudentRisks();
  const filter = ui.aiRiskFilter || 'All';
  const high = all.filter((r) => r.level === 'High Risk').length;
  const watch = all.filter((r) => r.level === 'Watch').length;
  const healthy = all.filter((r) => r.level === 'Healthy').length;
  const shown = filter === 'All' ? all : all.filter((r) => r.level === filter);
  const ym = monthKeyOf(todayStr());

  return `
  <div class="grid grid-3 section-gap">
    ${statCard('High Risk', high, 'Immediate outreach advised', 'alert', 'danger')}
    ${statCard('Watch List', watch, 'Early warning signs', 'clock', 'warning')}
    ${statCard('Healthy', healthy, 'Attendance, fees & marks on track', 'checkSquare', 'success')}
  </div>
  <div class="filter-bar">
    <div class="pill-group">
      ${['All', 'High Risk', 'Watch', 'Healthy'].map((lv) => `<span class="pill ${filter === lv ? 'selected' : ''}" data-riskfilter="${lv}">${lv}</span>`).join('')}
    </div>
  </div>
  <div class="card">
    ${shown.length ? shown.map((r) => {
      const cls = r.level === 'High Risk' ? 'stamp-unpaid' : r.level === 'Watch' ? 'stamp-partial' : 'stamp-paid';
      const s = r.student;
      const msg = `Hello ${s.parentName || 'Parent'}, checking in from ${acct().name} regarding ${s.name} (${r.batchName}). ${r.reasons.join(', ')}. ${r.action}.`;
      return `<div class="list-row">
        <div class="who clickable" data-openstudent="${s.id}">
          <div class="avatar" style="${r.level === 'High Risk' ? 'background:var(--danger-soft);color:var(--danger);' : r.level === 'Watch' ? 'background:var(--warning-soft);color:var(--warning);' : ''}">${r.score}</div>
          <div style="min-width:0;flex:1;overflow-wrap:anywhere;">
            <div class="name">${esc(s.name)} <span style="font-size:12px;color:var(--ink-muted);font-weight:400;">· ${esc(r.batchName)}</span></div>
            <div class="submeta">${r.reasons.length ? esc(r.reasons.join(' · ')) : 'No risk signals detected'}</div>
            <div style="font-size:12px;color:var(--brand);font-weight:500;margin-top:2px;">Suggested: ${esc(r.action)}</div>
          </div>
        </div>
        <div class="row-actions">
          <span class="stamp ${cls}">${r.level}</span>
          <button class="btn btn-ghost btn-xs" data-progresspdf="${s.id}:${ym}">${ic('receipt', 12)} Progress PDF</button>
          ${s.parentWhatsapp ? `<a class="icon-btn wa" title="WhatsApp parent" href="${waLink(s.parentWhatsapp, msg)}" target="_blank" rel="noopener">${ic('wa', 14)}</a>` : ''}
        </div>
      </div>`;
    }).join('') : emptyState(ic('check', 26), 'No students in this group', '')}
  </div>`;
}

function renderAiWorksheetTab() {
  const batches = visibleBatches();
  const ws = ui.aiWorksheet || { batchId: (batches[0] && batches[0].id) || '', topic: '', difficulty: 'Board Exam', count: 10, lang: 'English', result: '', answers: '' };
  const selBatch = batchById(ws.batchId) || batches[0];
  const chapters = selBatch ? (selBatch.syllabus || []).map((c) => c.title) : [];

  return `
  <div class="grid grid-main-side">
    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('book', 16)} AI Worksheet &amp; Answer Key Generator</span></div>
      ${!isAiConfigured() ? `<div class="list-row" style="background:var(--warning-soft);border-color:var(--warning-border);margin-bottom:14px;"><span style="font-size:12.5px;color:#92400E;">Connect a Gemini API key in <strong>AI Setup</strong> to generate custom worksheets &amp; answer keys.</span><button class="btn btn-ghost btn-xs" data-aitab="setup">Open Setup</button></div>` : ''}
      <form id="aiWorksheetForm">
        <div class="field-row">
          <div class="field"><label>Batch</label>
            <select id="wsBatch">${batches.map((b) => `<option value="${b.id}" ${ws.batchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>
          </div>
          <div class="field"><label>Difficulty</label>
            <select id="wsDiff">
              ${['Easy / Warmup', 'Board Exam', 'JEE / Olympiad', 'Mixed Revision'].map((d) => `<option value="${d}" ${ws.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <label>Topic / Chapter</label>
          <input id="wsTopic" required placeholder="e.g. Quadratic Equations" value="${esc(ws.topic)}"/>
          ${chapters.length ? `<div class="pill-group" style="margin-top:6px;">${chapters.slice(0, 5).map((ch) => `<span class="var-chip" data-wschip="${esc(ch)}">${esc(ch)}</span>`).join('')}</div>` : ''}
        </div>
        <div class="field-row">
          <div class="field"><label>Questions</label><input id="wsCount" type="number" min="3" max="25" value="${ws.count || 10}"/></div>
          <div class="field"><label>Language</label>
            <select id="wsLang">${['English', 'Hinglish', 'Hindi'].map((l) => `<option value="${l}" ${ws.lang === l ? 'selected' : ''}>${l}</option>`).join('')}</select>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full" ${ui.aiBusy ? 'disabled' : ''}>${ui.aiBusy ? 'Generating Worksheet…' : `${ic('sparkles', 14)} Generate Worksheet + Answer Key`}</button>
      </form>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Preview &amp; Export</span>
        ${ws.result ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-ghost btn-xs" id="wsDownloadPdf">${ic('download', 12)} Worksheet PDF</button>
          <button class="btn btn-ghost btn-xs" id="wsDownloadKeyPdf">Answer Key PDF</button>
          <button class="btn btn-primary btn-xs" id="wsSaveHw">${ic('plus', 12)} Save as Homework</button>
        </div>` : ''}
      </div>
      ${ws.result
        ? `<div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:14px;max-height:420px;overflow-y:auto;white-space:pre-wrap;font-size:12.5px;line-height:1.6;">${esc(ws.result)}</div>`
        : emptyState(ic('book', 26), 'No worksheet yet', 'Pick a syllabus chapter and click Generate.')}
    </div>
  </div>`;
}

function renderAiOcrTab() {
  const ocr = ui.aiOcr || { mode: 'attendance', preview: '', rows: [], testId: (tests()[0] && tests()[0].id) || '', rawText: '' };
  const allTests = tests().filter((t) => visibleBatches().some((b) => b.id === t.batchId));
  return `
  <div class="grid grid-main-side">
    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('camera', 16)} Scan Register or Marks Photo (Gemini Vision OCR)</span></div>
      ${!isAiConfigured() ? `<div class="list-row" style="background:var(--warning-soft);border-color:var(--warning-border);margin-bottom:14px;"><span style="font-size:12.5px;color:#92400E;">Requires a Gemini API key or Cloud Run proxy in <strong>AI Setup</strong>.</span><button class="btn btn-ghost btn-xs" data-aitab="setup">Open Setup</button></div>` : ''}
      <div class="field-row">
        <div class="field"><label>Scan Type</label>
          <select id="ocrMode">
            <option value="attendance" ${ocr.mode === 'attendance' ? 'selected' : ''}>Attendance Sheet (Today)</option>
            <option value="marks" ${ocr.mode === 'marks' ? 'selected' : ''}>Test Marks Sheet</option>
          </select>
        </div>
        ${ocr.mode === 'marks' ? `<div class="field"><label>Target Test</label>
          <select id="ocrTestId">${allTests.map((t) => `<option value="${t.id}" ${ocr.testId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('') || '<option value="">Create a test first</option>'}</select>
        </div>` : ''}
      </div>
      <div class="field">
        <label>Upload or Snap Photo (JPG / PNG)</label>
        <input type="file" id="ocrFileInput" accept="image/*" capture="environment"/>
      </div>
      ${ocr.preview ? `<img src="${ocr.preview}" alt="Uploaded sheet preview" style="max-height:220px;border-radius:10px;border:1px solid var(--border);margin-bottom:12px;"/>` : ''}
      <button type="button" class="btn btn-primary btn-full" id="ocrRunBtn" ${(!ocr.base64 || ui.aiBusy) ? 'disabled' : ''}>${ui.aiBusy ? 'Scanning Photo…' : `${ic('camera', 14)} Extract Entries with AI`}</button>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Extracted Preview (${(ocr.rows || []).length})</span>
        ${(ocr.rows && ocr.rows.length) ? `<button class="btn btn-sage btn-xs" id="ocrApplyBtn">${ic('check', 12)} Apply to CoachingPro</button>` : ''}
      </div>
      ${(ocr.rows && ocr.rows.length) ? ocr.rows.map((r) => `<div class="list-row">
        <div>
          <div class="name">${esc(r.name || 'Unknown')} ${r.matchedName ? `<span class="pill-chip sage" style="margin-left:4px;">→ ${esc(r.matchedName)}</span>` : `<span class="pill-chip rust" style="margin-left:4px;">No match</span>`}</div>
          <div class="submeta">${ocr.mode === 'attendance' ? `Status: <strong>${esc(r.status || 'present')}</strong>` : `Score: <strong class="mono">${esc(r.score ?? '—')}</strong>`}</div>
        </div>
      </div>`).join('') : emptyState(ic('camera', 26), 'Waiting for photo scan', ocr.rawText ? ocr.rawText.slice(0, 140) : 'Upload a clear photo of your handwritten register or marks table.')}
    </div>
  </div>`;
}

function renderAiCopyTab() {
  const cp = ui.aiCopy || { recipientName: '', phone: '', type: 'Fee Reminder', tone: 'Polite', lang: 'English', detail: '', output: '' };
  const studs = visibleStudents();
  return `
  <div class="grid grid-main-side">
    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('wa', 16)} Smart WhatsApp Copywriter</span></div>
      <form id="aiCopyForm">
        <div class="field-row">
          <div class="field"><label>Pick Student (optional)</label>
            <select id="cpStudentPick">
              <option value="">— Custom recipient —</option>
              ${studs.map((s) => `<option value="${s.id}" ${cp.studentId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Recipient Name</label><input id="cpName" value="${esc(cp.recipientName)}" placeholder="e.g. Meera Patel"/></div>
        </div>
        <div class="field-row-3">
          <div class="field"><label>Message Type</label>
            <select id="cpType">
              ${['Fee Reminder', 'Absence Alert', 'Demo Follow-up', 'Test Praise', 'Weak Topic Note', 'Holiday Notice'].map((t) => `<option value="${t}" ${cp.type === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Tone</label>
            <select id="cpTone">
              ${['Polite', 'Friendly', 'Firm', 'Urgent'].map((t) => `<option value="${t}" ${cp.tone === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Language</label>
            <select id="cpLang">
              ${['English', 'Hinglish', 'Hindi'].map((l) => `<option value="${l}" ${cp.lang === l ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field"><label>Details / Context</label><textarea id="cpDetail" rows="2" placeholder="e.g. ₹2,500 due for December, 3 days overdue...">${esc(cp.detail)}</textarea></div>
        <button type="submit" class="btn btn-primary btn-full" ${ui.aiBusy ? 'disabled' : ''}>${ui.aiBusy ? 'Drafting…' : `${ic('sparkles', 14)} Rewrite Message`}</button>
      </form>
    </div>
    <div class="card">
      <div class="card-title">Drafted Message</div>
      ${cp.output ? `
        <textarea id="cpOutput" rows="8" style="width:100%;padding:12px;border:1px solid var(--border);border-radius:10px;background:var(--bg);font-size:13px;line-height:1.6;">${esc(cp.output)}</textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          <button class="btn btn-ghost btn-sm" id="cpCopyBtn">${ic('copy', 14)} Copy</button>
          <a class="btn btn-wa btn-sm" href="${waLink(cp.phone || '', cp.output)}" target="_blank" rel="noopener">${ic('wa', 14)} Open in WhatsApp</a>
        </div>
      ` : emptyState(ic('send', 26), 'Ready to write', 'Works offline using smart templates, or uses Gemini when a key is connected.')}
    </div>
  </div>`;
}

function renderAiVoiceTab() {
  const v = ui.aiVoice || { transcript: '', listening: false, parsed: [] };
  const speechOk = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  return `
  <div class="card">
    <div class="card-title"><span class="ct-left">${ic('mic', 16)} Voice-to-Action Command Bar</span></div>
    <p style="font-size:13px;color:var(--ink-muted);margin:0 0 14px;">Speak or type natural commands like: <em>"Mark Rohan absent, Sneha late, and record 2500 UPI payment for Diya"</em>.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
      <button type="button" class="btn ${v.listening ? 'btn-rust' : 'btn-primary'}" id="voiceMicBtn" ${speechOk ? '' : 'disabled'}>${ic('mic', 15)} ${v.listening ? 'Stop Listening' : (speechOk ? 'Start Voice Input' : 'Mic Unavailable in Browser')}</button>
      <input id="voiceTextInput" class="input-inline" style="flex:1;min-width:240px;" placeholder="Or type command here..." value="${esc(v.transcript)}"/>
      <button type="button" class="btn btn-ghost" id="voiceParseBtn">Parse Actions</button>
    </div>
    ${v.parsed && v.parsed.length ? `
      <div style="margin-top:14px;">
        <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-muted);margin-bottom:8px;">Confirm Actions (${v.parsed.length})</div>
        ${v.parsed.map((act) => `<div class="list-row">
          <div>
            <div class="name">${esc(act.studentName)}</div>
            <div class="submeta">${act.type === 'attendance' ? `Mark attendance: <strong>${esc(act.status)}</strong> (${fmtDate(todayStr())})` : `Record payment: <strong class="mono">${fmtMoney(act.amount)}</strong> (${esc(act.mode)})`}</div>
          </div>
          <span class="stamp stamp-partial">${esc(act.type)}</span>
        </div>`).join('')}
        <button type="button" class="btn btn-sage" id="voiceApplyBtn" style="margin-top:12px;">${ic('check', 14)} Confirm &amp; Apply All</button>
      </div>
    ` : emptyState(ic('mic', 24), 'No parsed actions yet', 'Works offline for common attendance & payment phrases, or uses Gemini when connected.')}
  </div>`;
}

function renderAiSetupTab() {
  const cfg = loadAiConfig();
  return `
  <div class="grid grid-2">
    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('key', 16)} AI Connection Mode</span></div>
      <p style="font-size:12.5px;color:var(--ink-muted);margin:0 0 14px;">Your key is stored <strong>only in this browser</strong> (<code>localStorage</code>) — it is never committed to GitHub or included in JSON backups.</p>
      <form id="aiSetupForm">
        <div class="field">
          <label>Mode</label>
          <select id="aiModeSel">
            <option value="byok" ${cfg.mode === 'byok' ? 'selected' : ''}>Bring Your Own Gemini API Key (Testing Phase)</option>
            <option value="proxy" ${cfg.mode === 'proxy' ? 'selected' : ''}>Cloud Run Backend Proxy URL (Production)</option>
          </select>
        </div>
        ${cfg.mode === 'byok' ? `
          <div class="field">
            <label>Gemini API Key</label>
            <input id="aiKeyInput" type="password" placeholder="Paste key from Google AI Studio" value="${esc(cfg.apiKey)}"/>
            <div class="field-hint">Get a free key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>.</div>
          </div>
          <div class="field">
            <label>Model</label>
            <select id="aiModelSel">
              <option value="gemini-helium" ${cfg.model === 'gemini-helium' ? 'selected' : ''}>gemini-helium (Recommended — fast &amp; multimodal)</option>
              <option value="gemini-3.5-flash-lite" ${cfg.model === 'gemini-3.5-flash-lite' ? 'selected' : ''}>gemini-3.5-flash-lite (Fastest / lowest cost)</option>
            </select>
          </div>
        ` : `
          <div class="field">
            <label>Cloud Run Proxy Base URL</label>
            <input id="aiProxyUrl" type="url" placeholder="https://coachingpro-api-xxxx.run.app" value="${esc(cfg.proxyUrl)}"/>
          </div>
          <div class="field">
            <label>Auth Bearer Token (Firebase ID Token)</label>
            <input id="aiProxyToken" type="password" placeholder="Optional during local testing" value="${esc(cfg.authToken)}"/>
          </div>
        `}
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="submit" class="btn btn-primary">Save AI Settings</button>
          <button type="button" class="btn btn-ghost" id="aiTestBtn">Test Connection</button>
          ${cfg.apiKey ? `<button type="button" class="btn btn-rust" id="aiClearKeyBtn">Clear Key</button>` : ''}
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-title"><span class="ct-left">${ic('cloud', 16)} Option C Production Backend</span></div>
      <p style="font-size:13px;color:var(--ink-soft);margin:0 0 10px;">A ready-to-deploy <strong>Google Cloud Run + Firebase</strong> backend lives inside <code>backend/</code> in your repository:</p>
      <div class="list-row"><span class="submeta">AI Proxy</span><span class="pill-chip brand">Express + @google/genai</span></div>
      <div class="list-row"><span class="submeta">Auth</span><span class="pill-chip">Firebase Admin ID Token</span></div>
      <div class="list-row"><span class="submeta">Database Rules</span><span class="pill-chip sage">backend/firestore.rules</span></div>
      <div class="list-row"><span class="submeta">Container</span><span class="pill-chip">backend/Dockerfile</span></div>
      <p class="field-hint" style="margin-top:12px;">Keep <code>GEMINI_API_KEY</code> as a Cloud Run secret/env var so no browser user ever sees your key in production.</p>
    </div>
  </div>`;
}

/* ---------- OPTION A: Printable A4 Monthly Attendance Register ---------- */
function openPrintableRegister(batchId, year, month) {
  const b = batchById(batchId);
  const studs = studentsInBatch(batchId);
  if (!b || !studs.length) { toast('Add students to this batch first', 'error'); return; }
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const ym = `${year}-${String(month + 1).padStart(2, '0')}`;
  const a = acct();

  const headerDays = Array.from({ length: daysInMonth }, (_, i) => `<th>${i + 1}</th>`).join('');
  const bodyRows = studs.map((s) => {
    let p = 0, ab = 0, l = 0;
    const cells = Array.from({ length: daysInMonth }, (_, i) => {
      const ds = `${ym}-${String(i + 1).padStart(2, '0')}`;
      if (isHoliday(ds, batchId)) return `<td class="hol">H</td>`;
      const v = a.attendance[ds] ? a.attendance[ds][s.id] : '';
      if (v === 'present') { p++; return `<td class="p">P</td>`; }
      if (v === 'absent') { ab++; return `<td class="a">A</td>`; }
      if (v === 'late') { l++; return `<td class="l">L</td>`; }
      return `<td></td>`;
    }).join('');
    const tot = p + ab + l;
    const pct = tot ? Math.round(((p + l * 0.5) / tot) * 100) : 0;
    return `<tr><td class="mono">${esc(s.rollNo || '—')}</td><td class="nm">${esc(s.name)}</td>${cells}<td>${p}</td><td>${ab}</td><td>${l}</td><td><strong>${pct}%</strong></td></tr>`;
  }).join('');

  const w = window.open('', '_blank');
  if (!w) { toast('Pop-up blocked — allow pop-ups to print register', 'error'); return; }
  w.document.write(`<!DOCTYPE html><html><head><title>Attendance Register — ${esc(b.name)} (${ym})</title>
    <style>
      body{font-family:Inter,Arial,sans-serif;padding:18px;color:#0f172a;}
      h1{font-size:18px;margin:0 0 2px;} p{font-size:12px;color:#475569;margin:0 0 12px;}
      table{border-collapse:collapse;width:100%;font-size:10px;}
      th,td{border:1px solid #cbd5e1;padding:3px;text-align:center;}
      th{background:#f1f5f9;font-weight:700;}
      td.nm{text-align:left;white-space:nowrap;padding:3px 6px;font-weight:600;}
      td.p{color:#059669;font-weight:700;} td.a{color:#dc2626;font-weight:700;background:#fef2f2;}
      td.l{color:#d97706;font-weight:700;} td.hol{background:#e2e8f0;color:#475569;}
      @media print{@page{size:landscape;margin:8mm;} button{display:none;}}
    </style></head><body>
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <div><h1>${esc(a.name)} — Monthly Attendance Register</h1><p>${esc(b.name)} · ${esc(monthLabel(ym))} · P=Present, A=Absent, L=Late, H=Holiday</p></div>
      <button onclick="window.print()" style="padding:7px 14px;cursor:pointer;">Print / Save PDF</button>
    </div>
    <table><thead><tr><th>Roll</th><th>Student</th>${headerDays}<th>P</th><th>A</th><th>L</th><th>%</th></tr></thead><tbody>${bodyRows}</tbody></table>
  </body></html>`);
  w.document.close();
}

/* ============================================================
   COACHINGPRO v3 — Branded PDF Reports, Fee Receipts & UPI QR
   Slate-900 (#0F172A) & Indigo (#4F46E5) styling
   ============================================================ */

function generateQrDataUrl(text, cellSize = 4, margin = 2) {
  if (!text || typeof window.qrcode !== 'function') return null;
  try {
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    const size = (count + margin * 2) * cellSize;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#0F172A';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect((c + margin) * cellSize, (r + margin) * cellSize, cellSize, cellSize);
        }
      }
    }
    return canvas.toDataURL('image/png');
  } catch (e) {
    return null;
  }
}

function buildTestReportPdf(test, student, topicResults, weak, strong, aiFeedback = '') {
  const { jsPDF } = window.jspdf;
  const a = acct();
  const b = batchById(test.batchId);
  const doc = new jsPDF();
  const pw = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pw, 34, 'F');
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 32, pw, 2.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont(undefined, 'bold');
  doc.text(a.name, 14, 15);
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(165, 180, 252);
  doc.text('STUDENT TEST PERFORMANCE REPORT', 14, 23);
  if (a.settings.phone) {
    doc.setTextColor(203, 213, 225);
    doc.text(a.settings.phone, pw - 14, 15, { align: 'right' });
  }
  if (a.settings.address) {
    doc.text(String(a.settings.address).slice(0, 48), pw - 14, 23, { align: 'right' });
  }

  let y = 46;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y - 5, pw - 28, 26, 3, 3, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11.5);
  doc.setFont(undefined, 'bold');
  doc.text(student.name, 20, y + 3);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Batch: ${b ? b.name : 'Unassigned'}${student.rollNo ? '  |  Roll: ' + student.rollNo : ''}`, 20, y + 10);
  doc.text(`Test: ${test.name}  |  Date: ${fmtDate(test.date)}`, 20, y + 16);

  const totalScore = topicResults.reduce((s, r) => s + r.score, 0);
  const totalMax = topicResults.reduce((s, r) => s + r.max, 0);
  const overallPct = totalMax ? Math.round((totalScore / totalMax) * 100) : 0;

  doc.setFontSize(16);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`${totalScore} / ${totalMax}`, pw - 20, y + 6, { align: 'right' });
  doc.setFontSize(10);
  if (overallPct >= 80) doc.setTextColor(5, 150, 105);
  else if (overallPct < 50) doc.setTextColor(220, 38, 38);
  else doc.setTextColor(79, 70, 229);
  doc.text(`${overallPct}% Overall`, pw - 20, y + 14, { align: 'right' });

  y += 32;
  doc.setFontSize(9.5);
  doc.setFillColor(15, 23, 42);
  doc.setTextColor(255, 255, 255);
  doc.rect(14, y, pw - 28, 9, 'F');
  doc.text('Topic', 18, y + 6);
  doc.text('Marks', pw - 74, y + 6);
  doc.text('Score %', pw - 48, y + 6);
  doc.text('Status', pw - 28, y + 6);
  y += 9;

  topicResults.forEach((r) => {
    const rc = r.status === 'weak' ? [254, 242, 242] : r.status === 'strong' ? [236, 253, 245] : [248, 250, 252];
    doc.setFillColor(rc[0], rc[1], rc[2]);
    doc.rect(14, y, pw - 28, 8.5, 'F');
    doc.setTextColor(15, 23, 42);
    doc.setFont(undefined, 'normal');
    doc.text(String(r.name).slice(0, 38), 18, y + 5.8);
    doc.text(`${r.score}/${r.max}`, pw - 74, y + 5.8);
    doc.text(`${r.pct}%`, pw - 48, y + 5.8);
    doc.setFont(undefined, 'bold');
    doc.text(r.status.toUpperCase(), pw - 28, y + 5.8);
    y += 8.5;
  });

  y += 12;
  if (weak.length) {
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(220, 38, 38);
    doc.text('Topics Needing Extra Attention', 14, y);
    y += 7;
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(51, 65, 85);
    weak.forEach((w) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFont(undefined, 'bold');
      doc.text(`• ${w.name} (${w.pct}%)`, 18, y);
      doc.setFont(undefined, 'normal');
      y += 5.5;
      doc.text('  Recommend extra worksheet practice and doubt-clearing with faculty.', 18, y);
      y += 7;
    });
  }

  if (strong.length) {
    if (y > 258) { doc.addPage(); y = 20; }
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(5, 150, 105);
    doc.text('Strong Areas', 14, y);
    y += 7;
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(51, 65, 85);
    strong.forEach((s) => {
      if (y > 274) { doc.addPage(); y = 20; }
      doc.text(`• ${s.name} (${s.pct}%)`, 18, y);
      y += 6;
    });
  }

  if (aiFeedback) {
    if (y > 235) { doc.addPage(); y = 20; }
    y += 4;
    doc.setFontSize(11.5);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(79, 70, 229);
    doc.text('Personalized 2-Week Study Plan & Parent Notes', 14, y);
    y += 6.5;
    doc.setFontSize(9.5);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(30, 41, 59);
    const wrapped = doc.splitTextToSize(String(aiFeedback), pw - 28);
    wrapped.forEach((line) => {
      if (y > 276) { doc.addPage(); y = 20; }
      doc.text(line, 14, y);
      y += 5;
    });
  }

  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated by CoachingPro on ${fmtDate(todayStr())}`, 14, 285);
  return doc.output('blob');
}

function buildFeeReceiptPdf(student, payment) {
  const { jsPDF } = window.jspdf;
  const a = acct();
  const b = batchById(student.batchId);
  const f = studentFeeSummary(student);
  const doc = new jsPDF({ format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pw, 36, 'F');
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 34, pw, 2.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(19);
  doc.setFont(undefined, 'bold');
  doc.text(a.name, 16, 16);
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'normal');
  const gst = (typeof buildGstBreakdown === 'function') ? buildGstBreakdown(payment.amount) : { enabled: false };
  doc.setTextColor(165, 180, 252);
  doc.text(gst.enabled ? `TAX INVOICE (SAC ${gst.sac})` : 'FEE PAYMENT RECEIPT', 16, 24);
  if (gst.enabled && a.settings.gstin) {
    doc.setTextColor(203, 213, 225);
    doc.text(`GSTIN: ${String(a.settings.gstin).slice(0, 24)}`, 16, 30);
  } else if (a.settings.tagline) {
    doc.setTextColor(203, 213, 225);
    doc.text(String(a.settings.tagline).slice(0, 50), 16, 30);
  }
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text(`${gst.enabled ? 'Invoice' : 'Receipt'} #${payment.receiptNo || '—'}`, pw - 16, 16, { align: 'right' });
  doc.setFont(undefined, 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`Date: ${fmtDate(payment.date)}`, pw - 16, 23, { align: 'right' });
  if (a.settings.phone) doc.text(`Ph: ${a.settings.phone}`, pw - 16, 30, { align: 'right' });

  let y = 50;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(16, y - 6, pw - 32, 30, 3, 3, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text(student.name, 22, y + 2);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Batch: ${b ? b.name : 'Unassigned'}`, 22, y + 10);
  doc.text(`Roll No: ${student.rollNo || '—'}   |   Parent: ${student.parentName || '—'}`, 22, y + 17);

  doc.setFont(undefined, 'bold');
  doc.setTextColor(79, 70, 229);
  doc.text(`Payment Mode: ${payment.mode || 'Cash'}`, pw - 22, y + 4, { align: 'right' });
  doc.setFont(undefined, 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Period: ${payment.periodMonths || 1} month(s)`, pw - 22, y + 11, { align: 'right' });
  doc.text(`Valid Until: ${fmtDate(payment.deadlineAfter || student.deadlineDate)}`, pw - 22, y + 18, { align: 'right' });

  y += 38;
  doc.setFillColor(15, 23, 42);
  doc.rect(16, y, pw - 32, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'bold');
  doc.text('Description', 21, y + 6);
  doc.text('Amount', pw - 21, y + 6, { align: 'right' });
  y += 9;

  const lineRow = (label, val, bold = false, tint = false) => {
    if (tint) {
      doc.setFillColor(238, 242, 255);
      doc.rect(16, y, pw - 32, 9.5, 'F');
    } else {
      doc.setDrawColor(226, 232, 240);
      doc.line(16, y + 9.5, pw - 16, y + 9.5);
    }
    doc.setFont(undefined, bold ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9.8);
    doc.text(label, 21, y + 6.4);
    doc.text(val, pw - 21, y + 6.4, { align: 'right' });
    y += 9.5;
  };

  lineRow('Course / Tuition Fee', fmtMoneyPdf(f.gross));
  if (f.discount > 0) lineRow('Scholarship / Discount', `- ${fmtMoneyPdf(f.discount)}`);
  lineRow('Net Payable Fee', fmtMoneyPdf(f.netFee), true);
  if (gst.enabled) {
    lineRow(`Taxable Value (Excl. ${gst.rate}% GST)`, fmtMoneyPdf(gst.taxable));
    if (gst.mode === 'IGST') lineRow(`IGST @ ${gst.rate}%`, fmtMoneyPdf(gst.igst));
    else {
      lineRow(`CGST @ ${gst.rate / 2}%`, fmtMoneyPdf(gst.cgst));
      lineRow(`SGST @ ${gst.rate / 2}%`, fmtMoneyPdf(gst.sgst));
    }
  }
  lineRow(`Paid This ${gst.enabled ? 'Invoice' : 'Receipt'} (${payment.mode || 'Cash'})`, fmtMoneyPdf(payment.amount), true, true);
  lineRow('Total Paid to Date', fmtMoneyPdf(f.totalPaid));
  lineRow('Remaining Balance Due', fmtMoneyPdf(f.balance), true);

  if (payment.note) {
    y += 7;
    doc.setFontSize(9.5);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`Note: ${String(payment.note).slice(0, 110)}`, 16, y);
    y += 5;
  }

  y += 14;
  const isPaid = f.balance === 0;
  const stampText = isPaid ? 'PAID IN FULL' : 'PARTIAL PAYMENT';
  doc.setDrawColor(isPaid ? 5 : 217, isPaid ? 150 : 119, isPaid ? 105 : 6);
  doc.setLineWidth(0.7);
  doc.roundedRect(16, y, 52, 13, 2, 2, 'D');
  doc.setTextColor(isPaid ? 5 : 217, isPaid ? 150 : 119, isPaid ? 105 : 6);
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'bold');
  doc.text(stampText, 42, y + 8.3, { align: 'center' });

  if (a.settings.upiId && f.balance > 0) {
    const uri = upiUri(f.balance, `${student.name} balance fee`);
    const qrData = generateQrDataUrl(uri, 4, 2);
    if (qrData) {
      doc.addImage(qrData, 'PNG', pw - 52, y - 4, 34, 34);
      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Scan to pay balance', pw - 35, y + 34, { align: 'center' });
      doc.text(a.settings.upiId, pw - 35, y + 38.5, { align: 'center' });
    }
  }

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(16, 266, pw - 16, 266);
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  if (a.settings.address) doc.text(String(a.settings.address), 16, 273);
  doc.text('This is a computer-generated receipt.', 16, 279);
  doc.text('Authorized Signatory', pw - 16, 273, { align: 'right' });

  return doc.output('blob');
}

function buildMonthlyProgressCardPdf(studentId, ym) {
  const { jsPDF } = window.jspdf;
  const a = acct();
  const s = studentById(studentId);
  if (!a || !s) throw new Error('Student not found');
  const b = batchById(s.batchId);
  const targetYm = ym || monthKeyOf(todayStr());
  const [yr, mo] = targetYm.split('-').map(Number);
  const att = monthAttendanceStats(s.id, yr, mo - 1);
  const overall = overallAttendanceStats(s.id);
  const f = studentFeeSummary(s);
  const hist = studentTestHistory(s.id);
  const recentTests = hist.slice(-5).reverse();
  const weakRec = recurringWeakTopics(s.id, false).slice(0, 5);
  const batchHw = (a.homework || []).filter((h) => h.batchId === s.batchId);
  const hwDone = batchHw.filter((h) => ((h.status && h.status[s.id]) || 'pending') === 'done').length;
  const hwPct = batchHw.length ? Math.round((hwDone / batchHw.length) * 100) : 100;
  const risk = (typeof computeStudentRisks === 'function')
    ? computeStudentRisks().find((r) => r.student.id === s.id)
    : null;

  const doc = new jsPDF({ format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pw, 35, 'F');
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 33, pw, 2.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont(undefined, 'bold');
  doc.text(a.name, 14, 15);
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(165, 180, 252);
  doc.text(`MONTHLY PROGRESS CARD  |  ${monthLabel(targetYm).toUpperCase()}`, 14, 24);
  if (a.settings.phone) {
    doc.setTextColor(203, 213, 225);
    doc.text(a.settings.phone, pw - 14, 15, { align: 'right' });
  }
  doc.text(`Issued: ${fmtDate(todayStr())}`, pw - 14, 24, { align: 'right' });

  // Student Card
  let y = 46;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y - 4, pw - 28, 24, 3, 3, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.text(s.name, 20, y + 4);
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Batch: ${b ? b.name : 'Unassigned'}${s.rollNo ? '  |  Roll: ' + s.rollNo : ''}${s.classLevel ? '  |  ' + s.classLevel : ''}`, 20, y + 11.5);
  doc.text(`Parent: ${s.parentName || '—'}${s.parentWhatsapp ? '  |  Ph: ' + s.parentWhatsapp : ''}`, 20, y + 17);

  if (risk) {
    const badgeColor = risk.level === 'High Risk' ? [220, 38, 38] : risk.level === 'Watch' ? [217, 119, 6] : [5, 150, 105];
    doc.setTextColor(badgeColor[0], badgeColor[1], badgeColor[2]);
    doc.setFont(undefined, 'bold');
    doc.setFontSize(10);
    doc.text(`Status: ${risk.level}`, pw - 20, y + 6, { align: 'right' });
    doc.setFont(undefined, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Risk Score: ${risk.score}/100`, pw - 20, y + 12, { align: 'right' });
  }

  // KPI Boxes
  y += 30;
  const boxW = (pw - 28 - 9) / 4;
  const kpis = [
    { label: 'MONTH ATTENDANCE', val: att.total ? `${att.pct}%` : '—', sub: `${att.present}P / ${att.absent}A / ${att.late}L` },
    { label: 'OVERALL ATT.', val: overall.total ? `${overall.pct}%` : '—', sub: `${overall.total} sessions` },
    { label: 'HOMEWORK DONE', val: batchHw.length ? `${hwPct}%` : '—', sub: `${hwDone}/${batchHw.length} completed` },
    { label: 'LATEST TEST', val: hist.length ? `${hist[hist.length - 1].pct}%` : '—', sub: hist.length ? hist[hist.length - 1].name.slice(0, 18) : 'No tests yet' }
  ];
  kpis.forEach((k, idx) => {
    const x = 14 + idx * (boxW + 3);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, boxW, 24, 2.5, 2.5, 'FD');
    doc.setFontSize(6.8);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 4, y + 6.5);
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text(k.val, x + 4, y + 15.5);
    doc.setFontSize(7.2);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(k.sub, x + 4, y + 21);
  });

  // Recent Test Scores Table
  y += 34;
  doc.setFontSize(11);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Recent Test Performance', 14, y);
  y += 5;
  doc.setFillColor(15, 23, 42);
  doc.rect(14, y, pw - 28, 8.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text('Test Name', 18, y + 5.7);
  doc.text('Date', pw - 78, y + 5.7);
  doc.text('Marks', pw - 48, y + 5.7);
  doc.text('Score %', pw - 18, y + 5.7, { align: 'right' });
  y += 8.5;

  if (recentTests.length) {
    recentTests.forEach((t, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 250 : 255, idx % 2 === 0 ? 252 : 255);
      doc.rect(14, y, pw - 28, 8.5, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.line(14, y + 8.5, pw - 14, y + 8.5);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(String(t.name).slice(0, 42), 18, y + 5.8);
      doc.text(fmtDateShort(t.date), pw - 78, y + 5.8);
      doc.text(`${t.total}/${t.maxTotal}`, pw - 48, y + 5.8);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(t.pct >= 80 ? 5 : t.pct < 50 ? 220 : 79, t.pct >= 80 ? 150 : t.pct < 50 ? 38 : 70, t.pct >= 80 ? 105 : t.pct < 50 ? 38 : 229);
      doc.text(`${t.pct}%`, pw - 18, y + 5.8, { align: 'right' });
      y += 8.5;
    });
  } else {
    doc.setFont(undefined, 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('No test scores recorded yet for this student.', 18, y + 7);
    y += 12;
  }

  // Recurring Weak Topics
  y += 10;
  doc.setFontSize(11);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Focus Topics for Revision', 14, y);
  y += 6;
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'normal');
  if (weakRec.length) {
    weakRec.forEach((w) => {
      doc.setTextColor(220, 38, 38);
      doc.text(`• ${w.topic}`, 18, y);
      doc.setTextColor(71, 85, 105);
      doc.text(`Average ${w.avgPct}% across ${w.hits} test(s)`, 96, y);
      y += 6;
    });
  } else {
    doc.setTextColor(5, 150, 105);
    doc.text('• No recurring weak topics flagged — great consistency!', 18, y);
    y += 6;
  }

  // Fee Status Snapshot (Owner mode only)
  if (!isTeacherMode()) {
    y += 8;
    doc.setFillColor(238, 242, 255);
    doc.setDrawColor(199, 210, 254);
    doc.roundedRect(14, y, pw - 28, 22, 2.5, 2.5, 'FD');
    doc.setFontSize(9.5);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Fee Account Summary', 20, y + 7.5);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(`Net Fee: ${fmtMoneyPdf(f.netFee)}   |   Paid: ${fmtMoneyPdf(f.totalPaid)}   |   Balance Due: ${fmtMoneyPdf(f.balance)}`, 20, y + 15);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(f.status === 'paid' ? 5 : f.status === 'partial' ? 217 : 220, f.status === 'paid' ? 150 : f.status === 'partial' ? 119 : 38, f.status === 'paid' ? 105 : f.status === 'partial' ? 6 : 38);
    doc.text(f.status.toUpperCase(), pw - 20, y + 11.5, { align: 'right' });
    y += 30;
  } else {
    y += 10;
  }

  // Mentor Remarks
  doc.setFontSize(10.5);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Mentor Remarks & Recommended Next Step', 14, y);
  y += 6;
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, pw - 28, 26, 2.5, 2.5, 'D');
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(51, 65, 85);
  const remark = risk ? `${risk.action}. ${risk.reasons.length ? 'Key signals: ' + risk.reasons.join('; ') + '.' : 'Attendance and academic progress are on track.'}` : 'Consistent effort appreciated. Keep practicing daily.';
  doc.text(doc.splitTextToSize(remark, pw - 38), 19, y + 8);

  // Signatures
  doc.setDrawColor(203, 213, 225);
  doc.line(18, 268, 72, 268);
  doc.line(pw - 72, 268, pw - 18, 268);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Parent Signature', 45, 274, { align: 'center' });
  doc.text('Faculty / Director', pw - 45, 274, { align: 'center' });
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated by CoachingPro on ${fmtDate(todayStr())}`, pw / 2, 285, { align: 'center' });

  return doc.output('blob');
}

function buildIdCardsPdf(batchId) {
  const { jsPDF } = window.jspdf;
  const a = acct();
  const b = batchById(batchId);
  const studs = b ? studentsInBatch(batchId) : visibleStudents();
  if (!studs.length) throw new Error('No students found to generate ID cards');

  const doc = new jsPDF({ format: 'a4' });
  const cols = 2, rows = 4;
  const cardW = 88, cardH = 56;
  const marginX = 12, marginY = 16;
  const gapX = 10, gapY = 11;

  studs.forEach((s, idx) => {
    const pagePos = idx % (cols * rows);
    if (idx > 0 && pagePos === 0) doc.addPage();
    const col = pagePos % cols;
    const row = Math.floor(pagePos / cols);
    const x = marginX + col * (cardW + gapX);
    const y = marginY + row * (cardH + gapY);

    // Outer cut border
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, y, cardW, cardH, 3, 3, 'FD');

    // Header band
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(x, y, cardW, 14, 3, 3, 'F');
    doc.rect(x, y + 8, cardW, 6, 'F');
    doc.setFillColor(79, 70, 229);
    doc.rect(x, y + 13.5, cardW, 1.5, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9.5);
    doc.setFont(undefined, 'bold');
    doc.text(String(a.name).slice(0, 26), x + 4.5, y + 7);
    doc.setFontSize(6.5);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(199, 210, 254);
    doc.text('STUDENT IDENTITY CARD', x + 4.5, y + 11.4);

    // Avatar circle with initial
    doc.setFillColor(238, 242, 255);
    doc.circle(x + 12, y + 27, 7.5, 'F');
    doc.setTextColor(79, 70, 229);
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text((s.name[0] || 'S').toUpperCase(), x + 12, y + 30, { align: 'center' });

    // Student info
    const stuBatch = batchById(s.batchId);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10.5);
    doc.setFont(undefined, 'bold');
    doc.text(String(s.name).slice(0, 20), x + 23, y + 24);
    doc.setFontSize(7.5);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`Roll: ${s.rollNo || '—'}`, x + 23, y + 29.5);
    doc.text(`Batch: ${stuBatch ? String(stuBatch.name).slice(0, 18) : 'Unassigned'}`, x + 23, y + 34.5);
    if (s.classLevel) doc.text(`Class: ${String(s.classLevel).slice(0, 18)}`, x + 23, y + 39.5);
    doc.text(`Ph: ${s.parentWhatsapp || a.settings.phone || '—'}`, x + 4.5, y + 48);

    // QR Code
    const qrPayload = `CoachingPro | ${a.name} | ${s.name} | Roll:${s.rollNo || '-'} | ${stuBatch ? stuBatch.name : '-'}`;
    const qrData = generateQrDataUrl(qrPayload, 3, 1);
    if (qrData) {
      doc.addImage(qrData, 'PNG', x + cardW - 22, y + 32, 18, 18);
    }

    // Footer strip
    doc.setFillColor(248, 250, 252);
    doc.rect(x + 0.5, y + cardH - 5.5, cardW - 1, 5, 'F');
    doc.setFontSize(6.2);
    doc.setTextColor(100, 116, 139);
    doc.text(a.settings.phone ? `Centre Helpline: ${a.settings.phone}` : 'Carry this card to every class', x + 4.5, y + cardH - 2);
  });

  return doc.output('blob');
}

function buildWorksheetPdf(title, subtitle, bodyText) {
  const { jsPDF } = window.jspdf;
  const a = acct();
  const doc = new jsPDF({ format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pw, 28, 'F');
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 26.5, pw, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text(String(title || 'Practice Worksheet').slice(0, 56), 14, 13);
  doc.setFontSize(8.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(199, 210, 254);
  doc.text(`${a.name}${subtitle ? '  |  ' + subtitle : ''}`.slice(0, 90), 14, 21);

  let y = 38;
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  const lines = doc.splitTextToSize(String(bodyText || ''), pw - 28);
  lines.forEach((line) => {
    if (y > 278) { doc.addPage(); y = 20; }
    doc.text(line, 14, y);
    y += 5.2;
  });

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated by CoachingPro on ${fmtDate(todayStr())}`, 14, 286);
  return doc.output('blob');
}

function buildSalarySlipPdf(payrollRec, st) {
  const { jsPDF } = window.jspdf;
  const a = acct();
  const doc = new jsPDF({ format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pw, 34, 'F');
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 32, pw, 2.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont(undefined, 'bold');
  doc.text(a.name, 16, 15);
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(165, 180, 252);
  doc.text(`FACULTY SALARY SLIP  |  ${monthLabel(payrollRec.month).toUpperCase()}`, 16, 24);
  doc.setTextColor(203, 213, 225);
  doc.text(`Paid Date: ${fmtDate(payrollRec.paidDate)}`, pw - 16, 24, { align: 'right' });

  let y = 48;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(16, y - 4, pw - 32, 22, 3, 3, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text(st ? st.name : 'Staff Member', 22, y + 4);
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Role: ${st ? (st.role || 'Faculty') : 'Faculty'}   |   Subject: ${st ? (st.subject || '—') : '—'}`, 22, y + 12);
  doc.text(`Mode: ${payrollRec.mode || 'Bank Transfer'}`, pw - 22, y + 8, { align: 'right' });

  y += 30;
  const row = (lbl, val, bold = false, tint = false) => {
    if (tint) { doc.setFillColor(238, 242, 255); doc.rect(16, y, pw - 32, 10, 'F'); }
    else { doc.setDrawColor(226, 232, 240); doc.line(16, y + 10, pw - 16, y + 10); }
    doc.setFont(undefined, bold ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.text(lbl, 22, y + 6.8);
    doc.text(val, pw - 22, y + 6.8, { align: 'right' });
    y += 10;
  };
  row('Fixed Monthly Salary', fmtMoneyPdf(payrollRec.basePay || 0));
  row(`Per-Lecture Payout (${payrollRec.lectureCount || 0} classes)`, fmtMoneyPdf(payrollRec.lecturePay || 0));
  if (payrollRec.bonus) row('Bonus / Incentive', fmtMoneyPdf(payrollRec.bonus));
  if (payrollRec.deduction) row('Deduction / Advance Adjusted', `- ${fmtMoneyPdf(payrollRec.deduction)}`);
  row('Net Salary Paid', fmtMoneyPdf(payrollRec.netPay || 0), true, true);

  if (payrollRec.note) {
    y += 8;
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Note: ${String(payrollRec.note).slice(0, 100)}`, 16, y);
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(18, 260, 74, 260);
  doc.line(pw - 74, 260, pw - 18, 260);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Employee Signature', 46, 266, { align: 'center' });
  doc.text('Director / Authorized Signatory', pw - 46, 266, { align: 'center' });
  return doc.output('blob');
}

function buildCertificatePdf(studentId, certType, remark) {
  const { jsPDF } = window.jspdf;
  const a = acct();
  const s = studentById(studentId);
  if (!a || !s) throw new Error('Student not found');
  const b = batchById(s.batchId);
  const doc = new jsPDF({ orientation: 'landscape', format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();

  // Outer elegant frame
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, pw, ph, 'F');
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(2);
  doc.rect(12, 12, pw - 24, ph - 24);
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(0.8);
  doc.rect(17, 17, pw - 34, ph - 34);

  doc.setTextColor(79, 70, 229);
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text(a.name.toUpperCase(), pw / 2, 42, { align: 'center' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(28);
  doc.text(String(certType || 'Certificate').toUpperCase(), pw / 2, 62, { align: 'center' });

  doc.setDrawColor(199, 210, 254);
  doc.setLineWidth(1);
  doc.line(pw / 2 - 50, 69, pw / 2 + 50, 69);

  doc.setFont(undefined, 'normal');
  doc.setFontSize(13);
  doc.setTextColor(71, 85, 105);
  doc.text('This is proudly certified that', pw / 2, 86, { align: 'center' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(26);
  doc.setFont(undefined, 'bold');
  doc.text(s.name, pw / 2, 105, { align: 'center' });

  doc.setFont(undefined, 'normal');
  doc.setFontSize(12.5);
  doc.setTextColor(51, 65, 85);
  const body = `${s.parentName ? 'Son/Daughter of ' + s.parentName + ', ' : ''}enrolled in ${b ? b.name : 'our coaching programme'}${s.rollNo ? ' (Roll No: ' + s.rollNo + ')' : ''}${s.classLevel ? ', ' + s.classLevel : ''}, is a bonafide student of ${a.name}.`;
  doc.text(doc.splitTextToSize(body, pw - 86), pw / 2, 122, { align: 'center' });

  if (remark) {
    doc.setFont(undefined, 'bold');
    doc.setTextColor(79, 70, 229);
    doc.text(String(remark).slice(0, 120), pw / 2, 144, { align: 'center' });
  }

  doc.setDrawColor(148, 163, 184);
  doc.line(42, 174, 106, 174);
  doc.line(pw - 106, 174, pw - 42, 174);
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Date: ${fmtDate(todayStr())}`, 74, 181, { align: 'center' });
  doc.text('Director / Principal Signature', pw - 74, 181, { align: 'center' });

  return doc.output('blob');
}

function buildAdmissionFormPdf(student) {
  const { jsPDF } = window.jspdf;
  const a = acct();
  const s = student || {};
  const b = s.batchId ? batchById(s.batchId) : null;
  const doc = new jsPDF({ format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pw, 34, 'F');
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 32, pw, 2.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont(undefined, 'bold');
  doc.text(a.name, 16, 15);
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(165, 180, 252);
  doc.text('STUDENT ADMISSION & ENROLMENT FORM', 16, 24);
  if (a.settings.phone) doc.text(`Ph: ${a.settings.phone}`, pw - 16, 24, { align: 'right' });

  // Photo box
  doc.setDrawColor(148, 163, 184);
  doc.rect(pw - 48, 44, 32, 38);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Affix Recent', pw - 32, 62, { align: 'center' });
  doc.text('Passport Photo', pw - 32, 67, { align: 'center' });

  let y = 50;
  const fieldLine = (label, val, maxX = pw - 56) => {
    doc.setFontSize(9.5);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(51, 65, 85);
    doc.text(label, 16, y);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(String(val || ''), 62, y);
    doc.setDrawColor(203, 213, 225);
    doc.line(60, y + 1.5, maxX, y + 1.5);
    y += 12;
  };
  fieldLine('Student Name:', s.name);
  fieldLine('Date of Birth:', s.dob ? fmtDate(s.dob) : '');
  fieldLine('Class / School:', s.classLevel);
  fieldLine('Batch Opted:', b ? b.name : '', pw - 16);
  fieldLine('Roll No (Office):', s.rollNo, pw - 16);
  fieldLine('Parent / Guardian:', s.parentName, pw - 16);
  fieldLine('WhatsApp / Phone:', s.parentWhatsapp, pw - 16);
  fieldLine('Referred By:', s.referredBy && studentById(s.referredBy) ? studentById(s.referredBy).name : '', pw - 16);
  fieldLine('Address:', '', pw - 16);
  y += 4;
  fieldLine('Course Fee:', s.feeAmount ? fmtMoneyPdf(s.feeAmount) : '', pw - 16);
  fieldLine('Scholarship / Disc.:', s.discount ? fmtMoneyPdf(s.discount) : '', pw - 16);
  fieldLine('Admission Date:', s.joinDate ? fmtDate(s.joinDate) : fmtDate(todayStr()), pw - 16);

  y += 10;
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Declaration: I agree to abide by the rules, attendance discipline, and fee schedule of the coaching institute.', 16, y);

  doc.setDrawColor(148, 163, 184);
  doc.line(18, 258, 72, 258);
  doc.line(pw - 72, 258, pw - 18, 258);
  doc.text('Student / Parent Signature', 45, 265, { align: 'center' });
  doc.text('Office / Director Signature', pw - 45, 265, { align: 'center' });
  return doc.output('blob');
}



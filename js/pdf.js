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

function buildTestReportPdf(test, student, topicResults, weak, strong) {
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
  doc.setTextColor(165, 180, 252);
  doc.text('FEE PAYMENT RECEIPT', 16, 24);
  if (a.settings.tagline) {
    doc.setTextColor(203, 213, 225);
    doc.text(String(a.settings.tagline).slice(0, 50), 16, 30);
  }
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text(`Receipt #${payment.receiptNo || '—'}`, pw - 16, 16, { align: 'right' });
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
      doc.rect(16, y, pw - 32, 10, 'F');
    } else {
      doc.setDrawColor(226, 232, 240);
      doc.line(16, y + 10, pw - 16, y + 10);
    }
    doc.setFont(undefined, bold ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.text(label, 21, y + 6.8);
    doc.text(val, pw - 21, y + 6.8, { align: 'right' });
    y += 10;
  };

  lineRow('Course / Tuition Fee', fmtMoneyPdf(f.gross));
  if (f.discount > 0) lineRow('Scholarship / Discount', `- ${fmtMoneyPdf(f.discount)}`);
  lineRow('Net Payable Fee', fmtMoneyPdf(f.netFee), true);
  lineRow(`Paid This Receipt (${payment.mode || 'Cash'})`, fmtMoneyPdf(payment.amount), true, true);
  lineRow('Total Paid to Date', fmtMoneyPdf(f.totalPaid));
  lineRow('Remaining Balance Due', fmtMoneyPdf(f.balance), true);

  if (payment.note) {
    y += 8;
    doc.setFontSize(9.5);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`Note: ${String(payment.note).slice(0, 110)}`, 16, y);
    y += 6;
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

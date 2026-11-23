import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { HealingBayVisit, StudentHealthFlag } from '../types';

export interface ReferralData {
  studentName: string;
  admissionNo: string;
  className: string;
  gender?: string;
  parentName?: string;
  parentPhone?: string;
  nurseOnDuty: string;
  vitals: {
    temperature: string;
    bp: string;
    pulse: string;
  };
  symptoms: string;
  actionTaken: string;
  isolationCheck?: boolean;
  isolationReason?: string;
  healthFlags?: StudentHealthFlag[];
  referralReason?: string;
  targetHospital?: string;
}

export function generateEmergencyHospitalReferralPdf(data: ReferralData) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const primaryRed: [number, number, number] = [185, 28, 28]; // RGB for rose-700
  const darkNavy: [number, number, number] = [15, 23, 42]; // RGB for slate-900
  const textMuted: [number, number, number] = [71, 85, 105];

  // Header Banner
  doc.setFillColor(...primaryRed);
  doc.rect(0, 0, 210, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('JULITOLA INTERNATIONAL SCHOOLS', 14, 12);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('HEALING BAY CLINIC · EMERGENCY HOSPITAL REFERRAL FORM', 14, 18);
  doc.text('Confidential Clinical Documentation · Immediate Medical Attention Required', 14, 23);

  // Document Metadata Box
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  const nowStr = new Date().toLocaleString('en-GB');
  doc.text(`Referral Date: ${nowStr}`, 145, 12);
  doc.text(`Referring Nurse: ${data.nurseOnDuty}`, 145, 17);
  doc.text(`Supervisor: Mr. Shola Durowaiye`, 145, 22);

  let currentY = 36;

  // Student Demographics Header
  doc.setTextColor(...darkNavy);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. PATIENT DEMOGRAPHICS & GUARDIAN CONTACT', 14, currentY);

  currentY += 4;
  autoTable(doc, {
    startY: currentY,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    head: [['Learner Full Name', 'Admission No', 'Cohort Class', 'Gender', 'Emergency Parent Phone', 'Parent Name']],
    body: [
      [
        data.studentName.toUpperCase(),
        data.admissionNo || 'JT/2026/REG',
        data.className,
        data.gender || 'Not specified',
        data.parentPhone || '+234 800 000 0000',
        data.parentName || 'Parent / Guardian',
      ],
    ],
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  // Clinical Vitals & Intake Assessment
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. CLINICAL VITALS ON TRIAGE', 14, currentY);

  currentY += 4;
  autoTable(doc, {
    startY: currentY,
    theme: 'plain',
    styles: { fontSize: 9 },
    body: [
      [
        `Body Temperature: ${data.vitals.temperature || '37.0 °C'}`,
        `Blood Pressure: ${data.vitals.bp || '110/70 mmHg'}`,
        `Pulse Rate: ${data.vitals.pulse || '76 bpm'}`,
        `Contagion Isolation: ${data.isolationCheck ? 'YES (QUARANTINED)' : 'NO'}`,
      ],
    ],
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  // Known Health Flags & Allergies Matrix
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. KNOWN ALLERGIES & CHRONIC MEDICAL PROTOCOLS', 14, currentY);

  currentY += 4;
  const flagRows = data.healthFlags && data.healthFlags.length > 0
    ? data.healthFlags.map((f) => [f.conditionType, f.conditionName, f.severity, f.emergencyProtocol])
    : [['None Recorded', 'No active anaphylactic or chronic alerts logged on student profile', 'NORMAL', 'Standard pediatric care']];

  autoTable(doc, {
    startY: currentY,
    theme: 'striped',
    headStyles: { fillColor: [254, 226, 226], textColor: [153, 27, 27], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    head: [['Condition Type', 'Condition / Allergen Name', 'Severity Tier', 'Standing Emergency Protocol']],
    body: flagRows,
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  // Clinical Symptoms & Initial First Aid
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('4. PRESENTING CLINICAL SYMPTOMS & FIRST AID ADMINISTERED', 14, currentY);

  currentY += 4;
  autoTable(doc, {
    startY: currentY,
    theme: 'grid',
    headStyles: { fillColor: [248, 250, 252], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    head: [['Observed Symptoms & Chief Complaints', 'Immediate First Aid & Medications Given at School']],
    body: [
      [
        data.symptoms || 'Patient presented with acute discomfort warranting hospital evaluation.',
        data.actionTaken || 'Stabilized in Healing Bay observation room pending transport.',
      ],
    ],
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  // Reason for Hospital Referral
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('5. REASON FOR URGENT HOSPITAL ESCALATION', 14, currentY);

  currentY += 4;
  autoTable(doc, {
    startY: currentY,
    theme: 'plain',
    bodyStyles: { fontSize: 8, textColor: [185, 28, 28], fontStyle: 'bold' },
    body: [
      [
        data.referralReason ||
          'Comprehensive medical assessment, laboratory diagnostics, pediatric doctor examination, and continuous clinical monitoring beyond school clinic capacity.',
      ],
    ],
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // Sign-off section
  doc.setFontSize(8);
  doc.setTextColor(...textMuted);
  doc.text('Referring Registered School Nurse:', 14, currentY);
  doc.text('Clinic Administrative Supervisor:', 110, currentY);

  currentY += 5;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkNavy);
  doc.text(`${data.nurseOnDuty} (RN)`, 14, currentY);
  doc.text('Mr. Shola Durowaiye (HOD & Clinic Supervisor)', 110, currentY);

  currentY += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('Healing Bay Clinic · Julitola International Schools (JTIS)', 14, currentY);
  doc.text('Executive Management Oversight (JTOS)', 110, currentY);

  // Footer Disclaimer
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 282, 196, 282);
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    '© 2026 Julitola International Schools (JTIS) · Official School Healthcare Record Generated by JTOS Healing Bay Portal',
    14,
    286
  );
  doc.text('Emergency Transport: Direct dispatch to designated tertiary medical facility.', 14, 290);

  // Save the PDF
  const cleanName = data.studentName.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Emergency_Referral_${cleanName}_${new Date().toISOString().split('T')[0]}.pdf`);
}

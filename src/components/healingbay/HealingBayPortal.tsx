import React, { useState, useMemo, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  HealingBayVisit,
  StudentHealthFlag,
  IncidentReport,
  MedicationRequisition,
  ClinicInventoryItem,
  ClinicVital,
} from '../../types';
import { appFetch } from '../../utils/apiResolution';
import { Heart, Activity, AlertTriangle, ShieldAlert, ShieldCheck, Clock, User, Users, Search, Plus, CheckCircle, XCircle, FileText, Sparkles, Thermometer, Calendar, AlertCircle, Package, Layers, ArrowRight, Printer, Copy, Check, Send, Lock, Eye, RefreshCw, Phone, Flame, FileCheck, ChevronDown, ChevronUp, Bed, Stethoscope, Pill, UploadCloud, Trash2, X, AlertOctagon, MapPin, Settings } from 'lucide-react';
import { EmergencyHospitalReferralModal } from './EmergencyHospitalReferralModal';
import { FirstAidInventoryWidget } from './FirstAidInventoryWidget';
import { HealthAppraisalsTab } from './HealthAppraisalsTab';
import { HealingBayUploader } from '../medical/HealingBayUploader';
import { MedicalMonitoringPanel } from '../medical/MedicalMonitoringPanel';
import { MedicalReportUploadModal } from './MedicalReportUploadModal';

interface StudentRegistryItem {
  id: string;
  admissionNo: string;
  fullName: string;
  className: string;
  gender: string;
  department?: string;
  parentName?: string;
  parentPhone?: string;
  hasActiveFlag: boolean;
  healthFlags: StudentHealthFlag[];
}

export const HealingBayPortal: React.FC = () => {
  const {
    currentUser,
    students,
    healingBayVisits,
    studentHealthFlags,
    clinicIncidents,
    medicationRequisitions,
    urgentFamilyContactAlerts,
    addHealingBayVisit,
    updateHealingBayVisit,
    deleteHealingBayVisit,
    addStudentHealthFlag,
    updateStudentHealthFlag,
    deleteStudentHealthFlag,
    addClinicIncident,
    deleteClinicIncident,
    addMedicationRequisition,
    approveMedicationRequisition,
    deleteMedicationRequisition,
    medicalReports,
    deleteMedicalReport,
    refreshHealingBayData,
  } = useSchool();

  const [activeTab, setActiveTab] = useState<
    'consultation' | 'visits' | 'flags' | 'incidents' | 'requisitions' | 'appraisals' | 'advisor' | 'uploader'
  >('consultation');

  // Clinic Vitals & Active Ward Census State (/api/clinic/log-vital & /api/clinic/vitals)
  const [clinicVitals, setClinicVitals] = useState<ClinicVital[]>([]);
  const [isLoadingVitals, setIsLoadingVitals] = useState(false);
  const [consultationStatusFilter, setConsultationStatusFilter] = useState<'All' | 'Resting in Bay' | 'Discharged to Class' | 'Emergency Referral Required'>('All');

  // Responsive Log Medical Consultation Form State
  const [consultationForm, setConsultationForm] = useState({
    patientId: '',
    fullName: '',
    section: 'Primary' as 'Primary' | 'Secondary' | 'Boarding Hostel',
    bodyTemperature: '37.0',
    symptoms: [] as ('Fever' | 'Malaria' | 'Injury' | 'Cough' | 'Gastro' | 'Other')[],
    treatmentAction: '',
    medicationAdministered: '',
    status: 'Resting in Bay' as 'Resting in Bay' | 'Discharged to Class' | 'Emergency Referral Required',
    nurseOnDuty: currentUser.name || 'James Esther Ifeoluwa',
    notes: '',
  });

  const [isSubmittingConsultation, setIsSubmittingConsultation] = useState(false);
  const [consultationFeedback, setConsultationFeedback] = useState<{
    type: 'success' | 'crisis' | 'error';
    message: string;
    watTimestamp?: string;
    decrementedItem?: any;
    replenishmentTask?: any;
  } | null>(null);

  const fetchClinicVitals = async () => {
    setIsLoadingVitals(true);
    try {
      const res = await appFetch('/api/clinic/vitals');
      const data = await res.json();
      if (data.success && Array.isArray(data.vitals)) {
        setClinicVitals(data.vitals);
      }
    } catch (err) {
      console.warn('Failed to load clinic vitals:', err);
    } finally {
      setIsLoadingVitals(false);
    }
  };

  useEffect(() => {
    fetchClinicVitals();
  }, []);

  // Live Active Ward Census: Patients currently resting in bay
  const activeWardPatients = useMemo<ClinicVital[]>(() => {
    return clinicVitals.filter((v: ClinicVital) => v.status === 'Resting in Bay');
  }, [clinicVitals]);

  // Supervisor & Executive privileges
  const isSupervisor =
    currentUser.name.toUpperCase().includes('DUROWAIYE') ||
    currentUser.id === 'usr-fleet-data' ||
    currentUser.role === 'Executive Director' ||
    currentUser.role === 'Chairman' ||
    currentUser.role === 'Proprietress';

  const isNurse = currentUser.role === 'Nurse';

  // Read-only Student Registry state
  const [studentRegistry, setStudentRegistry] = useState<StudentRegistryItem[]>([]);
  const [searchStudentTerm, setSearchStudentTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isFlagStudentDropdownOpen, setIsFlagStudentDropdownOpen] = useState(false);
  const [isIncidentStudentDropdownOpen, setIsIncidentStudentDropdownOpen] = useState(false);
  const [isLoadingRegistry, setIsLoadingRegistry] = useState(false);

  // Helper to format student name into clean Title Case while preserving hyphenated names
  const formatStudentDisplayName = (name: string): string => {
    if (!name) return '';
    return name
      .trim()
      .split(' ')
      .map((word) =>
        word
          .split('-')
          .map((part) => {
            if (!part) return '';
            return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
          })
          .join('-')
      )
      .join(' ');
  };

  // Priority Registered Roster Names
  const PRIORITY_REGISTERED_STUDENT_NAMES = [
    'Isah Bala Hikmat',
    'Arua Kamsy',
    'Gabriel-Edonogwu Joshua',
    'Alabi Johanna',
  ];

  // Safe Registered Roster Dataset (Pulled strictly from live active database students in SchoolContext)
  const rosterStudents = useMemo<StudentRegistryItem[]>(() => {
    const studentMap = new Map<string, StudentRegistryItem>();

    // Populate strictly from Live Registered Roster Dataset in SchoolContext
    if (students && students.length > 0) {
      students
        .filter((s) => s.status !== 'GRADUATED' && s.status !== 'LEFT')
        .forEach((s) => {
          const formattedName = formatStudentDisplayName(s.fullName);
          const flags = studentHealthFlags.filter(
            (f) =>
              (f.studentId === s.id ||
                f.studentName.toLowerCase() === s.fullName.toLowerCase() ||
                f.studentName.toLowerCase() === formattedName.toLowerCase()) &&
              f.active
          );
          studentMap.set(s.id, {
            id: s.id,
            admissionNo: s.admissionNo || 'JT/2026',
            fullName: formattedName,
            className: s.className,
            gender: s.gender || 'Learner',
            department: s.department,
            parentName: s.parentName || 'Parent / Guardian',
            parentPhone: s.parentPhone || '+234 800 000 0000',
            hasActiveFlag: flags.length > 0,
            healthFlags: flags,
          });
        });
    }

    // 2. Complement / synchronize with studentRegistry from backend API
    studentRegistry.forEach((st) => {
      const formattedName = formatStudentDisplayName(st.fullName);
      const existing = studentMap.get(st.id);
      if (existing) {
        studentMap.set(st.id, {
          ...existing,
          fullName: formattedName,
          hasActiveFlag: existing.hasActiveFlag || st.hasActiveFlag,
          healthFlags: existing.healthFlags.length > 0 ? existing.healthFlags : st.healthFlags,
        });
      } else {
        studentMap.set(st.id, {
          ...st,
          fullName: formattedName,
        });
      }
    });

    // Sort priority registered learners ('Isah Bala Hikmat', 'Arua Kamsy', 'Gabriel-Edonogwu Joshua', 'Alabi Johanna')
    // cleanly at the very top for effortless selection and inspection
    const allStudents = Array.from(studentMap.values());
    allStudents.sort((a, b) => {
      const aPriority = PRIORITY_REGISTERED_STUDENT_NAMES.findIndex(
        (p) => p.toLowerCase() === a.fullName.toLowerCase()
      );
      const bPriority = PRIORITY_REGISTERED_STUDENT_NAMES.findIndex(
        (p) => p.toLowerCase() === b.fullName.toLowerCase()
      );
      if (aPriority !== -1 && bPriority !== -1) return aPriority - bPriority;
      if (aPriority !== -1) return -1;
      if (bPriority !== -1) return 1;
      return a.fullName.localeCompare(b.fullName);
    });

    return allStudents;
  }, [students, studentRegistry, studentHealthFlags]);

  // Fetch safe read-only student registry from backend (280 registered learners)
  const fetchSafeStudentRegistry = async () => {
    setIsLoadingRegistry(true);
    try {
      const res = await appFetch('/api/healing-bay/students');
      const data = await res.json();
      if (data.success && Array.isArray(data.students)) {
        setStudentRegistry(data.students);
      }
    } catch (err) {
      console.error('Failed to load safe student registry:', err);
    } finally {
      setIsLoadingRegistry(false);
    }
  };

  useEffect(() => {
    fetchSafeStudentRegistry();
  }, []);

  // Filtered Student Dropdown options (searches across all registered learners in roster)
  const filteredStudents = useMemo(() => {
    if (!searchStudentTerm.trim()) return rosterStudents.slice(0, 50);
    const q = searchStudentTerm.toLowerCase();
    const matched = rosterStudents.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
    );

    matched.sort((a, b) => {
      const aStarts = a.fullName.toLowerCase().startsWith(q);
      const bStarts = b.fullName.toLowerCase().startsWith(q);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return 0;
    });

    return matched.slice(0, 50);
  }, [rosterStudents, searchStudentTerm]);

  // Modal States
  const [isLogVisitModalOpen, setIsLogVisitModalOpen] = useState(false);
  const [isAddFlagModalOpen, setIsAddFlagModalOpen] = useState(false);
  const [isAddIncidentModalOpen, setIsAddIncidentModalOpen] = useState(false);
  const [isAddRequisitionModalOpen, setIsAddRequisitionModalOpen] = useState(false);
  const [isUploadReportModalOpen, setIsUploadReportModalOpen] = useState(false);
  const [defaultUploadSection, setDefaultUploadSection] = useState<'flags' | 'visits' | 'incidents' | 'immunizations' | 'appraisals'>('flags');

  // Deletion Confirmation Modal State (for correcting wrong inputations)
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'flag' | 'visit' | 'incident' | 'requisition' | 'report';
    id: string;
    name: string;
    detail?: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteFeedback(null);
    try {
      let success = false;
      if (deleteTarget.type === 'flag') {
        success = await deleteStudentHealthFlag(deleteTarget.id);
      } else if (deleteTarget.type === 'visit') {
        success = await deleteHealingBayVisit(deleteTarget.id);
      } else if (deleteTarget.type === 'incident') {
        success = await deleteClinicIncident(deleteTarget.id);
      } else if (deleteTarget.type === 'requisition') {
        success = await deleteMedicationRequisition(deleteTarget.id);
      } else if (deleteTarget.type === 'report') {
        success = await deleteMedicalReport(deleteTarget.id);
      }

      if (success) {
        setDeleteFeedback({
          type: 'success',
          message: `Record "${deleteTarget.name}" deleted successfully. Erroneous input removed from database.`,
        });
        setTimeout(() => setDeleteFeedback(null), 4000);
      } else {
        throw new Error('Failed to delete record from store.');
      }
    } catch (err: any) {
      setDeleteFeedback({
        type: 'error',
        message: err.message || 'Error occurred while deleting record.',
      });
      setTimeout(() => setDeleteFeedback(null), 4000);
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const [selectedStudentForVisit, setSelectedStudentForVisit] = useState<StudentRegistryItem | null>(null);

  // Collapsible Recent Visit History drawer state
  const [isRecentVisitsDrawerOpen, setIsRecentVisitsDrawerOpen] = useState(true);

  // Emergency Hospital Referral Modal state
  const [isReferralModalOpen, setIsReferralModalOpen] = useState(false);
  const [referralModalData, setReferralModalData] = useState<{
    student: {
      id: string;
      fullName: string;
      admissionNo: string;
      className: string;
      gender?: string;
      parentName?: string;
      parentPhone?: string;
    };
    vitals: { temperature: string; bp: string; pulse: string };
    symptoms: string;
    actionTaken?: string;
    healthFlags?: StudentHealthFlag[];
    nurseOnDuty: string;
    referralReason?: string;
  } | null>(null);

  // High-visibility Health Alert Flash state
  const [activeHealthAlertNotice, setActiveHealthAlertNotice] = useState<StudentHealthFlag[] | null>(null);

  // New Visit Form State
  const [visitForm, setVisitForm] = useState({
    nurseOnDuty: currentUser.name || 'James Esther Ifeoluwa',
    timeIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    temp: '37.0',
    bp: '110/70',
    pulse: '76',
    symptoms: '',
    actionTaken: '',
    isolationCheck: false,
    isolationReason: '',
    parentContacted: false,
    notes: '',
  });

  // Submit Medical Consultation (/api/clinic/log-vital)
  const handleSubmitConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultationForm.fullName.trim()) {
      setConsultationFeedback({
        type: 'error',
        message: 'Please enter or select a registered student or staff member.',
      });
      return;
    }
    setIsSubmittingConsultation(true);
    setConsultationFeedback(null);

    try {
      const res = await appFetch('/api/clinic/log-vital', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...consultationForm,
          nurseOnDuty: consultationForm.nurseOnDuty || currentUser.name || 'James Esther Ifeoluwa',
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.isCrisisAlert) {
          setConsultationFeedback({
            type: 'crisis',
            message: `CRISIS CODE-RED ESCALATION FIRED: Stamped at ${data.watTimestamp}. Live n8n Cloud webhook (https://n8n.cloud) dispatched, immutable audit ledger sealed, and 10-minute executive crisis countdown widget initiated!`,
            watTimestamp: data.watTimestamp,
            decrementedItem: data.decrementedItem,
            replenishmentTask: data.replenishmentTask,
          });
        } else {
          setConsultationFeedback({
            type: 'success',
            message: `Medical consultation logged successfully at ${data.watTimestamp}. Patient status: ${consultationForm.status}.`,
            watTimestamp: data.watTimestamp,
            decrementedItem: data.decrementedItem,
            replenishmentTask: data.replenishmentTask,
          });
        }

        // Reset consultation form
        setConsultationForm({
          patientId: '',
          fullName: '',
          section: 'Primary',
          bodyTemperature: '37.0',
          symptoms: [],
          treatmentAction: '',
          medicationAdministered: '',
          status: 'Resting in Bay',
          nurseOnDuty: currentUser.name || 'James Esther Ifeoluwa',
          notes: '',
        });

        fetchClinicVitals();
        refreshHealingBayData();
      } else {
        setConsultationFeedback({
          type: 'error',
          message: data.error || 'Failed to register clinical consultation.',
        });
      }
    } catch (err: any) {
      setConsultationFeedback({
        type: 'error',
        message: err.message || 'Network error registering medical consultation.',
      });
    } finally {
      setIsSubmittingConsultation(false);
    }
  };

  // Discharge patient from Active Ward Census
  const handleDischargeFromCensus = async (vital: ClinicVital) => {
    try {
      const res = await appFetch('/api/clinic/log-vital', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: vital.patientId,
          fullName: vital.fullName,
          section: vital.section,
          bodyTemperature: vital.bodyTemperature,
          symptoms: vital.symptoms,
          treatmentAction: `${vital.treatmentAction} · Patient rested, evaluated, and cleared for discharge.`,
          medicationAdministered: vital.medicationAdministered,
          status: 'Discharged to Class',
          nurseOnDuty: currentUser.name || 'James Esther Ifeoluwa',
          notes: 'Discharged from Healing Bay active observation bed back to class.',
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchClinicVitals();
        refreshHealingBayData();
      }
    } catch (err) {
      console.error('Error discharging patient from census:', err);
    }
  };

  // Handle student selection in visit logger
  const handleSelectStudentForVisit = (student: StudentRegistryItem) => {
    setSelectedStudentForVisit(student);
    setSearchStudentTerm(student.fullName);
    setIsDropdownOpen(false);
    const flags = (student.healthFlags && student.healthFlags.length > 0)
      ? student.healthFlags
      : studentHealthFlags.filter(
          (f) =>
            f.active &&
            (f.studentId === student.id ||
              f.studentName.toLowerCase() === student.fullName.toLowerCase())
        );
    if (flags.length > 0) {
      setActiveHealthAlertNotice(flags);
    } else {
      setActiveHealthAlertNotice(null);
    }
  };

  // Automated end-to-end test clinic visit simulation
  const handleSimulateTestVisit = () => {
    setIsLogVisitModalOpen(true);
    const hikmat = rosterStudents.find(
      (s) =>
        s.fullName.toLowerCase() === 'isah bala hikmat' ||
        s.id === 'std-2026-003' ||
        s.fullName.toLowerCase().includes('isah bala')
    );
    if (hikmat) {
      handleSelectStudentForVisit(hikmat);
    }
    setVisitForm({
      nurseOnDuty: 'James Esther Ifeoluwa',
      timeIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      temp: '38.2',
      bp: '100/65',
      pulse: '88',
      symptoms: 'Mild fever and cough',
      actionTaken: 'Oral antipyretic syrup administered. Pupil resting in observation bed under supervision.',
      isolationCheck: false,
      isolationReason: '',
      parentContacted: true,
      notes: 'Parent Dr. Bala Isah (+234 802 334 7788) contacted via direct phone call. Guardian confirmed on way to school.',
    });
  };

  // Past visits for selected student (Chronological timeline in 2026/2027 term)
  const studentPastVisits = useMemo(() => {
    if (!selectedStudentForVisit) return [];
    return healingBayVisits.filter(
      (v) =>
        v.studentId === selectedStudentForVisit.id ||
        v.studentName.toLowerCase() === selectedStudentForVisit.fullName.toLowerCase()
    );
  }, [healingBayVisits, selectedStudentForVisit]);

  // Handle triggering referral modal from active student
  const handleTriggerReferralForActiveStudent = () => {
    if (!selectedStudentForVisit) return;
    setReferralModalData({
      student: {
        id: selectedStudentForVisit.id,
        fullName: selectedStudentForVisit.fullName,
        admissionNo: selectedStudentForVisit.admissionNo,
        className: selectedStudentForVisit.className,
        gender: selectedStudentForVisit.gender,
        parentName: selectedStudentForVisit.parentName,
        parentPhone: selectedStudentForVisit.parentPhone,
      },
      vitals: {
        temperature: `${visitForm.temp} °C`,
        bp: `${visitForm.bp} mmHg`,
        pulse: `${visitForm.pulse} bpm`,
      },
      symptoms: visitForm.symptoms || 'Acute clinical distress requiring hospital emergency review.',
      actionTaken: visitForm.actionTaken || 'Initial triage stabilization and airway/breathing check.',
      healthFlags: activeHealthAlertNotice || [],
      nurseOnDuty: visitForm.nurseOnDuty,
      referralReason: visitForm.isolationCheck
        ? `Contagious isolation red-flag symptoms: ${visitForm.isolationReason || 'Suspected communicable infection'}`
        : 'Symptom severity exceeds secondary school sick bay outpatient capability.',
    });
    setIsReferralModalOpen(true);
  };

  // Handle triggering referral modal from existing visit row
  const handleTriggerReferralForVisit = (visit: HealingBayVisit) => {
    const matchedFlags = studentHealthFlags.filter(
      (f) =>
        f.active &&
        (f.studentId === visit.studentId || f.studentName.toLowerCase() === visit.studentName.toLowerCase())
    );

    const matchedRegistry = studentRegistry.find(
      (s) => s.id === visit.studentId || (s.fullName || '').toLowerCase() === (visit.studentName || '').toLowerCase()
    );

    setReferralModalData({
      student: {
        id: visit.studentId,
        fullName: visit.studentName,
        admissionNo: visit.admissionNo,
        className: visit.className,
        gender: matchedRegistry?.gender || 'Learner',
        parentName: matchedRegistry?.parentName || 'Parent / Guardian',
        parentPhone: matchedRegistry?.parentPhone || '+234 800 000 0000',
      },
      vitals: {
        temperature: visit.vitals.temperature,
        bp: visit.vitals.bp,
        pulse: visit.vitals.pulse,
      },
      symptoms: visit.symptoms,
      actionTaken: visit.actionTaken,
      healthFlags: matchedFlags,
      nurseOnDuty: visit.nurseOnDuty,
      referralReason: visit.isolationCheck
        ? `Contagious symptom isolation: ${visit.isolationReason || 'Quarantine protocol'}`
        : 'Urgent medical follow-up at tertiary pediatric centre.',
    });
    setIsReferralModalOpen(true);
  };

  // Submit Visit Form
  const handleSubmitVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForVisit) return;

    await addHealingBayVisit({
      studentId: selectedStudentForVisit.id,
      studentName: selectedStudentForVisit.fullName,
      admissionNo: selectedStudentForVisit.admissionNo,
      className: selectedStudentForVisit.className,
      nurseOnDuty: visitForm.nurseOnDuty,
      nurseId: currentUser.id,
      date: new Date().toISOString().split('T')[0],
      timeIn: visitForm.timeIn,
      vitals: {
        temperature: `${visitForm.temp} °C`,
        bp: `${visitForm.bp} mmHg`,
        pulse: `${visitForm.pulse} bpm`,
      },
      symptoms: visitForm.symptoms,
      actionTaken: visitForm.actionTaken,
      isolationCheck: visitForm.isolationCheck,
      isolationReason: visitForm.isolationCheck
        ? visitForm.isolationReason || 'Contagious symptom isolation'
        : undefined,
      status: visitForm.isolationCheck ? 'Isolated' : 'In Observation',
      notes: visitForm.notes,
      parentContacted: visitForm.parentContacted,
    });

    setIsLogVisitModalOpen(false);
    setSelectedStudentForVisit(null);
    setActiveHealthAlertNotice(null);
    setVisitForm({
      nurseOnDuty: currentUser.name || 'James Esther Ifeoluwa',
      timeIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      temp: '37.0',
      bp: '110/70',
      pulse: '76',
      symptoms: '',
      actionTaken: '',
      isolationCheck: false,
      isolationReason: '',
      parentContacted: false,
      notes: '',
    });
  };

  // New Flag Form State
  const [flagForm, setFlagForm] = useState({
    studentId: '',
    studentName: '',
    admissionNo: '',
    className: '',
    conditionType: 'Allergy' as StudentHealthFlag['conditionType'],
    conditionName: '',
    severity: 'CRITICAL' as StudentHealthFlag['severity'],
    emergencyProtocol: '',
    parentContact: '',
  });

  const handleSubmitFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !flagForm.studentName ||
      !flagForm.className ||
      !flagForm.conditionName ||
      !flagForm.emergencyProtocol
    )
      return;

    await addStudentHealthFlag({
      studentId: flagForm.studentId || `std-flag-${Date.now()}`,
      studentName: flagForm.studentName.toUpperCase(),
      admissionNo: flagForm.admissionNo || 'JT/2026/FLAG',
      className: flagForm.className.toUpperCase(),
      conditionType: flagForm.conditionType,
      conditionName: flagForm.conditionName,
      severity: flagForm.severity,
      emergencyProtocol: flagForm.emergencyProtocol,
      parentContact: flagForm.parentContact,
      active: true,
      flaggedBy: currentUser.name,
    });

    setIsAddFlagModalOpen(false);
    setFlagForm({
      studentId: '',
      studentName: '',
      admissionNo: '',
      className: '',
      conditionType: 'Allergy',
      conditionName: '',
      severity: 'CRITICAL',
      emergencyProtocol: '',
      parentContact: '',
    });
    fetchSafeStudentRegistry();
  };

  // New Incident Form State
  const [incidentForm, setIncidentForm] = useState({
    studentName: '',
    className: '',
    locationOfIncident: 'Junior Playground Swings Area',
    severity: 'Minor' as IncidentReport['severity'],
    equipmentInvolved: '',
    incidentDescription: '',
    firstAidAdministered: '',
    supervisorNotified: true,
    parentNotified: false,
    preventativeRecommendations: '',
  });

  const handleSubmitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentForm.studentName || !incidentForm.locationOfIncident || !incidentForm.incidentDescription)
      return;

    await addClinicIncident({
      studentName: incidentForm.studentName.toUpperCase(),
      className: incidentForm.className.toUpperCase() || 'YEAR 7',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      locationOfIncident: incidentForm.locationOfIncident,
      severity: incidentForm.severity,
      equipmentInvolved: incidentForm.equipmentInvolved || 'None / Turf surface',
      incidentDescription: incidentForm.incidentDescription,
      firstAidAdministered: incidentForm.firstAidAdministered,
      reportedByNurse: currentUser.name,
      supervisorNotified: incidentForm.supervisorNotified,
      parentNotified: incidentForm.parentNotified,
      preventativeRecommendations: incidentForm.preventativeRecommendations,
      status: 'Logged',
    });

    setIsAddIncidentModalOpen(false);
    setIncidentForm({
      studentName: '',
      className: '',
      locationOfIncident: 'Junior Playground Swings Area',
      severity: 'Minor',
      equipmentInvolved: '',
      incidentDescription: '',
      firstAidAdministered: '',
      supervisorNotified: true,
      parentNotified: false,
      preventativeRecommendations: '',
    });
  };

  // New Requisition Form State
  const [reqForm, setReqForm] = useState({
    itemRequested: '',
    category: 'First Aid Supplies' as MedicationRequisition['category'],
    quantity: '10 Units',
    currentStockLevel: '1 Unit remaining',
    urgency: 'HIGH' as MedicationRequisition['urgency'],
    reason: '',
  });

  const handleQuickRequisitionFromInventory = (item: ClinicInventoryItem) => {
    setReqForm({
      itemRequested: item.name,
      category: item.category as any,
      quantity: `${item.minimumThreshold * 2} ${item.unit}`,
      currentStockLevel: `${item.currentStock} ${item.unit} remaining`,
      urgency: item.currentStock <= 1 ? 'CRITICAL' : 'HIGH',
      reason: `Automated replenishment for depleted shelf stock (${item.location}). Minimum threshold is ${item.minimumThreshold} ${item.unit}.`,
    });
    setIsAddRequisitionModalOpen(true);
  };

  const handleSubmitRequisition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqForm.itemRequested || !reqForm.quantity || !reqForm.reason) return;

    await addMedicationRequisition({
      itemRequested: reqForm.itemRequested,
      category: reqForm.category,
      quantity: reqForm.quantity,
      currentStockLevel: reqForm.currentStockLevel,
      urgency: reqForm.urgency,
      requestedBy: currentUser.name,
      requestedDate: new Date().toISOString().split('T')[0],
      reason: reqForm.reason,
      supervisorNotes: 'Awaiting review and sign-off by Supervisor Mr. Shola Durowaiye.',
    });

    setIsAddRequisitionModalOpen(false);
    setReqForm({
      itemRequested: '',
      category: 'First Aid Supplies',
      quantity: '10 Units',
      currentStockLevel: '1 Unit remaining',
      urgency: 'HIGH',
      reason: '',
    });
  };

  // AI Advisor State
  const [aiTask, setAiTask] = useState<'guideline' | 'compliance' | 'format_report' | 'custom'>('guideline');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleRunAiAdvisor = async (overridePrompt?: string, overrideTask?: any) => {
    const promptToUse = overridePrompt || aiPrompt;
    const taskToUse = overrideTask || aiTask;
    if (!promptToUse.trim()) return;

    setIsAiLoading(true);
    setAiResponse(null);
    try {
      const res = await appFetch('/api/healing-bay/ai-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: taskToUse,
          prompt: promptToUse,
          nurseName: currentUser.name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAiResponse(data.advisorResponse);
      } else {
        setAiResponse(`Failed to generate clinical guidance: ${data.error || 'Server error'}`);
      }
    } catch (err: any) {
      setAiResponse(`AI Clinical Advisor Error: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const copyAiResponse = () => {
    if (!aiResponse) return;
    navigator.clipboard.writeText(aiResponse);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Filter lists
  const [visitFilter, setVisitFilter] = useState<'all' | 'today' | 'isolated' | 'observation' | 'parent_contacted'>('all');
  const filteredVisits = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return healingBayVisits.filter((v) => {
      if (visitFilter === 'today') return v.date === today;
      if (visitFilter === 'isolated') return v.isolationCheck || v.status === 'Isolated';
      if (visitFilter === 'observation') return v.status === 'In Observation';
      if (visitFilter === 'parent_contacted') return v.parentContacted;
      return true;
    });
  }, [healingBayVisits, visitFilter]);

  // Aggregate metrics
  const todayDate = new Date().toISOString().split('T')[0];
  const visitsToday = healingBayVisits.filter((v) => v.date === todayDate).length;
  const activeIsolationCount = healingBayVisits.filter((v) => v.isolationCheck || v.status === 'Isolated').length;
  const activeFlagsCount = studentHealthFlags.filter((f) => f.active).length;
  const pendingReqsCount = medicationRequisitions.filter((r) => r.approvalStatus === 'Pending').length;

  return (
    <div className="space-y-6 text-left">
      {/* Clinic System Top Banner */}
      <div className="bg-gradient-to-r from-rose-950 via-rose-900 to-slate-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden border border-rose-700/40">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-rose-500/30 text-rose-200 rounded-md border border-rose-400/30 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-300 fill-rose-300" />
                Healing Bay Clinical Portal
              </span>
              <span className="px-2.5 py-1 text-[11px] font-semibold bg-white/10 text-slate-200 rounded-md">
                Julitola International Schools
              </span>
              {isNurse && (
                <span className="px-2.5 py-1 text-[11px] font-bold bg-emerald-500/30 text-emerald-200 rounded-md border border-emerald-400/30 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Isolated Clinical Mode Active
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Healing Bay Student Health & Emergency Bay
            </h1>

            <p className="text-xs sm:text-sm text-rose-100/90 leading-relaxed">
              Student clinical intake, pediatric vitals, chronic allergy flags, campus injury tracking, and medication replenishment protocols.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-rose-200/90">
              <span className="font-semibold text-white">Supervisor:</span>
              <span className="bg-rose-950/60 px-2.5 py-1 rounded border border-rose-600/40 text-[11px]">
                Mr. Shola Durowaiye (Full Read/Write Oversight & Requisition Approvals)
              </span>
              <span className="text-rose-400">·</span>
              <span className="text-rose-200">
                Attending Nurse: <strong>{currentUser.name}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={handleSimulateTestVisit}
              className="px-3.5 py-2.5 bg-rose-700/80 hover:bg-rose-600 text-white font-bold text-xs rounded-xl border border-rose-400/40 shadow-sm flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              title="Execute simulated clinic visit test for Isah Bala Hikmat from Pre-Nursery"
            >
              <Sparkles className="w-4 h-4 text-rose-200" />
              <span>Simulate Visit (Isah Bala Hikmat)</span>
            </button>
            <button
              onClick={() => {
                setDefaultUploadSection('flags');
                setIsUploadReportModalOpen(true);
              }}
              className="px-4 py-2.5 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-rose-950/40 flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer ring-1 ring-rose-400/60"
              title="Upload external hospital medical reports, lab slips, discharge letters, and route to the right section"
            >
              <UploadCloud className="w-4 h-4 text-white" />
              <span>Upload Medical Report</span>
            </button>
            <button
              onClick={() => setIsLogVisitModalOpen(true)}
              className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white font-bold text-xs rounded-xl border border-white/20 shadow-sm flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Student Clinic Visit</span>
            </button>
            <button
              onClick={() => setActiveTab('advisor')}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>AI Clinical Advisor</span>
            </button>
          </div>
        </div>

        {/* Dynamic Deletion & System Notification Feedback */}
        {deleteFeedback && (
          <div
            className={`mt-4 p-3 rounded-xl flex items-center justify-between text-xs animate-in fade-in duration-100 ${
              deleteFeedback.type === 'success'
                ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-100'
                : 'bg-rose-500/20 border border-rose-400/40 text-rose-100'
            }`}
          >
            <div className="flex items-center gap-2">
              {deleteFeedback.type === 'success' ? (
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span className="font-medium">{deleteFeedback.message}</span>
            </div>
            <button
              onClick={() => setDeleteFeedback(null)}
              className="p-1 hover:bg-white/10 rounded text-slate-300 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Real-Time Alert Badge: Urgent Family Contact Initiated */}
        {urgentFamilyContactAlerts && urgentFamilyContactAlerts.length > 0 && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="p-1 rounded-md bg-rose-600 text-white animate-pulse">
                <Phone className="w-3.5 h-3.5" />
              </span>
              <div>
                <span className="font-bold text-white uppercase tracking-wider text-[11px]">
                  Urgent Family Contact Initiated ({urgentFamilyContactAlerts.length} Active Notice)
                </span>
                <p className="text-[11px] text-rose-200">
                  Duty nurse contacted family for urgent pupil medical observation. Alert badge broadcast live to Admin, ED, Chairman, HOS, and Proprietress.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setActiveTab('visits');
                setVisitFilter('parent_contacted');
              }}
              className="px-2.5 py-1 bg-white text-rose-950 font-bold rounded-lg text-[10px] hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              View Contact Logs
            </button>
          </div>
        )}

        {/* Permanent Diagnostic Disclaimer Banner */}
        <div className="mt-4 pt-3.5 border-t border-rose-700/50 flex items-center gap-2.5 text-xs text-amber-200 bg-amber-950/40 px-3.5 py-2.5 rounded-xl border border-amber-500/30">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <p className="font-medium">
            <strong>Permanent Clinical Warning:</strong> General Medical Information Only — Not a Diagnostic Tool. All school medical emergency protocols require immediate first-aid intervention and tertiary hospital referral for acute red-flag symptoms.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Visits Today</span>
            <Activity className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">{visitsToday}</div>
          <span className="text-[10px] text-slate-500">Outpatient pupil checkups</span>
        </div>

        {/* Active Ward Census KPI */}
        <div
          className={`p-4 rounded-xl border shadow-2xs transition-colors ${
            activeWardPatients.length > 0 ? 'bg-rose-50 border-rose-300' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-900">
              Ward Census
            </span>
            <Bed
              className={`w-4 h-4 ${
                activeWardPatients.length > 0 ? 'text-rose-600 animate-pulse' : 'text-slate-400'
              }`}
            />
          </div>
          <div
            className={`text-2xl font-extrabold tabular-nums ${
              activeWardPatients.length > 0 ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {activeWardPatients.length}
          </div>
          <span className="text-[10px] text-rose-800 font-semibold">Patients resting in facility</span>
        </div>

        <div
          className={`p-4 rounded-xl border shadow-2xs transition-colors ${
            activeIsolationCount > 0 ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
              Active Isolation
            </span>
            <ShieldAlert
              className={`w-4 h-4 ${
                activeIsolationCount > 0 ? 'text-amber-600 animate-pulse' : 'text-slate-400'
              }`}
            />
          </div>
          <div
            className={`text-2xl font-extrabold tabular-nums ${
              activeIsolationCount > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {activeIsolationCount}
          </div>
          <span className="text-[10px] text-amber-800 font-semibold">Held for contagious symptoms</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Health Flags</span>
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">{activeFlagsCount}</div>
          <span className="text-[10px] text-red-600 font-semibold">Known Allergies & Chronic Watch</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Campus Incidents</span>
            <AlertTriangle className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">{clinicIncidents.length}</div>
          <span className="text-[10px] text-slate-500">Playground & sport injuries</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Pending Requisitions</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-blue-700 tabular-nums">{pendingReqsCount}</div>
          <span className="text-[10px] text-slate-500">Awaiting Mr. Shola Durowaiye</span>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="bg-white rounded-xl border border-slate-200 p-1.5 flex items-center gap-1 overflow-x-auto text-xs shadow-2xs">
        <button
          onClick={() => setActiveTab('consultation')}
          className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'consultation'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Stethoscope className="w-4 h-4" />
          <span>Log Consultation & Ward Census {activeWardPatients.length > 0 && `(${activeWardPatients.length} Resting)`}</span>
        </button>

        <button
          onClick={() => setActiveTab('visits')}
          className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'visits'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Daily Visit Log ({healingBayVisits.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('flags')}
          className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'flags'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <AlertCircle className="w-4 h-4" />
          <span>Student Health Flags & Allergies ({activeFlagsCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('incidents')}
          className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'incidents'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Playground Incident Reports ({clinicIncidents.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('requisitions')}
          className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'requisitions'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Medication Requisitions {pendingReqsCount > 0 && `(${pendingReqsCount} Pending)`}</span>
        </button>

        {/* Secondary Navigation Tab: Health Appraisals & Immunizations */}
        <button
          onClick={() => setActiveTab('appraisals')}
          className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'appraisals'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Health Appraisals & Immunizations</span>
        </button>

        <button
          onClick={() => setActiveTab('uploader')}
          className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'uploader'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <UploadCloud className="w-4 h-4 text-rose-300" />
          <span>Upload Medical Archives</span>
        </button>

        <button
          onClick={() => setActiveTab('advisor')}
          className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'advisor'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>AI Clinical Advisor (Gemini 3.8 Flash)</span>
        </button>
      </div>

      {/* Main Grid: Content (3 cols) + Sidebar Widget (1 col) */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
        {/* Left Column (Main Tabs) */}
        <div className="xl:col-span-3 space-y-6">
          {/* TAB: UNIVERSAL MULTI-FORMAT MEDICAL ARCHIVE UPLOADER */}
          {activeTab === 'uploader' && (
            <div className="space-y-6">
              {/* Header Action Bar for Medical Uploads */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-100 text-rose-800 border border-rose-200">
                      Document Processing Hub
                    </span>
                    <h2 className="text-base font-bold text-slate-900">
                      Medical Reports & Clinical Records Upload
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Upload external physician notes, hospital discharge certificates, lab slips, and immunization cards. Files are automatically dispatched and linked to the chosen section.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setDefaultUploadSection('flags');
                    setIsUploadReportModalOpen(true);
                  }}
                  className="px-4 py-2.5 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload Medical Report</span>
                </button>
              </div>

              {/* Uploaded Medical Reports Document Ledger */}
              {medicalReports && medicalReports.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-rose-600" />
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Uploaded Medical Documents Ledger ({medicalReports.length} Files Dispatched)
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-500 ">Real-Time Private Cloud Sync</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs divide-y divide-slate-100">
                      <thead className="bg-slate-50/50 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                        <tr>
                          <th className="py-3 px-4">Document Title & File</th>
                          <th className="py-3 px-4">Dispatched Section</th>
                          <th className="py-3 px-4">Patient / Learner</th>
                          <th className="py-3 px-4">Hospital / Doctor</th>
                          <th className="py-3 px-4">Diagnosis / Notes</th>
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {medicalReports.map((doc) => (
                          <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900">{doc.title}</div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1 font-mono">
                                <FileText className="w-3 h-3 text-slate-400" />
                                {doc.fileName} ({doc.fileSize || 'N/A'})
                              </div>
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                  doc.targetSection === 'flags'
                                    ? 'bg-red-100 text-red-800 border border-red-200'
                                    : doc.targetSection === 'visits'
                                    ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                    : doc.targetSection === 'incidents'
                                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                    : doc.targetSection === 'immunizations'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : 'bg-gold-100 text-gold-800 border border-gold-200'
                                }`}
                              >
                                {doc.targetSection}
                              </span>
                            </td>

                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900">{doc.studentName}</div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                {doc.className} · {doc.admissionNo || 'N/A'}
                              </div>
                            </td>

                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-800">{doc.hospitalOrClinic}</div>
                              {doc.doctorName && (
                                <div className="text-[11px] text-slate-500">Dr. {doc.doctorName}</div>
                              )}
                            </td>

                            <td className="py-3 px-4 max-w-xs">
                              <div className="font-medium text-slate-900 line-clamp-1">{doc.diagnosisSummary}</div>
                              {doc.clinicalNotes && (
                                <div className="text-[11px] text-slate-500 line-clamp-1">{doc.clinicalNotes}</div>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-600">
                              {doc.date}
                            </td>

                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => {
                                    setActiveTab(doc.targetSection as any);
                                  }}
                                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold transition-colors cursor-pointer"
                                  title="Jump to Dispatched Section"
                                >
                                  Open Section
                                </button>
                                <button
                                  onClick={() =>
                                    setDeleteTarget({
                                      type: 'report',
                                      id: doc.id,
                                      name: doc.title,
                                      detail: `${doc.studentName} (${doc.className}) · ${doc.hospitalOrClinic}`,
                                    })
                                  }
                                  className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                                  title="Delete Document (in case of wrong upload)"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Universal Legacy Batch Extraction Pipeline */}
              <HealingBayUploader
                onRecordsCommitted={() => {
                  refreshHealingBayData();
                  fetchSafeStudentRegistry();
                }}
              />
            </div>
          )}

          {/* TAB 0: CLINICAL INGESTION INTERFACE & ACTIVE WARD CENSUS */}
          {activeTab === 'consultation' && (
            <div className="space-y-6">
              {/* Consultation Feedback Notice */}
              {consultationFeedback && (
                <div
                  className={`p-4 rounded-xl border flex items-start justify-between gap-3 animate-in fade-in duration-200 ${
                    consultationFeedback.type === 'crisis'
                      ? 'bg-rose-950 text-white border-rose-500 shadow-md ring-2 ring-rose-500/50'
                      : consultationFeedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                      : 'bg-red-50 text-red-900 border-red-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {consultationFeedback.type === 'crisis' ? (
                      <Flame className="w-5 h-5 text-rose-400 shrink-0 animate-pulse mt-0.5" />
                    ) : consultationFeedback.type === 'success' ? (
                      <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <h4 className="text-sm font-bold">
                        {consultationFeedback.type === 'crisis'
                          ? 'Emergency Crisis Incident Triggered (10m SLA Active)'
                          : consultationFeedback.type === 'success'
                          ? 'Vital Sign Recorded in Central Clinical Register'
                          : 'Clinical Ingestion Error'}
                      </h4>
                      <p className="text-xs mt-0.5 leading-relaxed opacity-95">
                        {consultationFeedback.message}
                      </p>
                      {consultationFeedback.decrementedItem && (
                        <div className="mt-2 text-[11px] bg-black/20 text-white px-2 py-1 rounded inline-block">
                          Pharmacy Dispense: Decremented {consultationFeedback.decrementedItem.name} (Stock now: {consultationFeedback.decrementedItem.currentStock} {consultationFeedback.decrementedItem.unit})
                        </div>
                      )}
                      {consultationFeedback.replenishmentTask && (
                        <div className="mt-1 text-[11px] bg-amber-400/20 text-amber-200 px-2 py-1 rounded block">
                          Stock dropped below 15% threshold: Spawned administrative restocking task {consultationFeedback.replenishmentTask.id}!
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => setConsultationFeedback(null)}
                    className="p-1 rounded hover:bg-black/10 cursor-pointer text-xs"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Responsive Layout: Log Medical Consultation Form alongside Live Active Ward Census */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Form: Log Medical Consultation */}
                <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-rose-50/70 to-slate-50/50">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-rose-600 text-white tracking-wider">
                        Clinical Ingestion
                      </span>
                      <span className="text-xs text-slate-500 ">
                        WAT Clock: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} WAT (UTC+1)
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1">
                      Log Medical Consultation
                    </h3>
                    <p className="text-xs text-slate-500">
                      Record clinical vital observations, triage symptoms, and medication actions directly into the immutable clinic register.
                    </p>
                  </div>

                  <form onSubmit={handleSubmitConsultation} className="p-5 space-y-4">
                    {/* Registered Student Quick Selection */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                        <span>Patient Identity & Profile:</span>
                        <span className="text-[10px] font-normal text-slate-400">Searchable Roster</span>
                      </label>
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="Search registered learner name (e.g. Isah Bala Hikmat)..."
                          value={consultationForm.fullName}
                          onChange={(e) => {
                            const name = e.target.value;
                            setConsultationForm(prev => ({ ...prev, fullName: name }));
                            const matched = rosterStudents.find(s => s.fullName.toLowerCase() === name.toLowerCase());
                            if (matched) {
                              setConsultationForm(prev => ({
                                ...prev,
                                patientId: matched.id,
                                section: matched.className?.toLowerCase().includes('year 7') || matched.className?.toLowerCase().includes('year 8') || matched.className?.toLowerCase().includes('year 9') || matched.className?.toLowerCase().includes('year 10') || matched.className?.toLowerCase().includes('year 11') || matched.className?.toLowerCase().includes('year 12') ? 'Secondary' : 'Primary',
                              }));
                            }
                          }}
                          required
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none font-medium text-slate-900"
                        />
                      </div>

                      {/* Quick Select Buttons */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-semibold text-slate-500">Quick Select:</span>
                        {['Isah Bala Hikmat', 'Arua Kamsy', 'Gabriel-Edonogwu Joshua', 'Alabi Johanna', 'Olawale Churchill', 'Adamu Maryam'].map((name) => (
                          <button
                            type="button"
                            key={name}
                            onClick={() => {
                              const matched = rosterStudents.find(s => s.fullName.toLowerCase() === name.toLowerCase());
                              const isSecondary = name === 'Olawale Churchill' || name === 'Adamu Maryam';
                              setConsultationForm(prev => ({
                                ...prev,
                                fullName: name,
                                patientId: matched ? matched.id : `std-rec-${name.slice(0, 3).toLowerCase()}`,
                                section: isSecondary ? 'Secondary' : 'Primary',
                              }));
                            }}
                            className={`px-2 py-0.5 text-[10px] rounded-md font-semibold transition-colors cursor-pointer border ${
                              consultationForm.fullName.toLowerCase() === name.toLowerCase()
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Patient ID & Section */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Patient ID / Admission No:</label>
                        <input
                          type="text"
                          value={consultationForm.patientId}
                          onChange={(e) => setConsultationForm(prev => ({ ...prev, patientId: e.target.value }))}
                          placeholder="e.g. std-2026-003 or JT/2026/003"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 text-slate-900 focus:border-rose-500 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">School Section:</label>
                        <select
                          value={consultationForm.section}
                          onChange={(e) => setConsultationForm(prev => ({ ...prev, section: e.target.value as any }))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-semibold text-slate-900 focus:border-rose-500 outline-none bg-white"
                        >
                          <option value="Primary">Primary (Pupils / Early Years)</option>
                          <option value="Secondary">Secondary (Years 7–12)</option>
                          <option value="Boarding Hostel">Boarding Hostel (Resident)</option>
                        </select>
                      </div>
                    </div>

                    {/* Body Temperature (°C) with Real-Time Alert Threshold */}
                    <div className="space-y-1.5 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Thermometer className="w-4 h-4 text-rose-600" />
                          <span>Body Temperature (°C):</span>
                        </label>
                        <span
                          className={`text-xs font-extrabold px-2 py-0.5 rounded ${
                            parseFloat(consultationForm.bodyTemperature) >= 39.0
                              ? 'bg-rose-600 text-white animate-pulse'
                              : parseFloat(consultationForm.bodyTemperature) >= 38.0
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {consultationForm.bodyTemperature} °C
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.1"
                          min="34.0"
                          max="43.0"
                          value={consultationForm.bodyTemperature}
                          onChange={(e) => setConsultationForm(prev => ({ ...prev, bodyTemperature: e.target.value }))}
                          className="w-32 px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-300 bg-white text-slate-900 focus:border-rose-500 outline-none"
                        />
                        <div className="flex items-center gap-1">
                          {[36.8, 37.4, 38.5, 39.2].map((t) => (
                            <button
                              type="button"
                              key={t}
                              onClick={() => setConsultationForm(prev => ({ ...prev, bodyTemperature: String(t) }))}
                              className={`px-2 py-1 text-[10px] font-semibold rounded cursor-pointer border ${
                                t >= 39.0
                                  ? 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {t}°C
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Flashing Warning if >= 39.0°C */}
                      {parseFloat(consultationForm.bodyTemperature) >= 39.0 && (
                        <div className="p-2.5 rounded-lg bg-red-600 text-white text-[11px] font-semibold flex items-start gap-2 shadow-sm animate-pulse">
                          <Flame className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                          <div>
                            <strong className="block text-amber-200"><AlertTriangle className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}CRITICAL HYPERPYREXIA EMERGENCY (≥39.0°C)</strong>
                            <span>Submitting this log will immediately record West Africa Time (WAT), broadcast live n8n Cloud webhook (https://n8n.cloud), commit to immutable audit ledger, and fire the 10-minute countdown crisis widget onto executive screens!</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Symptoms Array */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                        <span>Symptoms Array (Select all that apply):</span>
                        <span className="text-[10px] text-slate-400 ">
                          {consultationForm.symptoms.length} Selected
                        </span>
                      </label>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                        {(['Fever', 'Malaria', 'Injury', 'Cough', 'Gastro', 'Other'] as const).map((symptom) => {
                          const isSelected = consultationForm.symptoms.includes(symptom);
                          return (
                            <button
                              type="button"
                              key={symptom}
                              onClick={() => {
                                setConsultationForm(prev => ({
                                  ...prev,
                                  symptoms: isSelected
                                    ? prev.symptoms.filter(s => s !== symptom)
                                    : [...prev.symptoms, symptom],
                                }));
                              }}
                              className={`py-1.5 px-2 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {symptom}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Treatment Action */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Treatment Action Administered:</label>
                      <textarea
                        rows={2}
                        value={consultationForm.treatmentAction}
                        onChange={(e) => setConsultationForm(prev => ({ ...prev, treatmentAction: e.target.value }))}
                        placeholder="e.g. Tepid sponge bath administered; pupil placed in resting observation; SpO2 monitored..."
                        required
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 text-slate-900 focus:border-rose-500 outline-none leading-relaxed"
                      />
                    </div>

                    {/* Medication Administered & Automated Pharmacy Trigger */}
                    <div className="space-y-1.5 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Pill className="w-4 h-4 text-jtis-600" />
                          <span>Medication Administered (Auto-Decrements Inventory):</span>
                        </label>
                        <span className="text-[10px] text-slate-500">Auto-restock &lt;15%</span>
                      </div>
                      <input
                        type="text"
                        value={consultationForm.medicationAdministered}
                        onChange={(e) => setConsultationForm(prev => ({ ...prev, medicationAdministered: e.target.value }))}
                        placeholder="e.g. Paracetamol Pediatric Syrup, Salbutamol Inhaler, Coartem, ORS..."
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 focus:border-rose-500 outline-none"
                      />
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {['Paracetamol Pediatric Syrup', 'Paracetamol Tablets (500mg)', 'Salbutamol Inhaler (100mcg)', 'Coartem', 'ORS', 'Cough Expectorant'].map((med) => (
                          <button
                            type="button"
                            key={med}
                            onClick={() => setConsultationForm(prev => ({ ...prev, medicationAdministered: med }))}
                            className={`px-2 py-0.5 text-[10px] rounded font-medium border transition-colors cursor-pointer ${
                              consultationForm.medicationAdministered === med
                                ? 'bg-jtis-600 text-white border-jtis-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {med}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Clinical Disposition / Status */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Patient Clinical Disposition / Status:</label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {[
                          { val: 'Resting in Bay', label: 'Resting in Bay', desc: 'Placed in Active Ward' },
                          { val: 'Discharged to Class', label: 'Discharged to Class', desc: 'Cleared for lessons' },
                          { val: 'Emergency Referral Required', label: 'Emergency Referral Required', desc: 'Immediate Hospital Escalation' },
                        ].map((st) => {
                          const isSelected = consultationForm.status === st.val;
                          return (
                            <button
                              type="button"
                              key={st.val}
                              onClick={() => setConsultationForm(prev => ({ ...prev, status: st.val as any }))}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? st.val === 'Emergency Referral Required'
                                    ? 'bg-rose-600 text-white border-rose-700 shadow-sm'
                                    : st.val === 'Resting in Bay'
                                    ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                                    : 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                  : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <div className="text-xs font-extrabold">{st.label}</div>
                              <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-white/90' : 'text-slate-500'}`}>
                                {st.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {consultationForm.status === 'Emergency Referral Required' && (
                        <div className="p-2.5 rounded-lg bg-rose-900 text-white text-[11px] font-semibold flex items-start gap-2 shadow-sm animate-pulse">
                          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                          <div>
                            <strong className="block text-amber-200"><AlertOctagon className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}EMERGENCY HOSPITAL REFERRAL PROTOCOL</strong>
                            <span>Will immediately commit West Africa Time (WAT) ledger log, trigger live n8n webhook (https://n8n.cloud), and fire flashing 10-minute executive crisis countdown widget.</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Nurse On Duty & Submit Button */}
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100">
                      <div className="text-[11px] text-slate-500">
                        Nurse: <strong className="text-slate-800">{consultationForm.nurseOnDuty}</strong>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmittingConsultation}
                        className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-400 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                      >
                        {isSubmittingConsultation ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Committing to Ledger...</span>
                          </>
                        ) : (
                          <>
                            <FileCheck className="w-4 h-4" />
                            <span>Register Consultation & Commit Vital Log</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Right: Live Active Ward Census Status Grid */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="p-1 rounded-md bg-rose-100 text-rose-700">
                            <Bed className="w-4 h-4 text-rose-600" />
                          </span>
                          <h3 className="text-base font-bold text-slate-900">
                            Live Active Ward Census
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Patients currently resting in Healing Bay observation beds.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 text-xs font-black uppercase rounded-full ${
                          activeWardPatients.length > 0
                            ? 'bg-rose-100 text-rose-800 border border-rose-300 animate-pulse'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}>
                          {activeWardPatients.length} Resting in Ward
                        </span>
                        <button
                          onClick={fetchClinicVitals}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                          title="Refresh Census"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isLoadingVitals ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Active Ward Census List */}
                    <div className="mt-4 space-y-3">
                      {activeWardPatients.length === 0 ? (
                        <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                          <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                          <h4 className="text-sm font-bold text-slate-800">
                            0 Patients Currently Resting in Healing Bay Ward
                          </h4>
                          <p className="text-xs text-slate-500 mt-1">
                            Facility In Nominal Standby. Observation beds are sanitized and ready for triage intake.
                          </p>
                        </div>
                      ) : (
                        activeWardPatients.map((patient: ClinicVital) => (
                          <div
                            key={patient.id}
                            className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs hover:border-rose-300 transition-all space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="text-sm font-extrabold text-slate-900">
                                    {patient.fullName}
                                  </h4>
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                    {patient.section}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  Patient ID: {patient.patientId} · Logged: {patient.watTimestamp}
                                </p>
                              </div>

                              <span
                                className={`px-2 py-0.5 rounded text-xs font-black ${
                                  patient.bodyTemperature >= 39.0
                                    ? 'bg-rose-600 text-white animate-pulse'
                                    : patient.bodyTemperature >= 38.0
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-emerald-100 text-emerald-900'
                                }`}
                              >
                                {patient.bodyTemperature} °C
                              </span>
                            </div>

                            {/* Symptoms Pills */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Symptoms:</span>
                              {patient.symptoms && patient.symptoms.length > 0 ? (
                                patient.symptoms.map((s: string) => (
                                  <span
                                    key={s}
                                    className="px-2 py-0.5 text-[10px] font-bold rounded bg-rose-50 text-rose-700 border border-rose-200"
                                  >
                                    {s}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[10px] text-slate-400">None flagged</span>
                              )}
                            </div>

                            {/* Treatment & Medication */}
                            <div className="p-2.5 rounded-lg bg-slate-50 text-xs text-slate-700 space-y-1">
                              <div>
                                <strong className="text-slate-900">Action: </strong>
                                <span>{patient.treatmentAction}</span>
                              </div>
                              {patient.medicationAdministered && (
                                <div className="flex items-center gap-1 text-jtis-700 font-medium">
                                  <Pill className="w-3.5 h-3.5 shrink-0" />
                                  <span>Medication: {patient.medicationAdministered}</span>
                                </div>
                              )}
                            </div>

                            {/* Fast Action Buttons: Discharge or Emergency Referral */}
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                              <span className="text-[10px] text-slate-400">
                                Nurse: {patient.loggedByNurse || 'Duty Nurse'}
                              </span>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleDischargeFromCensus(patient)}
                                  className="px-3 py-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Discharge to Class</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setReferralModalData({
                                      student: {
                                        id: patient.patientId,
                                        fullName: patient.fullName,
                                        admissionNo: patient.patientId,
                                        className: patient.section,
                                      },
                                      vitals: {
                                        temperature: `${patient.bodyTemperature} °C`,
                                        bp: '115/75 mmHg',
                                        pulse: '84 bpm',
                                      },
                                      symptoms: patient.symptoms.join(', '),
                                      actionTaken: patient.treatmentAction,
                                      nurseOnDuty: patient.loggedByNurse || 'James Esther Ifeoluwa',
                                      referralReason: `Acute clinical escalation for ${patient.fullName} (${patient.section})`,
                                    });
                                    setIsReferralModalOpen(true);
                                  }}
                                  className="px-3 py-1 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                                >
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  <span>Emergency Referral</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Historical Consultations Ledger Drawer */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-500" />
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Complete Clinical Vital Register ({clinicVitals.length} Records)
                        </h4>
                      </div>
                      <button
                        onClick={() => setActiveTab('visits')}
                        className="text-xs font-bold text-rose-600 hover:text-rose-700 underline cursor-pointer"
                      >
                        View Full Visits Table →
                      </button>
                    </div>

                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                      {clinicVitals.slice(0, 8).map((vital) => (
                        <div key={vital.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900">{vital.fullName}</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {vital.section} · {vital.watTimestamp}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-bold text-slate-800">{vital.bodyTemperature}°C</span>
                            <span className={`block text-[10px] font-semibold ${
                              vital.status === 'Resting in Bay'
                                ? 'text-amber-700'
                                : vital.status === 'Discharged to Class'
                                ? 'text-emerald-700'
                                : 'text-rose-700'
                            }`}>
                              {vital.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: VISITS LOG */}
          {activeTab === 'visits' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Healing Bay Daily Visits Registry</h2>
                  <p className="text-xs text-slate-500">
                    Log and track student patient complaints, vital signs, contagion isolation status, and treatments.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center bg-slate-100 rounded-lg p-1 text-xs">
                    {(['all', 'today', 'isolated', 'observation', 'parent_contacted'] as const).map(
                      (filter) => (
                        <button
                          key={filter}
                          onClick={() => setVisitFilter(filter)}
                          className={`px-2.5 py-1 rounded-md capitalize font-semibold transition-colors cursor-pointer ${
                            visitFilter === filter
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {filter.replace('_', ' ')}
                        </button>
                      )
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setDefaultUploadSection('visits');
                      setIsUploadReportModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <UploadCloud className="w-3.5 h-3.5 text-rose-600" />
                    <span>Upload Report</span>
                  </button>

                  <button
                    onClick={() => setIsLogVisitModalOpen(true)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Visit</span>
                  </button>
                </div>
              </div>

              {filteredVisits.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <Activity className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm font-semibold">No clinic visits recorded for this view.</p>
                  <button
                    onClick={() => setIsLogVisitModalOpen(true)}
                    className="mt-3 px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Log First Visit
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-3 px-4">Student & Class</th>
                        <th className="py-3 px-4">Time In / Out</th>
                        <th className="py-3 px-4">Vitals (Temp / BP / Pulse)</th>
                        <th className="py-3 px-4">Symptoms & Assessment</th>
                        <th className="py-3 px-4">Action Taken</th>
                        <th className="py-3 px-4">Isolation Check</th>
                        <th className="py-3 px-4">Nurse on Duty</th>
                        <th className="py-3 px-4">Referral / Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredVisits.map((visit) => (
                        <tr key={visit.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{visit.studentName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {visit.className} · {visit.admissionNo || 'JT/2026'}
                            </div>
                            {visit.parentContacted && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-100 text-rose-800 mt-0.5">
                                <Phone className="w-2.5 h-2.5 text-rose-600" />
                                Parent Contacted
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-semibold text-slate-800">{visit.timeIn}</div>
                            <div className="text-[11px] text-slate-400">
                              {visit.timeOut ? `Out: ${visit.timeOut}` : 'Present in bay'}
                            </div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="space-y-0.5 text-[11px]">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded font-bold mr-1 ${
                                  parseFloat(visit.vitals.temperature) >= 38.0
                                    ? 'bg-red-100 text-red-800 border border-red-200'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {visit.vitals.temperature}
                              </span>
                              <span className="text-slate-600">BP: {visit.vitals.bp}</span>
                              <div className="text-slate-500 text-[10px]">Pulse: {visit.vitals.pulse}</div>
                            </div>
                          </td>

                          <td className="py-3 px-4 max-w-xs">
                            <p className="line-clamp-2 text-slate-700 leading-relaxed">{visit.symptoms}</p>
                          </td>

                          <td className="py-3 px-4 max-w-xs">
                            <p className="line-clamp-2 text-slate-700 leading-relaxed font-medium">
                              {visit.actionTaken}
                            </p>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            {visit.isolationCheck ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                                YES · Isolated
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600">
                                No
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-semibold text-slate-800">{visit.nurseOnDuty}</div>
                            <div className="text-[10px] text-slate-400">School Nurse</div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleTriggerReferralForVisit(visit)}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded font-bold text-[10px] transition-colors cursor-pointer flex items-center gap-1"
                                title="Generate Emergency Hospital Referral Form"
                              >
                                <FileText className="w-3 h-3 text-rose-600" />
                                <span>Referral</span>
                              </button>

                              {visit.status !== 'Discharged' ? (
                                <button
                                  onClick={() =>
                                    updateHealingBayVisit(visit.id, {
                                      status: 'Discharged',
                                      timeOut: new Date().toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      }),
                                    })
                                  }
                                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold text-[10px] transition-colors cursor-pointer"
                                  title="Mark Discharged and Returned to Class"
                                >
                                  Discharge
                                </button>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  Discharged
                                </span>
                              )}

                              <button
                                onClick={() =>
                                  setDeleteTarget({
                                    type: 'visit',
                                    id: visit.id,
                                    name: visit.studentName,
                                    detail: `${visit.className} · Check-in: ${visit.timeIn} (${visit.date}) · Symptoms: ${visit.symptoms}`,
                                  })
                                }
                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                                title="Delete Visit Record (in case of wrong entry)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: STUDENT HEALTH FLAGS */}
          {activeTab === 'flags' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-100 text-red-800 border border-red-200">
                      Profile Mapping Matrix
                    </span>
                    <h2 className="text-base font-bold text-slate-900">
                      Active Student Health Flags & Allergy Profiles
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Known severe allergies, chronic health conditions (Asthma, Sickle Cell, Peanut Allergy), and emergency protocols. Automatically flashes cautionary alert banner during visit intake.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setDefaultUploadSection('flags');
                      setIsUploadReportModalOpen(true);
                    }}
                    className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <UploadCloud className="w-3.5 h-3.5 text-rose-600" />
                    <span>Upload Medical Report</span>
                  </button>
                  <button
                    onClick={() => setIsAddFlagModalOpen(true)}
                    className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Flag Student Profile</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {studentHealthFlags.map((flag) => (
                  <div
                    key={flag.id}
                    className={`bg-white rounded-xl border p-4 shadow-2xs transition-all relative ${
                      flag.severity === 'CRITICAL'
                        ? 'border-red-300 ring-1 ring-red-400/30'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase rounded mb-1 ${
                            flag.severity === 'CRITICAL'
                              ? 'bg-red-600 text-white'
                              : flag.severity === 'HIGH'
                              ? 'bg-amber-600 text-white'
                              : 'bg-blue-600 text-white'
                          }`}
                        >
                          {flag.severity} · {flag.conditionType}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{flag.studentName}</h3>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {flag.className} · {flag.admissionNo || 'JT/2026'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateStudentHealthFlag(flag.id, { active: !flag.active })}
                          className={`px-2 py-0.5 text-[10px] font-bold rounded cursor-pointer ${
                            flag.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {flag.active ? 'ACTIVE' : 'INACTIVE'}
                        </button>
                        <button
                          onClick={() =>
                            setDeleteTarget({
                              type: 'flag',
                              id: flag.id,
                              name: flag.studentName,
                              detail: `${flag.conditionType}: ${flag.conditionName} (${flag.className})`,
                            })
                          }
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                          title="Delete Flag (in case of wrong inputation)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="bg-red-50/70 border border-red-200/60 rounded-lg p-2.5 my-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-red-900 block mb-0.5">
                        Diagnosed Condition:
                      </span>
                      <p className="text-xs font-bold text-red-950">{flag.conditionName}</p>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Emergency Clinical Protocol:
                      </span>
                      <p className="text-[11px] text-slate-800 bg-slate-50 p-2 rounded border border-slate-200/60 leading-relaxed font-medium">
                        {flag.emergencyProtocol}
                      </p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {flag.parentContact || '+234 803 000 0000'}
                      </span>
                      <span>Flagged: {flag.flaggedDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PLAYGROUND INCIDENT REPORTS */}
          {activeTab === 'incidents' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-orange-100 text-orange-800 border border-orange-200">
                      Campus Safety Tracking
                    </span>
                    <h2 className="text-base font-bold text-slate-900">
                      Campus & Playground Injury Incidents
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Track playground equipment trauma, sports pitch accidents, first-aid interventions, and safety compliance audits.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setDefaultUploadSection('incidents');
                      setIsUploadReportModalOpen(true);
                    }}
                    className="px-3 py-2 bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-300 font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <UploadCloud className="w-3.5 h-3.5 text-orange-600" />
                    <span>Upload Referral</span>
                  </button>
                  <button
                    onClick={() => setIsAddIncidentModalOpen(true)}
                    className="px-3.5 py-2 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log Incident Injury</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {clinicIncidents.map((incident) => (
                  <div
                    key={incident.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase rounded mb-1 ${
                            incident.severity === 'Severe' || incident.severity === 'Critical'
                              ? 'bg-red-600 text-white'
                              : incident.severity === 'Moderate'
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-700 text-white'
                          }`}
                        >
                          {incident.severity} Severity
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{incident.studentName}</h3>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {incident.className} · {incident.date} at {incident.time}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-slate-100 text-slate-700">
                          {incident.status}
                        </span>
                        <button
                          onClick={() =>
                            setDeleteTarget({
                              type: 'incident',
                              id: incident.id,
                              name: incident.studentName,
                              detail: `${incident.severity} Injury · ${incident.locationOfIncident} (${incident.date})`,
                            })
                          }
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                          title="Delete Incident Record (in case of wrong entry)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/70 text-xs space-y-1">
                      <div className="text-[11px] font-bold text-slate-900">
                        <MapPin className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Location: {incident.locationOfIncident}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        <Settings className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Equipment Involved: <strong>{incident.equipmentInvolved}</strong>
                      </div>
                    </div>

                    <div className="text-xs space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Incident Description:
                      </span>
                      <p className="text-slate-700 leading-relaxed text-[11px]">
                        {incident.incidentDescription}
                      </p>
                    </div>

                    <div className="text-xs space-y-1 bg-emerald-50/60 p-2 rounded border border-emerald-200/60">
                      <span className="text-[10px] font-bold uppercase text-emerald-900">First Aid Given:</span>
                      <p className="text-emerald-950 font-medium text-[11px]">
                        {incident.firstAidAdministered}
                      </p>
                    </div>

                    {incident.preventativeRecommendations && (
                      <div className="text-xs space-y-1 bg-amber-50/60 p-2 rounded border border-amber-200/60">
                        <span className="text-[10px] font-bold uppercase text-amber-900">
                          Safety Recommendation:
                        </span>
                        <p className="text-amber-950 text-[11px]">
                          {incident.preventativeRecommendations}
                        </p>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Logged by: {incident.reportedByNurse}</span>
                      <span>Supervisor: {incident.supervisorNotified ? 'Notified' : 'Pending'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: MEDICATION REQUISITIONS */}
          {activeTab === 'requisitions' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-100 text-blue-800 border border-blue-200">
                      Stock Control & Approvals
                    </span>
                    <h2 className="text-base font-bold text-slate-900">
                      Medication & Clinic Supply Requisitions
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Stock replenishment workflow. Approved and audited by Clinic Supervisor{' '}
                    <strong>Mr. Shola Durowaiye</strong>.
                  </p>
                </div>

                <button
                  onClick={() => setIsAddRequisitionModalOpen(true)}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Request Medical Stock</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {medicationRequisitions.map((req) => (
                  <div
                    key={req.id}
                    className={`bg-white rounded-xl border p-4 shadow-2xs space-y-3 transition-all ${
                      req.approvalStatus === 'Pending'
                        ? 'border-blue-300 ring-1 ring-blue-400/20'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            {req.code}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase ${
                              req.urgency === 'CRITICAL'
                                ? 'bg-red-600 text-white'
                                : req.urgency === 'HIGH'
                                ? 'bg-amber-600 text-white'
                                : 'bg-slate-700 text-white'
                            }`}
                          >
                            {req.urgency} Urgency
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{req.itemRequested}</h3>
                        <p className="text-[11px] text-slate-500 font-medium">Category: {req.category}</p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                            req.approvalStatus === 'Approved'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : req.approvalStatus === 'Rejected'
                              ? 'bg-red-100 text-red-800 border border-red-300'
                              : 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse'
                          }`}
                        >
                          {req.approvalStatus}
                        </span>
                        <button
                          onClick={() =>
                            setDeleteTarget({
                              type: 'requisition',
                              id: req.id,
                              name: `#${req.code} · ${req.itemRequested}`,
                              detail: `Quantity: ${req.quantity} · Requested by ${req.requestedBy}`,
                            })
                          }
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                          title="Delete Requisition (in case of wrong entry)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block">
                          Quantity Requested:
                        </span>
                        <span className="font-bold text-slate-800">{req.quantity}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block">Current Stock:</span>
                        <span className="font-medium text-slate-700">{req.currentStockLevel}</span>
                      </div>
                    </div>

                    <div className="text-xs space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Clinical Justification:
                      </span>
                      <p className="text-slate-700 leading-relaxed text-[11px]">{req.reason}</p>
                    </div>

                    {req.supervisorNotes && (
                      <div className="text-xs space-y-0.5 bg-slate-100/80 p-2 rounded border border-slate-200">
                        <span className="text-[10px] font-bold uppercase text-slate-600">
                          Supervisor Remarks:
                        </span>
                        <p className="text-slate-800 text-[11px]">{req.supervisorNotes}</p>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Requested by: <strong>{req.requestedBy}</strong>
                      </span>
                      <span>Date: {req.requestedDate}</span>
                    </div>

                    {/* Supervisor Approval Action (Mr. Shola Durowaiye or Executives) */}
                    {isSupervisor && req.approvalStatus === 'Pending' && (
                      <div className="pt-2 border-t border-slate-200/80 flex items-center gap-2">
                        <button
                          onClick={() =>
                            approveMedicationRequisition(
                              req.id,
                              'Approved',
                              `Approved by Supervisor Mr. Shola Durowaiye for immediate clinic procurement.`
                            )
                          }
                          className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Approve Stock (Mr. Shola Durowaiye)</span>
                        </button>
                        <button
                          onClick={() =>
                            approveMedicationRequisition(
                              req.id,
                              'Rejected',
                              `Requisition deferred pending physical inventory audit by Mr. Shola Durowaiye.`
                            )
                          }
                          className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-800 rounded-lg font-bold text-xs transition-colors cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: HEALTH APPRAISALS & IMMUNIZATIONS */}
          {activeTab === 'appraisals' && (
            <HealthAppraisalsTab studentRegistry={rosterStudents} />
          )}

          {/* TAB 6: AI CLINICAL ADVISOR (Gemini 3.8 Flash) */}
          {activeTab === 'advisor' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-gold-100 text-gold-900 border border-gold-200 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-gold-600" />
                        Powered by Gemini 3.8 Flash
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs font-semibold text-slate-600">Isolated Clinical Workspace</span>
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 mt-1">
                      AI Clinical & First-Aid Advisor
                    </h2>
                    <p className="text-xs text-slate-500">
                      Assisting school nurses with drafting community health bulletins, referencing childhood first-aid metrics, and formatting playground incident layout blocks.
                    </p>
                  </div>
                </div>

                {/* Permanent Warning Banner */}
                <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 flex items-start gap-3 shadow-xs">
                  <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                      Permanent Warning Banner
                    </h4>
                    <p className="text-xs text-amber-800 leading-relaxed font-black">
                      General Medical Information Only — Not a Diagnostic Tool.
                    </p>
                    <p className="text-[11px] text-amber-700 mt-0.5 leading-relaxed">
                      Connects an isolated view of Gemini 3.8 Flash to assist duty nurses (James Esther Ifeoluwa, Suleiman Queen Esther, Yusuf Blessing Adomu) with community bulletins, pediatric metrics, and structured incident text formatting.
                    </p>
                  </div>
                </div>

                {/* Task Quick Selectors */}
                <div>
                  <span className="text-xs font-bold text-slate-700 block mb-2">Select Clinical Task:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      {
                        id: 'guideline',
                        label: 'Community Health Bulletin',
                        desc: 'Draft campus hygiene, flu, hydration bulletins',
                      },
                      {
                        id: 'compliance',
                        label: 'Childhood First-Aid Metrics',
                        desc: 'Reference standardized pediatric care standards',
                      },
                      {
                        id: 'format_report',
                        label: 'Format Incident Text Blocks',
                        desc: 'Structured report blocks for executive audit',
                      },
                    ].map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setAiTask(item.id as any);
                          if (item.id === 'guideline' && !aiPrompt) {
                            setAiPrompt(
                              'Draft a parent and teacher community health bulletin on seasonal conjunctivitis and fever containment in primary and secondary classrooms.'
                            );
                          } else if (item.id === 'compliance' && !aiPrompt) {
                            setAiPrompt(
                              'Childhood first-aid metrics for sudden acute pediatric epistaxis (nosebleeds) and heat exhaustion during school sporting events.'
                            );
                          } else if (item.id === 'format_report' && !aiPrompt) {
                            setAiPrompt(
                              'Student fell from monkey bars, 3cm laceration on right knee, cleaned with Savlon and applied sterile dressing. Vitals normal.'
                            );
                          }
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          aiTask === item.id
                            ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="font-bold text-xs">{item.label}</div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            aiTask === item.id ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {item.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Prompt Input Box */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Clinical Topic, Metrics Query, or Incident Notes:
                  </label>
                  <textarea
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Enter details for the AI Clinical Advisor..."
                    rows={4}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none leading-relaxed"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-[11px] text-slate-500">
                    Model: <strong>Gemini 3.8 Flash</strong> · Server-side isolated proxy
                  </div>

                  <button
                    onClick={() => handleRunAiAdvisor()}
                    disabled={isAiLoading || !aiPrompt.trim()}
                    className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
                  >
                    {isAiLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                        <span>Synthesizing Guidance...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>Run AI Clinical Advisor</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Generated Advisor Response */}
                {aiResponse && (
                  <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-emerald-600" />
                        Synthesized Guidance Output
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={copyAiResponse}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {copied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copied ? 'Copied!' : 'Copy to Clipboard'}</span>
                        </button>
                        <button
                          onClick={() => window.print()}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print Document</span>
                        </button>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-xs text-slate-800 leading-relaxed font-sans whitespace-pre-wrap">
                      {aiResponse}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: MULTI-FORMAT MEDICAL ARCHIVE UPLOADER & REAL-TIME INGESTION MONITORING GRID */}
          {activeTab === 'uploader' && (
            <div className="space-y-6">
              <HealingBayUploader onRecordsCommitted={() => refreshHealingBayData()} />
              <MedicalMonitoringPanel />
            </div>
          )}
        </div>

        {/* Right Column: First-Aid Inventory & Handover Widget */}
        <div className="xl:col-span-1 space-y-6">
          <FirstAidInventoryWidget
            onRequestRequisition={handleQuickRequisitionFromInventory}
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: LOG CLINIC VISIT WITH DIRECT 280 STUDENT REGISTRY DROPDOWN,      */}
      {/* CAUTIONARY ALERT FLASH, RECENT VISIT HISTORY, & REFERRAL GENERATOR        */}
      {/* ========================================================================= */}
      {isLogVisitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl space-y-5 my-8 text-left animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                  Clinical Intake
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">Log Student Healing Bay Visit</h3>
              </div>
              <button
                onClick={() => {
                  setIsLogVisitModalOpen(false);
                  setSelectedStudentForVisit(null);
                  setActiveHealthAlertNotice(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Quick Test Simulation Banner */}
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-rose-900">
                <Sparkles className="w-4 h-4 text-rose-600 shrink-0" />
                <div>
                  <strong className="block">End-to-End Test Simulation:</strong>
                  <span className="text-[11px] text-rose-700">Isah Bala Hikmat (Pre-Nursery) · Mild fever and cough · Nurse Esther · Parent Contacted</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSimulateTestVisit}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold text-xs shadow-2xs transition-colors cursor-pointer shrink-0"
              >
                Simulate Test Intake
              </button>
            </div>

            <form onSubmit={handleSubmitVisit} className="space-y-4">
              {/* Read-Only Student Registry Dropdown with Search (Bound to 280 Registered Learners) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Select Student (Read-Only Registry Link):</span>
                  <span className="text-[10px] font-normal text-slate-400">
                    Searchable by Name or Class (280 Learners Central Registry)
                  </span>
                </label>

                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search registered learner (e.g. Isah Bala Hikmat, Arua Kamsy, Gabriel-Edonogwu Joshua, Alabi Johanna)..."
                      value={searchStudentTerm}
                      onChange={(e) => {
                        setSearchStudentTerm(e.target.value);
                        setIsDropdownOpen(true);
                        if (
                          selectedStudentForVisit &&
                          (selectedStudentForVisit.fullName || '').toLowerCase() !== (e.target.value || '').toLowerCase()
                        ) {
                          setSelectedStudentForVisit(null);
                          setActiveHealthAlertNotice(null);
                        }
                      }}
                      onFocus={() => setIsDropdownOpen(true)}
                      className="w-full pl-9 pr-16 py-2.5 text-xs rounded-xl border border-slate-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none bg-white font-medium text-slate-900 shadow-2xs"
                    />

                    <div className="absolute right-2 top-2 flex items-center gap-1">
                      {searchStudentTerm && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchStudentTerm('');
                            setSelectedStudentForVisit(null);
                            setActiveHealthAlertNotice(null);
                            setIsDropdownOpen(true);
                          }}
                          className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-xs cursor-pointer"
                          title="Clear search field"
                        >
                          ✕
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title={isDropdownOpen ? 'Collapse list' : 'Expand student list'}
                      >
                        {isDropdownOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Priority Registered Roster Quick-Select Chips */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] font-semibold text-slate-500">Quick Select:</span>
                    {['Isah Bala Hikmat', 'Arua Kamsy', 'Gabriel-Edonogwu Joshua', 'Alabi Johanna'].map((name) => {
                      const isSelected = (selectedStudentForVisit?.fullName || '').toLowerCase() === (name || '').toLowerCase();
                      return (
                        <button
                          type="button"
                          key={name}
                          onClick={() => {
                            const matched = rosterStudents.find(
                              (s) => (s.fullName || '').toLowerCase() === (name || '').toLowerCase()
                            );
                            if (matched) {
                              handleSelectStudentForVisit(matched);
                            } else {
                              setSearchStudentTerm(name);
                              setIsDropdownOpen(true);
                            }
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-rose-100 text-rose-900 border-rose-300 ring-1 ring-rose-400 shadow-2xs'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Dynamic Searchable Roster Dropdown Menu */}
                  {isDropdownOpen && (
                    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white shadow-lg relative z-30">
                      {filteredStudents.length === 0 ? (
                        <div className="p-3 text-xs text-slate-500 italic text-center">
                          No registered learner found matching "{searchStudentTerm}".
                        </div>
                      ) : (
                        filteredStudents.map((st) => {
                          const hasFlag = st.hasActiveFlag;
                          const isSelected = selectedStudentForVisit?.id === st.id;
                          return (
                            <button
                              type="button"
                              key={st.id}
                              onClick={() => handleSelectStudentForVisit(st)}
                              className={`w-full text-left px-3.5 py-2.5 hover:bg-rose-50 flex items-center justify-between transition-colors cursor-pointer ${
                                isSelected ? 'bg-rose-50/80 font-bold' : ''
                              }`}
                            >
                              <div>
                                <div className="font-bold text-xs text-slate-900 flex items-center gap-2">
                                  <span>{st.fullName}</span>
                                  {isSelected && (
                                    <span className="px-1.5 py-0.2 text-[9px] bg-rose-600 text-white rounded font-bold">
                                      Selected
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  {st.className} · {st.admissionNo || 'JT/2026'} · {st.gender}
                                </div>
                              </div>
                              {hasFlag && (
                                <span className="px-2 py-0.5 text-[9px] font-extrabold uppercase bg-red-100 text-red-800 rounded border border-red-300 flex items-center gap-1 shrink-0">
                                  <AlertCircle className="w-3 h-3 text-red-600" />
                                  Health Flag
                                </span>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* Confirmed Selection Badge & Referral Trigger */}
                  {selectedStudentForVisit && (
                    <div className="bg-slate-50 p-3 rounded-xl border border-rose-200 space-y-2.5 mt-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div>
                            <div className="font-bold text-sm text-slate-900">
                              {selectedStudentForVisit.fullName}
                            </div>
                            <div className="text-xs text-slate-500 ">
                              Class: {selectedStudentForVisit.className} · {selectedStudentForVisit.admissionNo || 'JT/2026'} · Parent Phone: {selectedStudentForVisit.parentPhone || '+234 800 000 0000'}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStudentForVisit(null);
                            setSearchStudentTerm('');
                            setActiveHealthAlertNotice(null);
                            setIsDropdownOpen(true);
                          }}
                          className="px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-100 rounded-lg font-bold transition-colors cursor-pointer"
                        >
                          Change
                        </button>
                      </div>

                      {/* High-visibility Action: Generate Emergency Hospital Referral Form */}
                      <button
                        type="button"
                        onClick={handleTriggerReferralForActiveStudent}
                        className="w-full py-2 px-3 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors"
                      >
                        <ShieldAlert className="w-4 h-4 text-white" />
                        <span>Generate Emergency Hospital Referral Form</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* HIGH-VISIBILITY HEALTH ALERT FLASH BANNER IF ACTIVE HEALTH FLAG EXISTS */}
              {activeHealthAlertNotice && activeHealthAlertNotice.length > 0 && (
                <div className="bg-red-50 border-2 border-red-500 rounded-xl p-4 space-y-2 ring-4 ring-red-400/30 animate-pulse">
                  <div className="flex items-center gap-2 text-red-900 font-extrabold text-xs uppercase tracking-wide">
                    <AlertTriangle className="w-5 h-5 text-red-600 animate-bounce" />
                    <span><AlertTriangle className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}ACTIVE ALLERGY & MEDICAL WARNING: HIGH-VISIBILITY CLINICAL ALERT</span>
                  </div>

                  {activeHealthAlertNotice.map((flag) => (
                    <div key={flag.id} className="bg-white p-3.5 rounded-xl border-2 border-red-300 text-xs space-y-1.5 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-red-800 text-xs flex items-center gap-1.5">
                          <span className="px-2 py-0.5 bg-red-600 text-white rounded text-[10px] font-black uppercase">
                            {flag.conditionType || 'Allergy'} Warning
                          </span>
                          <span>{flag.conditionName}</span>
                          <span className="text-[10px] text-red-600 font-bold">({flag.severity})</span>
                        </span>
                        <span className="text-[10px] text-slate-600 font-bold">
                          Parent Contact: {flag.parentContact}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-800 bg-red-50/80 p-2.5 rounded-lg border border-red-200">
                        <strong className="text-red-900">Mandatory Emergency Protocol:</strong> {flag.emergencyProtocol}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* COLLAPSIBLE RECENT VISIT HISTORY DRAWER */}
              {selectedStudentForVisit && (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/60">
                  <button
                    type="button"
                    onClick={() => setIsRecentVisitsDrawerOpen(!isRecentVisitsDrawerOpen)}
                    className="w-full p-2.5 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-rose-600" />
                      <span>Recent Visit History ({studentPastVisits.length} visits in 2026/2027 term)</span>
                    </div>
                    {isRecentVisitsDrawerOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </button>

                  {isRecentVisitsDrawerOpen && (
                    <div className="p-3 border-t border-slate-200 bg-white space-y-2 max-h-44 overflow-y-auto">
                      {studentPastVisits.length === 0 ? (
                        <p className="text-[11px] text-slate-500 italic">
                          No previous visits recorded for {selectedStudentForVisit.fullName} during the current 2026/2027 academic term.
                        </p>
                      ) : (
                        studentPastVisits.map((pv) => (
                          <div
                            key={pv.id}
                            className="p-2 rounded-lg border border-slate-100 bg-slate-50 text-[11px] space-y-1"
                          >
                            <div className="flex items-center justify-between font-semibold">
                              <span className="text-slate-900">
                                {pv.date} at {pv.timeIn}
                              </span>
                              <span className="text-rose-700 ">
                                Temp: {pv.vitals.temperature} · BP: {pv.vitals.bp} · Pulse: {pv.vitals.pulse}
                              </span>
                            </div>
                            <p className="text-slate-700">
                              <strong>Symptoms:</strong> {pv.symptoms}
                            </p>
                            <p className="text-slate-600">
                              <strong>Treatment Given:</strong> {pv.actionTaken}
                            </p>
                            <div className="text-[10px] text-slate-400 flex items-center justify-between">
                              <span>Attending Nurse: {pv.nurseOnDuty}</span>
                              {pv.isolationCheck && (
                                <span className="font-bold text-amber-700">Quarantined</span>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Vitals row */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Temperature (°C):
                  </label>
                  <input
                    type="text"
                    required
                    value={visitForm.temp}
                    onChange={(e) => setVisitForm({ ...visitForm, temp: e.target.value })}
                    placeholder="37.0"
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-rose-500 outline-none "
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Blood Pressure:</label>
                  <input
                    type="text"
                    required
                    value={visitForm.bp}
                    onChange={(e) => setVisitForm({ ...visitForm, bp: e.target.value })}
                    placeholder="110/70"
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-rose-500 outline-none "
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Pulse (bpm):</label>
                  <input
                    type="text"
                    required
                    value={visitForm.pulse}
                    onChange={(e) => setVisitForm({ ...visitForm, pulse: e.target.value })}
                    placeholder="76"
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-rose-500 outline-none "
                  />
                </div>
              </div>

              {/* Symptoms & Action */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Symptoms / Chief Complaint:</label>
                <textarea
                  required
                  rows={2}
                  value={visitForm.symptoms}
                  onChange={(e) => setVisitForm({ ...visitForm, symptoms: e.target.value })}
                  placeholder="Describe pupil physical symptoms (e.g. Acute headache, abdominal pain, fever chills, wheezing)..."
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-rose-500 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Action Taken & Treatment Given:</label>
                <textarea
                  required
                  rows={2}
                  value={visitForm.actionTaken}
                  onChange={(e) => setVisitForm({ ...visitForm, actionTaken: e.target.value })}
                  placeholder="Clinical intervention given (e.g. Oral Paracetamol syrup 15ml, normal saline wound dressing, bed rest)..."
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-rose-500 outline-none"
                />
              </div>

              {/* Isolation Check Toggle */}
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visitForm.isolationCheck}
                    onChange={(e) => setVisitForm({ ...visitForm, isolationCheck: e.target.checked })}
                    className="w-4 h-4 text-amber-600 rounded border-amber-300 focus:ring-amber-500"
                  />
                  <span className="text-xs font-bold text-amber-950">
                    Contagion Isolation Check (Yes/No toggle for highly contagious cases like chickenpox, measles, or conjunctivitis)
                  </span>
                </label>

                {visitForm.isolationCheck && (
                  <input
                    type="text"
                    placeholder="Specific reason for isolation (e.g. Productive cough with rash, pink eye conjunctivitis, chickenpox)..."
                    value={visitForm.isolationReason}
                    onChange={(e) => setVisitForm({ ...visitForm, isolationReason: e.target.value })}
                    className="w-full p-2 text-xs rounded-lg border border-amber-300 bg-white outline-none"
                  />
                )}
              </div>

              {/* Nurse on Duty and Parent Contacted Checkbox */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Nurse on Duty:</label>
                  <select
                    value={visitForm.nurseOnDuty}
                    onChange={(e) => setVisitForm({ ...visitForm, nurseOnDuty: e.target.value })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-rose-500 outline-none bg-white font-medium"
                  >
                    <option value="James Esther Ifeoluwa">James Esther Ifeoluwa</option>
                    <option value="Suleiman Queen Esther">Suleiman Queen Esther</option>
                    <option value="Yusuf Blessing Adomu">Yusuf Blessing Adomu</option>
                  </select>
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={visitForm.parentContacted}
                      onChange={(e) => setVisitForm({ ...visitForm, parentContacted: e.target.checked })}
                      className="w-4 h-4 text-rose-600 rounded"
                    />
                    <span>Parent / Guardian Contacted</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLogVisitModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedStudentForVisit}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                >
                  Confirm & Commit Visit Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ADD STUDENT HEALTH FLAG                                          */}
      {/* ========================================================================= */}
      {isAddFlagModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4 my-8 text-left animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                  Medical Profile Registry
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">Add Student Health Flag</h3>
              </div>
              <button
                onClick={() => setIsAddFlagModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitFlag} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Student Full Name (From Registered Roster):
                </label>
                <div className="space-y-1.5">
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="Search or select learner (e.g. Isah Bala Hikmat, Arua Kamsy, Gabriel-Edonogwu Joshua, Alabi Johanna)..."
                      value={flagForm.studentName}
                      onChange={(e) => {
                        setFlagForm({ ...flagForm, studentName: e.target.value });
                        setIsFlagStudentDropdownOpen(true);
                      }}
                      onFocus={() => setIsFlagStudentDropdownOpen(true)}
                      className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-red-500 outline-none"
                    />
                    {isFlagStudentDropdownOpen && (
                      <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white shadow-lg z-30">
                        {rosterStudents
                          .filter((s) =>
                            !flagForm.studentName.trim()
                              ? true
                              : (s.fullName || '').toLowerCase().includes(flagForm.studentName.toLowerCase()) ||
                                (s.className || '').toLowerCase().includes(flagForm.studentName.toLowerCase())
                          )
                          .slice(0, 30)
                          .map((st) => (
                            <button
                              type="button"
                              key={st.id}
                              onClick={() => {
                                setFlagForm({
                                  ...flagForm,
                                  studentId: st.id,
                                  studentName: st.fullName,
                                  admissionNo: st.admissionNo,
                                  className: st.className,
                                  parentContact: st.parentPhone || flagForm.parentContact,
                                });
                                setIsFlagStudentDropdownOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-red-50 flex items-center justify-between text-xs cursor-pointer"
                            >
                              <span className="font-bold text-slate-900">{st.fullName}</span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {st.className} · {st.admissionNo}
                              </span>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  {/* Priority Quick Select Chips */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] font-semibold text-slate-500">Quick Select:</span>
                    {PRIORITY_REGISTERED_STUDENT_NAMES.map((name) => {
                      const isSelected = (flagForm.studentName || '').toLowerCase() === (name || '').toLowerCase();
                      return (
                        <button
                          type="button"
                          key={name}
                          onClick={() => {
                            const matched = rosterStudents.find(
                              (s) => (s.fullName || '').toLowerCase() === (name || '').toLowerCase()
                            );
                            if (matched) {
                              setFlagForm({
                                ...flagForm,
                                studentId: matched.id,
                                studentName: matched.fullName,
                                admissionNo: matched.admissionNo,
                                className: matched.className,
                                parentContact: matched.parentPhone || flagForm.parentContact,
                              });
                              setIsFlagStudentDropdownOpen(false);
                            } else {
                              setFlagForm({ ...flagForm, studentName: name });
                              setIsFlagStudentDropdownOpen(true);
                            }
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-red-100 text-red-900 border-red-300 ring-1 ring-red-400'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Class:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Year 8"
                    value={flagForm.className}
                    onChange={(e) => setFlagForm({ ...flagForm, className: e.target.value })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-red-500 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Condition Type:</label>
                  <select
                    value={flagForm.conditionType}
                    onChange={(e) => setFlagForm({ ...flagForm, conditionType: e.target.value as any })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-red-500 outline-none bg-white"
                  >
                    <option value="Allergy">Allergy</option>
                    <option value="Chronic Condition">Chronic Condition</option>
                    <option value="Dietary Alert">Dietary Alert</option>
                    <option value="Emergency Protocol">Emergency Protocol</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Severity Level:</label>
                  <select
                    value={flagForm.severity}
                    onChange={(e) => setFlagForm({ ...flagForm, severity: e.target.value as any })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-red-500 outline-none bg-white font-bold"
                  >
                    <option value="CRITICAL">CRITICAL (Immediate Danger)</option>
                    <option value="HIGH">HIGH (Urgent Protocol)</option>
                    <option value="MODERATE">MODERATE</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Parent Contact Phone:</label>
                  <input
                    type="text"
                    placeholder="+234 803 000 0000"
                    value={flagForm.parentContact}
                    onChange={(e) => setFlagForm({ ...flagForm, parentContact: e.target.value })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-red-500 outline-none "
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Diagnosed Condition / Allergen:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sickle Cell Anaemia, Peanut Allergy, Asthma"
                  value={flagForm.conditionName}
                  onChange={(e) => setFlagForm({ ...flagForm, conditionName: e.target.value })}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-red-500 outline-none font-semibold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Emergency First-Aid Protocol:</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Action steps when triggered (e.g. Administer Salbutamol, keep warm, call parent)..."
                  value={flagForm.emergencyProtocol}
                  onChange={(e) => setFlagForm({ ...flagForm, emergencyProtocol: e.target.value })}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-red-500 outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddFlagModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                >
                  Save Health Flag Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: LOG CAMPUS INCIDENT REPORT                                       */}
      {/* ========================================================================= */}
      {isAddIncidentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4 my-8 text-left animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                  Campus Injury Record
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">Log Campus / Playground Incident</h3>
              </div>
              <button
                onClick={() => setIsAddIncidentModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitIncident} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Student Name (From Registered Roster):
                  </label>
                  <div className="space-y-1.5">
                    <div className="relative">
                      <input
                        type="text"
                        required
                        placeholder="Search or select learner (e.g. Isah Bala Hikmat, Arua Kamsy, Gabriel-Edonogwu Joshua, Alabi Johanna)..."
                        value={incidentForm.studentName}
                        onChange={(e) => {
                          setIncidentForm({ ...incidentForm, studentName: e.target.value });
                          setIsIncidentStudentDropdownOpen(true);
                        }}
                        onFocus={() => setIsIncidentStudentDropdownOpen(true)}
                        className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-orange-500 outline-none"
                      />
                      {isIncidentStudentDropdownOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white shadow-lg z-30">
                          {rosterStudents
                            .filter((s) =>
                              !incidentForm.studentName.trim()
                                ? true
                                : (s.fullName || '').toLowerCase().includes(incidentForm.studentName.toLowerCase()) ||
                                  (s.className || '').toLowerCase().includes(incidentForm.studentName.toLowerCase())
                            )
                            .slice(0, 30)
                            .map((st) => (
                              <button
                                type="button"
                                key={st.id}
                                onClick={() => {
                                  setIncidentForm({
                                    ...incidentForm,
                                    studentName: st.fullName,
                                    className: st.className,
                                  });
                                  setIsIncidentStudentDropdownOpen(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-orange-50 flex items-center justify-between text-xs cursor-pointer"
                              >
                                <span className="font-bold text-slate-900">{st.fullName}</span>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {st.className} · {st.admissionNo}
                                </span>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Priority Quick Select Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[10px] font-semibold text-slate-500">Quick Select:</span>
                      {PRIORITY_REGISTERED_STUDENT_NAMES.map((name) => {
                        const isSelected = (incidentForm.studentName || '').toLowerCase() === (name || '').toLowerCase();
                        return (
                          <button
                            type="button"
                            key={name}
                            onClick={() => {
                              const matched = rosterStudents.find(
                                (s) => (s.fullName || '').toLowerCase() === (name || '').toLowerCase()
                              );
                              if (matched) {
                                setIncidentForm({
                                  ...incidentForm,
                                  studentName: matched.fullName,
                                  className: matched.className,
                                });
                                setIsIncidentStudentDropdownOpen(false);
                              } else {
                                setIncidentForm({ ...incidentForm, studentName: name });
                                setIsIncidentStudentDropdownOpen(true);
                              }
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-orange-100 text-orange-900 border-orange-300 ring-1 ring-orange-400'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Class:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Year 6"
                    value={incidentForm.className}
                    onChange={(e) => setIncidentForm({ ...incidentForm, className: e.target.value })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-orange-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Severity:</label>
                  <select
                    value={incidentForm.severity}
                    onChange={(e) => setIncidentForm({ ...incidentForm, severity: e.target.value as any })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-orange-500 outline-none bg-white font-bold"
                  >
                    <option value="Minor">Minor (Surface abrasion/bruise)</option>
                    <option value="Moderate">Moderate (Sprain, deep cut)</option>
                    <option value="Severe">Severe (Suspected fracture, concussion)</option>
                    <option value="Critical">Critical (Immediate emergency)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Equipment Involved:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Monkey Bars, Football Post, Slide"
                    value={incidentForm.equipmentInvolved}
                    onChange={(e) => setIncidentForm({ ...incidentForm, equipmentInvolved: e.target.value })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-orange-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Location of Incident:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Primary Jungle Gym Playground, Football Pitch Goal Area"
                  value={incidentForm.locationOfIncident}
                  onChange={(e) => setIncidentForm({ ...incidentForm, locationOfIncident: e.target.value })}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-orange-500 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Incident Description:</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Describe what occurred, activity in progress, and injury location on body..."
                  value={incidentForm.incidentDescription}
                  onChange={(e) => setIncidentForm({ ...incidentForm, incidentDescription: e.target.value })}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-orange-500 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">First Aid Administered:</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Wound cleaning, ice compression, sling immobilization, vitals assessment..."
                  value={incidentForm.firstAidAdministered}
                  onChange={(e) => setIncidentForm({ ...incidentForm, firstAidAdministered: e.target.value })}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-orange-500 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Preventative Recommendations:</label>
                <input
                  type="text"
                  placeholder="e.g. Facilities grounds team to add non-slip rubber grip coating..."
                  value={incidentForm.preventativeRecommendations}
                  onChange={(e) => setIncidentForm({ ...incidentForm, preventativeRecommendations: e.target.value })}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-orange-500 outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddIncidentModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                >
                  Save Incident Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: REQUEST MEDICATION STOCK                                         */}
      {/* ========================================================================= */}
      {isAddRequisitionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4 my-8 text-left animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Clinic Supply Requisition
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">Request Medical Stock</h3>
              </div>
              <button
                onClick={() => setIsAddRequisitionModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitRequisition} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Item Requested:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Paracetamol Syrup 120mg/5ml, Salbutamol Inhaler, Sterile Gauze"
                  value={reqForm.itemRequested}
                  onChange={(e) => setReqForm({ ...reqForm, itemRequested: e.target.value })}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-blue-500 outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Category:</label>
                  <select
                    value={reqForm.category}
                    onChange={(e) => setReqForm({ ...reqForm, category: e.target.value as any })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-blue-500 outline-none bg-white"
                  >
                    <option value="Oral Medication">Oral Medication</option>
                    <option value="First Aid Supplies">First Aid Supplies</option>
                    <option value="Diagnostic Consumables">Diagnostic Consumables</option>
                    <option value="Topical & Antiseptic">Topical & Antiseptic</option>
                    <option value="Emergency Equipment">Emergency Equipment</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Urgency:</label>
                  <select
                    value={reqForm.urgency}
                    onChange={(e) => setReqForm({ ...reqForm, urgency: e.target.value as any })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-blue-500 outline-none bg-white font-bold"
                  >
                    <option value="CRITICAL">CRITICAL (Zero stock / high risk)</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Quantity Requested:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 10 Bottles, 25 Rolls"
                    value={reqForm.quantity}
                    onChange={(e) => setReqForm({ ...reqForm, quantity: e.target.value })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Current Stock Level:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1 Bottle remaining"
                    value={reqForm.currentStockLevel}
                    onChange={(e) => setReqForm({ ...reqForm, currentStockLevel: e.target.value })}
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Justification Reason:</label>
                <textarea
                  required
                  rows={3}
                  placeholder="State clinical rationale for stock request..."
                  value={reqForm.reason}
                  onChange={(e) => setReqForm({ ...reqForm, reason: e.target.value })}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:border-blue-500 outline-none"
                />
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600">
                <span>Supervisor Review Notice:</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  This requisition will be submitted to <strong>Mr. Shola Durowaiye</strong> for formal procurement sign-off.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddRequisitionModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                >
                  Submit for Mr. Shola Durowaiye's Approval
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: EMERGENCY HOSPITAL REFERRAL FORM GENERATOR                      */}
      {/* ========================================================================= */}
      {isReferralModalOpen && referralModalData && (
        <EmergencyHospitalReferralModal
          isOpen={isReferralModalOpen}
          onClose={() => setIsReferralModalOpen(false)}
          student={referralModalData.student}
          vitals={referralModalData.vitals}
          symptoms={referralModalData.symptoms}
          actionTaken={referralModalData.actionTaken}
          healthFlags={referralModalData.healthFlags}
          nurseOnDuty={referralModalData.nurseOnDuty}
          referralReason={referralModalData.referralReason}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: MEDICAL REPORT & ARCHIVE DISPATCH UPLOADER                      */}
      {/* ========================================================================= */}
      {isUploadReportModalOpen && (
        <MedicalReportUploadModal
          isOpen={isUploadReportModalOpen}
          onClose={() => setIsUploadReportModalOpen(false)}
          defaultSection={defaultUploadSection}
          onUploadSuccess={(routedSection) => {
            setActiveTab(routedSection as any);
            setDeleteFeedback({
              type: 'success',
              message: `Medical report uploaded and dispatched to ${routedSection.toUpperCase()} successfully!`,
            });
            setTimeout(() => setDeleteFeedback(null), 4000);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* SAFETY CONFIRMATION MODAL FOR DELETING ERRONEOUS RECORDS                  */}
      {/* ========================================================================= */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Confirm Record Deletion</h3>
                <p className="text-xs text-slate-500">Correcting erroneous or accidental inputation</p>
              </div>
            </div>

            <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3.5 space-y-1 text-xs">
              <div className="font-bold text-rose-950">{deleteTarget.name}</div>
              {deleteTarget.detail && <div className="text-rose-800 text-[11px]">{deleteTarget.detail}</div>}
              <div className="text-[10px] text-rose-700/80 mt-1">
                Are you sure you want to permanently remove this {deleteTarget.type} record from the Healing Bay database?
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                {isDeleting ? 'Deleting...' : 'Delete Record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

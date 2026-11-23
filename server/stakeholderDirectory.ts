/**
 * Institutional Stakeholder Directory & Notification Matrix
 * Routes automated Email, SMS, and n8n Cloud webhooks to departmental leadership.
 */

export interface DepartmentHeadInfo {
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
}

export const DEPARTMENT_HEAD_DIRECTORY: Record<string, DepartmentHeadInfo> = {
  science: {
    name: 'Sheidu Okehi Mohammed',
    role: 'HOD Science',
    department: 'Science Department',
    email: 'sheidu.okehi@julitola.edu.ng',
    phone: '+234 803 456 7890',
  },
  primary: {
    name: 'Grace Femmy',
    role: 'Head of Primary',
    department: 'Primary School',
    email: 'grace.femmy@julitola.edu.ng',
    phone: '+234 803 890 1234',
  },
  transport: {
    name: 'Victoria Adeyemi',
    role: 'Fleet Operations Coordinator',
    department: 'Transport & Fleet Logistics',
    email: 'victoria.adeyemi@julitola.edu.ng',
    phone: '+234 803 789 0123',
  },
  fleet: {
    name: 'Victoria Adeyemi',
    role: 'Fleet Operations Coordinator',
    department: 'Transport & Fleet Logistics',
    email: 'victoria.adeyemi@julitola.edu.ng',
    phone: '+234 803 789 0123',
  },
  academic: {
    name: 'Adedayo Adewunmi',
    role: 'Head of School',
    department: 'Academic Quality & Records',
    email: 'adedayo.adewunmi@julitola.edu.ng',
    phone: '+234 802 345 6789',
  },
  hos: {
    name: 'Adedayo Adewunmi',
    role: 'Head of School',
    department: 'Academic Quality & Records',
    email: 'adedayo.adewunmi@julitola.edu.ng',
    phone: '+234 802 345 6789',
  },
  operations: {
    name: 'Peter Omowa',
    role: 'Operations & Facilities Supervisor',
    department: 'Operations & Student Support',
    email: 'peter.omowa@julitola.edu.ng',
    phone: '+234 803 678 9012',
  },
  administrative: {
    name: 'Damilola Sikirullahi',
    role: 'Admin Officer',
    department: 'Administrative & Secretarial',
    email: 'damilola.sikirullahi@julitola.edu.ng',
    phone: '+234 803 567 8901',
  },
  admin: {
    name: 'Damilola Sikirullahi',
    role: 'Admin Officer',
    department: 'Administrative & Secretarial',
    email: 'damilola.sikirullahi@julitola.edu.ng',
    phone: '+234 803 567 8901',
  },
  business: {
    name: 'Olumorin Folashade Esther',
    role: 'Head of Business Department',
    department: 'Business Studies',
    email: 'folashade.olumorin@julitola.edu.ng',
    phone: '+234 803 234 5678',
  },
  humanities: {
    name: 'Eniolorunda Peculiar',
    role: 'HOD Humanities Department',
    department: 'Humanities Department',
    email: 'peculiar.eniolorunda@julitola.edu.ng',
    phone: '+234 803 345 6789',
  },
  healing: {
    name: 'Folashade Agboola',
    role: 'Resident Clinic Nurse',
    department: 'Healing Bay / Student Health',
    email: 'folashade.agboola@julitola.edu.ng',
    phone: '+234 803 901 2345',
  },
  clinic: {
    name: 'Folashade Agboola',
    role: 'Resident Clinic Nurse',
    department: 'Healing Bay / Student Health',
    email: 'folashade.agboola@julitola.edu.ng',
    phone: '+234 803 901 2345',
  },
};

export function resolveDepartmentHead(departmentName?: string): DepartmentHeadInfo {
  const dept = (departmentName || '').toLowerCase();
  for (const [key, val] of Object.entries(DEPARTMENT_HEAD_DIRECTORY)) {
    if (dept.includes(key)) {
      return val;
    }
  }
  // Default to Head of School
  return {
    name: 'Adedayo Adewunmi',
    role: 'Head of School',
    department: departmentName || 'Institutional Operations',
    email: 'adedayo.adewunmi@julitola.edu.ng',
    phone: '+234 802 345 6789',
  };
}

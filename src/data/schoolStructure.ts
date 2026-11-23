import { Student, DepartmentName } from '../types';

/**
 * Standard Institutional Class Levels (Preschool through Year 12):
 * - Preschool: Early learning & foundation (Age 2-3)
 * - Nursery 1: Early Years foundation (Age 3-4)
 * - Nursery 2: Kindergarten preparation (Age 4-5)
 * - Reception: Transition to primary schooling (Age 5-6)
 * - Year 1 through Year 6: Primary School (Years 1–6)
 * - Year 7 through Year 9: Junior Secondary (Years 7–9 / JSS 1–3)
 * - Year 10 through Year 12: Senior Secondary (Years 10–12 / SSS 1–3)
 *   * Year 12 is the final terminal graduation class, populated by promoting Year 11 candidates.
 */
export const SCHOOL_STRUCTURAL_CLASSES = [
  // Early Years / Preschool Division
  { name: 'PRESCHOOL', label: 'Preschool', stage: 'Early Years', department: 'Primary School' as DepartmentName, nextClass: 'NURSERY 1' },
  { name: 'NURSERY 1', label: 'Nursery 1', stage: 'Early Years', department: 'Primary School' as DepartmentName, nextClass: 'NURSERY 2' },
  { name: 'NURSERY 2', label: 'Nursery 2', stage: 'Early Years', department: 'Primary School' as DepartmentName, nextClass: 'RECEPTION' },
  { name: 'RECEPTION', label: 'Reception', stage: 'Early Years', department: 'Primary School' as DepartmentName, nextClass: 'YEAR 1' },
  // Primary School Division
  { name: 'YEAR 1', label: 'Year 1', stage: 'Primary School', department: 'Primary School' as DepartmentName, nextClass: 'YEAR 2' },
  { name: 'YEAR 2', label: 'Year 2', stage: 'Primary School', department: 'Primary School' as DepartmentName, nextClass: 'YEAR 3' },
  { name: 'YEAR 3', label: 'Year 3', stage: 'Primary School', department: 'Primary School' as DepartmentName, nextClass: 'YEAR 4' },
  { name: 'YEAR 4', label: 'Year 4', stage: 'Primary School', department: 'Primary School' as DepartmentName, nextClass: 'YEAR 5' },
  { name: 'YEAR 5', label: 'Year 5', stage: 'Primary School', department: 'Primary School' as DepartmentName, nextClass: 'YEAR 6' },
  { name: 'YEAR 6', label: 'Year 6', stage: 'Primary School', department: 'Primary School' as DepartmentName, nextClass: 'YEAR 7' },
  // Junior Secondary Division
  { name: 'YEAR 7', label: 'Year 7 (JSS 1)', stage: 'Junior Secondary', department: 'Secondary School' as DepartmentName, nextClass: 'YEAR 8' },
  { name: 'YEAR 8', label: 'Year 8 (JSS 2)', stage: 'Junior Secondary', department: 'Secondary School' as DepartmentName, nextClass: 'YEAR 9' },
  { name: 'YEAR 9', label: 'Year 9 (JSS 3)', stage: 'Junior Secondary', department: 'Secondary School' as DepartmentName, nextClass: 'YEAR 10' },
  // Senior Secondary Division
  { name: 'YEAR 10', label: 'Year 10 (SSS 1)', stage: 'Senior Secondary', department: 'Secondary School' as DepartmentName, nextClass: 'YEAR 11' },
  { name: 'YEAR 11', label: 'Year 11 (SSS 2)', stage: 'Senior Secondary', department: 'Secondary School' as DepartmentName, nextClass: 'YEAR 12' },
  { name: 'YEAR 12', label: 'Year 12 (SSS 3 / Final Terminal Graduation Class)', stage: 'Senior Secondary', department: 'Secondary School' as DepartmentName, nextClass: null },
] as const;

export const ALL_CLASS_NAMES: string[] = SCHOOL_STRUCTURAL_CLASSES.map((c) => c.name);

export const PRIMARY_EARLY_YEARS_CLASSES: string[] = SCHOOL_STRUCTURAL_CLASSES.filter(
  (c) => c.department === 'Primary School'
).map((c) => c.name);

export const EARLY_YEARS_CLASSES: string[] = SCHOOL_STRUCTURAL_CLASSES.filter(
  (c) => c.stage === 'Early Years'
).map((c) => c.name);

export const PRIMARY_ONLY_CLASSES: string[] = SCHOOL_STRUCTURAL_CLASSES.filter(
  (c) => c.stage === 'Primary School'
).map((c) => c.name);

export const JUNIOR_SECONDARY_CLASSES: string[] = SCHOOL_STRUCTURAL_CLASSES.filter(
  (c) => c.stage === 'Junior Secondary'
).map((c) => c.name);

export const SENIOR_SECONDARY_CLASSES: string[] = SCHOOL_STRUCTURAL_CLASSES.filter(
  (c) => c.stage === 'Senior Secondary'
).map((c) => c.name);

export const SECONDARY_CLASSES: string[] = SCHOOL_STRUCTURAL_CLASSES.filter(
  (c) => c.department === 'Secondary School'
).map((c) => c.name);

/**
 * Progression Map: Returns the target class when a student advances to the next level.
 * Preschool ➔ Nursery 1 ➔ Nursery 2 ➔ Reception ➔ Year 1 ➔ Year 2 ➔ ... ➔ Year 11 ➔ Year 12 ➔ Graduated (Alumni)
 */
export const getNextClassInProgression = (currentClassName: string): { nextClass: string | null; isGraduation: boolean; department: DepartmentName } => {
  const normalized = currentClassName.toUpperCase().trim();

  if (normalized === 'YEAR 12' || normalized.includes('YEAR 12') || normalized.includes('SS3') || normalized.includes('SSS 3')) {
    return { nextClass: null, isGraduation: true, department: 'Secondary School' };
  }
  if (normalized === 'YEAR 11' || normalized.includes('YEAR 11') || normalized.includes('SS2') || normalized.includes('SSS 2')) {
    return { nextClass: 'YEAR 12', isGraduation: false, department: 'Secondary School' };
  }
  if (normalized === 'YEAR 10' || normalized.includes('YEAR 10') || normalized.includes('SS1') || normalized.includes('SSS 1')) {
    return { nextClass: 'YEAR 11', isGraduation: false, department: 'Secondary School' };
  }
  if (normalized === 'YEAR 9' || normalized.includes('YEAR 9') || normalized.includes('JS3') || normalized.includes('JSS 3')) {
    return { nextClass: 'YEAR 10', isGraduation: false, department: 'Secondary School' };
  }
  if (normalized === 'YEAR 8' || normalized.includes('YEAR 8') || normalized.includes('JS2') || normalized.includes('JSS 2')) {
    return { nextClass: 'YEAR 9', isGraduation: false, department: 'Secondary School' };
  }
  if (normalized === 'YEAR 7' || normalized.includes('YEAR 7') || normalized.includes('JS1') || normalized.includes('JSS 1')) {
    return { nextClass: 'YEAR 8', isGraduation: false, department: 'Secondary School' };
  }
  if (normalized === 'YEAR 6' || normalized.includes('YEAR 6') || normalized.includes('GRADE 6') || normalized.includes('BASIC 6')) {
    return { nextClass: 'YEAR 7', isGraduation: false, department: 'Secondary School' }; // Transition from Primary to Junior Secondary
  }
  if (normalized === 'YEAR 5' || normalized.includes('YEAR 5') || normalized.includes('GRADE 5') || normalized.includes('BASIC 5')) {
    return { nextClass: 'YEAR 6', isGraduation: false, department: 'Primary School' };
  }
  if (normalized === 'YEAR 4' || normalized.includes('YEAR 4') || normalized.includes('GRADE 4') || normalized.includes('BASIC 4')) {
    return { nextClass: 'YEAR 5', isGraduation: false, department: 'Primary School' };
  }
  if (normalized === 'YEAR 3' || normalized.includes('YEAR 3') || normalized.includes('GRADE 3') || normalized.includes('BASIC 3')) {
    return { nextClass: 'YEAR 4', isGraduation: false, department: 'Primary School' };
  }
  if (normalized === 'YEAR 2' || normalized.includes('YEAR 2') || normalized.includes('GRADE 2') || normalized.includes('BASIC 2')) {
    return { nextClass: 'YEAR 3', isGraduation: false, department: 'Primary School' };
  }
  if (normalized === 'YEAR 1' || normalized.includes('YEAR 1') || normalized.includes('GRADE 1') || normalized.includes('BASIC 1')) {
    return { nextClass: 'YEAR 2', isGraduation: false, department: 'Primary School' };
  }
  if (normalized === 'RECEPTION' || normalized.includes('RECEPTION')) {
    return { nextClass: 'YEAR 1', isGraduation: false, department: 'Primary School' };
  }
  if (normalized === 'NURSERY 2' || normalized.includes('NURSERY 2')) {
    return { nextClass: 'RECEPTION', isGraduation: false, department: 'Primary School' };
  }
  if (normalized === 'NURSERY 1' || normalized.includes('NURSERY 1')) {
    return { nextClass: 'NURSERY 2', isGraduation: false, department: 'Primary School' };
  }
  if (normalized === 'PRESCHOOL' || normalized.includes('PRE-SCHOOL') || normalized.includes('PRE SCHOOL') || normalized.includes('PLAYGROUP') || normalized.includes('CRECHE') || normalized.includes('PRE-NURSERY')) {
    return { nextClass: 'NURSERY 1', isGraduation: false, department: 'Primary School' };
  }

  // Fallback
  return { nextClass: null, isGraduation: false, department: 'Primary School' };
};

/**
 * Determine department from class name
 */
export const getDepartmentForClass = (className: string): DepartmentName => {
  const norm = className.toUpperCase().trim();
  if (
    norm.includes('YEAR 7') ||
    norm.includes('YEAR 8') ||
    norm.includes('YEAR 9') ||
    norm.includes('YEAR 10') ||
    norm.includes('YEAR 11') ||
    norm.includes('YEAR 12') ||
    norm.includes('JSS') ||
    norm.includes('SSS') ||
    norm.includes('JS') ||
    norm.includes('SS')
  ) {
    return 'Secondary School';
  }
  return 'Primary School';
};

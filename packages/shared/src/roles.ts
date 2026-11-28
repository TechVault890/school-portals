export const ROLES = {
  STUDENT: 'student',
  APPLICANT: 'applicant',
  LECTURER: 'lecturer',
  HOD: 'hod',
  REGISTRAR: 'registrar',
  ADMISSIONS: 'admissions',
  FINANCE: 'finance',
  WELFARE: 'welfare',
  LIBRARIAN: 'librarian',
  COLLEGE_ADMIN: 'college_admin',
  PLATFORM_SUPER_ADMIN: 'platform_super_admin',
  PARENT: 'parent',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: Role[] = Object.values(ROLES);

export const STAFF_ROLES: Role[] = [
  ROLES.LECTURER,
  ROLES.HOD,
  ROLES.REGISTRAR,
  ROLES.ADMISSIONS,
  ROLES.FINANCE,
  ROLES.WELFARE,
  ROLES.LIBRARIAN,
  ROLES.COLLEGE_ADMIN,
  ROLES.PLATFORM_SUPER_ADMIN,
];

export const MANDATORY_MFA_ROLES: Role[] = [
  ROLES.HOD,
  ROLES.REGISTRAR,
  ROLES.ADMISSIONS,
  ROLES.FINANCE,
  ROLES.WELFARE,
  ROLES.COLLEGE_ADMIN,
  ROLES.PLATFORM_SUPER_ADMIN,
];

export const ROLE_LABELS: Record<Role, string> = {
  [ROLES.STUDENT]: 'Student',
  [ROLES.APPLICANT]: 'Applicant',
  [ROLES.LECTURER]: 'Lecturer / Trainer',
  [ROLES.HOD]: 'Head of Department',
  [ROLES.REGISTRAR]: 'Registrar',
  [ROLES.ADMISSIONS]: 'Admissions Officer',
  [ROLES.FINANCE]: 'Finance / Bursar',
  [ROLES.WELFARE]: 'Dean of Students / Welfare',
  [ROLES.LIBRARIAN]: 'Librarian',
  [ROLES.COLLEGE_ADMIN]: 'College Admin',
  [ROLES.PLATFORM_SUPER_ADMIN]: 'Platform Super Admin',
  [ROLES.PARENT]: 'Parent / Guardian',
};

export function isStaffRole(role: Role): boolean {
  return STAFF_ROLES.includes(role);
}

export function requiresMfa(role: Role): boolean {
  return MANDATORY_MFA_ROLES.includes(role);
}
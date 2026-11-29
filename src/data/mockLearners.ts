import { Student } from '../types';

/**
 * Intentionally empty. The learner roster lives only on the server (server/data/student_records_persistent.json) and
 * reaches the browser through the authenticated API after sign-in.
 *
 * This file used to hold the real roster (names, parents, phone numbers, fee balances) because the server rewrote it on
 * every save. Anything in src/ is compiled into the public JavaScript bundle that anyone can download, so real people's
 * data must never be placed here. Do not paste learner data into this file.
 */
export const MOCK_STUDENTS: Student[] = [];

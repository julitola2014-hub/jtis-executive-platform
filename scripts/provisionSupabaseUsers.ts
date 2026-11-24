/**
 * One-off provisioning: create (or update) a Supabase Auth account for every person in the staff directory and stamp
 * their role into app_metadata, which is what the server and the Row Level Security policies trust.
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/provisionSupabaseUsers.ts            # dry run
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/provisionSupabaseUsers.ts --apply    # do it
 *
 * - Run it from a trusted machine. The service-role key must never be in the browser or a VITE_ variable.
 * - New accounts get NO usable password: they are created with email already confirmed and a random password that
 *   nobody sees. Each person then uses "Forgot password" on the login page to choose their own. The script never
 *   prints or stores a password.
 * - Existing accounts keep their password; only app_metadata (role, directory_id, department) is updated.
 * - Also turn OFF public sign-ups in Supabase (Authentication > Providers > Email > "Allow new users to sign up").
 */
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { ROLE_CREDENTIALS } from '../src/data/authCredentials';

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const apply = process.argv.includes('--apply');

if (!url || !serviceKey) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function listAllUsers() {
  const all: any[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    all.push(...data.users);
    if (data.users.length < 200) break;
  }
  return all;
}

async function main() {
  const existing = await listAllUsers();
  const byEmail = new Map(existing.map((u) => [String(u.email || '').toLowerCase(), u]));
  console.log(`${apply ? 'APPLY' : 'DRY RUN'}: ${ROLE_CREDENTIALS.length} directory accounts, ${existing.length} existing Supabase users.\n`);

  for (const c of ROLE_CREDENTIALS) {
    const email = c.email.toLowerCase();
    const app_metadata = { role: c.role, directory_id: c.id, department: c.department, name: c.name };
    const found = byEmail.get(email);
    if (found) {
      console.log(`${apply ? 'update ' : 'would update'}  ${email}  role=${c.role}`);
      if (apply) {
        const { error } = await admin.auth.admin.updateUserById(found.id, { app_metadata });
        if (error) console.error(`  FAILED: ${error.message}`);
      }
    } else {
      console.log(`${apply ? 'create ' : 'would create'}  ${email}  role=${c.role}`);
      if (apply) {
        const { error } = await admin.auth.admin.createUser({
          email,
          email_confirm: true,
          password: crypto.randomBytes(24).toString('base64url'),
          app_metadata,
          user_metadata: { full_name: c.name },
        });
        if (error) console.error(`  FAILED: ${error.message}`);
      }
    }
  }
  console.log(apply ? '\nDone. Tell each person to use "Forgot password" on the login page.' : '\nDry run only. Re-run with --apply.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

#!/usr/bin/env node
// Checks that every role belongs to the same work area and level in three places:
//   - the database's role list (app_role in src/integrations/supabase/types.ts)
//   - the newest migration that fills public.role_groups
//   - the app's copy, src/lib/roleGroups.ts
// Run: npm run check:roles
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const problems = [];

// 1. The database's roles
const types = read('src/integrations/supabase/types.ts');
const enumBlock = types.match(/app_role:\s*((?:\s*\|\s*"[a-z_]+")+)/);
if (!enumBlock) throw new Error('app_role not found in src/integrations/supabase/types.ts');
const dbRoles = [...enumBlock[1].matchAll(/"([a-z_]+)"/g)].map((m) => m[1]);

// 2. The newest migration that fills role_groups
const migrationsDir = path.join(root, 'supabase', 'migrations');
const migration = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort().reverse()
  .map((f) => ({ f, sql: fs.readFileSync(path.join(migrationsDir, f), 'utf8') }))
  .find(({ sql }) => /INSERT INTO public\.role_groups/i.test(sql));
if (!migration) throw new Error('No migration fills public.role_groups');
const insert = migration.sql.slice(migration.sql.search(/INSERT INTO public\.role_groups/i));
const inSql = new Map(
  [...insert.slice(0, insert.search(/ON CONFLICT|;/)).matchAll(/\(\s*'([a-z_]+)'\s*,\s*'([a-z]+)'\s*,\s*'([a-z]+)'\s*\)/g)]
    .map(([, role, area, level]) => [role, `${area}/${level}`]),
);

// 3. The app's copy
const app = read('src/lib/roleGroups.ts');
const inApp = new Map(
  [...app.matchAll(/^\s*([a-z_]+):\s*\{\s*area:\s*'([a-z]+)',\s*level:\s*'([a-z]+)'\s*\}/gm)]
    .map(([, role, area, level]) => [role, `${area}/${level}`]),
);

for (const role of dbRoles) {
  if (!inSql.has(role)) problems.push(`${role}: no group in ${migration.f}`);
  if (!inApp.has(role)) problems.push(`${role}: no group in src/lib/roleGroups.ts`);
  if (inSql.has(role) && inApp.has(role) && inSql.get(role) !== inApp.get(role)) {
    problems.push(`${role}: ${inSql.get(role)} in the migration, ${inApp.get(role)} in the app`);
  }
}
for (const role of new Set([...inSql.keys(), ...inApp.keys()])) {
  if (!dbRoles.includes(role)) problems.push(`${role}: grouped but not a database role`);
}

if (problems.length) {
  console.error(`Role groups disagree:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`All ${dbRoles.length} roles have the same group in the database, the migration and the app.`);

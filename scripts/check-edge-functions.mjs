#!/usr/bin/env node
// Syntax-checks every Supabase edge function (supabase/functions/**/*.ts).
//
// The functions run on Deno and import from URLs, so the app's TypeScript
// setup cannot type-check them. This catches what breaks a deploy outright:
// syntax errors, unbalanced braces, bad edits. Run: npm run check:functions
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..', 'supabase', 'functions');

function listTsFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listTsFiles(full);
    return entry.name.endsWith('.ts') ? [full] : [];
  });
}

const files = listTsFiles(root);
let errors = 0;

for (const file of files) {
  const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file,
    reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  for (const diagnostic of result.diagnostics ?? []) {
    errors++;
    const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
    const relative = path.relative(process.cwd(), file);
    // GitHub Actions turns this format into an annotation on the file
    if (process.env.GITHUB_ACTIONS) {
      console.log(`::error file=${relative},line=${line + 1},col=${character + 1}::${message}`);
    } else {
      console.log(`${relative}:${line + 1}:${character + 1} ${message}`);
    }
  }
}

if (errors > 0) {
  console.error(`\n${errors} syntax error(s) in edge functions.`);
  process.exit(1);
}
console.log(`All ${files.length} edge function files parse cleanly.`);

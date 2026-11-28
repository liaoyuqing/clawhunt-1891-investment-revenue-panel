#!/usr/bin/env node
// Generates docs/checks/ac2-money-tests.log: per-case pass lines + summary for tests/money.spec.ts
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const out = execSync('npx vitest run tests/money.spec.ts --reporter=verbose', { cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore','pipe','pipe'] });
const rows = out.split(/\r?\n/).filter(l => l.includes('tests/money.spec.ts >'));
const head = ['# ac2-money-tests.log  (tests/money.spec.ts)', '# command: npx vitest run tests/money.spec.ts --reporter=verbose', '# generated: ' + new Date().toISOString()];
const summary = out.split(/\r?\n/).filter(l => /Test Files|Tests\s+\d+ passed/.test(l)).map(l => '# ' + l.trim());
fs.writeFileSync('docs/checks/ac2-money-tests.log', head.concat(rows, summary).join('\n') + '\n');
console.log('WROTE ac2-money-tests.log rows=' + rows.length);
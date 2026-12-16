#!/usr/bin/env node
// @ts-nocheck
// Adds shadcn-svelte components (https://shadcn-svelte.com/docs/components):
//
//   bun run ui:add button dialog …
//
// The shadcn-svelte CLI looks for $lib in tsconfig.json's own paths, which
// this app's tsconfig (extending $app/tsconfig) doesn't spell out, and it
// writes $lib imports, where the app imports #lib. So: give tsconfig a $lib
// path for the CLI's run, put it back, and turn the new files' $lib imports
// into #lib ones.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const names = process.argv.slice(2);
const tsconfig = readFileSync('tsconfig.json', 'utf8');
writeFileSync(
	'tsconfig.json',
	tsconfig.replace('"compilerOptions": {', '"compilerOptions": {\n    "paths": { "$lib": ["./src/lib"], "$lib/*": ["./src/lib/*"] },')
);
try {
	execFileSync('bunx', ['shadcn-svelte@latest', 'add', '-y', ...names], { stdio: 'inherit' });
} finally {
	writeFileSync('tsconfig.json', tsconfig);
}
fixImports('src/lib/components/ui');

/** $lib/x.js → #lib/x.ts, $lib/components/ui/y/index.js → #lib/components/ui/y/index.ts */
function fixImports(dir) {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) fixImports(path);
		else if (/\.(svelte|ts)$/.test(name)) {
			const s = readFileSync(path, 'utf8');
			const t = s.replace(/(["'])\$lib\/([^"']+?)\.js\1/g, '$1#lib/$2.ts$1');
			if (t !== s) writeFileSync(path, t);
		}
	}
}

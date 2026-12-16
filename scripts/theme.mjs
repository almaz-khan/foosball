#!/usr/bin/env node
// @ts-nocheck
// Puts a tweakcn theme (https://tweakcn.com) on the app: its colours, fonts,
// corner radius, shadows and letter spacing, light and dark.
//
//   node scripts/theme.mjs <theme>          (or: bun run theme <theme>)
//
// <theme> is any of:
//   a theme's page        https://tweakcn.com/themes/cmd1abc…  (the community's)
//   an editor link        https://tweakcn.com/editor/theme?theme=amethyst-haze
//   a registry link       https://tweakcn.com/r/themes/amethyst-haze.json
//   a built-in name       amethyst-haze, claude, vercel, doom-64, …
//   a file                a registry .json, or the CSS tweakcn's "Code" gives
//
// It rewrites the theme file (THEME_CSS below, or --out <file>) and the font
// <link> between the "theme-fonts" comments in the page's HTML (--html <file>).
// Nothing else changes, and the dev server picks it up as you save.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const THEME_CSS = 'src/theme.css';
const HTML = ['src/app.html', 'index.html'];

const args = process.argv.slice(2);
const flag = (name) => {
	const i = args.indexOf(name);
	if (i < 0) return undefined;
	const v = args[i + 1];
	args.splice(i, 2);
	return v;
};
const out = flag('--out') ?? THEME_CSS;
const htmlFile = flag('--html') ?? HTML.find((f) => existsSync(f));
const input = args[0];
if (!input) {
	console.error('Usage: node scripts/theme.mjs <tweakcn theme link, name or file> [--out src/theme.css] [--html src/app.html]');
	process.exit(1);
}

/** Where the theme's registry item is, from whatever was given. */
function registryUrl(s) {
	if (!/^https?:\/\//.test(s)) return `https://tweakcn.com/r/themes/${encodeURIComponent(s)}`;
	const u = new URL(s);
	if (!u.hostname.endsWith('tweakcn.com')) return s;
	// /themes/<id>, /editor/theme/<id>, /editor/theme?theme=<name>, /r/themes/<id>(.json)
	const id =
		u.searchParams.get('theme') ??
		u.pathname.match(/^\/(?:r\/themes|themes|editor\/theme)\/([^/]+?)(?:\.json)?\/?$/)?.[1];
	if (!id) throw new Error(`${s}: not a tweakcn theme's link (its page, editor or registry link)`);
	return `https://tweakcn.com/r/themes/${id}`;
}

/** The variables of a pasted stylesheet: :root, .dark, and @theme's font/radius lines. */
function fromCss(css) {
	const block = (sel) => {
		const m = css.match(new RegExp(`(^|[\\s}])${sel.replace('.', '\\.')}\\s*\\{([^}]*)\\}`));
		const vars = {};
		for (const [, k, v] of (m?.[2] ?? '').matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) vars[k] = v.trim();
		return vars;
	};
	return { name: 'pasted', cssVars: { theme: {}, light: block(':root'), dark: block('.dark') } };
}

async function load(s) {
	if (existsSync(s)) {
		const text = readFileSync(s, 'utf8');
		return s.endsWith('.css') ? fromCss(text) : JSON.parse(text);
	}
	const url = registryUrl(s);
	const res = await fetch(url, { headers: { accept: 'application/json' } });
	if (!res.ok) throw new Error(`${url}: ${res.status} ${res.statusText}`);
	const item = await res.json();
	item.source = url;
	return item;
}

// Font families the browser has, or that are generic: nothing to fetch.
const LOCAL = new Set(
	[
		'ui-sans-serif', 'ui-serif', 'ui-monospace', 'system-ui', 'sans-serif', 'serif', 'monospace', 'cursive',
		'-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Helvetica', 'Arial',
		'Noto Sans', 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji', 'Georgia',
		'Cambria', 'Times New Roman', 'Times', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'Liberation Mono',
		'Courier New', 'courier', 'SF Pro Text', 'SF Pro Display', 'SF Mono'
	].map((f) => f.toLowerCase())
);

/** Google Fonts' stylesheet for the first family of each font stack, if any needs fetching. */
function fontsHref(vars) {
	const families = new Set();
	for (const key of ['font-sans', 'font-serif', 'font-mono']) {
		const first = vars[key]?.split(',')[0]?.trim().replace(/^["']|["']$/g, '');
		if (first && !LOCAL.has(first.toLowerCase())) families.add(first);
	}
	if (!families.size) return null;
	const q = [...families].map((f) => `family=${f.replace(/ /g, '+')}:wght@300..800`).join('&');
	return `https://fonts.googleapis.com/css2?${q}&display=swap`;
}

const item = await load(input).catch((e) => {
	console.error(`No theme: ${e.message}`);
	process.exit(1);
});
const { theme = {}, light = {}, dark = {} } = item.cssVars ?? {};
const lines = (vars) =>
	Object.entries(vars)
		.map(([k, v]) => `\t--${k}: ${v};`)
		.join('\n');
const rootVars = { ...theme, ...light };
// tweakcn sets letter-spacing per mode and the steps from it once.
rootVars['tracking-normal'] ??= rootVars['letter-spacing'] ?? '0em';
const href = fontsHref(rootVars);

writeFileSync(
	out,
	`/*
 * The app's theme: shadcn's variables, as tweakcn (https://tweakcn.com) makes them.
 * Theme: ${item.name ?? 'custom'}${item.source ? `, from ${item.source}` : ''}
 * Written by scripts/theme.mjs: run it again with another theme, or edit by hand.
 */
:root {
${lines(rootVars)}
}

.dark {
${lines(dark)}
}
`
);
console.log(`${out}: ${item.name ?? 'theme'} (${Object.keys(rootVars).length} variables, ${Object.keys(dark).length} for dark)`);

if (htmlFile) {
	const html = readFileSync(htmlFile, 'utf8');
	const re = /<!-- theme-fonts -->[\s\S]*?<!-- \/theme-fonts -->/;
	if (re.test(html)) {
		const link = href
			? `<!-- theme-fonts --><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin /><link rel="stylesheet" href="${href}" /><!-- /theme-fonts -->`
			: '<!-- theme-fonts --><!-- /theme-fonts -->';
		writeFileSync(htmlFile, html.replace(re, link));
		console.log(`${htmlFile}: ${href ? `fonts from Google Fonts (${href})` : 'no web fonts needed'}`);
	} else if (href) {
		console.log(`Add the theme's fonts to the page's <head>: <link rel="stylesheet" href="${href}" />`);
	}
} else if (href) {
	console.log(`Add the theme's fonts to the page's <head>: <link rel="stylesheet" href="${href}" />`);
}

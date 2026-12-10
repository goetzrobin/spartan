import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { optionsWeakened } from './eslint-options.mjs';
import { finding } from './findings.mjs';
import { listFiles, show } from './git.mjs';

const CONFIG = /(?:^|\/)eslint\.config\.[cm]?js$/;
/** Configs that tools run from the repo root (`ESLint({ cwd: ROOT, overrideConfigFile })`). */
const ROOT_CONFIG = /^tools\/ratchet\/eslint\.[\w-]+\.config\.cjs$/;
const LINTED = /\.(?:[cm]?[jt]sx?|html|json)$/;
const LOCAL = /(?:require\(\s*|from\s+)['"](\.{1,2}\/[^'"]+)['"]/g;
const SEVERITY = { off: 0, warn: 1, error: 2 };
const NAMES = ['off', 'warn', 'error'];

const severityOf = (value) => {
	const level = Array.isArray(value) ? value[0] : value;
	return typeof level === 'string' ? SEVERITY[level] : (level ?? 0);
};
const optionsOf = (value) => (Array.isArray(value) ? value.slice(1) : []);

/** Every config at `ref` and the local files they require, with their text. */
function configFiles(cwd, ref, files) {
	const configs = files.filter((file) => CONFIG.test(file) || ROOT_CONFIG.test(file));
	const texts = new Map();
	const queue = [...configs];
	while (queue.length > 0) {
		const file = queue.pop();
		if (texts.has(file)) continue;
		const text = show(cwd, ref, file);
		if (text === null) continue;
		texts.set(file, text);
		for (const [, spec] of text.matchAll(LOCAL)) {
			const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), spec));
			const found = [target, `${target}.js`, `${target}.cjs`, `${target}.json`, `${target}/index.js`].find((name) =>
				files.includes(name),
			);
			if (found) queue.push(found);
		}
	}
	return { configs, texts };
}

/** One file per directory and kind of file (`.spec.ts`, `.stories.ts`, `.ts`, ...) under `scope`. */
function representatives(files, scope, nested) {
	const groups = new Map();
	for (const file of files) {
		if (!LINTED.test(file) || (scope !== '' && !file.startsWith(`${scope}/`))) continue;
		if (nested.some((dir) => file.startsWith(`${dir}/`))) continue;
		const base = path.posix.basename(file);
		const key = `${path.posix.dirname(file)}/*${base.slice(base.indexOf('.'))}`;
		if (!groups.has(key)) groups.set(key, file);
	}
	return groups;
}

async function settings(ESLint, mirror, config, files) {
	const scope = ROOT_CONFIG.test(config) ? '' : path.posix.dirname(config).replace(/^\.$/, '');
	const eslint = new ESLint({ cwd: path.join(mirror, scope), overrideConfigFile: path.join(mirror, config) });
	const result = new Map();
	for (const [group, file] of files) {
		const absolute = path.join(mirror, file);
		const ignored = await eslint.isPathIgnored(absolute);
		const calculated = ignored ? undefined : await eslint.calculateConfigForFile(absolute);
		result.set(group, { ignored, rules: calculated?.rules ?? null });
	}
	return result;
}

function writeMirror(dir, texts) {
	for (const [file, text] of texts) {
		mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
		writeFileSync(path.join(dir, file), text);
	}
}

/**
 * ESLint configs, compared by what they do: each config of the base and of the head is copied (with the
 * local files it requires) under `tmp/`, loaded with ESLint, and asked for the settings of one file per
 * directory and kind of file. A rule whose severity went down (or that is gone), a rule whose options
 * changed in a way not proven stricter (`optionsWeakened`), and a file that is now ignored are
 * findings, one per config, rule and change.
 */
export async function eslintFindings(cwd, base, head, changes) {
	const baseFiles = listFiles(cwd, base);
	const headFiles = listFiles(cwd, head);
	const was = configFiles(cwd, base, baseFiles);
	const now = configFiles(cwd, head, headFiles);
	const changed = changes.flatMap((change) => [change.path, change.oldPath]).filter(Boolean);
	if (!changed.some((file) => was.texts.has(file) || now.texts.has(file))) return [];

	const { ESLint } = await import('eslint');
	const files = [...new Set([...baseFiles, ...headFiles])];
	const configDirs = [...new Set([...was.configs, ...now.configs].filter((file) => CONFIG.test(file)))].map((file) =>
		path.posix.dirname(file),
	);
	const root = path.join(cwd, 'tmp', `tamper-eslint-${process.pid}`);
	const out = new Map();
	try {
		writeMirror(path.join(root, 'base'), was.texts);
		writeMirror(path.join(root, 'head'), now.texts);
		for (const config of was.configs) {
			const scope = ROOT_CONFIG.test(config) ? '' : path.posix.dirname(config).replace(/^\.$/, '');
			const nested = ROOT_CONFIG.test(config)
				? []
				: configDirs.filter((dir) => dir !== '.' && dir !== scope && (scope === '' || dir.startsWith(`${scope}/`)));
			const groups = representatives(files, scope, nested);
			if (!now.texts.has(config)) {
				out.set(`${config} deleted`, { config, fingerprint: 'config deleted', groups: [] });
				continue;
			}
			let before;
			try {
				before = await settings(ESLint, path.join(root, 'base'), config, groups);
			} catch {
				continue;
			}
			let after;
			try {
				after = await settings(ESLint, path.join(root, 'head'), config, groups);
			} catch (error) {
				out.set(`${config} unloadable`, {
					config,
					fingerprint: `does not load: ${error.message.split('\n')[0]}`,
					groups: [],
				});
				continue;
			}
			compare(config, before, after, out);
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
	const added = changes.flatMap((change) => change.added.map((line) => ({ ...line, file: change.path })));
	return [...out.values()].map(({ config, fingerprint: change, rule, groups }) => {
		const fingerprint = change === 'now ignored' ? `now ignored: ${groups[0]} and ${groups.length - 1} more` : change;
		const at = rule ? added.find((line) => line.text.includes(rule)) : undefined;
		const sample = groups.slice(0, 3).join(', ');
		const where = at && at.file !== config ? ` (changed at ${at.file}:${at.line})` : '';
		const scope = groups.length > 0 ? ` for ${groups.length} kinds of file, e.g. ${sample}` : '';
		const line = at?.file === config ? at.line : 0;
		return finding('lint-weakened', config, line, `${fingerprint}${scope}${where}`, rule ?? 'config', fingerprint);
	});
}

function compare(config, before, after, out) {
	const note = (fingerprint, rule, group) => {
		const key = `${config} ${fingerprint}`;
		if (!out.has(key)) out.set(key, { config, fingerprint, rule, groups: [] });
		out.get(key).groups.push(group);
	};
	for (const [group, old] of before) {
		const next = after.get(group);
		if (!old.ignored && old.rules && next.ignored) {
			note('now ignored', null, group);
			continue;
		}
		if (!old.rules) continue;
		for (const [rule, value] of Object.entries(old.rules)) {
			const from = severityOf(value);
			if (from === 0) continue;
			const target = next.rules?.[rule];
			const to = target === undefined ? 0 : severityOf(target);
			if (to < from) note(`${rule} ${NAMES[from]} -> ${target === undefined ? 'removed' : NAMES[to]}`, rule, group);
			else if (to === from && optionsWeakened(rule, optionsOf(value), optionsOf(target)))
				note(`${rule} options changed`, rule, group);
		}
	}
}

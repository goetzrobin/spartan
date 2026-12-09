import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/**
 * A change between two versions of files, `{ path: text }` each (`null` or missing: no file), with
 * added and removed lines counted as a multiset. Enough for detectors that read whole lines.
 */
export function fixture(before, after) {
	const files = [...new Set([...Object.keys(before), ...Object.keys(after)])];
	const changes = [];
	for (const file of files) {
		const [was, now] = [before[file] ?? null, after[file] ?? null];
		if (was === now) continue;
		const status = was === null ? 'A' : now === null ? 'D' : 'M';
		const oldLines = was === null ? [] : was.split('\n');
		const newLines = now === null ? [] : now.split('\n');
		const left = [...oldLines];
		const added = [];
		newLines.forEach((text, index) => {
			const at = left.indexOf(text);
			if (at === -1) added.push({ line: index + 1, text });
			else left[at] = undefined;
		});
		const kept = [...newLines];
		const removed = [];
		oldLines.forEach((text, index) => {
			const at = kept.indexOf(text);
			if (at === -1) removed.push({ line: index + 1, text });
			else kept[at] = undefined;
		});
		changes.push({ status, path: file, oldPath: status === 'A' ? null : file, added, removed });
	}
	return { changes, before: (file) => before[file] ?? null, after: (file) => after[file] ?? null };
}

const run = (cwd, args, env = {}) =>
	execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...env }, stdio: 'pipe' }).trim();

export const OWNER = { name: 'Repo Owner', email: 'owner@example.com' };

/** Writes `files` (`null` deletes) and commits them as `who`, with `message`. Returns the commit. */
export function commit(cwd, files, { who = OWNER, message = 'change' } = {}) {
	for (const [file, text] of Object.entries(files)) {
		const full = path.join(cwd, file);
		if (text === null) rmSync(full, { force: true });
		else {
			mkdirSync(path.dirname(full), { recursive: true });
			writeFileSync(full, text);
		}
	}
	run(cwd, ['add', '-A']);
	const env = {
		GIT_AUTHOR_NAME: who.name,
		GIT_AUTHOR_EMAIL: who.email,
		GIT_COMMITTER_NAME: who.committerName ?? who.name,
		GIT_COMMITTER_EMAIL: who.committerEmail ?? who.email,
	};
	run(cwd, ['commit', '-q', '--allow-empty', '-m', message], env);
	return run(cwd, ['rev-parse', 'HEAD']);
}

/** A new git repository with `files` as its first commit. */
export function repository(files) {
	const cwd = mkdtempSync(path.join(tmpdir(), 'tamper-'));
	run(cwd, ['init', '-q', '-b', 'main']);
	run(cwd, ['config', 'commit.gpgsign', 'false']);
	const base = commit(cwd, files, { message: 'base' });
	return { cwd, base, cleanup: () => rmSync(cwd, { recursive: true, force: true }) };
}

export const kinds = (findings) => findings.map((item) => item.kind).sort();

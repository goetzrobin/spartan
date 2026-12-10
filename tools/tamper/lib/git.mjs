import { execFileSync } from 'node:child_process';

const ZERO = /^0+$/;
const DIFF = [
	'-c',
	'core.quotePath=false',
	'-c',
	'diff.renameLimit=100000',
	'diff',
	'-M',
	'--no-color',
	'--no-ext-diff',
];

/** Runs git in `cwd` and returns its output, or `null` when it fails and `allowFail` is set. */
export function git(cwd, args, { allowFail = false } = {}) {
	try {
		return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1024 * 1024 * 1024, stdio: 'pipe' });
	} catch (error) {
		if (allowFail) return null;
		throw new Error(`git ${args.join(' ')} failed: ${error.stderr || error.message}`, { cause: error });
	}
}

export const exists = (cwd, rev) => git(cwd, ['cat-file', '-e', `${rev}^{tree}`], { allowFail: true }) !== null;

export const isAncestor = (cwd, older, newer) =>
	git(cwd, ['merge-base', '--is-ancestor', older, newer], { allowFail: true }) !== null;

/** The file's text at `rev` (a commit or a tree), or `null` when it does not exist there. */
export function show(cwd, rev, file) {
	return git(cwd, ['show', `${rev}:${file}`], { allowFail: true });
}

export function listFiles(cwd, rev) {
	return git(cwd, ['ls-tree', '-r', '--name-only', rev]).split('\n').filter(Boolean);
}

/**
 * The base the check compares with: the later of the base CI computed and the commit in `since`.
 * When neither contains the other (the branch merged the default branch after `since`), the base is
 * the two merged into one tree, so neither side's own changes are reported.
 */
export function resolveBase(cwd, computed, since, head = 'HEAD') {
	const base = git(cwd, ['rev-parse', '--verify', `${computed}^{commit}`]).trim();
	const result = { base, excludes: [base], note: null };
	if (!since || ZERO.test(since)) return result;
	if (!exists(cwd, since) || !isAncestor(cwd, since, head)) {
		result.note = `since ${since.slice(0, 10)} is not in the history of ${head}; ignoring it`;
		return result;
	}
	const sinceSha = git(cwd, ['rev-parse', `${since}^{commit}`]).trim();
	if (isAncestor(cwd, sinceSha, base)) return result;
	if (isAncestor(cwd, base, sinceSha)) return { base: sinceSha, excludes: [sinceSha], note: null };
	const merged = git(cwd, ['merge-tree', '--write-tree', base, sinceSha], { allowFail: true });
	if (merged === null) {
		result.note = `${base.slice(0, 10)} and since ${sinceSha.slice(0, 10)} do not merge cleanly; using the first`;
		return result;
	}
	return { base: merged.split('\n')[0].trim(), excludes: [base, sinceSha], note: null };
}

/** Parses `git diff -U0` output for one file into the added and removed lines, with line numbers. */
export function parseHunks(diff) {
	const added = [];
	const removed = [];
	let oldLine = 0;
	let newLine = 0;
	for (const line of diff.split('\n')) {
		const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
		if (hunk) {
			oldLine = Number(hunk[1]);
			newLine = Number(hunk[2]);
		} else if (line.startsWith('+') && !line.startsWith('+++')) {
			added.push({ line: newLine++, text: line.slice(1) });
		} else if (line.startsWith('-') && !line.startsWith('---')) {
			removed.push({ line: oldLine++, text: line.slice(1) });
		}
	}
	return { added, removed };
}

function splitDiff(output) {
	const files = new Map();
	let current = null;
	for (const line of output.split('\n')) {
		const header = /^diff --git a\/(.*) b\/(.*)$/.exec(line);
		if (header) {
			current = header[2];
			files.set(current, []);
		} else if (current !== null) files.get(current).push(line);
	}
	return new Map([...files].map(([file, lines]) => [file, lines.join('\n')]));
}

/**
 * Every file that differs between `base` and `head`: its status (A, M, D, R), its old path, and the
 * lines added and removed. Renames are followed, so a moved file is not reported as deleted.
 */
export function changes(cwd, base, head) {
	const lines = git(cwd, [...DIFF, '--name-status', base, head])
		.split('\n')
		.filter(Boolean);
	const diffs = splitDiff(git(cwd, [...DIFF, '-U0', base, head]));
	return lines.map((entry) => {
		const [code, first, second] = entry.split('\t');
		const kind = code[0];
		const path = kind === 'R' || kind === 'C' ? second : first;
		const oldPath = kind === 'R' || kind === 'C' ? first : kind === 'A' ? null : first;
		return { status: kind, path, oldPath, ...parseHunks(diffs.get(path) ?? '') };
	});
}

/** The commits in `head` but not in any of `excludes` that changed `file`, with who made them. */
export function commitsTouching(cwd, head, excludes, file) {
	const format = '%H%x1f%an%x1f%ae%x1f%cn%x1f%ce%x1f%B%x1e';
	const out = git(cwd, ['log', `--format=${format}`, head, ...excludes.map((rev) => `^${rev}`), '--', file]);
	return out
		.split('\x1e')
		.map((record) => record.replace(/^\n/, ''))
		.filter(Boolean)
		.map((record) => {
			const [sha, authorName, authorEmail, committerName, committerEmail, body] = record.split('\x1f');
			return { sha, authorName, authorEmail, committerName, committerEmail, body: body ?? '' };
		});
}

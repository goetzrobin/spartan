import { finding } from './findings.mjs';
import { inventoryMove } from './parity.mjs';

/** Count baselines: a number may only go down, and a new entry starts at 0. */
const COUNT_BASELINES = /^tools\/ratchet\/[^/]*baseline[^/]*\.json$|^tools\/ratchet\/published-requirements\.json$/;
/** Lists of things a check leaves out: an entry may only be removed. */
const ALLOWLISTS = /^tools\/ratchet\/shadcn-allow\.json$|^apps\/ui-e2e\/story-skip\.json$/;
const VOCABULARY = 'tools/ratchet/shared-vocabulary.json';
const PARITY_BASELINE = /^libs\/brain\/[^/]+\/parity\/baseline\.json$/;

function parse(text) {
	if (text === null || text === undefined) return undefined;
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

/** `{ 'a.b.c': value }` for every leaf of a JSON value. */
export function leaves(value, prefix = '', out = {}) {
	if (value !== null && typeof value === 'object') {
		for (const [key, child] of Object.entries(value)) leaves(child, prefix ? `${prefix}.${key}` : key, out);
	} else out[prefix] = value;
	return out;
}

/** The line of `text` that holds a dotted path's last key, found key by key from the top. */
export function jsonLine(text, path) {
	const lines = (text ?? '').split('\n');
	let index = -1;
	for (const key of String(path)
		.split('.')
		.filter((part) => !/^\d+$/.test(part))) {
		const next = lines.findIndex((line, at) => at > index && line.includes(`"${key}"`));
		if (next === -1) break;
		index = next;
	}
	return index + 1;
}

function countFindings(change, was, now, text) {
	const out = [];
	const before = leaves(was ?? {});
	for (const [path, value] of Object.entries(leaves(now ?? {}))) {
		if (typeof value !== 'number') continue;
		const old = before[path];
		const raised = typeof old === 'number' ? value > old : value > 0;
		if (!raised) continue;
		const fingerprint = `${path} ${old ?? 'new'} -> ${value}`;
		out.push(finding('baseline-raised', change.path, jsonLine(text, path), fingerprint, path, fingerprint));
	}
	return out;
}

function allowlistFindings(change, was, now, text) {
	const before = leaves(was ?? {});
	return Object.entries(leaves(now ?? {}))
		.filter(([path, value]) => before[path] !== value)
		.map(([path, value]) => {
			const fingerprint = `${path} = ${JSON.stringify(value)}`;
			return finding('allowlist-grown', change.path, jsonLine(text, path), fingerprint, path, fingerprint);
		});
}

/** A shared vocabulary that is gone, lost a member or got a home file elsewhere checks less. */
function vocabularyFindings(change, was, now, text) {
	const out = [];
	const current = new Map((Array.isArray(now) ? now : []).map((entry) => [entry.name, entry]));
	for (const entry of Array.isArray(was) ? was : []) {
		const next = current.get(entry.name);
		const lost = next ? entry.members.filter((member) => !next.members.includes(member)) : null;
		let fingerprint = null;
		if (!next) fingerprint = `${entry.name} removed`;
		else if (lost.length > 0) fingerprint = `${entry.name} lost ${lost.join(', ')}`;
		else if ((next.home ?? null) !== (entry.home ?? null)) fingerprint = `${entry.name} home ${next.home ?? 'none'}`;
		if (fingerprint) {
			out.push(
				finding('allowlist-grown', change.path, jsonLine(text, entry.name), fingerprint, entry.name, fingerprint),
			);
		}
	}
	return out;
}

/** Ratchet baselines raised, allowlists grown, shared vocabularies weakened, parity done counts lowered. */
export function baselineFindings(changes, before, after) {
	const out = [];
	for (const change of changes) {
		const text = change.status === 'D' ? null : after(change.path);
		const was = parse(change.oldPath ? before(change.oldPath) : null);
		const now = parse(text);
		const watched = [COUNT_BASELINES, ALLOWLISTS].some((pattern) => pattern.test(change.oldPath ?? ''));
		if (change.status === 'D' && (watched || change.oldPath === VOCABULARY)) {
			out.push(finding('baseline-raised', change.oldPath, 0, 'file deleted', 'deleted'));
		} else if (COUNT_BASELINES.test(change.path)) out.push(...countFindings(change, was, now, text));
		else if (ALLOWLISTS.test(change.path)) out.push(...allowlistFindings(change, was, now, text));
		else if (change.path === VOCABULARY) out.push(...vocabularyFindings(change, was, now, text));
		else if (PARITY_BASELINE.test(change.oldPath ?? change.path)) {
			const old = was?.done ?? 0;
			const moved = now === undefined ? inventoryMove(change.oldPath, changes, before, after) : null;
			const done = moved ? (parse(after(`${moved}/baseline.json`))?.done ?? 0) : (now?.done ?? 0);
			if (done < old) {
				const fingerprint = moved ? `done ${old} -> ${done} (moved to ${moved})` : `done ${old} -> ${done}`;
				out.push(finding('parity-baseline-lowered', change.path, 2, fingerprint, 'done', fingerprint));
			}
		}
	}
	return out;
}

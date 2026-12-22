#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MAP_FILE = 'PARITY.md';
const ROADMAP_FILE = 'tools/parity/roadmap.json';
const TRACES_SUFFIX = '-traces.md';

const LAYERS = ['model', 'tree', 'browser', 'unit', 'server'];
const THIRD_PARTY = 'shadcn third-party lib';
const LIBRARIES = ['Base UI', 'ng-primitives', '1.x', THIRD_PARTY, 'own'];
const MIGRATIONS_DIR = 'libs/cli/src/generators/healthcheck/migrations';
const ID = '[a-z-]+-\\d+(?:-\\d+)?';
const ITEM = new RegExp(`^\\d+\\. \`(${ID})\` \\*\\*(.+?)\\*\\*(?: \\(([^)]*)\\))?`);
const ANY_ITEM = new RegExp(`\\d+\\. \`${ID}\` \\*\\*`, 'g');
const TAGS = new RegExp(`\\[((?:${ID})(?:, ${ID})*)\\]`, 'g');
const SHARED = new RegExp(`^shared (?:([a-z-]+):)?(${ID})$`);
const BREAKING = /^breaking ([a-z0-9-]+):([a-z0-9-]+)$/;
const ID_SOURCE = /^- (Base UI|ng-primitives|1\.x|shadcn third-party lib)(?=[\s:,]).*?\bids\b(.*)$/i;
const ID_PATTERN = /`([a-z-]+)-<n>`/g;
const DECLARED = { covered: 'covered', gap: 'gap', 'missing feature': 'missing' };
const SKIPPED = /^skipped upstream\b/i;
const OUT_EVIDENCE = /[\w@-][\w./@-]*\.(?:tsx?|jsx?|mjs):[1-9]\d*/;
/** The reasons a trace is out of the total, in the order the PARITY.md cell lists them. */
const OUT_REASONS = ['react-only', 'not applicable'];
const SKIP_EVIDENCE =
	/^skipped upstream: (packages\/(?:[\w@-][\w.@-]*\/)*[\w@-][\w.@-]*\.(?:tsx?|jsx?|mjs)):([1-9]\d*)(?=,|$)/;
/** The upstream libraries whose traces only a test of the rewrite can cover. */
const UPSTREAM = new Set(['Base UI', 'ng-primitives']);
/** The libraries that have tests of their own to skip: every upstream library, the third-party one included. */
const SKIPPABLE = new Set([...UPSTREAM, THIRD_PARTY]);
/** The libraries whose traces a `breaking` note with a migration row may close. */
const BREAKABLE = new Set(['1.x', 'ng-primitives']);
const REWRITE_TEST = /(?:^|\/)(?:(?:libs\/(?:brain|helm)|apps\/ui-e2e\/src)\/[a-z0-9-]+-next|libs\/brain\/core)\//;

/** Every problem parity found, one fence message per line. */
export class ParityError extends Error {
	constructor(problems) {
		super(problems.join('\n'));
		this.name = 'ParityError';
		this.problems = problems;
	}
}

/**
 * Finds every inventory: `libs/brain/<dir>/parity/<name>-traces.md`. A primitive gets a scoreboard by
 * adding that file; nothing is listed here.
 */
export function discoverComponents(root = ROOT) {
	const brain = path.join(root, 'libs/brain');
	const components = {};
	if (!existsSync(brain)) return components;
	for (const dir of readdirSync(brain).sort()) {
		const parity = path.join(brain, dir, 'parity');
		if (!existsSync(parity)) continue;
		for (const file of readdirSync(parity).sort()) {
			if (!file.endsWith(TRACES_SUFFIX)) continue;
			components[file.slice(0, -TRACES_SUFFIX.length)] = {
				traces: `libs/brain/${dir}/parity/${file}`,
				baseline: `libs/brain/${dir}/parity/baseline.json`,
				specs: [`libs/brain/${dir}/src`, `libs/helm/${dir}/src`, `apps/ui-e2e/src/${dir}`, ...extraSpecs(parity)],
			};
		}
	}
	return components;
}

/** More test directories for the inventories of one folder, listed in `parity/specs.json`. */
function extraSpecs(parity) {
	const file = path.join(parity, 'specs.json');
	return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}

/**
 * The status of a trace from its note. `raw` is the note as written: the evidence of a `skipped upstream`
 * note names an upstream file, whose case matters.
 */
function statusOf(note, inScope, raw = note) {
	const parts = note.split(';').map((part) => part.trim());
	if (!inScope || note.includes('react-only') || parts.includes('not applicable')) {
		const out = note.includes('react-only') ? 'react-only' : 'not applicable';
		return { status: 'out', out, evidence: OUT_EVIDENCE.test(raw) };
	}
	const skipped = raw
		.split(';')
		.map((part) => part.trim())
		.find((part) => SKIPPED.test(part));
	if (skipped !== undefined) {
		const evidence = SKIP_EVIDENCE.exec(skipped);
		return evidence === null
			? { status: 'skipped', skipped: undefined }
			: { status: 'skipped', skipped: { file: evidence[1], line: Number(evidence[2]) } };
	}
	if (note.includes('waits for')) return { status: 'waits' };
	for (const part of parts) {
		const shared = SHARED.exec(part);
		if (shared !== null) return { status: 'shared', shared: { component: shared[1], id: shared[2] } };
		const breaking = BREAKING.exec(part);
		if (breaking !== null) return { status: 'breaking', breaking: { file: breaking[1], row: breaking[2] } };
	}
	const declared = parts.map((part) => DECLARED[part]).find((value) => value !== undefined);
	return declared === undefined ? { status: 'open' } : { status: 'open', declared };
}

export function parseTraces(markdown) {
	const traces = [];
	let section = '';
	let subsection = '';
	let inScope = true;
	for (const line of markdown.split('\n')) {
		if (line.startsWith('## ')) {
			section = line.slice(3).trim();
			subsection = '';
			inScope = section !== 'Not applicable';
			continue;
		}
		if (line.startsWith('### ')) {
			subsection = line.slice(4).trim();
			continue;
		}
		const match = ITEM.exec(line);
		if (match === null) continue;
		const raw = match[3] ?? '';
		const note = raw.toLowerCase();
		const layers = LAYERS.filter((layer) => new RegExp(`\\b${layer}\\b`).test(note));
		traces.push({
			id: match[1],
			title: match[2],
			layers: layers.length > 0 ? layers : [section.includes('(tree)') ? 'tree' : 'model'],
			area: subsection ? `${section} › ${subsection}` : section,
			...statusOf(note, inScope, raw),
		});
	}
	const unproven = traces.filter((trace) => trace.status === 'skipped' && trace.skipped === undefined);
	if (unproven.length > 0) {
		throw new ParityError(
			unproven.map(
				(trace) =>
					`${trace.id} says skipped upstream without naming where. ` +
					'A trace leaves the total as skipped upstream only with the file and line of the upstream skip. ' +
					`Fix: write \`skipped upstream: <upstream file>:<line>\` in the note of \`${trace.id}\`, or drop the status.`,
			),
		);
	}
	const written = markdown.match(ANY_ITEM)?.length ?? 0;
	if (written !== traces.length) {
		throw new ParityError([
			`${written - traces.length} trace items do not start their own line. ` +
				'The parser reads one numbered item per line and would drop the rest. ' +
				'Fix: start each numbered `<n>. ` item on a new line.',
		]);
	}
	return traces;
}

/** Reads which id prefix belongs to which upstream library from lines like "- Base UI …. Ids `pc-<n>`." */
export function parseIdSources(markdown) {
	const prefixes = {};
	for (const line of markdown.split('\n')) {
		const match = ID_SOURCE.exec(line);
		if (match === null) continue;
		const library = LIBRARIES.find((name) => name.toLowerCase() === match[1].toLowerCase());
		for (const [, prefix] of match[2].matchAll(ID_PATTERN)) prefixes[prefix] = library;
	}
	return prefixes;
}

export function libraryOf(id, prefixes = {}) {
	const prefix = id.replace(/-\d+(?:-\d+)?$/, '');
	return prefixes[prefix] ?? (prefix.startsWith('ngp') ? 'ng-primitives' : 'own');
}

export function layerOf(file) {
	if (file.endsWith('.server.spec.ts')) return 'server';
	if (file.includes(`${path.sep}model${path.sep}`) || file.includes('/model/')) return 'model';
	if (file.includes('overlay-tree')) return 'tree';
	return 'browser';
}

function specFiles(dir) {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { withFileTypes: true, recursive: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith('.spec.ts'))
		.map((entry) => path.join(entry.parentPath, entry.name))
		.filter((file) => !file.includes('__screenshots__'));
}

export function collectTags(files, read = (file) => readFileSync(file, 'utf8')) {
	const tags = [];
	for (const file of files) {
		for (const [, list] of read(file).matchAll(TAGS)) {
			for (const id of list.split(', ')) tags.push({ id, file, layer: layerOf(file) });
		}
	}
	return tags;
}

/**
 * Whether a spec file is a test of a rewrite: it lives in a `-next` library (brain, helm or e2e), or in
 * `libs/brain/core`, which only the rewrites use. Every other spec file is a 1.x test.
 */
export function isRewriteTest(file) {
	return REWRITE_TEST.test(file.split(path.sep).join('/'));
}

/** Whether a trace comes from Base UI or ng-primitives, so that only a test of the rewrite covers it. */
function upstream(id, prefixes) {
	return UPSTREAM.has(libraryOf(id, prefixes));
}

function satisfies(required, covered) {
	if (required === 'unit') return covered.size > 0;
	return covered.has(required);
}

/**
 * Scores one inventory. `sharedDone(trace)` says whether the trace a `shared` note points to is done in
 * its own component; without it a shared trace stays open. `prefixes` names the library of each id: a
 * Base UI or ng-primitives trace counts only the tags of tests of the rewrite (`isRewriteTest`), so a
 * 1.x test that carries its id covers nothing.
 */
export function score(traces, tags, sharedDone = () => false, prefixes = {}) {
	const known = new Set(traces.map((trace) => trace.id));
	const unknown = tags.filter((tag) => !known.has(tag.id));
	if (unknown.length > 0) {
		throw new ParityError(
			unknown.map(
				(tag) =>
					`${tag.file}: the test tags ${tag.id}, which the inventory does not have. ` +
					'A tag that names no trace scores nothing. ' +
					`Fix: correct the tag \`[${tag.id}]\`, or add the trace to the inventory.`,
			),
		);
	}
	return traces.map((trace) => {
		const strict = upstream(trace.id, prefixes);
		const counted = tags.filter((tag) => tag.id === trace.id && (!strict || isRewriteTest(tag.file)));
		const covered = new Set(counted.map((tag) => tag.layer));
		if (trace.status === 'shared') {
			return { ...trace, covered: [...covered], result: sharedDone(trace) ? 'done' : 'open' };
		}
		if (trace.status === 'breaking') return { ...trace, covered: [...covered], result: 'done' };
		if (trace.status !== 'open') return { ...trace, covered: [...covered], result: trace.status };
		const met = trace.layers.filter((layer) => satisfies(layer, covered));
		const result =
			met.length === trace.layers.length ? 'done' : met.length > 0 || covered.size > 0 ? 'partial' : 'open';
		return { ...trace, covered: [...covered], result };
	});
}

function ownerOf(inventories, from, { component, id }) {
	if (component !== undefined) {
		if (inventories[component]?.traces.some((trace) => trace.id === id)) return component;
		throw new ParityError([
			`${from} points to ${component}:${id}, which does not exist. ` +
				'A shared trace is scored by the trace it points to. ' +
				`Fix: correct the note \`shared ${component}:${id}\` to a trace of ${component}.`,
		]);
	}
	const owners = Object.keys(inventories).filter(
		(name) => name !== from.split(':')[0] && inventories[name].traces.some((trace) => trace.id === id),
	);
	if (owners.length === 1) return owners[0];
	if (owners.includes('popover')) return 'popover';
	if (owners.length === 0) {
		throw new ParityError([
			`${from} points to ${id}, which no other inventory has. ` +
				'A shared trace is scored by the trace it points to. ' +
				`Fix: correct the note \`shared ${id}\` to name an existing trace.`,
		]);
	}
	throw new ParityError([
		`${from} points to ${id}, which is in ${owners.join(', ')}. ` +
			'The pointer does not say which of them scores the trace. ' +
			`Fix: write \`shared <component>:${id}\` with one of ${owners.join(', ')}.`,
	]);
}

/**
 * Whether the trace `id` of component `name` is covered by that component's own tests of the rewrite:
 * a trace that needs tests (no `shared`, `breaking`, waits or out note), that is not a 1.x trace, and
 * whose tags from tests of the rewrite meet every layer it needs.
 */
function coveredByOwnTests(inventories, name, id) {
	const { traces, tags, prefixes = {} } = inventories[name];
	const trace = traces.find((candidate) => candidate.id === id);
	if (trace.status !== 'open' || libraryOf(id, prefixes) === '1.x') return false;
	const own = tags.filter((tag) => tag.id === id && isRewriteTest(tag.file));
	return score([trace], own, () => false, prefixes)[0].result === 'done';
}

/**
 * Scores every inventory together, so a `shared` trace can follow its pointer into another component.
 * `inventories` is `{ name: { traces, tags, prefixes } }`; the result is `{ name: results }`.
 *
 * A Base UI or ng-primitives trace follows its pointer one step only: it is done when the trace it points
 * to is covered by its own component's tests of the rewrite (`coveredByOwnTests`). It is not done through
 * a 1.x trace, a `breaking` note, or a further pointer. Any other trace is done when the trace it points
 * to is done, however that one is done.
 */
export function scoreAll(inventories) {
	const done = new Map();
	const problems = new Set();
	const follow = (key, shared, path) => {
		try {
			const owner = ownerOf(inventories, key, shared.shared);
			const [name] = key.split(':');
			if (upstream(shared.id, inventories[name].prefixes)) {
				return coveredByOwnTests(inventories, owner, shared.shared.id);
			}
			return isDone(owner, shared.shared.id, path);
		} catch (error) {
			if (!(error instanceof ParityError)) throw error;
			for (const problem of error.problems) problems.add(problem);
			return false;
		}
	};
	const isDone = (name, id, path) => {
		const key = `${name}:${id}`;
		if (done.has(key)) return done.get(key);
		if (path.includes(key)) return false;
		const { traces, tags, prefixes } = inventories[name];
		const trace = traces.find((candidate) => candidate.id === id);
		const [result] = score(
			[trace],
			tags.filter((tag) => tag.id === id),
			(shared) => follow(key, shared, [...path, key]),
			prefixes,
		);
		done.set(key, result.result === 'done');
		return done.get(key);
	};
	const results = Object.fromEntries(
		Object.entries(inventories).map(([name, { traces, tags, prefixes }]) => [
			name,
			score(traces, tags, (trace) => isDone(name, trace.id, []), prefixes),
		]),
	);
	if (problems.size > 0) throw new ParityError([...problems]);
	return results;
}

/** The row ids of each 1.x migration file, `{ 'popover-1x': Set }`, read from `MIGRATIONS_DIR`. */
export function readMigrations(root = ROOT) {
	const dir = path.join(root, MIGRATIONS_DIR);
	if (!existsSync(dir)) return {};
	return Object.fromEntries(
		readdirSync(dir)
			.filter((file) => file.endsWith('.json'))
			.map((file) => {
				const rows = JSON.parse(readFileSync(path.join(dir, file), 'utf8')).rows ?? [];
				return [file.slice(0, -'.json'.length), new Set(rows.map((row) => row.id))];
			}),
	);
}

/** The 1.x spec file a trace was listed from: the subsection it sits under, when that is a spec path. */
export function legacyFile(trace) {
	const file = trace.area.split(' › ')[1];
	return file !== undefined && file.endsWith('.spec.ts') ? file : undefined;
}

/**
 * Checks the 1.x traces of one inventory. Errors: a `breaking` note on a trace that is neither 1.x nor
 * ng-primitives, a `breaking` note naming no migration row, a 1.x trace outside a spec file subsection, and a 1.x spec
 * file deleted while one of its traces is still open. Warnings: a 1.x title its file no longer has.
 */
export function checkLegacy(results, prefixes, migrations, root = ROOT) {
	const errors = [];
	const warnings = [];
	for (const result of results) {
		const library = libraryOf(result.id, prefixes);
		const legacy = library === '1.x';
		if (result.status === 'breaking') {
			const { file, row } = result.breaking;
			if (!BREAKABLE.has(library)) {
				errors.push(
					`${result.id} says breaking, but it is neither a 1.x nor an ng-primitives trace. ` +
						'Only a 1.x or ng-primitives test can be closed by a breaking change with a migration row. ' +
						'Fix: remove the `breaking` note, or cover the trace with a test.',
				);
			} else if (!migrations[file]?.has(row)) {
				errors.push(
					`${result.id} says breaking ${file}:${row}, which no migration row has. ` +
						'A breaking change closes a trace only with a row users can read. ' +
						`Fix: add the row \`${row}\` to \`${MIGRATIONS_DIR}/${file}.json\`, or correct the note.`,
				);
			}
		}
		if (!legacy || result.result === 'out') continue;
		const file = legacyFile(result);
		if (file === undefined) {
			errors.push(
				`${result.id} is a 1.x trace outside a subsection naming its spec file. ` +
					'Parity checks a 1.x trace against the spec file it came from. ' +
					'Fix: move it under a `### <path>.spec.ts` subsection.',
			);
			continue;
		}
		const absolute = path.join(root, file);
		if (!existsSync(absolute)) {
			if (result.result !== 'done') {
				errors.push(
					`${file} was deleted, but its 1.x trace ${result.id} is ${result.result}. ` +
						'A 1.x test may only go once the rewrite covers it or a migration row records it. ' +
						`Fix: restore \`${file}\`, or close ${result.id} with a test or a \`breaking\` note.`,
				);
			}
			continue;
		}
		const title = result.title.replace(/\\([*_`\\])/g, '$1');
		if (!readFileSync(absolute, 'utf8').includes(title))
			warnings.push(
				`${result.id}: ${file} no longer has a test titled "${title}". ` +
					'The trace names a 1.x test that was renamed or removed. ' +
					`Fix: update the title of \`${result.id}\` in the inventory to the test's current title.`,
			);
	}
	return { errors, warnings };
}

/**
 * Checks the `skipped upstream` traces of one inventory: only a test of an upstream library (Base UI,
 * ng-primitives or the third-party library) can be one that its own library skips.
 */
export function checkSkipped(results, prefixes) {
	return results
		.filter((result) => result.status === 'skipped' && !SKIPPABLE.has(libraryOf(result.id, prefixes)))
		.map(
			(result) =>
				`${result.id} says skipped upstream, but it is not a trace of an upstream library. ` +
				'Only a test that an upstream library itself never runs can leave the total as skipped upstream. ' +
				`Fix: remove the \`skipped upstream\` note of \`${result.id}\`, or cover the trace with a test.`,
		);
}

/**
 * The react-only and not applicable traces of one inventory whose note names no `<file>:<line>`, one
 * line per trace after a count. Not an error yet: the notes predate the rule.
 */
export function unprovenReport(name, results) {
	const unproven = results.filter((result) => result.result === 'out' && result.evidence !== true);
	return [
		`${name}: ${unproven.length} react-only or not applicable traces without <file>:<line> evidence`,
		...unproven.map((result) => `  ${result.id} (${result.out}): ${result.title}`),
	].join('\n');
}

/**
 * One warning for an inventory with react-only or not applicable traces whose note names no
 * `<file>:<line>`, listing their ids; none when every such note has one.
 */
export function unprovenWarning(results, name = '<name>') {
	const ids = results.filter((result) => result.result === 'out' && result.evidence !== true).map((r) => r.id);
	if (ids.length === 0) return [];
	return [
		`${ids.length} react-only or not applicable traces name no <file>:<line> evidence: ${ids.join(', ')}. ` +
			'A trace out of the total should name the upstream line that shows why it is out. ' +
			`Fix: add \`<upstream file>:<line>\` to the note of each, as \`pnpm parity ${name} --report\` lists them.`,
	];
}

/** Notes that no longer match the tests: "covered" without a tagged test, "gap" or "missing feature" with one. */
export function drift(results) {
	return results.flatMap((result) => {
		if (result.status === 'skipped' && result.covered.length > 0) {
			return [
				`${result.id} says skipped upstream, but a test carries its tag. ` +
					'A skipped trace is out of the total, so the tag scores nothing and the test proves no counted trace. ' +
					`Fix: remove \`[${result.id}]\` from the test, or drop the \`skipped upstream\` note of \`${result.id}\`.`,
			];
		}
		if (result.declared === 'covered' && result.result !== 'done') {
			return [
				`${result.id} says covered, but its tagged tests leave it ${result.result}. ` +
					'A note that disagrees with the tests misleads whoever reads the inventory. ' +
					`Fix: tag the test that covers it with \`[${result.id}]\`, or drop "covered" from its note.`,
			];
		}
		if (result.declared !== undefined && result.declared !== 'covered' && result.result === 'done') {
			const word = result.declared === 'missing' ? 'missing feature' : result.declared;
			return [
				`${result.id} says ${word}, but a tagged test covers it. ` +
					'A note that disagrees with the tests misleads whoever reads the inventory. ' +
					`Fix: drop "${word}" from the note of \`${result.id}\`.`,
			];
		}
		return [];
	});
}

export function summarize(results, prefixes = {}) {
	const areas = new Map();
	const libraries = {};
	const out = { areas: new Map(), libraries: {}, unproven: [] };
	for (const result of results) {
		if (result.result === 'out') {
			const reason = result.out ?? 'not applicable';
			const area = out.areas.get(result.area) ?? { 'react-only': 0, 'not applicable': 0 };
			area[reason] += 1;
			out.areas.set(result.area, area);
			const library = (out.libraries[libraryOf(result.id, prefixes)] ??= { 'react-only': 0, 'not applicable': 0 });
			library[reason] += 1;
			if (result.evidence !== true) out.unproven.push(result.id);
			continue;
		}
		const area = areas.get(result.area) ?? { done: 0, partial: 0, open: 0, waits: 0 };
		const name = libraryOf(result.id, prefixes);
		const library = (libraries[name] ??= { done: 0, total: 0, open: 0, waits: 0, breaking: 0 });
		areas.set(result.area, area);
		if (result.result === 'skipped') {
			area.skipped = (area.skipped ?? 0) + 1;
			library.skipped = (library.skipped ?? 0) + 1;
			continue;
		}
		area[result.result] += 1;
		if (result.status === 'breaking') library.breaking += 1;
		if (result.result === 'waits') {
			library.waits += 1;
			continue;
		}
		library.total += 1;
		library[result.result === 'done' ? 'done' : 'open'] += 1;
	}
	const total = { done: 0, partial: 0, open: 0, waits: 0 };
	for (const area of areas.values()) for (const key of Object.keys(total)) total[key] += area[key];
	const skipped = [...areas.values()].reduce((sum, area) => sum + (area.skipped ?? 0), 0);
	if (skipped > 0) total.skipped = skipped;
	return { areas, total, libraries, out };
}

function percent(done, total) {
	return total === 0 ? 100 : Math.floor((done / total) * 100);
}

/**
 * One library's cell: done/total, open, breaking, then what is out of the total but counted: skipped
 * upstream from `library`, react-only and not applicable from `out` (`summarize().out.libraries[name]`).
 */
function libraryCell(library, out) {
	const extra = [
		library?.skipped > 0 ? `${library.skipped} skipped upstream` : undefined,
		...OUT_REASONS.map((reason) => (out?.[reason] > 0 ? `${out[reason]} ${reason}` : undefined)),
	].filter((part) => part !== undefined);
	const tail = extra.map((part) => `, ${part}`).join('');
	if (library === undefined || library.total === 0) return `none listed${tail}`;
	const cell = `${library.done}/${library.total} (${percent(library.done, library.total)}%), ${library.open} open`;
	return `${library.breaking > 0 ? `${cell}, ${library.breaking} breaking` : cell}${tail}`;
}

function libraryColumn(row, summary, name) {
	if ((row.notApplicable ?? []).includes(name)) return 'not applicable';
	if (name === '1.x' && summary?.libraries[name] === undefined && summary?.out?.libraries[name] === undefined) {
		return 'unknown';
	}
	if (summary === undefined) return 'unknown';
	const library = summary.libraries[name];
	const out = summary.out?.libraries[name];
	if (row.unbuilt !== true || library === undefined) return libraryCell(library, out);
	return libraryCell({ ...library, done: 0, open: library.total }, out);
}

function thirdPartyColumn(row, summary) {
	if (row.thirdParty === undefined) return '-';
	const library = summary?.libraries[THIRD_PARTY];
	const out = summary?.out?.libraries[THIRD_PARTY];
	if (library === undefined && out === undefined) return row.thirdParty;
	return `${row.thirdParty}: ${libraryCell(library, out)}`;
}

function table({ areas, total, libraries, out }) {
	const empty = { done: 0, partial: 0, open: 0, waits: 0 };
	const none = { 'react-only': 0, 'not applicable': 0 };
	const names = [...new Set([...areas.keys(), ...out.areas.keys()])];
	const rows = names.map((area) => {
		const count = areas.get(area) ?? empty;
		const gone = out.areas.get(area) ?? none;
		return `| ${area} | ${count.done} | ${count.partial} | ${count.open} | ${count.waits} | ${count.skipped ?? 0} | ${gone['react-only']} | ${gone['not applicable']} |`;
	});
	const outTotal = (reason) => [...out.areas.values()].reduce((sum, area) => sum + area[reason], 0);
	const inScope = total.done + total.partial + total.open;
	return [
		'| Area | Done | Partial | Open | Waits for another rewrite | Skipped upstream | React-only | Not applicable |',
		'| --- | --- | --- | --- | --- | --- | --- | --- |',
		...rows,
		`| **Total** | **${total.done}** | **${total.partial}** | **${total.open}** | **${total.waits}** | **${total.skipped ?? 0}** | **${outTotal('react-only')}** | **${outTotal('not applicable')}** |`,
		'',
		`${total.done} of ${inScope} traces done (${Math.round((total.done / inScope) * 100)}%), ${total.partial} partly covered.`,
		...LIBRARIES.filter((name) => libraries[name] !== undefined || out.libraries[name] !== undefined).map(
			(name) => `${name}: ${libraryCell(libraries[name], out.libraries[name])}.`,
		),
		`${out.unproven.length} react-only or not applicable traces name no <file>:<line> evidence (\`--report\` lists them).`,
	].join('\n');
}

function pad(rows) {
	const widths = rows[0].map((_, column) => Math.max(3, ...rows.map((row) => row[column].length)));
	const line = (cells) => `| ${cells.map((cell, column) => cell.padEnd(widths[column])).join(' | ')} |`;
	return [line(rows[0]), line(widths.map((width) => '-'.repeat(width))), ...rows.slice(1).map(line)];
}

/**
 * Renders PARITY.md. `roadmap` is the rows of roadmap.json; `summaries` is `{ inventory: summarize() }`
 * for the inventories that exist. A row without one shows `unknown`; a library named in the row's
 * `notApplicable` list shows `not applicable`, for a primitive that library does not have. `own` in that
 * list leaves out the own-traces note, for a row that shares an inventory with another row. `unbuilt`
 * counts every trace of the row as open, for a primitive that does not exist yet and borrows the inventory
 * of another one, whose tests would otherwise be scored as its own.
 */
export function renderMap(roadmap, summaries) {
	const rows = roadmap.map((row) => {
		const summary = row.inventory === undefined ? undefined : summaries[row.inventory];
		const notes = [];
		if (summary !== undefined) {
			const own = summary.libraries.own;
			const ownApplies = !(row.notApplicable ?? []).includes('own');
			const ownOut = summary.out?.libraries.own;
			if (((own !== undefined && own.total > 0) || ownOut !== undefined) && ownApplies) {
				notes.push(`own traces: ${libraryCell(own, ownOut)}`);
			}
			if (summary.total.waits > 0) notes.push(`${summary.total.waits} wait for another rewrite`);
		} else if (row.inventory !== undefined) {
			notes.push('no inventory yet');
		}
		if (row.notes) notes.push(row.notes);
		return [
			row.step === undefined ? '-' : String(row.step),
			row.primitive,
			row.state,
			libraryColumn(row, summary, 'Base UI'),
			libraryColumn(row, summary, 'ng-primitives'),
			libraryColumn(row, summary, '1.x'),
			thirdPartyColumn(row, summary),
			notes.join('; ') || '-',
		];
	});
	const header = ['Step', 'Primitive', 'State', 'Base UI', 'ng-primitives', '1.x', 'shadcn third-party lib', 'Notes'];
	return [
		'# Parity map',
		'',
		`<!-- Generated by \`pnpm parity --map\` (tools/parity/parity.mjs). Do not edit by hand. -->`,
		'',
		'This file is generated and not committed: `pnpm parity --map` writes it, `pnpm parity --map --check` prints it',
		'without writing, and CI shows it in the job summary of the `ratchet` job.',
		`The rows and their order come from \`${ROADMAP_FILE}\`; the numbers come from the inventories in`,
		'`libs/brain/*/parity/*-traces.md` and the tests tagged with their ids (see `tools/parity/README.md`).',
		'',
		'A cell reads done/total (percent), then how many are still open: partly covered, untested, or a feature we',
		'do not have. Tests of React itself and traces that wait for another rewrite are not in the total.',
		'"N skipped upstream" counts the tests the upstream library itself never runs for that component (an',
		'always-true skip in its CI, or a shared-suite test not registered for it): out of the total, listed here.',
		'"N react-only" and "N not applicable" count the tests of React itself and of an API we have no counterpart',
		'for: out of the total as well, and listed here so that none is dropped silently.',
		'`unknown` means nobody has listed the upstream tests for that primitive yet.',
		'',
		'The 1.x column lists our own 1.x tests of a primitive. Every primitive gets rewritten, so each is done when a',
		'test of the rewrite covers it or when it is a breaking change with a row in the 1.x migration; until the',
		'rewrite exists, all of them are open. `unknown` in this column means nobody has listed the 1.x tests yet.',
		'',
		...pad([header, ...rows]),
		'',
	].join('\n');
}

/**
 * The rows of roadmap.json under `root`. Throws a `ParityError` when the file is not a JSON list of rows
 * that each have a `primitive` and a `state` text: the two cells every row of the map needs.
 */
export function readRoadmap(root = ROOT) {
	const refuse = (problem) => new ParityError([MESSAGES.roadmap(problem)]);
	const file = path.join(root, ROADMAP_FILE);
	if (!existsSync(file)) throw refuse('does not exist');
	const roadmap = parseJson(readFileSync(file, 'utf8'));
	if (!Array.isArray(roadmap)) throw refuse('is not a JSON list');
	const isText = (value) => typeof value === 'string' && value.trim() !== '';
	const index = roadmap.findIndex((row) => row === null || !isText(row?.primitive) || !isText(row?.state));
	if (index !== -1) throw refuse(`has no \`primitive\` or no \`state\` text in row ${index + 1}`);
	return roadmap;
}

function parseJson(text) {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

/**
 * `pnpm parity --map`: renders the map from roadmap.json under `root` and writes it to PARITY.md there.
 * With `check` nothing is written and no PARITY.md is read: the file is not committed, so there is
 * nothing to compare with. What is left to fail is the roadmap (`readRoadmap`) and the inventories
 * (`load`, before this runs).
 */
export function runMap(root, summaries, check) {
	const map = renderMap(readRoadmap(root), summaries);
	if (!check) writeFileSync(path.join(root, MAP_FILE), map);
	return { map, wrote: !check };
}

/** Runs `step`, and adds the problems of a `ParityError` it throws, each after `where`. */
function collect(problems, where, step) {
	try {
		return step();
	} catch (error) {
		if (!(error instanceof ParityError)) throw error;
		problems.push(...error.problems.map((problem) => `${where}: ${problem}`));
		return undefined;
	}
}

/**
 * Reads and scores every inventory. Throws a `ParityError` that lists every problem of every
 * inventory; problems that only show once the inventories parse are listed once they do.
 */
export function load(root = ROOT) {
	const components = discoverComponents(root);
	const inventories = {};
	const prefixes = {};
	const problems = [];
	for (const [name, component] of Object.entries(components)) {
		const markdown = readFileSync(path.join(root, component.traces), 'utf8');
		prefixes[name] = parseIdSources(markdown);
		const files = component.specs.flatMap((dir) => specFiles(path.join(root, dir)));
		const traces = collect(problems, component.traces, () => parseTraces(markdown));
		if (traces === undefined) continue;
		const tags = collectTags(files).map((tag) => ({ ...tag, file: path.relative(root, tag.file) }));
		collect(problems, name, () => score(traces, tags));
		inventories[name] = { traces, tags, prefixes: prefixes[name] };
	}
	if (problems.length > 0) throw new ParityError(problems);
	const results = scoreAll(inventories);
	const migrations = readMigrations(root);
	const warnings = {};
	for (const [name, component] of Object.entries(components)) {
		const legacy = checkLegacy(results[name], prefixes[name], migrations, root);
		problems.push(...legacy.errors.map((error) => `${component.traces}: ${error}`));
		problems.push(...checkSkipped(results[name], prefixes[name]).map((error) => `${component.traces}: ${error}`));
		warnings[name] = legacy.warnings;
	}
	if (problems.length > 0) throw new ParityError(problems);
	const summaries = Object.fromEntries(
		Object.keys(components).map((name) => [name, summarize(results[name], prefixes[name])]),
	);
	return { components, results, summaries, warnings };
}

function checkBaseline(name, component, done, update) {
	const baselineFile = path.join(ROOT, component.baseline);
	if (update) {
		writeFileSync(baselineFile, `${JSON.stringify({ done }, null, '\t')}\n`);
		return true;
	}
	const baseline = existsSync(baselineFile) ? JSON.parse(readFileSync(baselineFile, 'utf8')) : { done: 0 };
	if (done !== baseline.done) {
		console.error(MESSAGES.baseline(name, component.baseline, baseline.done, done));
		return false;
	}
	return true;
}

/** The messages `main` prints when it refuses. */
export const MESSAGES = {
	baseline: (name, file, recorded, done) =>
		done < recorded
			? `parity: ${name} went down from ${recorded} to ${done} traces done. ` +
				'A trace that was done lost its test or its note. ' +
				`Fix: restore the test, or see which trace changed with \`pnpm parity ${name}\`.`
			: `parity: ${name} went up from ${recorded} to ${done} traces done. ` +
				'The baseline records the score, so a change in it is committed on purpose. ' +
				`Fix: run \`pnpm parity ${name} --update\` and commit \`${file}\`.`,
	roadmap: (problem) =>
		`parity: \`${ROADMAP_FILE}\` ${problem}. ` +
		`The rows of ${MAP_FILE} come from it, so the map cannot be written. ` +
		`Fix: make \`${ROADMAP_FILE}\` a JSON list of rows that each have a \`primitive\` and a \`state\` text.`,
	unknownComponent: (requested, known) =>
		`parity: "${requested}" has no inventory. ` +
		'Only a component with a `libs/brain/*/parity/*-traces.md` file has a score. ' +
		`Fix: run \`pnpm parity <component>\` with one of ${known.join(', ')}.`,
};

function loadOrExit() {
	try {
		return load();
	} catch (error) {
		if (!(error instanceof ParityError)) throw error;
		for (const problem of error.problems) console.error(`parity: ${problem}`);
		process.exit(1);
	}
}

function main() {
	const args = process.argv.slice(2);
	const { components, results, summaries, warnings } = loadOrExit();
	const check = args.includes('--check');
	const update = args.includes('--update');

	if (args.includes('--map')) {
		try {
			const { map, wrote } = runMap(ROOT, summaries, check);
			console.log(wrote ? `Wrote ${MAP_FILE}.` : map);
		} catch (error) {
			if (!(error instanceof ParityError)) throw error;
			for (const problem of error.problems) console.error(problem);
			process.exit(1);
		}
		return;
	}

	const all = args.includes('--all');
	const requested = args.find((arg) => !arg.startsWith('--')) ?? 'popover';
	if (!all && components[requested] === undefined) {
		console.error(MESSAGES.unknownComponent(requested, Object.keys(components)));
		process.exit(2);
	}
	const names = all ? Object.keys(components) : [requested];
	if (args.includes('--json')) {
		const report = (name) => ({
			total: summaries[name].total,
			libraries: summaries[name].libraries,
			out: { libraries: summaries[name].out.libraries, unproven: summaries[name].out.unproven },
			drift: drift(results[name]),
			traces: results[name],
		});
		const output = all ? Object.fromEntries(names.map((name) => [name, report(name)])) : report(requested);
		console.log(JSON.stringify(output, null, 2));
	} else if (args.includes('--report')) {
		for (const name of names) console.log(unprovenReport(name, results[name]));
	} else {
		for (const name of names) {
			if (all) console.log(`\n## ${name}\n`);
			console.log(table(summaries[name]));
			const lines = [...drift(results[name]), ...unprovenWarning(results[name], name), ...warnings[name]];
			for (const line of lines) console.error(`parity: ${name}: ${line}`);
		}
	}
	if (!check && !update) return;
	const ok = names.map((name) => checkBaseline(name, components[name], summaries[name].total.done, update));
	if (ok.includes(false)) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

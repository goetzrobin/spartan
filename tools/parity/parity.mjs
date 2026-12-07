#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MAP_FILE = 'PARITY.md';
const ROADMAP_FILE = 'tools/parity/roadmap.json';
const TRACES_SUFFIX = '-traces.md';

const LAYERS = ['model', 'tree', 'browser', 'unit', 'server'];
const LIBRARIES = ['Base UI', 'ng-primitives', 'own'];
const ID = '[a-z-]+-\\d+(?:-\\d+)?';
const ITEM = new RegExp(`^\\d+\\. \`(${ID})\` \\*\\*(.+?)\\*\\*(?: \\(([^)]*)\\))?`);
const ANY_ITEM = new RegExp(`\\d+\\. \`${ID}\` \\*\\*`, 'g');
const TAGS = new RegExp(`\\[((?:${ID})(?:, ${ID})*)\\]`, 'g');
const SHARED = new RegExp(`^shared (?:([a-z-]+):)?(${ID})$`);
const ID_SOURCE = /^- (Base UI|ng-primitives)\b.*?\bids\b(.*)$/i;
const ID_PATTERN = /`([a-z-]+)-<n>`/g;
const DECLARED = { covered: 'covered', gap: 'gap', 'missing feature': 'missing' };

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

function statusOf(note, inScope) {
	const parts = note.split(';').map((part) => part.trim());
	if (!inScope || note.includes('react-only') || parts.includes('not applicable')) return { status: 'out' };
	if (note.includes('waits for')) return { status: 'waits' };
	for (const part of parts) {
		const shared = SHARED.exec(part);
		if (shared !== null) return { status: 'shared', shared: { component: shared[1], id: shared[2] } };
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
		const note = (match[3] ?? '').toLowerCase();
		const layers = LAYERS.filter((layer) => new RegExp(`\\b${layer}\\b`).test(note));
		traces.push({
			id: match[1],
			title: match[2],
			layers: layers.length > 0 ? layers : [section.includes('(tree)') ? 'tree' : 'model'],
			area: subsection ? `${section} › ${subsection}` : section,
			...statusOf(note, inScope),
		});
	}
	const written = markdown.match(ANY_ITEM)?.length ?? 0;
	if (written !== traces.length) {
		throw new Error(`${written - traces.length} trace items do not start their own line`);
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

function satisfies(required, covered) {
	if (required === 'unit') return covered.size > 0;
	return covered.has(required);
}

/**
 * Scores one inventory. `sharedDone(trace)` says whether the trace a `shared` note points to is done in
 * its own component; without it a shared trace stays open.
 */
export function score(traces, tags, sharedDone = () => false) {
	const known = new Set(traces.map((trace) => trace.id));
	const unknown = tags.filter((tag) => !known.has(tag.id));
	if (unknown.length > 0) {
		throw new Error(`Unknown trace ids in tests: ${unknown.map((tag) => `${tag.id} (${tag.file})`).join(', ')}`);
	}
	return traces.map((trace) => {
		const covered = new Set(tags.filter((tag) => tag.id === trace.id).map((tag) => tag.layer));
		if (trace.status === 'shared') {
			return { ...trace, covered: [...covered], result: sharedDone(trace) ? 'done' : 'open' };
		}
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
		throw new Error(`${from} points to ${component}:${id}, which does not exist`);
	}
	const owners = Object.keys(inventories).filter(
		(name) => name !== from.split(':')[0] && inventories[name].traces.some((trace) => trace.id === id),
	);
	if (owners.length === 1) return owners[0];
	if (owners.includes('popover')) return 'popover';
	if (owners.length === 0) throw new Error(`${from} points to ${id}, which no other inventory has`);
	throw new Error(`${from} points to ${id}, which is in ${owners.join(', ')}. Write "shared <component>:${id}".`);
}

/**
 * Scores every inventory together, so a `shared` trace can follow its pointer into another component.
 * `inventories` is `{ name: { traces, tags } }`; the result is `{ name: results }`.
 */
export function scoreAll(inventories) {
	const done = new Map();
	const isDone = (name, id, path) => {
		const key = `${name}:${id}`;
		if (done.has(key)) return done.get(key);
		if (path.includes(key)) return false;
		const { traces, tags } = inventories[name];
		const trace = traces.find((candidate) => candidate.id === id);
		const [result] = score(
			[trace],
			tags.filter((tag) => tag.id === id),
			(shared) => isDone(ownerOf(inventories, key, shared.shared), shared.shared.id, [...path, key]),
		);
		done.set(key, result.result === 'done');
		return done.get(key);
	};
	return Object.fromEntries(
		Object.entries(inventories).map(([name, { traces, tags }]) => [
			name,
			score(traces, tags, (trace) => isDone(name, trace.id, [])),
		]),
	);
}

/** Notes that no longer match the tests: "covered" without a tagged test, "gap" or "missing feature" with one. */
export function drift(results) {
	return results.flatMap((result) => {
		if (result.declared === 'covered' && result.result !== 'done') {
			return [`${result.id} says covered, but its tagged tests leave it ${result.result}`];
		}
		if (result.declared !== undefined && result.declared !== 'covered' && result.result === 'done') {
			const word = result.declared === 'missing' ? 'missing feature' : result.declared;
			return [`${result.id} says ${word}, but a tagged test covers it`];
		}
		return [];
	});
}

export function summarize(results, prefixes = {}) {
	const areas = new Map();
	const libraries = {};
	for (const result of results) {
		if (result.result === 'out') continue;
		const area = areas.get(result.area) ?? { done: 0, partial: 0, open: 0, waits: 0 };
		area[result.result] += 1;
		areas.set(result.area, area);
		const name = libraryOf(result.id, prefixes);
		const library = (libraries[name] ??= { done: 0, total: 0, open: 0, waits: 0 });
		if (result.result === 'waits') {
			library.waits += 1;
			continue;
		}
		library.total += 1;
		library[result.result === 'done' ? 'done' : 'open'] += 1;
	}
	const total = { done: 0, partial: 0, open: 0, waits: 0 };
	for (const area of areas.values()) for (const key of Object.keys(total)) total[key] += area[key];
	return { areas, total, libraries };
}

function percent(done, total) {
	return total === 0 ? 100 : Math.floor((done / total) * 100);
}

function libraryCell(library) {
	if (library === undefined || library.total === 0) return 'none listed';
	return `${library.done}/${library.total} (${percent(library.done, library.total)}%), ${library.open} open`;
}

function libraryColumn(row, summary, name) {
	if ((row.notApplicable ?? []).includes(name)) return 'not applicable';
	return summary === undefined ? 'unknown' : libraryCell(summary.libraries[name]);
}

function table({ areas, total, libraries }) {
	const rows = [...areas].map(
		([area, count]) => `| ${area} | ${count.done} | ${count.partial} | ${count.open} | ${count.waits} |`,
	);
	const inScope = total.done + total.partial + total.open;
	return [
		'| Area | Done | Partial | Open | Waits for another rewrite |',
		'| --- | --- | --- | --- | --- |',
		...rows,
		`| **Total** | **${total.done}** | **${total.partial}** | **${total.open}** | **${total.waits}** |`,
		'',
		`${total.done} of ${inScope} traces done (${Math.round((total.done / inScope) * 100)}%), ${total.partial} partly covered.`,
		...LIBRARIES.filter((name) => libraries[name] !== undefined).map(
			(name) => `${name}: ${libraryCell(libraries[name])}.`,
		),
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
 * `notApplicable` list shows `not applicable`, for a primitive that library does not have.
 */
export function renderMap(roadmap, summaries) {
	const rows = roadmap.map((row) => {
		const summary = row.inventory === undefined ? undefined : summaries[row.inventory];
		const notes = [];
		if (summary !== undefined) {
			const own = summary.libraries.own;
			if (own !== undefined && own.total > 0) notes.push(`own traces: ${libraryCell(own)}`);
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
			row.thirdParty ?? '-',
			notes.join('; ') || '-',
		];
	});
	const header = ['Step', 'Primitive', 'State', 'Base UI', 'ng-primitives', 'shadcn third-party lib', 'Notes'];
	return [
		'# Parity map',
		'',
		`<!-- Generated by \`pnpm parity --map\` (tools/parity/parity.mjs). Do not edit by hand. -->`,
		'',
		'This file is generated: run `pnpm parity --map` to rewrite it, `pnpm parity --map --check` to see if it is stale.',
		`The rows and their order come from \`${ROADMAP_FILE}\`; the numbers come from the inventories in`,
		'`libs/brain/*/parity/*-traces.md` and the tests tagged with their ids (see `tools/parity/README.md`).',
		'',
		'A cell reads done/total (percent), then how many are still open: partly covered, untested, or a feature we',
		'do not have. Tests of React itself and traces that wait for another rewrite are not in the total.',
		'`unknown` means nobody has listed the upstream tests for that primitive yet.',
		'',
		...pad([header, ...rows]),
		'',
	].join('\n');
}

export function load(root = ROOT) {
	const components = discoverComponents(root);
	const inventories = {};
	const prefixes = {};
	for (const [name, component] of Object.entries(components)) {
		const markdown = readFileSync(path.join(root, component.traces), 'utf8');
		prefixes[name] = parseIdSources(markdown);
		const files = component.specs.flatMap((dir) => specFiles(path.join(root, dir)));
		inventories[name] = { traces: parseTraces(markdown), tags: collectTags(files) };
	}
	const results = scoreAll(inventories);
	const summaries = Object.fromEntries(
		Object.keys(components).map((name) => [name, summarize(results[name], prefixes[name])]),
	);
	return { components, results, summaries };
}

function checkBaseline(name, component, done, update) {
	const baselineFile = path.join(ROOT, component.baseline);
	if (update) {
		writeFileSync(baselineFile, `${JSON.stringify({ done }, null, '\t')}\n`);
		return true;
	}
	const baseline = existsSync(baselineFile) ? JSON.parse(readFileSync(baselineFile, 'utf8')) : { done: 0 };
	if (done < baseline.done) {
		console.error(`parity: ${name} went down from ${baseline.done} to ${done} traces done.`);
		return false;
	}
	if (done > baseline.done) {
		console.error(`parity: ${name} went up to ${done}. Run with --update to record it.`);
		return false;
	}
	return true;
}

function main() {
	const args = process.argv.slice(2);
	const { components, results, summaries } = load();
	const check = args.includes('--check');
	const update = args.includes('--update');

	if (args.includes('--map')) {
		const roadmap = JSON.parse(readFileSync(path.join(ROOT, ROADMAP_FILE), 'utf8'));
		const map = renderMap(roadmap, summaries);
		const file = path.join(ROOT, MAP_FILE);
		if (!check) {
			writeFileSync(file, map);
			console.log(`Wrote ${MAP_FILE}.`);
			return;
		}
		if (!existsSync(file) || readFileSync(file, 'utf8') !== map) {
			console.error(`parity: ${MAP_FILE} is stale. Run \`pnpm parity --map\` and commit it.`);
			process.exit(1);
		}
		return;
	}

	const all = args.includes('--all');
	const requested = args.find((arg) => !arg.startsWith('--')) ?? 'popover';
	if (!all && components[requested] === undefined) {
		throw new Error(`Unknown component "${requested}". Known: ${Object.keys(components).join(', ')}`);
	}
	const names = all ? Object.keys(components) : [requested];
	if (args.includes('--json')) {
		const report = (name) => ({
			total: summaries[name].total,
			libraries: summaries[name].libraries,
			drift: drift(results[name]),
			traces: results[name],
		});
		const output = all ? Object.fromEntries(names.map((name) => [name, report(name)])) : report(requested);
		console.log(JSON.stringify(output, null, 2));
	} else {
		for (const name of names) {
			if (all) console.log(`\n## ${name}\n`);
			console.log(table(summaries[name]));
			for (const line of drift(results[name])) console.error(`parity: ${name}: ${line}`);
		}
	}
	if (!check && !update) return;
	const ok = names.map((name) => checkBaseline(name, components[name], summaries[name].total.done, update));
	if (ok.includes(false)) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

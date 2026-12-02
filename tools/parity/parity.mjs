#!/usr/bin/env node
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const COMPONENTS = {
	popover: {
		traces: 'libs/brain/popover-next/parity/popover-traces.md',
		baseline: 'libs/brain/popover-next/parity/baseline.json',
		specs: ['libs/brain/popover-next/src', 'libs/helm/popover-next/src', 'apps/ui-e2e/src/popover-next'],
	},
};

const LAYERS = ['model', 'tree', 'browser', 'unit', 'server'];
const ITEM = /^\d+\. `([a-z-]+-\d+(?:-\d+)?)` \*\*(.+?)\*\*(?: \(([^)]*)\))?/;
const ANY_ITEM = /\d+\. `[a-z-]+-\d+(?:-\d+)?` \*\*/g;
const TAGS = /\[((?:[a-z-]+-\d+(?:-\d+)?)(?:, [a-z-]+-\d+(?:-\d+)?)*)\]/g;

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
		const status = !inScope || note.includes('react-only') ? 'out' : note.includes('waits for') ? 'waits' : 'open';
		traces.push({
			id: match[1],
			title: match[2],
			layers: layers.length > 0 ? layers : [section.includes('(tree)') ? 'tree' : 'model'],
			area: subsection ? `${section} › ${subsection}` : section,
			status,
		});
	}
	const written = markdown.match(ANY_ITEM)?.length ?? 0;
	if (written !== traces.length) {
		throw new Error(`${written - traces.length} trace items do not start their own line`);
	}
	return traces;
}

export function layerOf(file) {
	if (file.endsWith('.server.spec.ts')) return 'server';
	if (file.includes(`${path.sep}model${path.sep}`) || file.includes('/model/')) return 'model';
	if (file.includes('overlay-tree')) return 'tree';
	return 'browser';
}

function specFiles(dir) {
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

export function score(traces, tags) {
	const known = new Set(traces.map((trace) => trace.id));
	const unknown = tags.filter((tag) => !known.has(tag.id));
	if (unknown.length > 0) {
		throw new Error(`Unknown trace ids in tests: ${unknown.map((tag) => `${tag.id} (${tag.file})`).join(', ')}`);
	}
	return traces.map((trace) => {
		const covered = new Set(tags.filter((tag) => tag.id === trace.id).map((tag) => tag.layer));
		if (trace.status !== 'open') return { ...trace, covered: [...covered], result: trace.status };
		const met = trace.layers.filter((layer) => satisfies(layer, covered));
		const result =
			met.length === trace.layers.length ? 'done' : met.length > 0 || covered.size > 0 ? 'partial' : 'open';
		return { ...trace, covered: [...covered], result };
	});
}

export function summarize(results) {
	const areas = new Map();
	for (const result of results) {
		if (result.result === 'out') continue;
		const area = areas.get(result.area) ?? { done: 0, partial: 0, open: 0, waits: 0 };
		area[result.result] += 1;
		areas.set(result.area, area);
	}
	const total = { done: 0, partial: 0, open: 0, waits: 0 };
	for (const area of areas.values()) for (const key of Object.keys(total)) total[key] += area[key];
	return { areas, total };
}

function table({ areas, total }) {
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
	].join('\n');
}

function main() {
	const args = process.argv.slice(2);
	const name = args.find((arg) => !arg.startsWith('--')) ?? 'popover';
	const component = COMPONENTS[name];
	if (component === undefined)
		throw new Error(`Unknown component "${name}". Known: ${Object.keys(COMPONENTS).join(', ')}`);
	const traces = parseTraces(readFileSync(path.join(ROOT, component.traces), 'utf8'));
	const files = component.specs.flatMap((dir) => specFiles(path.join(ROOT, dir)));
	const results = score(traces, collectTags(files));
	const summary = summarize(results);
	if (args.includes('--json')) {
		console.log(JSON.stringify({ total: summary.total, traces: results }, null, 2));
	} else {
		console.log(table(summary));
	}
	const baselineFile = path.join(ROOT, component.baseline);
	if (args.includes('--update')) {
		writeFileSync(baselineFile, `${JSON.stringify({ done: summary.total.done }, null, '\t')}\n`);
		return;
	}
	if (args.includes('--check')) {
		const baseline = JSON.parse(readFileSync(baselineFile, 'utf8'));
		if (summary.total.done < baseline.done) {
			console.error(`parity: ${name} went down from ${baseline.done} to ${summary.total.done} traces done.`);
			process.exit(1);
		}
		if (summary.total.done > baseline.done) {
			console.error(`parity: ${name} went up to ${summary.total.done}. Run with --update to record it.`);
			process.exit(1);
		}
	}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

export const MISSING_MODEL = 'componentsWithoutModel';
export const STATELESS_FILE = 'stateless.json';

export const SHARED_BUCKET = 'core';
export const PURE_BUCKET = 'core-pure';
export const EXPLICIT_STATE_FILES = [
	'libs/brain/*-next/src/**/*.ts',
	'libs/brain/core/src/time/**/*.ts',
	'libs/brain/core/src/helpers/brn-filter-program.ts',
	'libs/brain/core/pure/**/*.ts',
];

const COMPONENT = /^libs\/brain\/([^/]+-next)\/src\//;
const SHARED = /^libs\/brain\/core\/src\/(?:time\/|helpers\/brn-filter-program\.ts$)/;
const PURE = /^libs\/brain\/core\/pure\//;
const MODEL_FILE = /^libs\/brain\/[^/]+-next\/src\/(?:.*\/)?model\/[^/]+\.ts$/;

function posix(relativePath) {
	return relativePath.split('\\').join('/');
}

export function componentOf(relativePath) {
	const file = posix(relativePath);
	if (SHARED.test(file)) return SHARED_BUCKET;
	if (PURE.test(file)) return PURE_BUCKET;
	return COMPONENT.exec(file)?.[1];
}

function missingModel(component, counts, rules, withModel, stateless) {
	const declared = stateless.includes(component);
	if (withModel.has(component)) return declared ? 1 : 0;
	if (!declared) return 1;
	return rules.every((rule) => counts[rule][component] === 0) ? 0 : 1;
}

export function countExplicitState(findings, files, rules, stateless = []) {
	const components = [...new Set(files.map(componentOf).filter((component) => component !== undefined))].sort();
	const counts = {};
	const modelled = components.filter((component) => component !== SHARED_BUCKET && component !== PURE_BUCKET);
	for (const rule of rules) {
		counts[rule] = {};
		for (const component of components) counts[rule][component] = 0;
	}
	counts[MISSING_MODEL] = {};
	for (const { relativePath, ruleId } of findings) {
		const component = componentOf(relativePath);
		if (component === undefined || !rules.includes(ruleId)) continue;
		counts[ruleId][component] += 1;
	}
	const withModel = new Set(files.filter((file) => MODEL_FILE.test(posix(file))).map(componentOf));
	for (const component of modelled) {
		counts[MISSING_MODEL][component] = missingModel(component, counts, rules, withModel, stateless);
	}
	return counts;
}

export function startAtZero(baseline, current, section) {
	const next = structuredClone(baseline);
	const known = next[section];
	if (known === undefined) return next;
	for (const [metric, components] of Object.entries(current[section] ?? {})) {
		if (known[metric] === undefined) continue;
		for (const component of Object.keys(components)) known[metric][component] ??= 0;
	}
	return next;
}

function total(components) {
	return Object.values(components).reduce((sum, count) => sum + count, 0);
}

export function formatExplicitStateReport(counts, findings) {
	const lines = [];
	for (const [metric, components] of Object.entries(counts)) {
		lines.push(`${metric}: ${total(components)}`);
		for (const [component, count] of Object.entries(components)) {
			if (count > 0) lines.push(`  ${component}: ${count}`);
		}
		const byFile = new Map();
		for (const finding of findings) {
			if (finding.ruleId !== metric) continue;
			const places = byFile.get(finding.relativePath) ?? [];
			places.push(finding.line);
			byFile.set(finding.relativePath, places);
		}
		const files = [...byFile].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
		for (const [file, places] of files) lines.push(`    ${places.length}  ${file}:${places.join(',')}`);
	}
	return lines.join('\n');
}

#!/usr/bin/env node

import { ESLint } from 'eslint';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compare, countLint, lower, missing } from './lib/compare.mjs';
import { countDependencies, formatDependencyReport, PUBLISHED } from './lib/dependencies.mjs';
import {
	componentOf,
	countExplicitState,
	EXPLICIT_STATE_FILES,
	formatExplicitStateReport,
	startAtZero,
	STATELESS_FILE,
} from './lib/explicit-state.mjs';
import { describeEntry, MESSAGES } from './lib/messages.mjs';
import { compareParts, extractApply, extractMarkedClasses, formatReport, mergeParts, STYLE } from './lib/parity.mjs';
import { aggregateStructure, countStructure, isLibrarySource } from './lib/structure.mjs';
import { countCompilerErrors, errorLines } from './lib/types.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASELINE = path.join(ROOT, 'tools/ratchet/baseline.json');
const CONFIG = path.join(ROOT, 'tools/ratchet/eslint.ratchet.config.cjs');
const EXPLICIT_STATE_CONFIG = path.join(ROOT, 'tools/ratchet/eslint.explicit-state.config.cjs');
const { EXPLICIT_STATE_RULES } = createRequire(import.meta.url)(EXPLICIT_STATE_CONFIG);
const SHADCN = path.join(ROOT, 'tools/ratchet/shadcn-classes.json');
const ALLOW = path.join(ROOT, 'tools/ratchet/shadcn-allow.json');
const REQUIREMENTS = path.join(ROOT, 'tools/ratchet/published-requirements.json');
const REGISTRY_CSS = path.join(ROOT, `libs/registry/src/styles/style-${STYLE}.css`);
const NGC = path.join(ROOT, 'node_modules/.bin/ngc');
const SELF = fileURLToPath(import.meta.url);
const CHILD_OUTPUT_BYTES = 64 * 1024 * 1024;
const LIBRARIES = ['brain', 'helm'];
const RULES = [
	'@typescript-eslint/no-unsafe-member-access',
	'@typescript-eslint/no-unsafe-argument',
	'@typescript-eslint/no-unsafe-assignment',
	'@typescript-eslint/no-unsafe-call',
	'@typescript-eslint/no-unsafe-return',
	'@typescript-eslint/no-explicit-any',
	'@typescript-eslint/no-unnecessary-condition',
	'@typescript-eslint/restrict-template-expressions',
];

// Failures that stop a section from being counted. Every section still runs, and all of them are
// reported together at the end.
const failures = [];

function libraryOf(filePath) {
	const [libs, library] = path.relative(ROOT, filePath).split(path.sep);
	return libs === 'libs' ? library : undefined;
}

function sourceFiles(library) {
	const directory = path.join(ROOT, 'libs', library);
	return readdirSync(directory, { recursive: true })
		.map((name) => path.join('libs', library, name))
		.filter((relativePath) => isLibrarySource(relativePath))
		.sort()
		.map((relativePath) => ({ relativePath, text: readFileSync(path.join(ROOT, relativePath), 'utf8') }));
}

async function lintCounts() {
	const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: CONFIG });
	const results = await eslint.lintFiles(LIBRARIES.map((library) => `libs/${library}/**/*.ts`));
	const fatal = results.flatMap((result) =>
		result.messages
			.filter((message) => message.fatal)
			.map((message) => `${path.relative(ROOT, result.filePath)}:${message.line}: ${message.message}`),
	);
	if (fatal.length > 0) {
		failures.push(MESSAGES.unparsed('parse', fatal));
		return null;
	}
	return countLint(results, RULES, LIBRARIES, libraryOf);
}

// On macOS the explicitState count was about 80 times slower after the lint count in one process
// (5.7s alone, 450s after it). The cause is not proven. In its own process the lint count leaves
// nothing behind.
function countInOwnProcess(name) {
	const result = spawnSync(process.execPath, [SELF, '--json', '--only', name], {
		cwd: ROOT,
		encoding: 'utf8',
		maxBuffer: CHILD_OUTPUT_BYTES,
	});
	if (result.error || result.status !== 0) {
		const reason = result.error?.message ?? `exit ${result.status ?? result.signal}`;
		failures.push(MESSAGES.ownProcess(name, reason, (result.stderr ?? '').trim().split('\n')));
		return null;
	}
	return JSON.parse(result.stdout)[name];
}

let explicitStateResult;

async function explicitStateCounts() {
	const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: EXPLICIT_STATE_CONFIG });
	const results = await eslint.lintFiles(EXPLICIT_STATE_FILES);
	const findings = results.flatMap((result) =>
		result.messages.map((message) => ({
			relativePath: path.relative(ROOT, result.filePath),
			ruleId: message.ruleId,
			line: message.line,
			fatal: message.fatal === true,
			message: message.message,
		})),
	);
	const fatal = findings.filter((finding) => finding.fatal);
	if (fatal.length > 0) {
		const lines = fatal.map((finding) => `${finding.relativePath}:${finding.line}: ${finding.message}`);
		failures.push(MESSAGES.unparsed('check', lines));
		return null;
	}
	const files = results.map((result) => path.relative(ROOT, result.filePath));
	const components = [...new Set(files.map(componentOf).filter((component) => component !== undefined))];
	const stateless = components.filter((component) =>
		existsSync(path.join(ROOT, 'libs/brain', component, STATELESS_FILE)),
	);
	const counts = countExplicitState(findings, files, EXPLICIT_STATE_RULES, stateless);
	explicitStateResult = { counts, findings };
	return counts;
}

function structureCounts() {
	const files = LIBRARIES.flatMap((library) =>
		sourceFiles(library).map(({ relativePath, text }) => ({ library, counts: countStructure(relativePath, text) })),
	);
	return aggregateStructure(files, LIBRARIES);
}

function typeCounts() {
	const counts = { exactOptionalPropertyTypes: {} };
	for (const library of LIBRARIES) {
		const result = spawnSync(
			NGC,
			['-p', `libs/${library}/tsconfig.lib.json`, '--noEmit', '--pretty', 'false', '--exactOptionalPropertyTypes'],
			{
				cwd: ROOT,
				encoding: 'utf8',
				maxBuffer: CHILD_OUTPUT_BYTES,
				env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=4096' },
			},
		);
		const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
		if (result.error || (result.status !== 0 && errorLines(output).length === 0)) {
			const reason = result.error?.message ?? `exit ${result.status ?? result.signal}`;
			failures.push(MESSAGES.ngc(library, reason, output.trim().split('\n').slice(-20)));
			continue;
		}
		counts.exactOptionalPropertyTypes[library] = countCompilerErrors(output, library);
	}
	return Object.keys(counts.exactOptionalPropertyTypes).length === LIBRARIES.length ? counts : null;
}

let parityResult;

function parityCounts() {
	const snapshot = JSON.parse(readFileSync(SHADCN, 'utf8'));
	const allow = existsSync(ALLOW) ? JSON.parse(readFileSync(ALLOW, 'utf8')) : {};
	if (snapshot.style !== STYLE) {
		failures.push(MESSAGES.style(snapshot.style, STYLE));
		return null;
	}
	const helm = mergeParts(
		extractApply(readFileSync(REGISTRY_CSS, 'utf8'), 'spartan-').parts,
		...sourceFiles('helm').map(({ relativePath, text }) => extractMarkedClasses(relativePath, text, 'spartan-')),
	);
	parityResult = compareParts(snapshot.parts, helm, allow);
	return parityResult.counts;
}

let dependencyResult;

function dependencyCounts() {
	const manifests = Object.fromEntries(
		PUBLISHED.map((library) => [
			library,
			JSON.parse(readFileSync(path.join(ROOT, 'libs', library, 'package.json'), 'utf8')),
		]),
	);
	dependencyResult = countDependencies(manifests, JSON.parse(readFileSync(REQUIREMENTS, 'utf8')));
	return dependencyResult.counts;
}

const SECTIONS = [
	{ name: 'lint', count: lintCounts, ownProcess: true },
	{
		name: 'explicitState',
		count: explicitStateCounts,
		report: () => formatExplicitStateReport(explicitStateResult.counts, explicitStateResult.findings),
	},
	{ name: 'structure', count: structureCounts },
	{ name: 'types', count: typeCounts },
	{ name: 'shadcnParity', count: parityCounts, report: () => formatReport(parityResult) },
	{ name: 'dependencies', count: dependencyCounts, report: () => formatDependencyReport(dependencyResult) },
];

function readBaseline() {
	return existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
}

function writeBaseline(baseline) {
	writeFileSync(BASELINE, `${JSON.stringify(baseline, null, '\t')}\n`);
}

function selectSections(argv) {
	const index = argv.indexOf('--only');
	if (index === -1) return SECTIONS;
	const name = argv[index + 1];
	const section = SECTIONS.find((candidate) => candidate.name === name);
	if (!section) {
		console.error(
			MESSAGES.unknownSection(
				name,
				SECTIONS.map((s) => s.name),
			),
		);
		process.exit(2);
	}
	return [section];
}

async function main() {
	const argv = process.argv.slice(2);
	const args = new Set(argv);
	const quiet = args.has('--json');
	const sections = selectSections(argv);
	const started = performance.now();
	const current = {};
	for (const section of sections) {
		const sectionStarted = performance.now();
		const counts =
			section.ownProcess === true && sections.length > 1 ? countInOwnProcess(section.name) : await section.count();
		if (counts !== null) current[section.name] = counts;
		const sectionSeconds = ((performance.now() - sectionStarted) / 1000).toFixed(1);
		if (!quiet) console.log(`ratchet: counted ${section.name} in ${sectionSeconds}s`);
	}
	const seconds = ((performance.now() - started) / 1000).toFixed(1);

	if (quiet) {
		console.log(JSON.stringify(current, null, '\t'));
		if (failures.length > 0) {
			for (const failure of failures) console.error(failure);
			process.exit(2);
		}
		return;
	}

	if (args.has('--report')) {
		for (const section of sections) {
			if (section.report && current[section.name] !== undefined) console.log(section.report());
		}
	}

	if (failures.length > 0 && args.has('--update')) {
		for (const failure of failures) console.error(failure);
		process.exit(2);
	}

	const baseline = startAtZero(readBaseline(), current, 'explicitState');

	if (args.has('--update')) {
		const next = lower(baseline, current);
		writeBaseline(next);
		const { lowered } = compare(baseline, next);
		for (const entry of lowered) console.log(`lowered ${describeEntry(entry)}`);
		for (const entry of missing(baseline, current)) {
			console.log(`added ${entry.section} ${entry.metric} [${entry.library}]: ${entry.current}`);
		}
		const { raised } = compare(next, current);
		for (const entry of raised) console.log(`kept (count is above baseline) ${describeEntry(entry)}`);
		console.log(`ratchet: baseline written to ${path.relative(ROOT, BASELINE)} (${seconds}s)`);
		return;
	}

	const { raised, lowered } = compare(baseline, current);
	const absent = missing(baseline, current);

	for (const entry of lowered) {
		console.log(`ratchet: ${describeEntry(entry)} - the baseline can be lowered (pnpm ratchet --update)`);
	}

	if (raised.length > 0) console.error(MESSAGES.raised(raised));
	if (absent.length > 0) console.error(MESSAGES.absent(absent));
	for (const failure of failures) console.error(failure);
	if (failures.length > 0) process.exit(2);
	if (raised.length > 0 || absent.length > 0) process.exit(1);

	console.log(`ratchet: ok, no count is above its baseline (${seconds}s)`);
}

await main();

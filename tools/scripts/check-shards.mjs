#!/usr/bin/env node
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SUITE = /<testsuite name="([^"]+)"/g;
const REPORT = /^junit-\d+\.xml$/;
const SPEC = /\.spec\.ts$/;
const SKIPPED_DIRS = new Set(['node_modules', 'test-results']);

/** The spec files below `dir`, as paths relative to `root`. */
export function specFiles(dir, root = dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const file = path.join(dir, entry.name);
		if (entry.isDirectory()) return SKIPPED_DIRS.has(entry.name) ? [] : specFiles(file, root);
		return SPEC.test(entry.name) ? [path.relative(root, file).split(path.sep).join('/')] : [];
	});
}

/** The test files that one JUnit report of vitest names. */
export function reportedFiles(xml) {
	return [...xml.matchAll(SUITE)].map((match) => match[1]);
}

/**
 * Compares the files that the shard reports name with the spec files on disk.
 * Returns one message per problem; an empty list means each spec file ran one time.
 */
export function compareShards(reported, expected) {
	const runs = new Map();
	for (const file of reported) runs.set(file, (runs.get(file) ?? 0) + 1);
	const known = new Set(expected);
	const problems = [];
	for (const file of expected) {
		if (!runs.has(file)) {
			problems.push(
				`${file} ran in no shard. The shards must cover every spec file. Fix: check that each shard runner uploaded its report.`,
			);
		}
	}
	for (const [file, count] of runs) {
		if (count > 1) {
			problems.push(
				`${file} ran in ${count} shards. A file must run one time. Fix: give each runner a different --shard index.`,
			);
		}
		if (!known.has(file)) {
			problems.push(
				`${file} is in a report but not on disk. The reports must come from this commit. Fix: run the shards again.`,
			);
		}
	}
	return problems;
}

function main([reportsDir, projectDir]) {
	if (!reportsDir || !projectDir) {
		console.error('Usage: node tools/scripts/check-shards.mjs <reports dir> <project dir>');
		return 2;
	}
	const reports = readdirSync(reportsDir).filter((name) => REPORT.test(name));
	const reported = reports.flatMap((name) => reportedFiles(readFileSync(path.join(reportsDir, name), 'utf8')));
	const expected = specFiles(projectDir);
	const problems = compareShards(reported, expected);
	if (problems.length > 0) {
		for (const problem of problems) console.error(problem);
		return 1;
	}
	console.log(`${expected.length} spec files ran one time each in ${reports.length} shard reports.`);
	return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	process.exitCode = main(process.argv.slice(2));
}

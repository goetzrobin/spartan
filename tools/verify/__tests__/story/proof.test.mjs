import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { readRun } from '../../proof.mjs';

function report(...projects) {
	const tests = projects.map((projectName) => ({ projectName, status: 'expected', results: [{ duration: 1 }] }));
	return { suites: [{ title: 'card.spec.ts', file: 'card/card.spec.ts', specs: [{ title: 'opens', tests }] }] };
}

describe('readRun', () => {
	it('keeps the zone and zoneless runs of a test apart', () => {
		const file = path.join(mkdtempSync(path.join(tmpdir(), 'proof-run-')), 'results.json');
		writeFileSync(file, JSON.stringify(report('chromium', 'zoneless')));
		const tests = readRun(file).tests.map(({ key, mode }) => ({ key, mode }));
		assert.deepEqual(tests, [
			{ key: 'card/card.spec.ts › opens', mode: 'zone' },
			{ key: 'card/card.spec.ts › opens [zoneless]', mode: 'zoneless' },
		]);
	});
});

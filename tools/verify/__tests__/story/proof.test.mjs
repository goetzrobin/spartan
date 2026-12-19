import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { buildHtml, readRun } from '../../proof.mjs';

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

describe('buildHtml', () => {
	it('shows the component stories before the page-level tests', () => {
		const test = (component) => ({
			key: component,
			component,
			file: `${component}/a.spec.ts`,
			path: [],
			title: 'works',
			status: 'passed',
			duration: 1,
			error: null,
			a11y: [],
		});
		const html = buildHtml({ tests: [test('_pages'), test('menu'), test('accordion')] }, null);
		const order = [...html.matchAll(/<h2>([^<]+)<\/h2>/g)].map((match) => match[1]);
		assert.deepEqual(order, ['accordion', 'menu', '_pages']);
	});
});

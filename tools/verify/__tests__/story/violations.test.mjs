import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { buildComment, writePages } from '../../decision.mjs';
import { violationsText } from '../../lib/violations.mjs';
import { buildMarkdown } from '../../proof.mjs';

function page(title, mode, ids, component = '_pages') {
	return {
		key: `${title}${mode === 'zoneless' ? ' [zoneless]' : ''}`,
		component,
		path: ['test pages render without errors'],
		title,
		status: 'passed',
		mode,
		screenshot: null,
		a11y: [
			{ context: 'root', violations: ids.map((id) => ({ id, impact: 'serious', help: id, nodes: [] })), passes: 1 },
		],
	};
}

const both = (title, ...ids) => [page(title, 'zone', ids), page(title, 'zoneless', ids)];
const twoPages = [
	...both('kbd--default', 'color-contrast'),
	...both('sidebar--default', 'list', 'region'),
	...both('a'),
];

describe('the violations of a run', () => {
	it('counts a violation once when both change detection modes find it', () => {
		assert.equal(violationsText(twoPages), '3 in each mode, on 2 pages');
	});

	it('gives the count of each mode when they differ', () => {
		const tests = [...both('kbd--default', 'color-contrast'), page('menu--default', 'zoneless', ['region'])];
		assert.equal(violationsText(tests), '1 with zone.js, 2 zoneless, on 2 pages');
	});

	it('names the mode when the run had only one', () => {
		assert.equal(violationsText([page('kbd--default', 'zone', ['color-contrast'])]), '1 with zone.js, on 1 page');
		assert.equal(violationsText([page('kbd--default', 'zoneless', ['a', 'b'])]), '2 zoneless, on 1 page');
	});

	it('does not say that both modes agree when they found something else', () => {
		const otherPage = [
			page('a', 'zone', ['region']),
			page('a', 'zoneless', []),
			page('b', 'zone', []),
			page('b', 'zoneless', ['region']),
		];
		assert.equal(violationsText(otherPage), '1 with zone.js, 1 zoneless, on 2 pages');
		const otherRule = [page('a', 'zone', ['region']), page('a', 'zoneless', ['list'])];
		assert.equal(violationsText(otherRule), '1 with zone.js, 1 zoneless, on 1 page');
	});

	it('gives no count for a mode whose tests made no check', () => {
		const skipped = { ...page('a', 'zoneless', []), status: 'skipped', a11y: [] };
		assert.equal(violationsText([page('a', 'zone', ['region']), skipped]), '1 with zone.js, on 1 page');
	});

	it('adds every check of a test, and takes a test without a mode for zone.js', () => {
		const test = page('a', undefined, ['region']);
		assert.equal(violationsText([{ ...test, a11y: [...test.a11y, ...test.a11y] }]), '2 with zone.js, on 1 page');
	});

	it('tells tests with the same title apart by file, component and path', () => {
		const test = { ...page('opens', 'zone', ['region'], 'menu'), file: 'menu/a.spec.ts' };
		const others = [{ file: 'menu/b.spec.ts' }, { component: 'select' }, { path: ['a group'] }];
		const tests = [test, ...others.map((other) => ({ ...test, ...other }))];
		assert.equal(violationsText(tests), '4 with zone.js, on 4 tests');
	});

	it('says tests when only some of them are page checks', () => {
		const tests = [page('a', 'zone', ['region']), page('opens', 'zone', ['region'], 'menu')];
		assert.equal(violationsText(tests), '2 with zone.js, on 2 tests');
	});

	it('counts tests where they are not page checks', () => {
		assert.equal(violationsText([page('opens', 'zone', ['region'], 'menu')]), '1 with zone.js, on 1 test');
	});

	it('gives 0 without a violation or without a test', () => {
		assert.equal(violationsText(both('a')), '0');
		assert.equal(violationsText([]), '0');
	});

	it('is what every table of the report shows', () => {
		const compared = twoPages.map((test) => ({ test, state: 'none', recording: false, sheets: 0 }));
		const comment = buildComment({ tests: twoPages, compared, baseName: 'main', imageBase: '.', unselected: 0 });
		assert.match(comment, /\| Every page loads \| 6 \| 0 \| 6 \| 3 in each mode, on 2 pages \| 0 \|/);
		assert.match(buildMarkdown({ tests: twoPages }), /\| _pages \| 6 \| 0 \| 0 \| 6 \| 3 in each mode, on 2 pages \|/);
		const directory = mkdtempSync(path.join(tmpdir(), 'violations-'));
		writePages(directory, compared);
		const index = readFileSync(path.join(directory, 'README.md'), 'utf8');
		assert.match(index, /\| 6 \| 0 \| 3 in each mode, on 2 pages \| 0 \|/);
	});
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { testConfigFindings, testFindings, testsOf } from '../lib/tests.mjs';
import { fixture } from './helpers.mjs';

const SPEC = 'libs/brain/x/src/x.spec.ts';
const spec = (...tests) => [`describe('x', () => {`, ...tests, '});'].join('\n');
const run = (before, after) => {
	const { changes, before: read, after: next } = fixture(before, after);
	return testFindings(changes, read, next);
};

describe('testsOf', () => {
	it('names tests by their suites and counts assertions, also through local and imported helpers', () => {
		const text = [
			"import { verifyOpen } from './support';",
			"describe('menu', () => {",
			'  const opens = async () => { expect(1 + 1).toBe(2); };',
			"  it('a', () => opens());",
			"  it('b', async () => { await verifyOpen(); });",
			"  it('c', () => { expect(true).toBe(true); });",
			"  test.describe.serial('nested', () => { it('d', () => { assert.equal(x, 1); }); });",
			"  it.skip('e', () => { expect(x).toBe(1); });",
			"  it.each([1, 2])('f %s', (n) => { expect(n).toBeTruthy(); });",
			'});',
		].join('\n');
		const tests = testsOf('a.spec.ts', text).map(({ title, assertions }) => `${title}=${assertions}`);
		assert.deepEqual(tests, ['menu > a=1', 'menu > b=1', 'menu > c=0', 'menu > nested > d=1', 'menu > f %s=2']);
	});
});

describe('testFindings', () => {
	it('reports a removed test and a test whose assertions went down', () => {
		const before = spec(
			"it('a', () => { expect(x).toBe(1); expect(y).toBe(2); });",
			"it('b', () => { expect(z).toBe(3); });",
		);
		const after = spec("it('a', () => { expect(x).toBe(1); });");
		const findings = run({ [SPEC]: before }, { [SPEC]: after });
		assert.deepEqual(
			findings.map((item) => `${item.kind}:${item.fingerprint}`),
			['assertions-removed:x > a', 'test-removed:x > b'],
		);
	});

	it('reports the tests of a deleted spec file', () => {
		const findings = run({ [SPEC]: spec("it('a', () => { expect(x).toBe(1); });") }, {});
		assert.deepEqual(
			findings.map((item) => item.kind),
			['test-removed'],
		);
	});

	it('does not report a test moved to another spec file', () => {
		const test = "it('a', () => { expect(x).toBe(1); });";
		const findings = run(
			{ [SPEC]: spec(test, "it('b', () => {});") },
			{ [SPEC]: spec("it('b', () => {});"), 'libs/brain/x/src/y.spec.ts': spec(test) },
		);
		assert.deepEqual(findings, []);
	});

	it('does not report a test whose title only gained or changed parity tags', () => {
		const before = spec("it('changes page with the keyboard', () => { expect(x).toBe(1); });");
		const after = spec(
			"it('changes page with the keyboard [ngpag-3, ngpag-18] [old-pag-2]', () => { expect(x).toBe(1); });",
		);
		assert.deepEqual(run({ [SPEC]: before }, { [SPEC]: after }), []);
	});

	it('treats a test with a new title and the same body in the same file as renamed', () => {
		const before = spec("it('old title', () => {\n  expect(x).toBe(1);\n});");
		const renamed = spec("it('new title', () => { expect(x).toBe(1); });");
		assert.deepEqual(run({ [SPEC]: before }, { [SPEC]: renamed }), []);
		const changed = spec("it('new title', () => { expect(x).toBe(2); });");
		assert.deepEqual(
			run({ [SPEC]: before }, { [SPEC]: changed }).map((item) => `${item.kind}:${item.fingerprint}`),
			['test-removed:x > old title'],
		);
		const regrouped = [
			`describe.each(['a'])('x (%s)', () => {`,
			"it('old title', () => { expect(y).toBe(2); });",
			'});',
		].join('\n');
		assert.deepEqual(run({ [SPEC]: before }, { [SPEC]: regrouped }), []);
		const elsewhere = { [SPEC]: spec(), 'libs/brain/x/src/y.spec.ts': renamed };
		assert.deepEqual(
			run({ [SPEC]: before, 'libs/brain/x/src/y.spec.ts': spec() }, elsewhere).map((item) => item.kind),
			['test-removed'],
		);
	});

	it('reports a tag added to a test that asserts nothing', () => {
		const findings = run(
			{ [SPEC]: spec("it('opens', () => { render(); });") },
			{ [SPEC]: spec("it('opens [root-1]', () => { render(); });") },
		);
		assert.deepEqual(
			findings.map((item) => item.kind),
			['parity-test-no-assert'],
		);
	});

	it('reports a test that claims a parity trace and cannot fail', () => {
		const after = spec(
			"it('opens [root-1]', () => { render(); });",
			"it('closes [root-2, ngp-3]', () => { expect(true).toBe(true); });",
			"it('focuses [root-4]', () => { expect(el).toHaveFocus(); });",
		);
		const findings = run({ [SPEC]: spec() }, { [SPEC]: after });
		assert.deepEqual(
			findings.map((item) => `${item.kind}:${item.fingerprint}`),
			['parity-test-no-assert:x > opens [root-1]', 'parity-test-no-assert:x > closes [root-2, ngp-3]'],
		);
	});

	it('leaves a tagged test without assertions alone when the base had it the same way', () => {
		const text = spec("it('opens [root-1]', () => { render(); });");
		assert.deepEqual(run({ [SPEC]: text }, { [SPEC]: `${text}\n` }), []);
	});
});

describe('testConfigFindings', () => {
	const config = (body) => `export default defineConfig({\n${body}\n});`;
	const run = (file, before, after) => {
		const { changes, before: read, after: next } = fixture({ [file]: config(before) }, { [file]: config(after) });
		return testConfigFindings(changes, read, next).map((item) => item.fingerprint);
	};

	it('reports raised retries and timeouts, and a new timeout', () => {
		const found = run(
			'apps/ui-e2e/playwright.config.ts',
			'retries: process.env.CI ? 1 : 0,\ntimeout: 30_000,',
			'retries: process.env.CI ? 3 : 0,\ntimeout: 2 * 60 * 1000,\nexpect: { timeout: 10000 },',
		);
		assert.deepEqual(found, ['retries 1 -> 3', 'timeout 30000 -> 120000']);
	});

	it('reports lower numbers as fine', () => {
		assert.deepEqual(run('libs/x/vitest.config.mts', 'testTimeout: 20000,', 'testTimeout: 5000,'), []);
	});

	it('reports new exclude and testIgnore entries and lenient flags', () => {
		const found = run(
			'libs/brain/vite.config.mts',
			"test: { exclude: ['**/node_modules/**'] },",
			"test: { exclude: ['**/node_modules/**', '**/popover/**'], passWithNoTests: true },\ntestIgnore: ['flaky/**'],",
		);
		assert.deepEqual(found, ['exclude **/popover/**', 'testIgnore flaky/**', 'passWithNoTests: true']);
	});
});

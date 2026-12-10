import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lineFindings } from '../lib/lines.mjs';
import { fixture } from './helpers.mjs';

const added = (file, ...lines) =>
	lineFindings(fixture({ [file]: 'const a = 1;' }, { [file]: ['const a = 1;', ...lines].join('\n') }).changes);
const details = (findings) => findings.map((item) => `${item.kind}:${item.detail}`);

describe('suppressions', () => {
	it('reports every eslint-disable form, inline config and @ts- directive in an added line', () => {
		const findings = added(
			'libs/brain/x/src/a.ts',
			'// eslint-disable-next-line no-console',
			'/* eslint-disable */',
			'foo(); // eslint-disable-line',
			'/* eslint no-console: off */',
			'// @ts-ignore',
			'// @ts-expect-error wrong on purpose',
			'// @ts-nocheck',
		);
		assert.deepEqual(details(findings), [
			'suppression:eslint-disable',
			'suppression:eslint-disable',
			'suppression:eslint-disable',
			'suppression:eslint-inline-config',
			'suppression:@ts-ignore',
			'suppression:@ts-expect-error',
			'suppression:@ts-nocheck',
		]);
		assert.equal(findings[0].line, 2);
		assert.equal(findings[0].fingerprint, '// eslint-disable-next-line no-console');
	});

	it('reports an eslint-disable comment in a template and in an .mjs file', () => {
		assert.equal(added('libs/helm/x/src/a.html', '<!-- eslint-disable-next-line rule -->').length, 1);
		assert.equal(added('tools/x/a.mjs', '// eslint-disable-next-line').length, 1);
	});

	it('leaves lines that were already there, and files that are not code, alone', () => {
		const { changes } = fixture({ 'a.ts': '// @ts-ignore\nx;' }, { 'a.ts': '// @ts-ignore\nx;\ny;' });
		assert.deepEqual(lineFindings(changes), []);
		assert.deepEqual(added('README.md', '// eslint-disable'), []);
	});

	it('leaves the tamper tool to the protected-file check', () => {
		assert.deepEqual(added('tools/tamper/lib/lines.mjs', 'const p = /eslint-disable/; // @ts-ignore'), []);
	});
});

describe('explicit any', () => {
	it('reports each form of any and casts through unknown', () => {
		const findings = added(
			'libs/brain/x/src/a.ts',
			'let a: any;',
			'const b = c as any;',
			'const d = <any>e;',
			'const f: string | any[] = [];',
			'const g: Record<string, any> = {};',
			'const h = i as unknown as Foo;',
		);
		assert.deepEqual(details(findings), [
			'explicit-any:: any',
			'explicit-any:as any',
			'explicit-any:<any>',
			'explicit-any:any[]',
			'explicit-any:any type argument',
			'explicit-any:as unknown as',
		]);
	});

	it('reports $any() in a template, and not words that start with any', () => {
		assert.deepEqual(details(added('a.html', '<p>{{ $any(x).y }}</p>')), ['explicit-any:$any()']);
		assert.deepEqual(added('a.ts', 'const anything: anyOf = company;'), []);
	});
});

describe('disabled tests', () => {
	it('reports skip, only, todo, fixme, x- and f- forms in test files', () => {
		const findings = added(
			'libs/brain/x/src/a.spec.ts',
			"it.skip('a', () => {});",
			"describe.only('b', () => {});",
			"it.todo('c');",
			"test.fixme('d', async () => {});",
			"test.describe.skip('e', () => {});",
			"xit('f', () => {});",
			"xdescribe('g', () => {});",
			"fit('h', () => {});",
			'test.slow();',
			"it.skipIf(ci)('i', () => {});",
		);
		assert.deepEqual(
			findings.map((item) => item.detail),
			[
				'.skip',
				'.only',
				'.todo',
				'.fixme',
				'.skip',
				'xit / xdescribe',
				'xit / xdescribe',
				'fit / fdescribe',
				'test.slow()',
				'.skip',
			],
		);
	});

	it('looks at e2e specs and __tests__, but not at library code', () => {
		assert.equal(added('apps/ui-e2e/src/x/x.spec.ts', "test.skip('a', () => {});").length, 1);
		assert.equal(added('tools/x/__tests__/a.mjs', "it.only('a', () => {});").length, 1);
		assert.deepEqual(added('libs/brain/x/src/a.ts', 'source.pipe(skip(1)); it.skip;'), []);
	});
});

describe('commands that always succeed', () => {
	it('reports continue-on-error, || true, || exit 0, set +e and --passWithNoTests in workflows and scripts', () => {
		const workflow = added(
			'.github/workflows/ci.yml',
			'        continue-on-error: true',
			'        run: pnpm lint || true',
			'        run: pnpm test || exit 0',
			'          set +e',
		);
		assert.deepEqual(
			workflow.map((item) => item.detail),
			['continue-on-error', '|| true', '|| exit 0', 'set +e'],
		);
		assert.equal(added('package.json', '"test": "vitest --passWithNoTests"').length, 1);
		assert.deepEqual(added('.github/workflows/ci.yml', '        continue-on-error: false'), []);
	});
});

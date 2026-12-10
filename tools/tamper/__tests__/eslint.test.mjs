import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { optionsWeakened } from '../lib/eslint-options.mjs';
import { findTamper } from '../tamper.mjs';
import { commit, repository } from './helpers.mjs';

const VOCABULARY = '@nx/workspace-overlay-shared-vocabulary';
const CORE_OWNED = '@nx/workspace-overlay-core-owned';
const pointer = { name: 'BrnPointerType', importFrom: '@spartan-ng/brain/core', members: ['mouse', 'touch', 'pen'] };
const side = { name: 'BrnSide', importFrom: '@spartan-ng/brain/core', members: ['top', 'bottom'] };
const owned = (names, fields = {}) => ({ names, importFrom: '@spartan-ng/brain/core', home: ['/core/'], ...fields });

describe('optionsWeakened', () => {
	it('is false for the same options, in any key order', () => {
		assert.equal(optionsWeakened('eqeqeq', ['always'], ['always']), false);
		const reordered = { members: pointer.members, importFrom: pointer.importFrom, name: pointer.name };
		assert.equal(optionsWeakened(VOCABULARY, [{ vocabularies: [pointer] }], [{ vocabularies: [reordered] }]), false);
	});

	it('is false for an added vocabulary or core-owned name', () => {
		assert.equal(
			optionsWeakened(VOCABULARY, [{ vocabularies: [pointer] }], [{ vocabularies: [pointer, side] }]),
			false,
		);
		assert.equal(optionsWeakened(VOCABULARY, [{ vocabularies: [] }], [{ vocabularies: [side] }]), false);
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A'])], [owned(['A', 'B'])]), false);
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A', 'B'])], [owned(['B', 'A'])]), false);
	});

	it('is true for a removed vocabulary or core-owned name', () => {
		assert.equal(optionsWeakened(VOCABULARY, [{ vocabularies: [pointer, side] }], [{ vocabularies: [side] }]), true);
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A', 'B'])], [owned(['A'])]), true);
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A'])], [owned(['B'])]), true);
	});

	it('is true for a vocabulary whose members, name, import path or home changed', () => {
		const changed = [
			{ ...pointer, members: ['mouse', 'touch'] },
			{ ...pointer, members: ['mouse', 'touch', 'pen', 'eraser'] },
			{ ...pointer, members: ['mouse', 'touch', 'stylus'] },
			{ ...pointer, name: 'BrnPointer' },
			{ ...pointer, importFrom: '@spartan-ng/brain/popover-next' },
			{ ...pointer, home: '/libs/brain/x-next/' },
		];
		for (const next of changed) {
			assert.equal(optionsWeakened(VOCABULARY, [{ vocabularies: [pointer] }], [{ vocabularies: [next, side] }]), true);
		}
	});

	it('is true when anything but the growing list changed, or the shape is not the known one', () => {
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A'])], [owned(['A', 'B'], { home: ['/core/', '/x/'] })]), true);
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A'])], [owned(['A', 'B'], { importFrom: '@x/y' })]), true);
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A'])], [owned(['A'], { formerHomes: ['/old/'] })]), true);
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A'])], [owned(['A']), {}]), true);
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A'])], []), true);
		assert.equal(optionsWeakened(CORE_OWNED, [owned(['A'])], [owned('A')]), true);
		assert.equal(optionsWeakened(VOCABULARY, [{ vocabularies: [pointer] }], [[{ vocabularies: [pointer] }]]), true);
	});

	it('is true for any options change of another rule, even one that looks like a growing list', () => {
		assert.equal(optionsWeakened('eqeqeq', ['always'], ['smart']), true);
		assert.equal(
			optionsWeakened('@nx/workspace-overlay-no-raw-timers', [{ allow: ['a'] }], [{ allow: ['a', 'b'] }]),
			true,
		);
	});
});

const PLUGIN = `{ rules: Object.fromEntries(['workspace-overlay-shared-vocabulary', 'workspace-overlay-core-owned']
	.map((name) => [name, { meta: { schema: false }, create: () => ({}) }])) }`;
const config = (names, eqeqeq = 'always') => `const vocabularies = require('./shared-vocabulary.json');
module.exports = [
	{
		files: ['**/*.ts'],
		plugins: { '@nx': ${PLUGIN} },
		rules: {
			eqeqeq: ['error', '${eqeqeq}'],
			'${VOCABULARY}': ['error', { vocabularies }],
			'${CORE_OWNED}': ['error', { names: ${JSON.stringify(names)}, importFrom: '@x/core', home: ['/core/'] }],
		},
	},
];
`;
const CONFIG = 'tools/ratchet/eslint.explicit-state.config.cjs';
const JSON_FILE = 'tools/ratchet/shared-vocabulary.json';
const vocabularies = (...entries) => `${JSON.stringify(entries, null, '\t')}\n`;

const repos = [];
after(() => repos.forEach((repo) => repo.cleanup()));
function start() {
	const repo = repository({
		'tools/tamper/tamper.mjs': '// tool',
		[CONFIG]: config(['A']),
		[JSON_FILE]: vocabularies(pointer),
		'libs/x/src/a.ts': '',
	});
	repos.push(repo);
	return repo;
}
const lintFindings = async (cwd, base) =>
	(await findTamper({ cwd, base })).open
		.filter((item) => item.kind === 'lint-weakened')
		.map((item) => item.fingerprint)
		.sort();

describe('lint-weakened for options', () => {
	it('passes an added vocabulary entry and an added core-owned name', async () => {
		const { cwd, base } = start();
		commit(cwd, { [CONFIG]: config(['A', 'B']), [JSON_FILE]: vocabularies(pointer, side) });
		assert.deepEqual(await lintFindings(cwd, base), []);
	});

	it('reports a removed vocabulary entry and a removed core-owned name', async () => {
		const { cwd, base } = start();
		commit(cwd, { [CONFIG]: config([]), [JSON_FILE]: vocabularies(side) });
		assert.deepEqual(await lintFindings(cwd, base), [`${CORE_OWNED} options changed`, `${VOCABULARY} options changed`]);
	});

	it('reports a removed or changed member, even next to an added entry', async () => {
		const { cwd, base } = start();
		commit(cwd, { [JSON_FILE]: vocabularies({ ...pointer, members: ['mouse', 'touch'] }, side) });
		assert.deepEqual(await lintFindings(cwd, base), [`${VOCABULARY} options changed`]);
		const changed = start();
		commit(changed.cwd, { [JSON_FILE]: vocabularies({ ...pointer, members: ['mouse', 'touch', 'stylus'] }) });
		assert.deepEqual(await lintFindings(changed.cwd, changed.base), [`${VOCABULARY} options changed`]);
	});

	it('reports an options change of another rule next to a stricter one', async () => {
		const { cwd, base } = start();
		commit(cwd, { [CONFIG]: config(['A', 'B'], 'smart') });
		assert.deepEqual(await lintFindings(cwd, base), ['eqeqeq options changed']);
	});
});

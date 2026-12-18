import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fenceProblems } from '../../fence/fence-message.mjs';
import {
	BY,
	DATA_FILE,
	EXAMPLES_DIR,
	EXAMPLES_OUT,
	generate,
	HEALTHCHECKS_DIR,
	labelOf,
	MigrationMapError,
	MIGRATIONS_DIR,
	orderRows,
	readHealthChecks,
	readPrimitives,
	render,
	run,
	staleMessage,
	toPrimitive,
} from '../migration-docs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const SCRIPT = path.join(ROOT, 'tools/migration/migration-docs.mjs');

const row = (id, kind, by, extra = {}) => ({
	id,
	kind,
	lib: 'both',
	from: `old ${id}`,
	to: `new ${id}`,
	by,
	note: 'n',
	...extra,
});
const map = (rows, component = 'popover') => ({
	component,
	from: { version: '1.x', brain: `@spartan-ng/brain/${component}`, helm: `@spartan-ng/helm/${component}` },
	to: { version: '2.0', brain: `@spartan-ng/brain/${component}-next`, helm: `@spartan-ng/helm/${component}-next` },
	by: { nothing: 'Works unchanged.' },
	rows,
});

/** A throwaway repo root holding the given maps and health check sources. */
function workspace(maps, healthChecks = {}) {
	const root = mkdtempSync(path.join(tmpdir(), 'migration-docs-'));
	mkdirSync(path.join(root, MIGRATIONS_DIR), { recursive: true });
	mkdirSync(path.join(root, HEALTHCHECKS_DIR), { recursive: true });
	mkdirSync(path.dirname(path.join(root, DATA_FILE)), { recursive: true });
	for (const [file, content] of Object.entries(maps)) {
		writeFileSync(path.join(root, MIGRATIONS_DIR, file), JSON.stringify(content));
	}
	for (const [file, source] of Object.entries(healthChecks)) {
		writeFileSync(path.join(root, HEALTHCHECKS_DIR, file), source);
	}
	return root;
}

describe('migration docs: rows', () => {
	it('names a primitive from its component', () => {
		assert.equal(labelOf('popover'), 'Popover');
		assert.equal(labelOf('dropdown-menu'), 'Dropdown Menu');
	});

	it('puts notice and agent behaviour changes first, then the rest by who acts, in map order', () => {
		const rows = [
			row('a', 'input', 'nothing'),
			row('b', 'behaviour', 'nothing'),
			row('c', 'input', 'notice'),
			row('d', 'input', 'script'),
			row('e', 'behaviour', 'agent'),
			row('f', 'input', 'agent'),
			row('g', 'behaviour', 'notice'),
			row('h', 'behaviour', 'script'),
			row('i', 'output', 'agent'),
		];
		assert.deepEqual(
			orderRows(rows).map((entry) => entry.id),
			['e', 'g', 'f', 'i', 'd', 'h', 'c', 'a', 'b'],
		);
		assert.equal(rows[0].id, 'a', 'the input is not reordered in place');
	});

	it('keeps every field of a row, and leaves out the ones a row does not have', () => {
		const full = row('full', 'input', 'agent', { step: 'do it', aliases: ['hlmOld'], toAliases: ['hlmNew'] });
		const gone = row('gone', 'method', 'agent', { to: null });
		const primitive = toPrimitive('popover-1x.json', map([full, gone]), ['Popover 2.0']);
		assert.deepEqual(primitive.rows[0], {
			id: 'full',
			kind: 'input',
			lib: 'both',
			from: 'old full',
			aliases: ['hlmOld'],
			to: 'new full',
			toAliases: ['hlmNew'],
			by: 'agent',
			note: 'n',
			step: 'do it',
		});
		assert.deepEqual(Object.keys(primitive.rows[1]), ['id', 'kind', 'lib', 'from', 'to', 'by', 'note']);
		assert.equal(primitive.rows[1].to, null);
		assert.equal(primitive.label, 'Popover');
		assert.equal(primitive.to.brain, '@spartan-ng/brain/popover-next');
		assert.deepEqual(primitive.healthChecks, ['Popover 2.0']);
	});

	it('refuses a row the page could not show faithfully', () => {
		const bad = (rows, message) => assert.throws(() => toPrimitive('x-1x.json', map(rows)), message);
		bad([row('a', 'input', 'codemod')], /has by "codemod"/);
		bad([row('a', 'input', 'agent', { lib: 'core' })], /has lib "core"/);
		bad([row('a', 'input', 'agent'), row('a', 'input', 'agent')], /repeats an id/);
		bad([row('a', 'input', 'agent', { note: '' })], /needs a "note"/);
		bad([row('a', 'input', 'agent', { from: null, to: null })], /neither "from" nor "to"/);
		bad([row('a', 'input', 'agent', { severity: 'high' })], /does not show: severity/);
		bad([row('a', 'input', 'agent', { aliases: [] })], /bad "aliases"/);
		bad([], /"rows" is missing or empty/);
		assert.throws(() => toPrimitive('x-1x.json', { ...map([row('a', 'input', 'agent')]), to: {} }), /"to" needs/);
	});

	it('lists every problem of a map at once, each as a fence message', () => {
		const rows = [row('a', 'input', 'codemod'), row('a', 'input', 'agent', { lib: 'core', aliases: [] })];
		const error = (() => {
			try {
				toPrimitive('x-1x.json', { ...map(rows), to: {} });
			} catch (caught) {
				return caught;
			}
			return undefined;
		})();
		assert.ok(error instanceof MigrationMapError);
		assert.equal(error.problems.length, 5);
		for (const problem of error.problems) assert.deepEqual(fenceProblems(problem), [], problem);
	});
});

describe('migration docs: files', () => {
	it('reads only the -1x.json maps, by component name, with the health checks that import them', () => {
		const root = workspace(
			{
				'tabs-1x.json': map([row('t', 'behaviour', 'script')], 'tabs'),
				'avatar-1x.json': map([row('a', 'input', 'nothing')], 'avatar'),
				'notes.json': { rows: [] },
			},
			{
				'tabs-2.ts':
					"import map from '../migrations/tabs-1x.json';\nexport const check = {\n\tname: 'Tabs activation mode',\n};\n",
				'tabs-2.spec.ts': "import map from '../migrations/avatar-1x.json';\n",
				'other.ts': "export const check = {\n\tname: 'Other',\n};\n",
			},
		);
		try {
			assert.deepEqual(readHealthChecks(root), { 'tabs-1x.json': ['Tabs activation mode'] });
			const primitives = readPrimitives(root);
			assert.deepEqual(
				primitives.map((primitive) => [primitive.component, primitive.healthChecks]),
				[
					['avatar', []],
					['tabs', ['Tabs activation mode']],
				],
			);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('fails on a health check that reads a map without a name', () => {
		const root = workspace({}, { 'tabs-2.ts': "import map from '../migrations/tabs-1x.json';\n" });
		try {
			assert.throws(() => readHealthChecks(root), /has no name/);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('lists the problems of every map, not only the first', () => {
		const root = workspace({
			'tabs-1x.json': map([row('t', 'behaviour', 'codemod')], 'tabs'),
			'avatar-1x.json': map([row('a', 'input', 'agent', { lib: 'core' })], 'avatar'),
		});
		try {
			assert.throws(
				() => readPrimitives(root),
				(error) => {
					assert.match(error.message, /tabs-1x\.json: row 1 \(t\): the row has by "codemod"/);
					assert.match(error.message, /avatar-1x\.json: row 1 \(a\): the row has lib "core"/);
					return true;
				},
			);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('writes the file, and --check sees a stale one without touching it', async () => {
		const root = workspace({ 'avatar-1x.json': map([row('a', 'input', 'nothing')], 'avatar') });
		const file = path.join(root, DATA_FILE);
		try {
			assert.equal(await run({ root, check: true }), true, 'a missing file is stale');
			assert.equal(readdirSync(path.dirname(file)).length, 0, '--check writes nothing');

			assert.equal(await run({ root }), true);
			const written = readFileSync(file, 'utf8');
			assert.match(written, /Do not edit by hand/);
			assert.match(written, /id: 'a'/);
			assert.equal(await run({ root, check: true }), false);
			assert.equal(await run({ root }), false, 'a second run changes nothing');

			const changed = map([row('a', 'input', 'nothing', { note: 'changed' })], 'avatar');
			writeFileSync(path.join(root, MIGRATIONS_DIR, 'avatar-1x.json'), JSON.stringify(changed));
			assert.equal(await run({ root, check: true }), true, 'a changed map makes the file stale');
			assert.equal(readFileSync(file, 'utf8'), written);

			writeFileSync(file, written.replace("id: 'a'", "id: 'edited'"));
			assert.equal(await run({ root, check: true }), true, 'a hand edit makes the file stale');
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('shows the files of an example, writes them for the health checks, and sees a changed one', async () => {
		const root = workspace({ 'field-1x.json': map([row('a', 'method', 'agent', { example: 'part' })], 'field') });
		const dir = path.join(root, EXAMPLES_DIR, 'field');
		try {
			assert.throws(
				() => readPrimitives(root),
				(error) => {
					assert.match(error.message, /the row names the example "part", which is not there/);
					assert.deepEqual(error.problems.flatMap(fenceProblems), []);
					return true;
				},
			);
			mkdirSync(dir, { recursive: true });
			writeFileSync(path.join(dir, 'part.before.ts'), 'old();\n');
			writeFileSync(path.join(dir, 'part.after.ts'), 'next();\n');
			assert.deepEqual(readPrimitives(root)[0].rows[0].example, { before: 'old();\n', after: 'next();\n' });

			await run({ root });
			const written = JSON.parse(readFileSync(path.join(root, EXAMPLES_OUT, 'field-1x.json'), 'utf8'));
			assert.deepEqual(written, { part: { before: 'old();\n', after: 'next();\n' } });
			assert.equal(await run({ root, check: true }), false);

			writeFileSync(path.join(dir, 'part.after.ts'), 'other();\n');
			assert.equal(await run({ root, check: true }), true);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('refuses half an example, an example no row names, and a JSON example without a source', () => {
		const root = workspace({ 'field-1x.json': map([row('a', 'method', 'agent', { example: 'part' })], 'field') });
		const source = (file) => {
			const absolute = path.join(root, EXAMPLES_DIR, file);
			mkdirSync(path.dirname(absolute), { recursive: true });
			writeFileSync(absolute, 'code();\n');
			return absolute;
		};
		const problems = () => {
			try {
				readPrimitives(root);
				return [];
			} catch (error) {
				assert.deepEqual(error.problems.flatMap(fenceProblems), []);
				return error.problems;
			}
		};
		try {
			source('field/part.before.ts');
			source('field/part.after.ts');
			source('field/examples.spec.ts');
			assert.deepEqual(problems(), []);

			for (const [side, other] of [
				['before', 'after'],
				['after', 'before'],
			]) {
				const half = source(`field/half.${side}.ts`);
				assert.equal(problems().length, 1);
				assert.match(problems()[0], new RegExp(`field/half\\.${side}\\.ts: \`half\\.${other}\\.ts\` is missing`));
				rmSync(half);
			}

			const unnamed = ['field/stray', 'popover/stray'].flatMap((name) => [
				source(`${name}.before.ts`),
				source(`${name}.after.ts`),
			]);
			assert.equal(problems().length, 2);
			assert.match(problems()[0], /no row of `field-1x\.json` names the example "stray"/);
			assert.match(problems()[1], /no row of `popover-1x\.json` names the example "stray"/);
			for (const file of unnamed) rmSync(file);

			mkdirSync(path.join(root, EXAMPLES_OUT), { recursive: true });
			writeFileSync(path.join(root, EXAMPLES_OUT, 'tabs-1x.json'), '{}');
			assert.equal(problems().length, 1);
			assert.match(problems()[0], /examples\/tabs-1x\.json: the generated file has no examples/);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('renders text that prettier keeps apart from quoting and wrapping', () => {
		const text = render([toPrimitive('popover-1x.json', map([row('a', 'input', 'agent', { note: `it's "x" <b>` })]))]);
		assert.match(text, /export const MIGRATION_PRIMITIVES: MigrationPrimitive\[\] = \[/);
		assert.match(text, /"note": "it's \\"x\\" <b>"/);
		assert.match(text, new RegExp(`MigrationBy = ${BY.map((by) => `'${by}'`).join(' \\| ')};`));
	});
});

describe('migration docs: this repo', () => {
	it('shows every row of every map', () => {
		const dir = path.join(ROOT, MIGRATIONS_DIR);
		const files = readdirSync(dir).filter((file) => file.endsWith('-1x.json'));
		const primitives = readPrimitives();
		assert.equal(primitives.length, files.length);
		for (const file of files) {
			const source = JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
			const primitive = primitives.find((candidate) => candidate.component === source.component);
			assert.ok(primitive, `${file} has a section`);
			assert.deepEqual(primitive.rows.map((entry) => entry.id).sort(), source.rows.map((entry) => entry.id).sort());
			for (const entry of primitive.rows) {
				const original = source.rows.find((candidate) => candidate.id === entry.id);
				assert.deepEqual(entry, { ...original, ...entry }, `${file} ${entry.id} is copied unchanged`);
				assert.deepEqual(Object.keys(entry).sort(), Object.keys(original).sort(), `${file} ${entry.id} loses no field`);
			}
		}
	});

	it('has an up to date data file, and --check says so', async () => {
		assert.equal(readFileSync(path.join(ROOT, DATA_FILE), 'utf8'), await generate());
		const result = spawnSync(process.execPath, [SCRIPT, '--check'], { encoding: 'utf8' });
		assert.equal(result.status, 0, result.stderr);
	});

	it('rejects an argument it does not know', () => {
		const result = spawnSync(process.execPath, [SCRIPT, '--chekc'], { encoding: 'utf8' });
		assert.equal(result.status, 2);
		assert.match(result.stderr, /unknown argument --chekc/);
		assert.deepEqual(fenceProblems(result.stderr.trim()), []);
		assert.deepEqual(fenceProblems(staleMessage()), []);
	});
});

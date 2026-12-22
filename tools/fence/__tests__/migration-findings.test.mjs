import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fenceProblems } from '../fence-message.mjs';

// `describeFinding` of the CLI builds its message from a row of a migration map. For the maps in `MAPS` this
// test renders every row, so the text of a new row is checked too. The health checks `Tooltip 2.0`,
// `Select 2.0` and `Names 2.0 does not have` report only some rows of their maps. For them it renders the rows they list, and
// their types let a finding take no other row.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const HEALTHCHECK = path.join(ROOT, 'libs/cli/src/generators/healthcheck');
const jiti = createRequire(import.meta.url)('jiti')(ROOT);
const { describeFinding, rowsById } = jiti(path.join(HEALTHCHECK, 'utils/overlay-migration.ts'));

const { MENU_LIST_ROWS } = jiti(path.join(HEALTHCHECK, 'healthchecks/menus-2.ts'));
const { TOOLTIP_ROWS_COVERED } = jiti(path.join(HEALTHCHECK, 'healthchecks/tooltip-2.ts'));
const { SELECT_ROWS_COVERED } = jiti(path.join(HEALTHCHECK, 'healthchecks/select-2.ts'));
const { REMOVED_NAMES_MAPS, REMOVED_NAMES_ROWS } = jiti(path.join(HEALTHCHECK, 'healthchecks/removed-names-2.ts'));

const MAPS = ['popover', 'hover-card', 'context-menu', 'menubar', 'dropdown-menu'];
const FILE = 'src/example.html';
const FOUND = '[found]';
const COMMAND = '`nx g @spartan-ng/cli:healthcheck`';

const sentencesOf = (text) =>
	text
		.split(/(?<=\.)\s+/)
		.map((sentence) => sentence.trim().replace(/\.$/, ''))
		.filter((sentence) => sentence !== '');

const partsOf = (text) => {
	const [first, ...details] = text.split('\n');
	const [head, fix] = first.split(' Fix: ');
	return { why: sentencesOf(head).at(-1), fix, details };
};

const render = (rows, id, edits) => describeFinding(rows, FILE, { row: id, line: 3, found: FOUND, edits });

function checkRow(rows, row, fixable) {
	const text = render(rows, row.id, fixable ? [{ start: 0, end: 1, text: '' }] : undefined);
	const { why, fix, details } = partsOf(text);
	const steps = sentencesOf(row.step ?? '');
	const hasOwnStep = !fixable && steps.length === 1;

	assert.deepEqual(fenceProblems(text), []);
	assert.ok(text.startsWith(`${FILE}:3 ${FOUND} `), text);
	assert.ok(fix.endsWith(`[${row.id}].`), text);

	// The fix helps by itself: it has the command, or the step of the row, or it points at lines that are there.
	assert.ok(fix.includes(fixable ? COMMAND : `\`${FOUND}\``), text);
	assert.equal(
		steps.some((step) => fix.includes(step)),
		hasOwnStep,
		text,
	);
	assert.equal(fix.includes('lines below'), !fixable && !hasOwnStep && details.length > 0, text);
	for (const id of rows.keys()) {
		if (id === row.id || !id.includes('-')) continue;
		assert.doesNotMatch(fix, new RegExp(`(?<![\\w-])${id}(?![\\w-])`), 'the fix names another row');
	}

	// The why is a reason, and each sentence of the row is there one time.
	assert.doesNotMatch(why, /^(?:Removed|Renamed)$/);
	const said = [...sentencesOf(row.note), ...steps].filter((sentence) => !/^(?:Removed|Renamed)$/.test(sentence));
	const step = hasOwnStep ? steps : [];
	assert.deepEqual([why, ...step, ...details.flatMap(sentencesOf)].sort(), said.sort(), text);
}

for (const map of MAPS) {
	describe(`the messages of the ${map} map`, () => {
		const json = JSON.parse(readFileSync(path.join(HEALTHCHECK, `migrations/${map}-1x.json`), 'utf8'));
		const rows = rowsById(json);

		it('has rows', () => assert.ok(rows.size > 20 && rows.size === json.rows.length, `${rows.size} rows`));

		for (const row of rows.values()) {
			it(`${row.id}, for a person`, () => checkRow(rows, row, false));
			it(`${row.id}, for the health check`, () => checkRow(rows, row, true));
		}
	});
}

describe('the messages of a menu list that no trigger in its file opens', () => {
	for (const row of MENU_LIST_ROWS.values()) {
		it(`${row.id}, for a person`, () => checkRow(MENU_LIST_ROWS, row, false));
	}
});

const mapOf = (name) =>
	rowsById(JSON.parse(readFileSync(path.join(HEALTHCHECK, `migrations/${name}-1x.json`), 'utf8')));

describe('the messages of the rows that Tooltip 2.0 reports', () => {
	const rows = mapOf('tooltip');
	const ids = new Set(TOOLTIP_ROWS_COVERED);

	it('has rows', () => assert.ok(ids.size >= 10, `${ids.size} rows`));

	for (const id of ids) {
		it(`${id}, for a person`, () => checkRow(rows, rows.get(id), false));
		it(`${id}, for the health check`, () => checkRow(rows, rows.get(id), true));
	}
});

describe('the messages of the rows that Select 2.0 reports', () => {
	const rows = mapOf('select');
	const ids = new Set(SELECT_ROWS_COVERED);

	it('has rows', () => assert.ok(ids.size >= 32, `${ids.size} rows`));

	for (const id of ids) it(`${id}, for a person`, () => checkRow(rows, rows.get(id), false));
});

describe('the messages of the rows that Names 2.0 does not have reports', () => {
	const keys = new Set(REMOVED_NAMES_ROWS.map(({ map, row }) => `${map} ${row}`));

	it('has rows', () => assert.ok(keys.size >= 15, `${keys.size} rows`));

	for (const key of keys) {
		const [map, id] = key.split(' ');
		const rows = REMOVED_NAMES_MAPS[map];
		it(`${map}: ${id}, for a person`, () => checkRow(rows, rows.get(id), false));
	}
});

it('follows the grammar for a finding without a row', () => {
	assert.deepEqual(fenceProblems(render(new Map(), 'unknown', undefined)), []);
});

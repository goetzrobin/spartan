import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fenceProblems } from '../fence-message.mjs';

// `describeFinding` of the CLI builds its message from a row of a migration map. This test renders every
// row of the maps that use it, so the text of a new row is checked too.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const HEALTHCHECK = path.join(ROOT, 'libs/cli/src/generators/healthcheck');
const jiti = createRequire(import.meta.url)('jiti')(ROOT);
const { describeFinding, rowsById } = jiti(path.join(HEALTHCHECK, 'utils/overlay-migration.ts'));

const { MENU_LIST_ROWS } = jiti(path.join(HEALTHCHECK, 'healthchecks/menus-2.ts'));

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

it('follows the grammar for a finding without a row', () => {
	assert.deepEqual(fenceProblems(render(new Map(), 'unknown', undefined)), []);
});

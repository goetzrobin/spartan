import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fenceProblems } from '../fence-message.mjs';
import { readMessages, sourceFiles } from '../source-messages.mjs';

// The runtime errors and warnings of the 2.x libraries and the messages of the CLI (health check
// findings, generator errors and warnings) follow the fence-message grammar. They are read from the
// sources, so a new message is checked the moment it is written.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

const nextLibraries = (group) =>
	readdirSync(path.join(ROOT, 'libs', group))
		.filter((name) => name.endsWith('-next'))
		.map((name) => `libs/${group}/${name}/src`);

const AREAS = {
	'brain and helm 2.x runtime': {
		dirs: [...nextLibraries('brain'), ...nextLibraries('helm'), 'libs/brain/core/src'],
		failures: false,
	},
	cli: { dirs: ['libs/cli/src'], failures: true },
};

// Messages that still break the grammar, by file and message argument, each with why it is not rewritten
// yet. The test fails when one of them is fixed, so the list only shrinks.
const FIELD_LABEL = 'its spec belongs to the field-next spec type-check change; rewrite once that lands';
const MAP_ROW = 'renders a migration map row (needs a decision on the map notes)';
const PENDING = {
	'libs/brain/field-next/src/lib/brn-field-label.ts NATIVE_MISMATCH': FIELD_LABEL,
	'libs/brain/field-next/src/lib/brn-field-label.ts NON_NATIVE_MISMATCH': FIELD_LABEL,
	'libs/cli/src/generators/healthcheck/healthchecks/accordion-2.ts describeAccordionFinding(file, finding)': MAP_ROW,
};

// Messages built at runtime, so their text cannot be read here, with where they are checked instead.
const DYNAMIC = {
	'libs/brain/accordion-next/src/lib/brn-accordion-dom.ts message':
		'brnWarnAccordion / brnReportAccordion print what their callers pass; the callers are checked',
	'libs/brain/popover-next/src/lib/brn-popover-portal.ts misplaced':
		'brnMisplacedPortalInput; brn-popover-angular.spec.ts asserts the whole text',
	'libs/brain/resizable-next/src/lib/brn-resizable-style-warning.ts brnStyleWarning(owner, labelOf(element), violations, advice)':
		'brnStyleWarning; brn-resizable-style-warning.spec.ts asserts the whole text',
	"libs/cli/src/generators/base/lib/styles/create-style-map.ts problems.join('\\n')":
		'every problem it joins is a literal checked here',
	'libs/cli/src/generators/healthcheck/healthchecks/brn-accordion-trigger.ts summary':
		'generateViolationSummary lists every violation (needs a decision)',
	'libs/cli/src/generators/healthcheck/healthchecks/field-2.ts describeFieldFinding(file, finding)': MAP_ROW,
	'libs/cli/src/generators/healthcheck/healthchecks/helm-copies.ts text':
		'describeHelmLibrary gives multi-step merge guidance (needs a decision)',
	'libs/cli/src/generators/healthcheck/healthchecks/hover-card-2.ts describeFinding(rows, file, finding)':
		'describeFinding; migration-findings.test.mjs checks the text of every map row',
	'libs/cli/src/generators/healthcheck/healthchecks/menus-2.ts describeFinding(rows, file, finding)':
		'describeFinding; migration-findings.test.mjs checks the text of every map row',
	'libs/cli/src/generators/healthcheck/healthchecks/popover-2.ts describePopoverFinding(file, finding)':
		'describeFinding; migration-findings.test.mjs checks the text of every map row',
	'libs/cli/src/generators/healthcheck/healthchecks/removed-names-2.ts describeFinding(REMOVED_NAMES_MAPS[map], file, finding)':
		'describeFinding; migration-findings.test.mjs checks the text of every row it reports',
	'libs/cli/src/generators/healthcheck/healthchecks/resizable-2.ts describeResizableFinding(file, finding)': MAP_ROW,
	'libs/cli/src/generators/healthcheck/healthchecks/select-2.ts describeFinding(rows, file, finding)':
		'describeFinding; migration-findings.test.mjs checks the text of every row it reports',
	'libs/cli/src/generators/healthcheck/healthchecks/sheet-2.ts describeSheetFinding(file, finding)': MAP_ROW,
	'libs/cli/src/generators/healthcheck/healthchecks/tooltip-2.ts describeFinding(rows, file, finding)':
		'describeFinding; migration-findings.test.mjs checks the text of every row it reports',
	'libs/cli/src/generators/migrate-field-forms/generator.ts report': 'the same findings as the field 2.0 health check',
	'libs/cli/src/generators/migrate-resizable-sizes/generator.ts report':
		'the same findings as the resizable 2.0 health check',
	'libs/cli/src/generators/migrate-tabs-activation/generator.ts report':
		'the same findings as the tabs 2.0 health check',
};

const fileOf = (where) => where.slice(0, where.lastIndexOf(':'));
const keyOf = ({ where, code }) => `${fileOf(where)} ${code}`;

for (const [area, { dirs, failures }] of Object.entries(AREAS)) {
	describe(`${area} messages follow the fence-message grammar`, () => {
		const files = dirs.flatMap((dir) => sourceFiles(path.join(ROOT, dir)));
		const { messages, dynamic } = readMessages(files, ROOT, { failures });

		it('finds the messages', () => assert.ok(messages.length > 20, `${messages.length} messages`));

		it('has no message that breaks the grammar', () => {
			const broken = messages
				.filter((message) => PENDING[keyOf(message)] === undefined)
				.flatMap(({ where, text }) => fenceProblems(text).map((problem) => `${where}: ${problem}\n    ${text}`));
			assert.deepEqual(broken, []);
		});

		it('still has every pending message, so the pending list only shrinks', () => {
			const pending = Object.keys(PENDING).filter((key) => dirs.some((dir) => key.startsWith(dir)));
			for (const key of pending) {
				const found = messages.filter((message) => keyOf(message) === key);
				assert.ok(found.length > 0, `${key} is gone; remove it from PENDING`);
				assert.ok(
					found.every(({ text }) => fenceProblems(text).length > 0),
					`${key} follows the grammar now; remove it from PENDING`,
				);
			}
		});

		it('builds no message at runtime except the listed ones', () => {
			const found = [...new Set(dynamic.map(keyOf))].sort();
			const listed = Object.keys(DYNAMIC)
				.filter((key) => dirs.some((dir) => key.startsWith(dir)))
				.sort();
			assert.deepEqual(found, listed);
		});
	});
}

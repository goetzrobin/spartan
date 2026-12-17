import { describe, expect, it } from 'vitest';
import { type BrnFieldDisplay, brnFieldDisplayOf, brnFieldSameDisplay } from './brn-field-display';
import { brnFieldErrorMessages, brnFieldErrorShown, type BrnFieldMatch } from './brn-field-errors';
import type { BrnFieldVerdict } from './brn-field-model';
import { context, idle } from './brn-field-table-fixture.test';
import { BRN_FIELD_NO_FLAGS } from './brn-field-validity';

const VERDICTS: readonly BrnFieldVerdict[] = [
	{ kind: 'unchecked' },
	{ kind: 'valid' },
	{ kind: 'pending' },
	{
		kind: 'invalid',
		flags: { ...BRN_FIELD_NO_FLAGS, valueMissing: true },
		errors: [{ key: 'valueMissing', message: 'a' }],
	},
	{
		kind: 'invalid',
		flags: { ...BRN_FIELD_NO_FLAGS, valueMissing: true },
		errors: [{ key: 'valueMissing', message: 'b' }],
	},
	{
		kind: 'invalid',
		flags: { ...BRN_FIELD_NO_FLAGS, customError: true },
		errors: [{ key: 'customError', message: 'a' }],
	},
];
const FORM_ERRORS: readonly (readonly string[])[] = [[], ['x'], ['y'], ['x', 'y']];
const MATCHES: readonly BrnFieldMatch[] = [false, true, 'valueMissing', 'customError', 'x'];

const displays: readonly BrnFieldDisplay[] = [false, true].flatMap((disabled) =>
	VERDICTS.flatMap((validity) => FORM_ERRORS.map((formErrors) => ({ disabled, validity, formErrors }))),
);

function shownBy(display: BrnFieldDisplay, match: BrnFieldMatch): string {
	return JSON.stringify([
		brnFieldErrorShown(display.validity, match, display.disabled, display.formErrors),
		brnFieldErrorMessages(display.validity, match, display.formErrors),
	]);
}

describe('the display a field reports to its errors', () => {
	it('carries exactly the field inputs an error reads to decide whether and what it shows', () => {
		expect(Object.keys(brnFieldDisplayOf(idle, context) ?? {}).sort()).toEqual(['disabled', 'formErrors', 'validity']);
		expect(brnFieldErrorShown).toHaveLength(4);
		expect(brnFieldErrorMessages).toHaveLength(3);
	});

	it('changes whenever what an error shows would change, so no change goes unreported', () => {
		for (const a of displays) {
			for (const b of displays) {
				if (!brnFieldSameDisplay(a, b)) continue;
				for (const match of MATCHES) expect(shownBy(a, match)).toBe(shownBy(b, match));
			}
		}
	});
});

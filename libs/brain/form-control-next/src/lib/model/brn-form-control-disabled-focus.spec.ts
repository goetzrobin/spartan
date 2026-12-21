import { describe, expect, test } from 'vitest';
import { nextBrnFormControlState } from './brn-form-control-steps';
import { context, ready } from './brn-form-control-table-fixture.test';

describe('BrnFormControl focus without a blur event', () => {
	test('[sel-273] is removed when the focused trigger becomes disabled', () => {
		const disabled = nextBrnFormControlState(
			{ ...ready, focus: { kind: 'focused', visible: true } },
			{ type: 'disabled-input-changed', disabled: true },
			context,
		);
		expect(disabled.state).toMatchObject({ focus: { kind: 'blurred' } });
		expect(disabled.commands).toContainEqual({ type: 'report-field-unfocused' });
	});
});

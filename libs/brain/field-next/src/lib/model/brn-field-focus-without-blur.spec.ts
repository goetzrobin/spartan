import { describe, expect, test } from 'vitest';
import { nextBrnFieldState } from './brn-field-steps';
import { context, idle, SOURCE, type TestState } from './brn-field-table-fixture.test';

function focusedField(): TestState {
	const focused = nextBrnFieldState(idle, { type: 'control-focused', source: SOURCE, role: 'own' }, context);
	expect(focused.state).toMatchObject({ focus: { kind: 'focused', source: SOURCE } });
	return focused.state;
}

describe('BrnField focus without a blur event', () => {
	test('is removed when the focused control becomes disabled [fld-27]', () => {
		const disabled = nextBrnFieldState(
			focusedField(),
			{ type: 'control-disabled-changed', source: SOURCE, disabled: true },
			context,
		);
		expect(disabled.state).toMatchObject({ focus: { kind: 'none' } });
	});

	test('is removed when the focused control unmounts [fld-30]', () => {
		const unmounted = nextBrnFieldState(focusedField(), { type: 'control-unregistered', source: SOURCE }, context);
		expect(unmounted.state).toMatchObject({ focus: { kind: 'none' } });
	});
});

import { describe, expect, it } from 'vitest';
import { brnFormControlAutofilled } from '../index';

function autofilled(text: string, control: { value: string }, takes: boolean): string {
	const field = document.createElement('input');
	field.value = text;
	field.addEventListener('input', (event) => {
		brnFormControlAutofilled(
			event,
			() => control.value,
			(proposed) => {
				if (takes) control.value = proposed;
			},
		);
	});
	field.dispatchEvent(new InputEvent('input'));
	return field.value;
}

describe('brnFormControlAutofilled', () => {
	it('shows the text the control took', () => {
		const control = { value: 'US' };
		expect(autofilled('CA', control, true)).toBe('CA');
		expect(control.value).toBe('CA');
	});

	it('puts back the value the control kept', () => {
		expect(autofilled('CA', { value: 'US' }, false)).toBe('US');
	});
});

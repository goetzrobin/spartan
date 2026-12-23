import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { render } from '@testing-library/angular';
import { HlmAutocompleteImports } from '../index';

const THEME_INVALID_BOX = ':has([data-slot][data-matches-spartan-invalid=true])';

describe('HlmAutocomplete invalid', () => {
	it('gives the theme its mark for the red box exactly once, while the form shows the error', async () => {
		const control = new FormControl('', { nonNullable: true, validators: [Validators.required] });
		const { container, fixture } = await render(
			`<div hlmAutocomplete [formControl]="control">
				<div hlmAutocompleteInputGroup>
					<input hlmAutocompleteInput />
					<button hlmAutocompleteTrigger>Open</button>
					<button hlmAutocompleteClear>Clear</button>
				</div>
			</div>`,
			{ imports: [...HlmAutocompleteImports, ReactiveFormsModule], componentProperties: { control } },
		);
		const box = container.querySelector('[data-slot="input-group"]');
		expect(box?.matches(THEME_INVALID_BOX)).toBe(false);
		control.markAsTouched();
		await fixture.whenStable();
		expect(box?.matches(THEME_INVALID_BOX)).toBe(true);
		expect(box?.querySelectorAll('[data-matches-spartan-invalid]')).toHaveLength(1);
		control.setValue('a');
		await fixture.whenStable();
		expect(box?.matches(THEME_INVALID_BOX)).toBe(false);
	});

	it('hands aria-invalid and aria-describedby of the app to the input and the trigger', async () => {
		const { container } = await render(
			`<div hlmAutocomplete>
				<input hlmAutocompleteInput aria-invalid="true" aria-describedby="a" />
				<button hlmAutocompleteTrigger aria-invalid="true" aria-describedby="b">Open</button>
			</div>`,
			{ imports: [...HlmAutocompleteImports] },
		);
		const read = (selector: string) => {
			const element = container.querySelector(selector);
			return [element?.getAttribute('aria-invalid'), element?.getAttribute('aria-describedby')];
		};
		expect(read('[role="combobox"]')).toEqual(['true', 'a']);
		expect(read('[data-slot="autocomplete-trigger"]')).toEqual(['true', 'b']);
	});
});

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnField, BrnFieldError, BrnForm } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { find, get, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports, BrnForm, BrnField, BrnFieldError],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm>
			<div brnField name="auto" data-testid="field">
				<div brnAutocomplete required>
					<input brnAutocompleteInput data-testid="input" />
				</div>
				<div brnFieldError match="valueMissing" data-testid="error">required</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class NativeValidationHost {}

describe('BrnAutocomplete in a native form', () => {
	let fixture: ComponentFixture<NativeValidationHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('triggers native validation when required and empty [ac-81]', async () => {
		fixture = TestBed.createComponent(NativeValidationHost);
		await settle(fixture);
		const error = (): HTMLElement | null => {
			const element = find('error');
			return element === null || element.hidden ? null : element;
		};
		expect(error()).toBeNull();

		await userEvent.click(get('submit'));
		await settle(fixture);

		expect(error()?.textContent).toContain('required');
	});
});

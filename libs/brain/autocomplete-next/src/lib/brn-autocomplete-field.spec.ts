import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	BrnField,
	BrnFieldDescription,
	BrnFieldLabel,
	type BrnFieldValidationMode,
} from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, input, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports, BrnField, BrnFieldLabel, BrnFieldDescription],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField [invalid]="invalid()" [validationMode]="validationMode()">
			<div brnAutocomplete [required]="required()" [defaultValue]="defaultValue()">
				<input brnAutocompleteInput data-testid="input" />
			</div>
			<span brnFieldLabel data-testid="label">Label</span>
			<p brnFieldDescription data-testid="description">Description</p>
		</div>
		<div brnAutocompleteSeparator orientation="vertical" data-testid="separator"></div>
	`,
})
class FieldHost {
	public readonly invalid = signal(false);
	public readonly validationMode = signal<BrnFieldValidationMode | undefined>(undefined);
	public readonly required = signal(false);
	public readonly defaultValue = signal<string | undefined>(undefined);
}

describe('BrnAutocomplete in a Field', () => {
	let fixture: ComponentFixture<FieldHost>;

	async function create(setup: (host: FieldHost) => void = () => undefined): Promise<FieldHost> {
		fixture = TestBed.createComponent(FieldHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('exposes the orientation attribute rendered by Separator [ac-4]', async () => {
		await create();

		expect(get('separator').getAttribute('role')).toBe('presentation');
		expect(get('separator').getAttribute('data-orientation')).toBe('vertical');
	});

	it('sets `required` on the visible input [ac-90]', async () => {
		await create((host) => {
			host.required.set(true);
		});

		expect(input().hasAttribute('required')).toBe(true);
	});

	it('[data-touched] [ac-91]', async () => {
		await create();
		expect(input().hasAttribute('data-touched')).toBe(false);

		input().focus();
		input().blur();
		await settle(fixture);

		expect(input().getAttribute('data-touched')).toBe('');
	});

	it('[data-dirty] [ac-92]', async () => {
		await create();
		expect(input().hasAttribute('data-dirty')).toBe(false);

		await userEvent.type(input(), 'test');
		await settle(fixture);

		expect(input().getAttribute('data-dirty')).toBe('');
	});

	describe('[data-filled]', () => {
		it('adds [data-filled] attribute when input has content [ac-93]', async () => {
			await create();
			expect(input().hasAttribute('data-filled')).toBe(false);

			await userEvent.type(input(), 'test input');
			await settle(fixture);

			expect(input().getAttribute('data-filled')).toBe('');
		});

		it('adds [data-filled] attribute when already filled with defaultValue [ac-94]', async () => {
			await create((host) => {
				host.defaultValue.set('initial value');
			});

			expect(input().hasAttribute('data-filled')).toBe(true);
		});
	});

	it('[data-focused] [ac-95]', async () => {
		await create();
		expect(input().hasAttribute('data-focused')).toBe(false);

		input().focus();
		await settle(fixture);
		expect(input().getAttribute('data-focused')).toBe('');

		input().blur();
		await settle(fixture);
		expect(input().hasAttribute('data-focused')).toBe(false);
	});

	it('[data-invalid] [ac-96]', async () => {
		await create((host) => {
			host.invalid.set(true);
		});

		expect(input().getAttribute('data-invalid')).toBe('');
	});

	it('[data-valid] [ac-97]', async () => {
		await create((host) => {
			host.validationMode.set('onBlur');
			host.required.set(true);
		});
		expect(input().hasAttribute('data-valid')).toBe(false);
		expect(input().hasAttribute('data-invalid')).toBe(false);

		await userEvent.type(input(), 'ok');
		input().blur();
		await settle(fixture);

		expect(input().getAttribute('data-valid')).toBe('');
		expect(input().hasAttribute('data-invalid')).toBe(false);
	});

	it('Field.Label [ac-102]', async () => {
		await create();

		expect(get('label').id).not.toBe('');
		expect(input().getAttribute('aria-labelledby')).toBe(get('label').id);
	});

	it('Field.Description [ac-103]', async () => {
		await create();

		expect(get('description').id).not.toBe('');
		expect(input().getAttribute('aria-describedby')).toBe(get('description').id);
	});
});

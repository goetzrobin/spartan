import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [formControl]="control" (keydown)="keys.push($event.key)">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem [value]="{ label: 'Doc Brown' }">Doc Brown</div>
					<div brnAutocompleteItem [value]="{ label: 'Marty McFly' }">Marty McFly</div>
				</div>
			</div>
		</div>
	`,
})
class FormsHost {
	public readonly control = new FormControl<string>('Marty', { nonNullable: true });
	public readonly keys: string[] = [];
}

@Component({
	imports: [BrnAutocompleteImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [formControl]="control">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="Doc Brown">Doc Brown</div>
				</div>
			</div>
		</div>
		<button data-testid="after">after</button>
	`,
})
class RequiredHost {
	public readonly control = new FormControl<string>('', { nonNullable: true, validators: [Validators.required] });
}

describe('BrnAutocomplete with Angular forms', () => {
	let fixture: ComponentFixture<FormsHost>;

	async function create(): Promise<FormsHost> {
		fixture = TestBed.createComponent(FormsHost);
		await settle(fixture);
		return fixture.componentInstance;
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('writes a value from the form control to the input as its label [acng-1]', async () => {
		const host = await create();
		expect(input().value).toBe('Marty');

		host.control.setValue('Doc');
		await settle(fixture);

		expect(input().value).toBe('Doc');
	});

	it('reports a selection to the form control [acng-2]', async () => {
		const host = await create();
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});

		await userEvent.click(option('Marty McFly'));
		await settle(fixture);

		expect(host.control.value).toBe('Marty McFly');
		expect(input().value).toBe('Marty McFly');
		expect(host.control.dirty).toBe(true);
	});

	it('clears the value on Escape while closed, and leaves Escape alone when there is nothing to clear [acng-15]', async () => {
		const host = await create();
		await userEvent.click(input());

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(host.control.value).toBe('');
		expect(input().value).toBe('');
		expect(host.keys).toEqual([]);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(host.keys).toEqual(['Escape']);
	});
});

describe('BrnAutocomplete with a required Angular form control', () => {
	let required: ComponentFixture<RequiredHost>;

	afterEach(() => {
		required.destroy();
	});

	it('reflects the state of the form control in data attributes and aria-invalid [acng-4]', async () => {
		required = TestBed.createComponent(RequiredHost);
		await settle(required);
		const field = input();
		expect(required.componentInstance.control.invalid).toBe(true);
		expect(field.hasAttribute('data-invalid')).toBe(false);
		expect(field.hasAttribute('data-valid')).toBe(false);
		expect(field.hasAttribute('aria-invalid')).toBe(false);
		expect(field.hasAttribute('data-touched')).toBe(false);
		expect(field.hasAttribute('data-dirty')).toBe(false);

		await userEvent.click(field);
		await settle(required);
		expect(field.hasAttribute('data-focused')).toBe(true);

		await userEvent.click(document.querySelector<HTMLElement>('[data-testid="after"]') ?? field);
		await settle(required);
		expect(field.hasAttribute('data-focused')).toBe(false);
		expect(field.hasAttribute('data-touched')).toBe(true);
		expect(field.hasAttribute('data-invalid')).toBe(true);
		expect(field.getAttribute('aria-invalid')).toBe('true');

		await userEvent.type(field, 'Doc');
		await settle(required);
		expect(field.hasAttribute('data-dirty')).toBe(true);
		expect(field.hasAttribute('data-invalid')).toBe(false);
		expect(field.hasAttribute('data-valid')).toBe(true);
		expect(field.hasAttribute('aria-invalid')).toBe(false);
	});
});

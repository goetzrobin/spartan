import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, settle } from './brn-combobox-testing.test';

interface Country {
	readonly label: string;
	readonly code: string;
}

const COUNTRIES: readonly Country[] = [
	{ label: 'United States', code: 'US' },
	{ label: 'Canada', code: 'CA' },
	{ label: 'Australia', code: 'AU' },
];

interface FormOptions {
	readonly multiple?: boolean;
	readonly name?: string;
	readonly form?: string;
	readonly autoComplete?: string;
	readonly required?: boolean;
	readonly disabled?: boolean;
	readonly readOnly?: boolean;
	readonly initial?: unknown;
	readonly byCode?: boolean;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form id="external-form" data-testid="external" (submit)="submitted($event)">
			<button type="submit" data-testid="submit">Submit</button>
		</form>
		<form data-testid="form" (submit)="$event.preventDefault()">
			<div
				brnCombobox
				data-testid="root"
				[multiple]="options().multiple ?? false"
				[name]="options().name"
				[form]="options().form"
				[autoComplete]="options().autoComplete"
				[required]="options().required ?? false"
				[disabled]="options().disabled ?? false"
				[readOnly]="options().readOnly ?? false"
				[defaultValue]="options().initial ?? null"
				[itemToStringLabel]="options().byCode ? toLabel : undefined"
				[itemToStringValue]="options().byCode ? toCode : undefined"
			>
				<input brnComboboxInput data-testid="input" />
			</div>
		</form>
	`,
})
class FormHost {
	public readonly options = signal<FormOptions>({});
	public readonly submissions: FormData[] = [];
	public readonly toLabel = (item: Country) => item.label;
	public readonly toCode = (item: Country) => item.code;

	public submitted(event: SubmitEvent): void {
		event.preventDefault();
		if (event.target instanceof HTMLFormElement) this.submissions.push(new FormData(event.target));
	}
}

describe('BrnCombobox hidden input', () => {
	let fixture: ComponentFixture<FormHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(options: FormOptions) {
		fixture = TestBed.createComponent(FormHost);
		fixture.componentInstance.options.set(options);
		await settle(fixture);
	}

	function hiddenInput(): HTMLInputElement {
		const input = get('form').querySelector<HTMLInputElement>('input[aria-hidden="true"]');
		if (input === null) throw new Error('no hidden input');
		return input;
	}

	function formData(): FormData {
		const form = get('form');
		if (!(form instanceof HTMLFormElement)) throw new Error('no form');
		return new FormData(form);
	}

	it('should create multiple hidden inputs for form submission [cbx-367]', async () => {
		await mount({ multiple: true, name: 'languages', initial: ['a', 'b', 'c'] });
		const inputs = Array.from(get('form').querySelectorAll<HTMLInputElement>('input[name="languages"]'));
		expect(inputs.map((input) => [input.type, input.value])).toEqual([
			['hidden', 'a'],
			['hidden', 'b'],
			['hidden', 'c'],
		]);
		expect(formData().getAll('languages')).toEqual(['a', 'b', 'c']);
	});

	it('does not submit multiple values when disabled [cbx-368]', async () => {
		await mount({ multiple: true, disabled: true, name: 'x', initial: ['a'] });
		expect(formData().getAll('x')).toEqual([]);
	});

	it('should pass autoComplete to the hidden input [cbx-403]', async () => {
		await mount({ name: 'country', autoComplete: 'country' });
		expect(hiddenInput().getAttribute('autocomplete')).toBe('country');
	});

	it('should set disabled attribute on hidden input [cbx-413]', async () => {
		await mount({ disabled: true, name: 'test' });
		expect(hiddenInput().hasAttribute('disabled')).toBe(true);
	});

	it('does not mark the hidden input as required when selection exists in multiple mode [cbx-414]', async () => {
		await mount({ multiple: true, required: true, name: 'languages', initial: ['a'] });
		expect(hiddenInput().hasAttribute('required')).toBe(false);
	});

	it('keeps the hidden input required when no selection exists in multiple mode [cbx-415]', async () => {
		await mount({ multiple: true, required: true, name: 'languages', initial: [] });
		expect(hiddenInput().hasAttribute('required')).toBe(true);
	});

	it('should set readOnly attribute on hidden input [cbx-421]', async () => {
		await mount({ readOnly: true, name: 'test' });
		expect(hiddenInput().hasAttribute('readonly')).toBe(true);
	});

	it('uses itemToStringValue for form submission [cbx-428]', async () => {
		await mount({ name: 'country', byCode: true, initial: COUNTRIES[0] });
		expect(hiddenInput().value).toBe('US');
		expect(hiddenInput().getAttribute('name')).toBe('country');
		expect(formData().get('country')).toBe('US');
	});

	it('uses itemToStringValue for multiple selection form submission [cbx-429]', async () => {
		await mount({ multiple: true, name: 'countries', byCode: true, initial: [COUNTRIES[0], COUNTRIES[1]] });
		expect(formData().getAll('countries')).toEqual(['US', 'CA']);
	});

	it('submits to an external form when `form` is provided [cbx-576]', async () => {
		await mount({ name: 'country', form: 'external-form', byCode: true, initial: COUNTRIES[0] });
		get('submit').click();
		expect(fixture.componentInstance.submissions.map((data) => data.get('country'))).toEqual(['US']);
		expect(formData().get('country')).toBeNull();
	});

	it('submits multiple values to an external form when `form` is provided [cbx-577]', async () => {
		await mount({
			multiple: true,
			name: 'countries',
			form: 'external-form',
			byCode: true,
			initial: [COUNTRIES[0], COUNTRIES[2]],
		});
		get('submit').click();
		expect(fixture.componentInstance.submissions.map((data) => data.getAll('countries'))).toEqual([['US', 'AU']]);
	});

	it('is hidden when the control takes no part in a form [cbx-830]', async () => {
		await mount({});
		expect(hiddenInput().getAttribute('type')).toBe('hidden');
	});

	describe.for([
		{ label: 'name', options: { name: 'field' } },
		{ label: 'autoComplete', options: { autoComplete: 'country' } },
		{ label: 'required', options: { required: true } },
	])('is a text input when $label is set [cbx-831]', ({ options }) => {
		it('has no type attribute', async () => {
			await mount(options);
			expect(hiddenInput().hasAttribute('type')).toBe(false);
		});
	});
});

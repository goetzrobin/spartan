import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnSelectItemToString, BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

interface Country {
	readonly country: string;
	readonly code: string;
}

const COUNTRIES: readonly Country[] = [
	{ country: 'United States', code: 'US' },
	{ country: 'Canada', code: 'CA' },
	{ country: 'Australia', code: 'AU' },
];

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form id="external-form" data-testid="form" (submit)="submitted($event)">
			<button type="submit" data-testid="submit">Submit</button>
		</form>
		<div
			brnSelect
			[id]="id()"
			[name]="name()"
			[form]="form()"
			[autoComplete]="autoComplete()"
			[defaultValue]="initial()"
			[itemToStringLabel]="itemToStringLabel()"
			[itemToStringValue]="itemToStringValue()"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of countries; track item.code) {
					<div brnSelectItem [value]="item">{{ item.country }}</div>
				}
			</div>
		</div>
	`,
})
class FormHost {
	public readonly countries = COUNTRIES;
	public readonly id = signal<string | undefined>(undefined);
	public readonly name = signal<string | undefined>(undefined);
	public readonly form = signal<string | undefined>(undefined);
	public readonly autoComplete = signal<string | undefined>(undefined);
	public readonly initial = signal<unknown>(null);
	public readonly itemToStringLabel = signal<BrnSelectItemToString | undefined>(undefined);
	public readonly itemToStringValue = signal<BrnSelectItemToString | undefined>(undefined);
	public readonly submissions: (FormDataEntryValue | null)[] = [];

	public submitted(event: SubmitEvent): void {
		event.preventDefault();
		if (event.target instanceof HTMLFormElement) this.submissions.push(new FormData(event.target).get('country'));
	}
}

type Fixture = ComponentFixture<FormHost>;

async function render(setup: (host: FormHost) => void): Promise<Fixture> {
	const fixture = TestBed.createComponent(FormHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function hiddenInput(): HTMLInputElement {
	const input = document.querySelector('brn-select-inputs input');
	if (!(input instanceof HTMLInputElement)) throw new Error('Select form spec: the select rendered no hidden input.');
	return input;
}

const byCountry = (item: Country): string => item.country;
const byCode = (item: Country): string => item.code;

describe('<Select.Root /> hidden input', () => {
	it('uses itemToStringValue for form submission [sel-193]', async () => {
		await render((host) => {
			host.name.set('country');
			host.initial.set(COUNTRIES[0]);
			host.itemToStringLabel.set(byCountry as BrnSelectItemToString);
			host.itemToStringValue.set(byCode as BrnSelectItemToString);
		});

		expect(hiddenInput().value).toBe('US');
	});

	it('redirects focus to the trigger when the hidden input is focused [sel-206]', async () => {
		const fixture = await render((host) => host.name.set('select'));

		hiddenInput().focus();

		await until(fixture, () => {
			expect(document.activeElement).toBe(get('trigger'));
		});
	});

	it('should pass autoComplete to the hidden input [sel-207]', async () => {
		await render((host) => {
			host.name.set('country');
			host.autoComplete.set('country');
		});

		expect(hiddenInput().getAttribute('name')).toBe('country');
		expect(hiddenInput().getAttribute('autocomplete')).toBe('country');
	});

	describe('prop: id', () => {
		it('sets a hidden input id when name is not provided [sel-251]', async () => {
			await render((host) => host.id.set('test-id'));

			expect(hiddenInput().getAttribute('id')).toBe('test-id-hidden-input');
			expect(hiddenInput().hasAttribute('name')).toBe(false);
		});

		it('does not set a hidden input id when name is provided [sel-252]', async () => {
			await render((host) => {
				host.id.set('test-id');
				host.name.set('country');
			});

			expect(hiddenInput().getAttribute('name')).toBe('country');
			expect(hiddenInput().hasAttribute('id')).toBe(false);
		});
	});

	describe('Form', () => {
		it('submits to an external form when `form` is provided [sel-259]', async () => {
			const fixture = await render((host) => {
				host.name.set('country');
				host.form.set('external-form');
				host.initial.set(COUNTRIES[0]);
				host.itemToStringValue.set(byCode as BrnSelectItemToString);
			});

			get('submit').click();
			await settle(fixture);

			expect(fixture.componentInstance.submissions).toEqual(['US']);
		});
	});
});

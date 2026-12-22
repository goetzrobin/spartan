import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnSelectItemToString, type BrnSelectItemsMounted, BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

interface Option {
	readonly value: unknown;
	readonly text: string;
}

interface Country {
	readonly country: string;
	readonly code: string;
}

const COUNTRIES: readonly Country[] = [
	{ country: 'United States', code: 'US' },
	{ country: 'Canada', code: 'CA' },
];

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[name]="name()"
			[multiple]="multiple()"
			[defaultValue]="initial()"
			[defaultOpen]="defaultOpen()"
			[itemsMounted]="itemsMounted()"
			[itemToStringLabel]="itemToStringLabel()"
			[itemToStringValue]="itemToStringValue()"
			(valueChange)="changes.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of options(); track $index) {
					<div brnSelectItem [value]="item.value">{{ item.text }}</div>
				}
			</div>
		</div>
	`,
})
class AutofillHost {
	public readonly name = signal('select');
	public readonly multiple = signal(false);
	public readonly initial = signal<unknown>(null);
	public readonly defaultOpen = signal(false);
	public readonly itemsMounted = signal<BrnSelectItemsMounted | undefined>(undefined);
	public readonly itemToStringLabel = signal<BrnSelectItemToString | undefined>(undefined);
	public readonly itemToStringValue = signal<BrnSelectItemToString | undefined>(undefined);
	public readonly options = signal<readonly Option[]>([
		{ value: 'a', text: 'a' },
		{ value: 'b', text: 'b' },
	]);
	public readonly changes: unknown[] = [];
}

type Fixture = ComponentFixture<AutofillHost>;

async function render(setup: (host: AutofillHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(AutofillHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function hiddenInput(): HTMLInputElement {
	const input = document.querySelector('brn-select-inputs input');
	if (!(input instanceof HTMLInputElement))
		throw new Error('Select autofill spec: the select rendered no hidden input.');
	return input;
}

function autofill(value: string): void {
	const input = hiddenInput();
	input.value = value;
	input.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
}

function option(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(candidate) => candidate.checkVisibility() && (candidate.textContent ?? '').trim() === name,
	);
	if (found === undefined) throw new Error(`Select autofill spec: no visible option named "${name}".`);
	return found;
}

async function expectSelectedAfterOpening(fixture: Fixture, name: string): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(option(name).getAttribute('data-selected')).toBe('');
	});
}

const countryOptions = COUNTRIES.map((country) => ({ value: country, text: country.country }));
const byCountry = ((item: Country) => item.country) as BrnSelectItemToString;
const byCode = ((item: Country) => item.code) as BrnSelectItemToString;

describe('<Select.Root /> browser autofill', () => {
	it('should handle browser autofill [sel-203]', async () => {
		const fixture = await render();

		expect(hiddenInput().getAttribute('name')).toBe('select');
		autofill('b');
		await settle(fixture);

		await expectSelectedAfterOpening(fixture, 'b');
	});

	it('ignores browser autofill in multiple mode [sel-204]', async () => {
		const fixture = await render((host) => host.multiple.set(true));

		autofill('b');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('leaves the value untouched when autofill matches no item [sel-205]', async () => {
		const fixture = await render((host) => host.initial.set('a'));

		autofill('not-an-option');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect((get('trigger').textContent ?? '').trim()).toBe('a');
	});

	it('emits valueChange when autofill matches the value the select already holds', async () => {
		const fixture = await render((host) => host.initial.set('a'));

		autofill('a');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual(['a']);
	});

	it('should handle browser autofill with object values [sel-208]', async () => {
		const fixture = await render((host) => {
			host.name.set('country');
			host.options.set(countryOptions);
			host.itemToStringLabel.set(byCountry);
			host.itemToStringValue.set(byCode);
		});

		expect(hiddenInput().getAttribute('name')).toBe('country');
		autofill('CA');
		await settle(fixture);

		await expectSelectedAfterOpening(fixture, 'Canada');
	});

	it('should handle browser autofill with object values when autofill uses the label [sel-209]', async () => {
		const fixture = await render((host) => {
			host.name.set('country');
			host.options.set(countryOptions);
			host.itemToStringLabel.set(byCountry);
			host.itemToStringValue.set(byCode);
		});

		expect(hiddenInput().getAttribute('name')).toBe('country');
		autofill('Canada');
		await settle(fixture);

		await expectSelectedAfterOpening(fixture, 'Canada');
	});

	it('matches browser autofill against an item rendered label for primitive values regardless of case [sel-210]', async () => {
		const fixture = await render((host) => {
			host.name.set('country');
			host.options.set([
				{ value: 'US', text: 'United States' },
				{ value: 'CA', text: 'Canada' },
			]);
		});

		autofill('canada');
		await settle(fixture);

		await expectSelectedAfterOpening(fixture, 'Canada');
	});

	it('matches browser autofill by serialized value before an earlier rendered label [sel-211]', async () => {
		const fixture = await render((host) => {
			host.name.set('country');
			host.options.set([
				{ value: 'CA', text: 'US' },
				{ value: 'US', text: 'United States' },
			]);
		});

		autofill('US');
		await settle(fixture);

		await expectSelectedAfterOpening(fixture, 'United States');
		expect(option('US').hasAttribute('data-selected')).toBe(false);
	});

	it('matches browser autofill when an earlier item has no rendered label [sel-212]', async () => {
		const fixture = await render((host) => {
			host.name.set('country');
			host.options.set([
				{ value: 'US', text: '' },
				{ value: 'CA', text: 'Canada' },
			]);
		});

		autofill('Canada');
		await settle(fixture);

		await expectSelectedAfterOpening(fixture, 'Canada');
	});
});

describe('<Select.Root /> prop: itemsMounted and browser autofill', () => {
	it('on-focus: mounts the items for the autofill, hidden, without opening the popup', async () => {
		const fixture = await render();
		expect(document.querySelectorAll('[role="option"]').length).toBe(0);

		autofill('b');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual(['b']);
		const options = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
		expect(options.length).toBe(2);
		expect(options.some((item) => item.checkVisibility())).toBe(false);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});

	it('always: matches the autofill against items that were mounted from the start', async () => {
		const fixture = await render((host) => host.itemsMounted.set('always'));
		expect(document.querySelectorAll('[role="option"]').length).toBe(2);

		autofill('b');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual(['b']);
	});

	it('on-open: a closed select has no items to match, so the autofill changes nothing', async () => {
		const fixture = await render((host) => host.itemsMounted.set('on-open'));

		autofill('b');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(document.querySelectorAll('[role="option"]').length).toBe(0);
	});

	it('on-focus: keeps an autofill that arrives before the items exist and applies it when the popup mounts', async () => {
		const fixture = TestBed.createComponent(AutofillHost);
		fixture.componentInstance.defaultOpen.set(true);
		fixture.detectChanges();
		expect(document.querySelectorAll('[role="option"]').length).toBe(0);

		autofill('b');
		await settle(fixture);

		expect(document.querySelectorAll('[role="option"]').length).toBe(2);
		expect(fixture.componentInstance.changes).toEqual(['b']);
	});
});

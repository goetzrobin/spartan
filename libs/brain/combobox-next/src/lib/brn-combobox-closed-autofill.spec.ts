import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { input, settle, until, visibleOptions } from './brn-combobox-testing.test';

interface Country {
	readonly country: string;
	readonly code: string;
}

const COUNTRIES: readonly Country[] = [
	{ country: 'United States', code: 'US' },
	{ country: 'Canada', code: 'CA' },
];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox name="test" [defaultOpen]="open" (valueChange)="values.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items(); track item.value) {
						<div brnComboboxItem [value]="item.value">{{ item.label }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PrimitiveHost {
	public open = false;
	public readonly items = signal<readonly { value: string; label: string }[]>([
		{ value: 'a', label: 'a' },
		{ value: 'b', label: 'b' },
		{ value: 'c', label: 'c' },
	]);
	public readonly values: unknown[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			name="country"
			defaultOpen
			[itemToStringLabel]="label"
			[itemToStringValue]="code"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of countries; track item.code) {
						<div brnComboboxItem [value]="item">{{ item.country }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ObjectHost {
	public readonly countries = COUNTRIES;
	public readonly label = (item: Country) => item.country;
	public readonly code = (item: Country) => item.code;
	public readonly values: unknown[] = [];
}

function hiddenControl(): HTMLInputElement {
	const control = document.querySelector<HTMLInputElement>('input[aria-hidden="true"]');
	if (control === null) throw new Error('no hidden control');
	return control;
}

function autofill(value: string): void {
	const control = hiddenControl();
	control.value = value;
	control.dispatchEvent(new Event('input', { bubbles: true }));
}

function option(name: string): HTMLElement {
	const found = visibleOptions().find((element) => element.textContent?.trim() === name);
	if (found === undefined) throw new Error(`no visible option "${name}"`);
	return found;
}

describe('BrnCombobox browser autofill while closed', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function create<T>(type: new () => T, setup: (host: T) => void = () => undefined): Promise<T> {
		const created = TestBed.createComponent(type);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created.componentInstance;
	}

	async function openedByClick(): Promise<void> {
		await userEvent.click(input());
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')?.closest('[data-open]')).not.toBeNull();
		});
	}

	it('shows all items when opening after browser autofill [cbx-391]', async () => {
		await create(PrimitiveHost);
		autofill('b');
		await settle(fixture);
		await openedByClick();
		expect(visibleOptions().map((element) => element.textContent?.trim())).toEqual(['a', 'b', 'c']);
	});

	it('should handle browser autofill with object values [cbx-393]', async () => {
		await create(ObjectHost);
		autofill('CA');
		await settle(fixture);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(option('Canada').getAttribute('aria-selected')).toBe('true');
		});
	});

	it('should handle browser autofill with object values when autofill uses the label [cbx-394]', async () => {
		const host = await create(ObjectHost);
		autofill('Canada');
		await settle(fixture);
		expect(host.values).toEqual([{ country: 'Canada', code: 'CA' }]);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(option('Canada').getAttribute('aria-selected')).toBe('true');
		});
	});

	it('matches browser autofill against an item rendered label for primitive values regardless of case [cbx-395]', async () => {
		await create(PrimitiveHost, (setup) =>
			setup.items.set([
				{ value: 'US', label: 'United States' },
				{ value: 'CA', label: 'Canada' },
			]),
		);
		autofill('canada');
		await settle(fixture);
		await openedByClick();
		expect(option('Canada').getAttribute('aria-selected')).toBe('true');
	});

	it('matches browser autofill by serialized value before an earlier rendered label [cbx-396]', async () => {
		await create(PrimitiveHost, (setup) =>
			setup.items.set([
				{ value: 'CA', label: 'US' },
				{ value: 'US', label: 'United States' },
			]),
		);
		autofill('US');
		await settle(fixture);
		await openedByClick();
		expect(option('United States').getAttribute('aria-selected')).toBe('true');
		expect(option('US').getAttribute('aria-selected')).toBe('false');
	});

	it('matches browser autofill when an earlier item has no rendered label [cbx-397]', async () => {
		await create(PrimitiveHost, (setup) =>
			setup.items.set([
				{ value: 'US', label: '' },
				{ value: 'CA', label: 'Canada' },
			]),
		);
		autofill('Canada');
		await settle(fixture);
		await openedByClick();
		expect(option('Canada').getAttribute('aria-selected')).toBe('true');
	});

	it('mounts the closed list on autofill and writes a serialized match before anything opens', async () => {
		const host = await create(PrimitiveHost);
		expect(document.querySelectorAll('[role="option"]')).toHaveLength(0);
		autofill('b');
		await until(fixture, () => {
			expect(host.values).toEqual(['b']);
		});
		expect(document.querySelector('[role="listbox"]')?.closest('[data-open]') ?? null).toBeNull();
	});

	it('should not auto-close during browser autofill [cbx-318]', async () => {
		await create(PrimitiveHost, (setup) => (setup.open = true));
		expect(document.querySelector('[role="listbox"]')).not.toBeNull();
		autofill('a');
		await settle(fixture);
		expect(document.querySelector('[role="listbox"]')).not.toBeNull();
	});
});

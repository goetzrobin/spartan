import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { settle } from './brn-combobox-testing.test';

interface Country {
	readonly value: string;
	readonly label: string;
}

interface CodedCountry {
	readonly code: string;
	readonly name: string;
}

const COUNTRIES: readonly Country[] = [
	{ value: 'US', label: 'United States' },
	{ value: 'CA', label: 'Canada' },
	{ value: 'AU', label: 'Australia' },
];

const CODED: readonly CodedCountry[] = [
	{ code: 'US', name: 'United States' },
	{ code: 'CA', name: 'Canada' },
	{ code: 'AU', name: 'Australia' },
];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[name]="name()"
			[items]="items"
			[itemToStringLabel]="toLabel"
			[multiple]="multiple()"
			[defaultValue]="initial()"
		>
			<input brnComboboxInput />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items; track item.value) {
						<div brnComboboxItem [value]="item">{{ item.label }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class CountryHost {
	public readonly items = COUNTRIES;
	public readonly name = signal('country');
	public readonly multiple = signal(false);
	public readonly initial = signal<unknown>(null);
	public readonly toLabel = (item: unknown): string => COUNTRIES.find((country) => country === item)?.label ?? '';
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			name="country"
			[items]="items"
			[itemToStringLabel]="toLabel"
			[itemToStringValue]="toValue"
			[defaultValue]="items[0]"
		>
			<input brnComboboxInput />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items; track item.code) {
						<div brnComboboxItem [value]="item">{{ item.name }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class CodedHost {
	public readonly items = CODED;
	public readonly toLabel = (item: unknown): string => CODED.find((country) => country === item)?.name ?? '';
	public readonly toValue = (item: unknown): string => CODED.find((country) => country === item)?.code ?? '';
}

function named(name: string): HTMLInputElement[] {
	return [...document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)];
}

describe('ComboboxRoot.test.tsx form serialisation on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('serializes {value,label} objects using their value field [cbx-578]', async () => {
		const created = TestBed.createComponent(CountryHost);
		fixture = created;
		created.componentInstance.initial.set(COUNTRIES[1]);
		await settle(fixture);
		const hidden = [...document.querySelectorAll('input')].find((element) => element.value === 'CA');
		expect(hidden?.tagName).toBe('INPUT');
		expect(hidden?.getAttribute('name')).toBe('country');
	});

	it('serializes multiple {value,label} objects into multiple hidden inputs [cbx-579]', async () => {
		const created = TestBed.createComponent(CountryHost);
		fixture = created;
		const values = [COUNTRIES[0], COUNTRIES[2]];
		created.componentInstance.name.set('countries');
		created.componentInstance.multiple.set(true);
		created.componentInstance.initial.set(values);
		await settle(fixture);
		const inputs = named('countries');
		expect(inputs).toHaveLength(values.length);
		expect(inputs.map((element) => element.value)).toEqual(['US', 'AU']);
	});

	it('falls back to itemToStringValue when object lacks value [cbx-580]', async () => {
		fixture = TestBed.createComponent(CodedHost);
		await settle(fixture);
		expect(named('country')[0]?.value).toBe('US');
	});
});

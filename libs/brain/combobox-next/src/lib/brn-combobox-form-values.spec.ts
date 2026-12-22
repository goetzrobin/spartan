import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports, type BrnFormSubmitDetails } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, until } from './brn-combobox-testing.test';

interface Country {
	readonly code: string;
	readonly label: string;
}

const COUNTRIES: readonly Country[] = [
	{ code: 'US', label: 'United States' },
	{ code: 'CA', label: 'Canada' },
];

interface SubmitRecord {
	readonly submits: Readonly<Record<string, unknown>>[];
	submitted(details: BrnFormSubmitDetails): void;
}

function submitRecord(): SubmitRecord {
	const submits: Readonly<Record<string, unknown>>[] = [];
	return {
		submits,
		submitted: (details) => {
			submits.push(details.values);
		},
	};
}

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (formSubmit)="record.submitted($event)">
			<div brnField name="country">
				<div
					brnCombobox
					[items]="items"
					[itemToStringLabel]="toLabel"
					[itemToStringValue]="toValue"
					[defaultValue]="items[0]"
				>
					<input brnComboboxInput />
					<div brnComboboxPopup *brnComboboxPortal>
						<div brnComboboxList>
							@for (item of items; track item.code) {
								<div brnComboboxItem [value]="item">{{ item.label }}</div>
							}
						</div>
					</div>
				</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class StringValueHost {
	public readonly record = submitRecord();
	public readonly items = COUNTRIES;
	public readonly toLabel = (item: Country): string => item.label;
	public readonly toValue = (item: Country): string => item.code;
}

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (formSubmit)="record.submitted($event)">
			<div brnField name="country">
				<div brnCombobox required>
					<input brnComboboxInput brnFieldControl data-testid="input" />
					<div brnComboboxPopup *brnComboboxPortal>
						<div brnComboboxList>
							<div brnComboboxItem value="France" data-testid="france">France</div>
							<div brnComboboxItem value="Germany">Germany</div>
						</div>
					</div>
				</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class FieldInputHost {
	public readonly record = submitRecord();
}

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (formSubmit)="record.submitted($event)">
			<div brnField name="country">
				<div brnCombobox required>
					<button brnComboboxTrigger data-testid="trigger">Country</button>
					<div brnComboboxPopup *brnComboboxPortal>
						<input brnComboboxInput brnFieldControl data-testid="input" />
						<div brnComboboxList>
							<div brnComboboxItem value="France" data-testid="france">France</div>
							<div brnComboboxItem value="Germany">Germany</div>
						</div>
					</div>
				</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class PopupFieldInputHost {
	public readonly record = submitRecord();
}

describe('ComboboxRoot.test.tsx form values on the rewrite', () => {
	let fixture: ComponentFixture<{ readonly record: SubmitRecord }>;

	afterEach(() => {
		fixture.destroy();
	});

	it('submits stringified value to onFormSubmit when itemToStringValue is provided [cbx-575]', async () => {
		fixture = TestBed.createComponent(StringValueHost);
		await settle(fixture);
		await userEvent.click(get('submit'));
		await settle(fixture);
		expect(fixture.componentInstance.record.submits).toEqual([{ country: 'US' }]);
	});

	it('submits when input renders a field-aware input [cbx-583]', async () => {
		fixture = TestBed.createComponent(FieldInputHost);
		await settle(fixture);
		expect(get('input').getAttribute('name')).toBe('country');
		await userEvent.click(get('input'));
		await until(fixture, () => {
			expect(find('france')).not.toBeNull();
		});
		await userEvent.click(get('france'));
		await settle(fixture);
		await userEvent.click(get('submit'));
		await settle(fixture);
		expect(fixture.componentInstance.record.submits).toEqual([{ country: 'France' }]);
	});

	it('submits when input inside popup renders a field-aware input [cbx-584]', async () => {
		fixture = TestBed.createComponent(PopupFieldInputHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('input').checkVisibility()).toBe(true);
		});
		expect(get('input').hasAttribute('name')).toBe(false);
		await userEvent.click(get('france'));
		await settle(fixture);
		const hidden = document.querySelector<HTMLInputElement>('input[aria-hidden][name="country"]');
		expect(hidden?.type).toBe('text');
		expect(hidden?.value).toBe('France');
		await userEvent.click(get('submit'));
		await settle(fixture);
		expect(fixture.componentInstance.record.submits).toEqual([{ country: 'France' }]);
	});
});

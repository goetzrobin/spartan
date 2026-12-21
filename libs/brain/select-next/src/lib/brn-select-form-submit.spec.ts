import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports, type BrnFormSubmitDetails } from '@spartan-ng/brain/field-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports, type BrnSelectItemToString } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

interface Country {
	readonly country: string;
	readonly code: string;
}

const COUNTRIES: readonly Country[] = [
	{ country: 'United States', code: 'US' },
	{ country: 'Canada', code: 'CA' },
	{ country: 'Australia', code: 'AU' },
];

const byCountry = (item: Country): string => item.country;
const byCode = (item: Country): string => item.code;
const byUpperCode = (item: Country): string => item.code.toUpperCase();

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			name="countries"
			multiple
			[defaultValue]="[countries[0], countries[1]]"
			[itemToStringLabel]="itemToStringLabel()"
			[itemToStringValue]="itemToStringValue()"
		>
			<button brnSelectTrigger><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of countries; track item.code) {
					<div brnSelectItem [value]="item">{{ item.country }}</div>
				}
			</div>
		</div>
	`,
})
class MultipleSubmissionHost {
	public readonly countries = COUNTRIES;
	public readonly itemToStringLabel = signal<BrnSelectItemToString | undefined>(byCountry as BrnSelectItemToString);
	public readonly itemToStringValue = signal<BrnSelectItemToString>(byCode as BrnSelectItemToString);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form id="external-form" (submit)="submitted($event)">
			<button type="submit" data-testid="submit">Submit</button>
		</form>
		<div brnSelect multiple name="countries" form="external-form" [value]="['US', 'CA']">
			<button brnSelectTrigger><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="US">United States</div>
				<div brnSelectItem value="CA">Canada</div>
				<div brnSelectItem value="AU">Australia</div>
			</div>
		</div>
	`,
})
class ExternalMultipleHost {
	public readonly submissions: FormDataEntryValue[][] = [];

	public submitted(event: SubmitEvent): void {
		event.preventDefault();
		if (event.target instanceof HTMLFormElement) this.submissions.push(new FormData(event.target).getAll('countries'));
	}
}

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField name="field-select">
			<div brnSelect>
				<button brnSelectTrigger><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal>
					<div brnSelectItem value="a">a</div>
					<div brnSelectItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class FieldNameHost {}

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div
				brnSelect
				[value]="value()"
				[itemToStringLabel]="itemToStringLabel()"
				[itemToStringValue]="itemToStringValue()"
			>
				<button brnSelectTrigger data-testid="trigger" aria-label="Value"></button>
				<div brnSelectPopup *brnSelectPortal>
					<div brnSelectItem [value]="empty()">Select</div>
					<div brnSelectItem value="1">Option 1</div>
				</div>
			</div>
		</div>
	`,
})
class EmptySerializationHost {
	public readonly value = signal<unknown>('');
	public readonly empty = signal<unknown>('');
	public readonly itemToStringLabel = signal<BrnSelectItemToString | undefined>(undefined);
	public readonly itemToStringValue = signal<BrnSelectItemToString | undefined>(undefined);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect name="country" [value]="items[1]">
			<button brnSelectTrigger><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of items; track item.value) {
					<div brnSelectItem [value]="item">{{ item.label }}</div>
				}
			</div>
		</div>
	`,
})
class LabelValueHost {
	public readonly items = [
		{ label: 'United States', value: 'US' },
		{ label: 'Canada', value: 'CA' },
	];
}

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (formSubmit)="submissions.push($event)">
			<div brnField name="country">
				<div brnSelect [defaultValue]="countries[0]" [itemToStringLabel]="byCountry" [itemToStringValue]="byCode">
					<button brnSelectTrigger><brn-select-value /></button>
					<div brnSelectPopup *brnSelectPortal>
						<div brnSelectItem [value]="countries[0]">United States</div>
						<div brnSelectItem [value]="countries[1]">Canada</div>
					</div>
				</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class FieldSubmitHost {
	public readonly countries = COUNTRIES;
	public readonly byCountry = byCountry as BrnSelectItemToString;
	public readonly byCode = byCode as BrnSelectItemToString;
	public readonly submissions: BrnFormSubmitDetails[] = [];
}

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm>
			<div brnField name="test">
				<div brnSelect required>
					<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				</div>
				<div brnFieldError match="valueMissing" data-testid="error">required</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class ValidationHost {}

async function render<Host>(host: new () => Host, setup: (host: Host) => void = () => undefined) {
	const fixture: ComponentFixture<Host> = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function inputsNamed(name: string): HTMLInputElement[] {
	return Array.from(document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`));
}

describe('SelectRoot.test.tsx form submission on the rewrite', () => {
	it('uses itemToStringValue for multiple selection form submission [sel-194]', async () => {
		await render(MultipleSubmissionHost);

		const inputs = inputsNamed('countries');
		expect(inputs).toHaveLength(2);
		expect(inputs[0]?.value).toBe('US');
		expect(inputs[1]?.value).toBe('CA');
	});

	it('does not invoke itemToStringValue with the value array in multiple mode [sel-195]', async () => {
		await render(MultipleSubmissionHost, (host) => {
			host.itemToStringLabel.set(undefined);
			host.itemToStringValue.set(byUpperCode as BrnSelectItemToString);
		});

		expect(inputsNamed('countries')).toHaveLength(2);
	});

	it('should receive name prop from Field.Root [sel-255]', async () => {
		await render(FieldNameHost);

		const input = document.querySelector<HTMLInputElement>('brn-select-inputs input');
		expect(input?.getAttribute('name')).toBe('field-select');
	});

	it('submits multiple values to an external form when `form` is provided [sel-260]', async () => {
		const fixture = await render(ExternalMultipleHost);

		get('submit').click();
		await settle(fixture);

		expect(fixture.componentInstance.submissions).toEqual([['US', 'CA']]);
	});

	it('does not add [data-filled] attribute when single value serializes to empty string [sel-268]', async () => {
		await render(EmptySerializationHost);

		expect(get('trigger').hasAttribute('data-filled')).toBe(false);
	});

	it('does not add [data-filled] attribute when a non-string value serializes to empty string [sel-269]', async () => {
		const emptyValue = { id: 1, label: 'Empty option' };
		await render(EmptySerializationHost, (host) => {
			host.value.set(emptyValue);
			host.empty.set(emptyValue);
			host.itemToStringLabel.set(((item: { label: string }) => item.label) as BrnSelectItemToString);
			host.itemToStringValue.set((() => '') as BrnSelectItemToString);
		});

		expect(get('trigger').hasAttribute('data-filled')).toBe(false);
	});

	it('falls back to label/value properties when functions are not provided [sel-401]', async () => {
		await render(LabelValueHost);

		expect(get('value').textContent?.trim()).toBe('Canada');
		expect(document.querySelector<HTMLInputElement>('brn-select-inputs input')?.value).toBe('CA');
	});

	it('submits stringified value to onFormSubmit when itemToStringValue is provided [sel-258]', async () => {
		const fixture = await render(FieldSubmitHost);

		await userEvent.click(get('submit'));
		await settle(fixture);

		const { submissions } = fixture.componentInstance;
		expect(submissions).toHaveLength(1);
		expect(submissions[0]?.values).toEqual({ country: 'US' });
	});

	it('triggers native HTML validation on submit [sel-261]', async () => {
		const fixture = await render(ValidationHost);
		expect(find('error')?.checkVisibility() ?? false).toBe(false);

		await userEvent.click(get('submit'));

		await until(fixture, () => {
			expect(find('error')?.checkVisibility()).toBe(true);
			expect(find('error')?.textContent?.trim()).toBe('required');
		});
	});
});

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onChange" [validate]="validate">
			<div brnCombobox name="country">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxPopup *brnComboboxPortal>
					<div brnComboboxList>
						<div brnComboboxItem value="US">United States</div>
						<div brnComboboxItem value="CA">Canada</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ValidateHost {
	public readonly validated: unknown[] = [];
	public readonly validate = (value: unknown): string | null => {
		this.validated.push(value);
		return value === 'CA' ? null : 'error';
	};
}

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="{ country: 'server error' }">
			<div brnField name="country">
				<div brnCombobox (valueChangeDetails)="cancel($event)">
					<button brnComboboxTrigger data-testid="trigger">Open</button>
					<div brnComboboxPopup *brnComboboxPortal>
						<input brnComboboxInput />
						<div brnComboboxList>
							<div brnComboboxItem value="US">United States</div>
							<div brnComboboxItem value="CA">Canada</div>
						</div>
					</div>
				</div>
				<div brnFieldError data-testid="error"></div>
			</div>
		</form>
	`,
})
class CanceledFormHost {
	public cancel(details: BrnFormControlChangeDetails<unknown>): void {
		details.cancel();
	}
}

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnCombobox name="country" (valueChangeDetails)="cancel($event)">
				<button brnComboboxTrigger data-testid="trigger">Open</button>
				<div brnComboboxPopup *brnComboboxPortal>
					<input brnComboboxInput />
					<div brnComboboxList>
						<div brnComboboxItem value="US">United States</div>
						<div brnComboboxItem value="CA">Canada</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class CanceledHost {
	public cancel(details: BrnFormControlChangeDetails<unknown>): void {
		details.cancel();
	}
}

function hidden(): HTMLInputElement {
	const named = document.querySelector<HTMLInputElement>('input[name="country"]');
	if (named === null) throw new Error('no hidden input named country');
	return named;
}

function autofill(value: string): void {
	const element = hidden();
	element.value = value;
	element.dispatchEvent(new InputEvent('input', { bubbles: true }));
}

describe('ComboboxRoot.test.tsx autofill and the Field on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('marks the field dirty and validates after successful autofill [cbx-400]', async () => {
		const created = TestBed.createComponent(ValidateHost);
		fixture = created;
		await settle(fixture);
		expect(get('input').hasAttribute('data-dirty')).toBe(false);
		autofill('CA');
		await until(fixture, () => {
			expect(created.componentInstance.validated.length).toBeGreaterThan(0);
		});
		expect(created.componentInstance.validated.at(-1)).toBe('CA');
		await until(fixture, () => {
			expect(get('input').hasAttribute('data-dirty')).toBe(true);
		});
	});

	it('does not update field state when autofill is canceled [cbx-401]', async () => {
		fixture = TestBed.createComponent(CanceledFormHost);
		await settle(fixture);
		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);
		expect(get('error').textContent.trim()).toBe('server error');
		autofill('CA');
		await settle(fixture);
		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);
		expect(get('error').textContent.trim()).toBe('server error');
	});

	it('does not mark the field dirty when input autofill is canceled [cbx-402]', async () => {
		fixture = TestBed.createComponent(CanceledHost);
		await settle(fixture);
		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);
		autofill('CA');
		await settle(fixture);
		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);
	});
});

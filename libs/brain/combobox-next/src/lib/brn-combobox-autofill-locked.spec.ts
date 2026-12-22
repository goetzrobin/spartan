import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { find, input, settle } from './brn-combobox-testing.test';

type Lock = 'readOnly' | 'disabled';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			name="test"
			[readOnly]="lock() === 'readOnly'"
			[disabled]="lock() === 'disabled'"
			(valueChange)="values.push($event)"
			(inputValueChange)="inputValues.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class OutsideFieldHost {
	public readonly lock = signal<Lock>('readOnly');
	public readonly values: unknown[] = [];
	public readonly inputValues: string[] = [];
}

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="{ test: 'test' }">
			<div brnField name="test">
				<div
					brnCombobox
					[readOnly]="lock() === 'readOnly'"
					[disabled]="lock() === 'disabled'"
					(valueChange)="values.push($event)"
					(inputValueChange)="inputValues.push($event)"
				>
					<input brnComboboxInput data-testid="input" />
					<div brnComboboxPopup *brnComboboxPortal>
						<div brnComboboxList>
							<div brnComboboxItem value="a">a</div>
							<div brnComboboxItem value="b">b</div>
						</div>
					</div>
				</div>
				<div brnFieldError data-testid="error"></div>
			</div>
		</form>
	`,
})
class InsideFieldHost {
	public readonly lock = signal<Lock>('readOnly');
	public readonly values: unknown[] = [];
	public readonly inputValues: string[] = [];
}

function errorText(): string | null {
	return find('error')?.textContent.trim() ?? null;
}

describe('ComboboxRoot.test.tsx autofill of a locked combobox on the rewrite', () => {
	let fixture: ComponentFixture<InsideFieldHost | OutsideFieldHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ lock: 'readOnly', label: 'inside Field', host: InsideFieldHost, error: 'test' },
		{ lock: 'disabled', label: 'inside Field', host: InsideFieldHost, error: 'test' },
		{ lock: 'readOnly', label: 'outside Field', host: OutsideFieldHost, error: null },
		{ lock: 'disabled', label: 'outside Field', host: OutsideFieldHost, error: null },
	] as const)('ignores hidden-input autofill when $lock $label [cbx-390]', async ({ lock, host, error }) => {
		fixture = TestBed.createComponent<InsideFieldHost | OutsideFieldHost>(host);
		fixture.componentInstance.lock.set(lock);
		await settle(fixture);
		const hidden = document.querySelector<HTMLInputElement>('input[name="test"]');
		if (hidden === null) throw new Error('no hidden input named test');
		expect(hidden.value).toBe('');
		expect(errorText()).toBe(error);
		hidden.value = 'b';
		hidden.dispatchEvent(new InputEvent('input', { bubbles: true }));
		await settle(fixture);
		expect(fixture.componentInstance.values).toEqual([]);
		expect(fixture.componentInstance.inputValues).toEqual([]);
		expect(input().value).toBe('');
		expect(hidden.value).toBe('');
		expect(errorText()).toBe(error);
	});
});

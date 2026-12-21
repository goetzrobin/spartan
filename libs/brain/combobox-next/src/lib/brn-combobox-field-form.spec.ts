import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (submit)="submitted($event)">
			<div brnField name="combobox">
				<div brnCombobox required>
					<button brnComboboxTrigger data-testid="trigger">Open</button>
					<div brnComboboxPopup *brnComboboxPortal>
						<input brnComboboxInput data-testid="input" />
						<div brnComboboxList>
							<div brnComboboxItem value="a">a</div>
							<div brnComboboxItem value="b">b</div>
						</div>
					</div>
				</div>
				<div brnFieldError match="valueMissing" data-testid="error">required</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class PopupInputHost {
	public submits = 0;

	public submitted(event: Event): void {
		event.preventDefault();
		this.submits += 1;
	}
}

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField name="field-combobox">
			<div brnCombobox>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxPopup *brnComboboxPortal>
					<div brnComboboxList>
						<div brnComboboxItem value="a">a</div>
						<div brnComboboxItem value="b">b</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class FieldNameHost {}

describe('ComboboxRoot.test.tsx Field and Form on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('focuses trigger and surfaces errors when input is inside popup [cbx-582]', async () => {
		const created = TestBed.createComponent(PopupInputHost);
		fixture = created;
		await settle(fixture);
		expect(shownOnPage(find('error'))).toBe(false);
		await userEvent.click(get('submit'));
		expect(created.componentInstance.submits).toBe(0);
		await until(fixture, () => {
			expect(document.activeElement).toBe(get('trigger'));
		});
		expect(get('trigger').hasAttribute('data-invalid')).toBe(true);
		await until(fixture, () => {
			expect(shownOnPage(find('error'))).toBe(true);
		});
		expect(get('error').textContent.trim()).toBe('required');
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		expect(get('input').hasAttribute('data-invalid')).toBe(false);
	});

	it('should receive name prop from Field.Root [cbx-589]', async () => {
		fixture = TestBed.createComponent(FieldNameHost);
		await settle(fixture);
		const named = document.querySelectorAll('input[name="field-combobox"]');
		expect(named).toHaveLength(1);
		expect(named[0]).not.toBe(get('input'));
	});
});

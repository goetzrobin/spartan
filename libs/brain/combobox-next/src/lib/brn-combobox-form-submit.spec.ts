import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm>
			<div brnField name="test">
				<div brnCombobox required>
					<input brnComboboxInput data-testid="input" />
				</div>
				<div brnFieldError match="valueMissing" data-testid="error">required</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class RequiredHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted($event)">
			<div brnCombobox name="q" [items]="items" openOnInputClick>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxPopup *brnComboboxPortal>
					<div brnComboboxList data-testid="list">
						@for (item of items; track item) {
							<div brnComboboxItem [value]="item">{{ item }}</div>
						}
					</div>
				</div>
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class EnterSubmitHost {
	public readonly items = ['alpha', 'beta'];
	public submits = 0;

	public submitted(event: Event): void {
		event.preventDefault();
		this.submits += 1;
	}
}

describe('ComboboxRoot.test.tsx form submission on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('triggers native HTML validation on submit [cbx-581]', async () => {
		fixture = TestBed.createComponent(RequiredHost);
		await settle(fixture);
		expect(shownOnPage(find('error'))).toBe(false);
		await userEvent.click(get('submit'));
		await until(fixture, () => {
			expect(shownOnPage(find('error'))).toBe(true);
		});
		expect(get('error').textContent.trim()).toBe('required');
	});

	it('submits on Enter when no item is highlighted (does not prevent) [cbx-586]', async () => {
		const created = TestBed.createComponent(EnterSubmitHost);
		fixture = created;
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(created.componentInstance.submits).toBe(1);
	});

	it('prevents submit on Enter when an item is highlighted [cbx-587]', async () => {
		const created = TestBed.createComponent(EnterSubmitHost);
		fixture = created;
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(created.componentInstance.submits).toBe(0);
	});
});

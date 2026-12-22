import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until, wait } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple (valueChange)="value.set($any($event))">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="button">Toggle</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="dropdown">
				<div style="display: flex; gap: 24px" data-testid="toolbar">
					<button type="button" (click)="resets.set(resets() + 1)" data-testid="reset">Reset selection</button>
					<button type="button" data-testid="only-selected">Show only selected</button>
				</div>
				<p data-testid="note">Pick a fruit</p>
				<input data-testid="field" aria-label="Note" />
				<input type="checkbox" data-testid="checkbox" aria-label="Only in stock" />
				<div brnComboboxList>
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option" [attr.data-testid]="'option-' + option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
		<button type="button" data-testid="outside" style="position: fixed; right: 0; bottom: 0">Outside</button>
	`,
})
class DropdownPressHost {
	public readonly value = signal<unknown>([]);
	public readonly resets = signal(0);
	public readonly options = ['Apple', 'Banana', 'Cherry'];
}

describe('combobox-dropdown-press.test.ts on the rewrite', () => {
	let fixture: ComponentFixture<DropdownPressHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function open(): Promise<HTMLInputElement> {
		fixture = TestBed.createComponent(DropdownPressHost);
		await settle(fixture);
		await userEvent.click(get('button'));
		await until(fixture, () => {
			expect(find('dropdown')).not.toBeNull();
			expect(document.activeElement).toBe(input());
		});
		return input();
	}

	async function expectOpenAfterASettle(): Promise<void> {
		await wait(50);
		await settle(fixture);
		expect(shownOnPage(find('dropdown'))).toBe(true);
	}

	it('stays open and keeps focus on the input when non-focusable content is pressed [ngcbx-74]', async () => {
		const field = await open();
		await userEvent.click(get('note'));
		await expectOpenAfterASettle();
		expect(document.activeElement).toBe(field);
		const before = field.getAttribute('aria-activedescendant');
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			const after = field.getAttribute('aria-activedescendant');
			expect(after).toBeTruthy();
			expect(after).not.toBe(before);
		});
	});

	it('runs a button and stays open, with focus still on the input [ngcbx-76]', async () => {
		const field = await open();
		await userEvent.click(get('reset'));
		await expectOpenAfterASettle();
		expect(fixture.componentInstance.resets()).toBe(1);
		expect(document.activeElement).toBe(field);
	});

	it('keeps focus on the input when an option is pressed [ngcbx-77]', async () => {
		const field = await open();
		await userEvent.click(get('option-Banana'));
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toEqual(['Banana']);
		});
		expect(document.activeElement).toBe(field);
	});

	it('lets a text field inside the dropdown take focus [ngcbx-79]', async () => {
		await open();
		await userEvent.click(get('field'));
		await expectOpenAfterASettle();
		expect(document.activeElement).toBe(get('field'));
	});

	it('still closes on an outside click [ngcbx-83]', async () => {
		await open();
		await userEvent.click(get('outside'));
		await until(fixture, () => {
			expect(shownOnPage(find('dropdown'))).toBe(false);
		});
	});
});

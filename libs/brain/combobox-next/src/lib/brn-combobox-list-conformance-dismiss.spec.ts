import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import {
	expectNothingCommitted,
	hoverItem,
	navigateTo,
	openWithKeyboard,
	openWithMouse,
	renderList,
	shown,
	waitForClosed,
} from './brn-combobox-list-testing.test';
import { find, get, settle, until } from './brn-combobox-testing.test';

const ITEMS = ['Item 0', 'Item 1', 'Item 2'];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted($event)">
			<div brnCombobox>
				<input brnComboboxInput data-testid="trigger" />
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					<div brnComboboxList>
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
class FormHost {
	public readonly items = ITEMS;
	public readonly submits: Event[] = [];

	protected submitted(event: Event): void {
		event.preventDefault();
		this.submits.push(event);
	}
}

@Component({
	imports: [BrnComboboxImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container brnDialog [defaultOpen]="true">
			<div brnDialogPopup *brnDialogPortal data-testid="dialog">
				<div brnCombobox>
					<input brnComboboxInput data-testid="trigger" />
					<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
						<div brnComboboxList>
							@for (item of items; track item) {
								<div brnComboboxItem [value]="item">{{ item }}</div>
							}
						</div>
					</div>
				</div>
			</div>
		</ng-container>
	`,
})
class DialogHost {
	public readonly items = ITEMS;
}

describe('ComboboxRoot.test.tsx › popupListConformanceTests › dismissal and forms', () => {
	it('does not submit a surrounding form [cbx-808]', async () => {
		const fixture = TestBed.createComponent(FormHost);
		await settle(fixture);
		await openWithMouse(fixture);
		await userEvent.keyboard('{Escape}');
		await waitForClosed(fixture);
		const start = await openWithKeyboard(fixture);
		await navigateTo(fixture, start, start + 1);
		await userEvent.keyboard('{Enter}');
		await waitForClosed(fixture);
		expect(fixture.componentInstance.submits).toEqual([]);
	});

	it('closes on Escape without committing, and keeps focus on the trigger [cbx-823]', async () => {
		const fixture = await renderList();
		const start = await openWithKeyboard(fixture);
		await navigateTo(fixture, start, start + 1);
		await userEvent.keyboard('{Escape}');
		await waitForClosed(fixture);
		expect(document.activeElement).toBe(get('trigger'));
		expect(get('trigger').hasAttribute('aria-activedescendant')).toBe(false);
		expectNothingCommitted(fixture);
	});

	it.each([
		{ title: 'Tab without committing, and moves focus past the trigger [cbx-824]', key: '{Tab}', to: 'after' },
		{
			title: 'Shift+Tab without committing, and moves focus to the element before the popup [cbx-825]',
			key: '{Shift>}{Tab}{/Shift}',
			to: 'before',
		},
	])('closes on $title', async ({ key, to }) => {
		const fixture = await renderList();
		const start = await openWithKeyboard(fixture);
		await navigateTo(fixture, start, start + 1);
		await userEvent.keyboard(key);
		await waitForClosed(fixture);
		await until(fixture, () => {
			expect(document.activeElement).toBe(get(to));
		});
		expectNothingCommitted(fixture);
	});

	it('closes on an outside press without committing [cbx-826]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await hoverItem(fixture, 1);
		await userEvent.click(document.body, { position: { x: 350, y: 5 }, force: true });
		await waitForClosed(fixture);
		expectNothingCommitted(fixture);
	});

	it('closes on a real outside click that reaches the page underneath [cbx-827]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await userEvent.click(get('after'), { force: true });
		await waitForClosed(fixture);
		expect(fixture.componentInstance.outsideClicks).toEqual(['after']);
	});

	it('closes only itself on Escape inside a dialog [cbx-829]', async () => {
		const fixture = TestBed.createComponent(DialogHost);
		await until(fixture, () => {
			expect(shown(find('dialog'))).toBe(true);
		});
		await settle(fixture);
		await openWithKeyboard(fixture);

		await userEvent.keyboard('{Escape}');
		await waitForClosed(fixture);
		await settle(fixture);
		expect(shown(get('dialog'))).toBe(true);
		expect(get('dialog').hasAttribute('data-open')).toBe(true);

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('dialog')).toBeNull();
		});
	});
});

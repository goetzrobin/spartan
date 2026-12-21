import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

const ITEMS = ['Item 0', 'Item 1', 'Item 2'];

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted($event)">
			<div brnSelect [alignItemWithTrigger]="false">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					@for (item of items; track item) {
						<div brnSelectItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class FormHost {
	public readonly items = ITEMS;
	public submits = 0;

	protected submitted(event: Event): void {
		event.preventDefault();
		this.submits += 1;
	}
}

@Component({
	imports: [BrnSelectImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container brnDialog [defaultOpen]="true">
			<div brnDialogPopup *brnDialogPortal data-testid="dialog">
				<div brnSelect [alignItemWithTrigger]="false">
					<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
					<div brnSelectPopup *brnSelectPortal data-testid="popup">
						@for (item of items; track item) {
							<div brnSelectItem [value]="item">{{ item }}</div>
						}
					</div>
				</div>
			</div>
		</ng-container>
	`,
})
class DialogHost {
	public readonly items = ITEMS;
}

function expanded(): string | null {
	return get('trigger').getAttribute('aria-expanded');
}

async function waitForOpen(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(expanded()).toBe('true');
		expect(document.querySelector<HTMLElement>('[role="option"]')?.checkVisibility()).toBe(true);
	});
	await settle(fixture);
}

async function waitForClosed(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(expanded()).toBe('false');
	});
}

async function openWithKeyboard(fixture: ComponentFixture<unknown>): Promise<void> {
	get('trigger').focus();
	await userEvent.keyboard('{ArrowDown}');
	await waitForOpen(fixture);
	await until(fixture, () => {
		expect(document.querySelector('[role="option"][data-highlighted]')).not.toBe(null);
	});
}

describe('popupListConformanceTests: select dismissal and forms', () => {
	it('does not submit a surrounding form [sel-484]', async () => {
		const fixture = TestBed.createComponent(FormHost);
		await settle(fixture);

		await userEvent.click(get('trigger'));
		await waitForOpen(fixture);
		await userEvent.keyboard('{Escape}');
		await waitForClosed(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await waitForOpen(fixture);
		await userEvent.keyboard('{Escape}');
		await waitForClosed(fixture);
		await openWithKeyboard(fixture);
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await waitForClosed(fixture);

		expect(fixture.componentInstance.submits).toBe(0);
	});

	it('closes only itself on Escape inside a dialog [sel-505]', async () => {
		const fixture = TestBed.createComponent(DialogHost);
		await until(fixture, () => {
			expect(find('dialog')?.checkVisibility()).toBe(true);
		});
		await settle(fixture);
		await openWithKeyboard(fixture);

		await userEvent.keyboard('{Escape}');

		await waitForClosed(fixture);
		expect(get('dialog').checkVisibility()).toBe(true);

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('dialog')).toBe(null);
		});
	});
});

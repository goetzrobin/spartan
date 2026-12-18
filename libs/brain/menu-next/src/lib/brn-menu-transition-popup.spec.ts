import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true">
			<div brnMenuPopup></div>
		</div>
	`,
})
class PopupWithoutPortalHost {}

@Component({
	imports: [BrnMenuImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			@if (live()) {
				<div aria-live="polite">
					<button brnDialogTrigger data-testid="dialog-trigger">Create</button>
				</div>
			} @else {
				<button brnDialogTrigger data-testid="dialog-trigger">Create</button>
			}
			<div brnDialogPopup *brnDialogPortal data-testid="dialog" style="position: relative; z-index: 1">
				<div [hidden]="step() !== 1">
					<div brnMenu>
						<button brnMenuTrigger data-testid="menu-trigger">Template</button>
						<div brnMenuPopup *brnMenuPortal data-testid="menu">
							<div brnMenuItem data-testid="blank" (click)="step.set(2)">Blank</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class DialogHost {
	public readonly live = signal(false);
	public readonly step = signal(1);
}

describe('BrnMenu popup', () => {
	it('throws when rendered outside its portal [menu-430]', () => {
		expect(() => TestBed.createComponent(PopupWithoutPortalHost)).toThrow(
			'brnMenuPopup must be placed inside an element with *brnMenuPortal.',
		);
	});

	describe('inside a modal dialog', () => {
		let fixture: ComponentFixture<DialogHost>;

		afterEach(() => {
			fixture.destroy();
		});

		it.each([false, true])(
			'does not move focus behind a modal dialog to its trigger (live region %s) when an item hides the menu trigger [menu-437]',
			async (live) => {
				fixture = TestBed.createComponent(DialogHost);
				fixture.componentInstance.live.set(live);
				await settle(fixture);
				const dialogTrigger = get('dialog-trigger');
				await userEvent.click(dialogTrigger);
				await until(fixture, () => expect(find('menu-trigger')).not.toBeNull());
				await userEvent.click(get('menu-trigger'));
				await until(fixture, () => expect(find('blank')).not.toBeNull());
				await userEvent.click(get('blank'));
				await until(fixture, () => expect(find('blank')).toBeNull());
				await settle(fixture);
				expect(find('dialog')).not.toBeNull();
				expect(focused()).not.toBe('dialog-trigger');
				expect(document.activeElement).not.toBe(dialogTrigger);
			},
		);
	});
});

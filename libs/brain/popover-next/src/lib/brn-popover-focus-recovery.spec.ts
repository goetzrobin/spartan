import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnFocusRecovery, BrnPopover, BrnPopoverImports } from '../index';
import { clickMouse, find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				@if (tabbables()) {
					<button data-testid="first">First</button>
				}
				@if (removable()) {
					<button data-testid="removed" [attr.tabindex]="tabindex()">Removed</button>
				}
				@if (tabbables()) {
					<button data-testid="middle" [style.display]="middleHidden() ? 'none' : null">Middle</button>
					<button data-testid="last" [style.display]="lastHidden() ? 'none' : null">Last</button>
				}
			</div>
		</div>
	`,
})
class RecoveryHost {
	public readonly popover = viewChild.required(BrnPopover);
	public readonly removable = signal(true);
	public readonly tabbables = signal(true);
	public readonly middleHidden = signal(false);
	public readonly lastHidden = signal(false);
	public readonly tabindex = signal<string | null>(null);
}

describe.each(brnChangeDetectionModes)('BrnPopover focus recovery (%s)', (_mode, providers) => {
	async function open(recovery: BrnFocusRecovery): Promise<ComponentFixture<RecoveryHost>> {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(RecoveryHost);
		await settle(fixture);
		fixture.componentInstance.popover().behavior.add({ focusRecovery: () => recovery });
		clickMouse(get('trigger'));
		await until(fixture, () => find('popup')?.contains(document.activeElement) === true);
		return fixture;
	}

	it('moves focus to the last tabbable element in the popup when the focused element inside it is removed', async () => {
		const fixture = await open('tabbable');
		get('removed').focus();
		fixture.componentInstance.removable.set(false);
		await settle(fixture);
		expect(document.activeElement).toBe(get('last'));
	});

	it('moves focus back to the tabbable element focused before a removed element that is not tabbable', async () => {
		const fixture = await open('tabbable');
		fixture.componentInstance.tabindex.set('-1');
		await settle(fixture);
		get('middle').focus();
		get('removed').focus();
		fixture.componentInstance.removable.set(false);
		await settle(fixture);
		expect(document.activeElement).toBe(get('middle'));
	});

	it('moves focus on when the focused element is hidden instead of removed', async () => {
		const fixture = await open('tabbable');
		get('middle').focus();
		fixture.componentInstance.middleHidden.set(true);
		await settle(fixture);
		expect(document.activeElement).toBe(get('last'));
	});

	it('passes over a tabbable element that is hidden', async () => {
		const fixture = await open('tabbable');
		get('removed').focus();
		fixture.componentInstance.lastHidden.set(true);
		fixture.componentInstance.removable.set(false);
		await settle(fixture);
		expect(document.activeElement).toBe(get('middle'));
	});

	it('moves focus to the popup when nothing in it is tabbable', async () => {
		const fixture = await open('tabbable');
		get('removed').focus();
		fixture.componentInstance.tabbables.set(false);
		fixture.componentInstance.removable.set(false);
		await settle(fixture);
		expect(document.activeElement).toBe(get('popup'));
	});

	it('moves focus to the popup itself by default', async () => {
		const fixture = await open('popup');
		get('middle').focus();
		get('removed').focus();
		fixture.componentInstance.removable.set(false);
		await settle(fixture);
		expect(document.activeElement).toBe(get('popup'));
	});
});

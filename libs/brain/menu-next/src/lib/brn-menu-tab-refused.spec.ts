import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnMenu [modal]="false" (openChangeDetails)="changed($event)">
			<button brnMenuTrigger data-testid="trigger">Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup"><button brnMenuItem data-testid="item">Item</button></div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class MenuHost {
	public readonly reasons: string[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		if (details.open) return;
		this.reasons.push(details.reason);
		details.cancel();
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnMenu [modal]="modal()" [open]="open()">
			<button brnMenuTrigger [id]="triggerId()" data-testid="trigger">Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<button brnMenuItem data-testid="item">Item</button>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="more">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<button brnMenuItem data-testid="deep">Deep</button>
					</div>
				</ng-container>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class ControlledMenuHost {
	public readonly triggerId = signal('new');
	public readonly modal = signal<boolean | 'trap-focus'>(false);
	public readonly open = signal(true);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

describe('Tab in a menu that the app closes later', () => {
	let fixture: ComponentFixture<ControlledMenuHost>;

	const element = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	const focusIn = (id: string) => element(id)?.contains(document.activeElement);

	beforeEach(() => {
		fixture = TestBed.createComponent(ControlledMenuHost);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openWith(modal: boolean | 'trap-focus'): Promise<void> {
		fixture.componentInstance.modal.set(modal);
		await settle(fixture);
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	async function expectClosedAfterTheTrigger(): Promise<void> {
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		await expect.poll(() => element('popup')).toBeNull();
		await expect.poll(() => element('submenu')).toBeNull();
		expect(document.activeElement?.getAttribute('data-testid')).toBe('after');
	}

	it.each([
		{ modal: false, stays: false },
		{ modal: true, stays: false },
		{ modal: 'trap-focus', stays: true },
	] as const)('ends after the trigger, with modal $modal', async ({ modal, stays }) => {
		await openWith(modal);
		element('item')?.focus();
		await press('{Tab}');
		expect(focusIn('popup')).toBe(stays);
		await expectClosedAfterTheTrigger();
	});

	it.each([false, true])('moves on once from an open submenu, with modal %s', async (modal) => {
		await openWith(modal);
		element('more')?.focus();
		await press('{ArrowRight}');
		expect(focusIn('submenu')).toBe(true);
		await press('{Tab}');
		await expect.poll(() => element('submenu')).toBeNull();
		expect(element('popup')).not.toBeNull();
		expect(document.activeElement?.getAttribute('data-testid')).toBe('after');
		await expectClosedAfterTheTrigger();
	});

	it('ends after the trigger when a trapped menu had its submenu open', async () => {
		await openWith('trap-focus');
		element('more')?.focus();
		await press('{ArrowRight}');
		expect(focusIn('submenu')).toBe(true);
		await press('{Tab}');
		expect(document.activeElement?.getAttribute('data-testid')).not.toBe('after');
		await expectClosedAfterTheTrigger();
	});

	it('leaves the focus in a panel that the app opened for the Tab, when a trapped menu closes', async () => {
		await openWith('trap-focus');
		element('item')?.focus();
		await press('{Tab}');
		expect(focusIn('popup')).toBe(true);
		const panel = document.body.appendChild(document.createElement('button'));
		panel.focus();
		await settle(fixture);
		expect(document.activeElement).toBe(panel);
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		await expect.poll(() => element('popup')).toBeNull();
		const kept = document.activeElement === panel;
		panel.remove();
		expect(kept).toBe(true);
	});

	it('ends after the trigger when a trapped menu got a new trigger id before the close', async () => {
		await openWith('trap-focus');
		element('item')?.focus();
		await press('{Tab}');
		expect(focusIn('popup')).toBe(true);
		fixture.componentInstance.triggerId.set('row-7');
		await settle(fixture);
		expect(element('trigger')?.id).toBe('row-7');
		await expectClosedAfterTheTrigger();
	});
});

describe('Tab in a menu whose close the app cancels', () => {
	it.each([
		{ keys: '{Tab}', name: 'Tab moves on to the element after the trigger', to: 'after' },
		{ keys: '{Shift>}{Tab}{/Shift}', name: 'Shift+Tab stays in the menu', to: 'popup' },
	])('$name, and the app is asked once', async ({ keys, to }) => {
		const fixture = TestBed.createComponent(MenuHost);
		const focused = (): string | undefined =>
			document.activeElement?.closest<HTMLElement>('[data-testid="popup"], [data-testid="after"]')?.dataset['testid'];
		await settle(fixture);
		document.querySelector<HTMLElement>('[data-testid="trigger"]')?.focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(focused()).toBe('popup');
		await userEvent.keyboard(keys);
		await settle(fixture);
		expect(focused()).toBe(to);
		expect(fixture.componentInstance.reasons).toEqual(['focus-out']);
		expect(document.querySelector('[data-testid="popup"]')).not.toBeNull();
		fixture.destroy();
	});
});

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

const exitCss = `
	[data-testid='popup'][data-ending-style] { animation: brn-menu-root-a-exit 10s !important; }
	@keyframes brn-menu-root-a-exit { from { opacity: 1; } to { opacity: 0; } }
`;

function hoverInAndOut(element: Element): void {
	for (const type of ['pointerenter', 'pointerleave']) {
		element.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget: document.body }));
	}
	for (const type of ['mouseenter', 'mouseleave']) {
		element.dispatchEvent(new MouseEvent(type, { relatedTarget: document.body }));
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="show" (click)="open.set(true)">Show</button>
		<div brnMenu [open]="open()" (openChange)="open.set($event)">
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<div brnMenuItem data-testid="item-2">Item 2</div>
			</div>
		</div>
	`,
})
class ExternalOpenHost {
	public readonly open = signal(false);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="open()" [keepMounted]="keepMounted()" (openChange)="onOpenChange($event)">
			<button brnMenuTrigger data-testid="trigger-1">Trigger 1</button>
			<button brnMenuTrigger data-testid="trigger-2">Trigger 2</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class TwoTriggersHost {
	public readonly open = signal(false);
	public readonly keepMounted = signal(false);
	public readonly deferOpenChange = signal(false);
	public readonly deferredOpen = signal<boolean | null>(null);

	public onOpenChange(open: boolean): void {
		if (this.deferOpenChange()) this.deferredOpen.set(open);
		else this.open.set(open);
	}
}

describe('BrnMenu root controlled open interactions', () => {
	it('does not close after hovering out of a popup opened externally [menu-57]', async () => {
		const fixture = TestBed.createComponent(ExternalOpenHost);
		await settle(fixture);
		await userEvent.click(get('show'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		const menu = get('menu');
		hoverInAndOut(menu.closest('[data-brn-popover-positioner]') ?? menu);
		hoverInAndOut(menu);
		await settle(fixture);

		expect(find('menu')).not.toBeNull();
		fixture.destroy();
	});

	it('clears the active trigger when a controlled close completes without a reopen [menu-60]', async () => {
		const fixture = TestBed.createComponent(TwoTriggersHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		const trigger1 = get('trigger-1');

		await userEvent.click(trigger1);
		await until(fixture, () => expect(trigger1.getAttribute('aria-expanded')).toBe('true'));

		host.open.set(false);
		await until(fixture, () => expect(find('popup')).toBeNull());

		host.open.set(true);
		await until(fixture, () => expect(find('popup')).not.toBeNull());

		expect(trigger1.getAttribute('aria-expanded')).toBe('false');
		fixture.destroy();
	});

	describe('with an exit animation', () => {
		const style = document.createElement('style');

		beforeAll(() => {
			style.textContent = exitCss;
			document.head.append(style);
		});

		afterAll(() => {
			style.remove();
		});

		it('keeps the trigger that reopens the menu before its exit animation completes [menu-59]', async () => {
			const fixture = TestBed.createComponent(TwoTriggersHost);
			const host = fixture.componentInstance;
			host.keepMounted.set(true);
			await settle(fixture);
			const trigger1 = get('trigger-1');
			const trigger2 = get('trigger-2');
			const popup = get('popup');

			await userEvent.click(trigger1);
			await until(fixture, () => expect(trigger1.getAttribute('aria-expanded')).toBe('true'));

			host.open.set(false);
			await settle(fixture);
			expect(popup.hasAttribute('data-ending-style')).toBe(true);

			host.deferOpenChange.set(true);
			await userEvent.click(trigger2);
			await until(fixture, () => expect(host.deferredOpen()).toBe(true));

			expect(popup.getAnimations().length).toBeGreaterThan(0);
			for (const animation of popup.getAnimations()) animation.finish();
			await settle(fixture);
			host.open.set(true);
			await settle(fixture);

			expect(trigger2.getAttribute('aria-expanded')).toBe('true');
			expect(trigger1.getAttribute('aria-expanded')).toBe('false');
			fixture.destroy();
		});
	});
});

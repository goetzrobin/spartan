import { ChangeDetectionStrategy, Component, type OnInit, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { focused, get, settle, until } from './brn-menu-testing';

export function pressWithScreenReader(element: Element): void {
	const init = { bubbles: true, cancelable: true, pointerType: 'mouse', width: 1, height: 1, pressure: 0 };
	element.dispatchEvent(new PointerEvent('pointerdown', { ...init, detail: 0, buttons: 0 }));
	element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, detail: 0 }));
	element.dispatchEvent(new PointerEvent('pointerup', init));
	element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, detail: 0 }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
}

@Component({
	selector: 'brn-test-render-next-microtask',
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (ready()) {
			<div brnMenuItem data-testid="one">One</div>
			<div brnMenuItem data-testid="two">Two</div>
		}
	`,
})
class RenderNextMicrotask implements OnInit {
	protected readonly ready = signal(false);

	ngOnInit(): void {
		queueMicrotask(() => this.ready.set(true));
	}
}

@Component({
	imports: [BrnMenuImports, RenderNextMicrotask],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal>
				<brn-test-render-next-microtask />
			</div>
		</div>
	`,
})
class LateItemsHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu (openChangeDetails)="changes.push($event)">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="one">One</div>
				<div brnMenuItem data-testid="two">Two</div>
			</div>
		</div>
	`,
})
class TestMenuHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger-a">Trigger A</button>
			<button brnMenuTrigger data-testid="trigger-b">Trigger B</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="one">One</div>
			</div>
		</div>
	`,
})
class TwoTriggersHost {}

describe('BrnMenu root opening', () => {
	it('highlights the first item when the items render a microtask after a keyboard opening [menu-4]', async () => {
		const fixture = TestBed.createComponent(LateItemsHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('one'));
		fixture.destroy();
	});

	it.each([
		{ name: 'a zero-size press', init: { width: 0, height: 0 } },
		{ name: "Chrome's 1x1 pressureless press", init: { width: 1, height: 1, pressure: 0 } },
	])('moves focus to the first item after a screen reader $name [menu-5]', async ({ init }) => {
		const fixture = TestBed.createComponent(TestMenuHost);
		await settle(fixture);
		const trigger = get('trigger');
		trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', buttons: 0, ...init }));
		trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, detail: 1 }));
		trigger.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', ...init }));
		trigger.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, detail: 1 }));
		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await until(fixture, () => expect(focused()).toBe('one'));
		fixture.destroy();
	});

	it('keeps focus in the popup when a screen reader press moves it to another trigger [menu-7]', async () => {
		const fixture = TestBed.createComponent(TwoTriggersHost);
		await settle(fixture);
		pressWithScreenReader(get('trigger-a'));
		await until(fixture, () => expect(focused()).toBe('one'));

		const triggerB = get('trigger-b');
		pressWithScreenReader(triggerB);
		await settle(fixture);
		expect(triggerB.getAttribute('aria-expanded')).toBe('true');

		await until(fixture, () => expect(focused()).toBe('one'));
		fixture.destroy();
	});
});

describe('BrnMenu root keyboard item activation', () => {
	let fixture: ComponentFixture<TestMenuHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TestMenuHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('closes with a `detail === 0` click event on keyboard item activation [menu-13]', async () => {
		const host = fixture.componentInstance;
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => expect(focused()).toBe('one'));

		await userEvent.keyboard('{Enter}');
		await until(fixture, () => expect(host.changes.at(-1)?.open).toBe(false));

		const last = host.changes.at(-1);
		expect(last?.reason).toBe('item-press');
		const event = last?.event;
		expect(event).toBeInstanceOf(MouseEvent);
		expect(event instanceof MouseEvent ? event.detail : null).toBe(0);
	});
});

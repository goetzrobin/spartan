import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnPopover
			[modal]="false"
			[keepMounted]="keepMounted()"
			(openChangeDetails)="onDetails($event)"
			#popover="brnPopover"
		>
			<button brnPopoverTrigger data-testid="trigger">Filters</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx; context: { label: 'from context' }" data-testid="content">
				<h2 brnPopoverTitle>Filters</h2>
				<span data-testid="label">{{ ctx.label }}</span>
				<button data-testid="done" (click)="ctx.close()">Done</button>
				<button brnPopoverClose data-testid="cancel">Cancel</button>
				<div brnPopover>
					<button brnPopoverTrigger data-testid="child-trigger">More</button>
					<div brnPopoverContent *brnPopoverPortal data-testid="child-content">
						<button data-testid="child-button">Inner</button>
					</div>
				</div>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
		<div brnPopoverTrigger brnPopover data-testid="div-trigger">
			<div brnPopoverContent *brnPopoverPortal data-testid="div-content">From a div</div>
		</div>
	`,
})
class BasicHost {
	public readonly keepMounted = signal(false);
	public readonly reasons: string[] = [];
	public cancelNext = false;

	onDetails(details: BrnPopoverChangeDetails): void {
		this.reasons.push(`${details.open ? 'open' : 'close'}:${details.reason}`);
		if (this.cancelNext) details.cancel();
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="open()" (openChange)="requested.push($event)">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">Controlled</div>
		</div>
	`,
})
class ControlledHost {
	public readonly open = signal(false);
	public readonly requested: boolean[] = [];
}

function byTestId(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = byTestId(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function click(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = get(id);
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

async function escape(fixture: ComponentFixture<unknown>): Promise<void> {
	document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover (%s)', (_mode, providers) => {
	async function create<T>(host: new () => T): Promise<ComponentFixture<T>> {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(host);
		await settle(fixture);
		return fixture;
	}

	afterEach(() => {
		expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(0);
	});

	it('opens on a trigger press, in the body, and closes on the second press with focus back on the trigger [conformance-20, old-pop-1, old-pop-19]', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		const content = get('content');
		expect(content.parentElement?.matches('[data-brn-popover-positioner]')).toBe(true);
		expect(content.parentElement?.parentElement).toBe(document.body);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(content.hasAttribute('data-open')).toBe(true);
		await click(fixture, 'trigger');
		expect(byTestId('content')).toBeNull();
		expect(document.activeElement).toBe(get('trigger'));
		expect(fixture.componentInstance.reasons).toEqual(['open:trigger-press', 'close:trigger-press']);
		fixture.destroy();
	});

	it('moves focus into the popup when it opens [ng-6]', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		expect(get('content').contains(document.activeElement)).toBe(true);
		fixture.destroy();
	});

	it('closes on a press outside, with the reason [old-pop-18]', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		await click(fixture, 'outside');
		expect(byTestId('content')).toBeNull();
		expect(fixture.componentInstance.reasons.at(-1)).toBe('close:outside-press');
		fixture.destroy();
	});

	it('keeps the parent open when pressing inside a nested popover [ngp-48, old-pop-13]', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		await click(fixture, 'child-trigger');
		await click(fixture, 'child-button');
		expect(byTestId('content')).not.toBeNull();
		expect(byTestId('child-content')).not.toBeNull();
		fixture.destroy();
	});

	it('closes only the top popover on Escape [ngp-49]', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		await click(fixture, 'child-trigger');
		await escape(fixture);
		expect(byTestId('child-content')).toBeNull();
		expect(byTestId('content')).not.toBeNull();
		await escape(fixture);
		expect(byTestId('content')).toBeNull();
		fixture.destroy();
	});

	it('closes from the Close part and from ctx.close(), and passes the context [close-3, conformance-13]', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		expect(get('label').textContent).toBe('from context');
		await click(fixture, 'cancel');
		expect(fixture.componentInstance.reasons.at(-1)).toBe('close:close-press');
		await click(fixture, 'trigger');
		await click(fixture, 'done');
		expect(byTestId('content')).toBeNull();
		expect(fixture.componentInstance.reasons.at(-1)).toBe('close:imperative-action');
		fixture.destroy();
	});

	it('stays open when the change is cancelled', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		fixture.componentInstance.cancelNext = true;
		await click(fixture, 'outside');
		expect(byTestId('content')).not.toBeNull();
		fixture.componentInstance.cancelNext = false;
		await escape(fixture);
		fixture.destroy();
	});

	it('marks an Escape handled when it closes the popover, and not when the close is cancelled', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		const pressEscape = () => {
			const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
			document.activeElement?.dispatchEvent(event);
			return event;
		};
		fixture.componentInstance.cancelNext = true;
		const cancelled = pressEscape();
		await settle(fixture);
		expect([cancelled.defaultPrevented, byTestId('content') === null]).toEqual([false, false]);
		fixture.componentInstance.cancelNext = false;
		const closing = pressEscape();
		await settle(fixture);
		expect([closing.defaultPrevented, byTestId('content') === null]).toEqual([true, true]);
		fixture.destroy();
	});

	it('labels the popup with its title [title-2]', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		const title = get('content').querySelector('h2');
		expect(get('content').getAttribute('aria-labelledby')).toBe(title?.id);
		fixture.destroy();
	});

	it('toggles from a non-button trigger with Enter and Space (spartan-ng/spartan#1781) [trigger-20]', async () => {
		const fixture = await create(BasicHost);
		const trigger = get('div-trigger');
		expect([trigger.getAttribute('role'), trigger.getAttribute('tabindex')]).toEqual(['button', '0']);
		trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		await settle(fixture);
		expect(byTestId('div-content')).not.toBeNull();
		expect(get('div-content').getAttribute('aria-labelledby')).toBe(trigger.id);
		trigger.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
		await settle(fixture);
		expect(byTestId('div-content')).toBeNull();
		fixture.destroy();
	});

	it('hides the popup when keepMounted is on, and removes it otherwise [conformance-31]', async () => {
		const fixture = await create(BasicHost);
		fixture.componentInstance.keepMounted.set(true);
		await click(fixture, 'trigger');
		await click(fixture, 'trigger');
		expect(get('content').parentElement?.hidden).toBe(true);
		await click(fixture, 'trigger');
		expect(get('content').parentElement?.hidden).toBe(false);
		fixture.destroy();
	});

	it('positions the popup below its trigger', async () => {
		const fixture = await create(BasicHost);
		await click(fixture, 'trigger');
		const trigger = get('trigger').getBoundingClientRect();
		const content = get('content');
		expect(content.dataset['side']).toBe('bottom');
		expect(content.dataset['side']).toBe(content.parentElement?.dataset['side']);
		expect(content.parentElement?.style.position).toBe('fixed');
		const positioner = content.parentElement?.getBoundingClientRect();
		expect(Math.round(positioner?.top ?? Number.NaN)).toBe(Math.round(trigger.bottom));
		fixture.destroy();
	});

	it('only asks to change when controlled, and follows [open]', async () => {
		const fixture = await create(ControlledHost);
		await click(fixture, 'trigger');
		expect(fixture.componentInstance.requested).toEqual([true]);
		expect(byTestId('content')).toBeNull();
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(byTestId('content')).not.toBeNull();
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(byTestId('content')).toBeNull();
		fixture.destroy();
	});
});

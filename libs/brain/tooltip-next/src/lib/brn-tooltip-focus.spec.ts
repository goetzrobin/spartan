import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { BrnPopover, BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports, BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div style="margin: 150px">
			<span brnTooltip [disabled]="disabled()" (openChangeDetails)="changes.push($event.reason)">
				<button brnTooltipTrigger delay="0" data-testid="trigger" (click)="overlay.set(kind())">Launch</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="content">Launch it</span>
			</span>
			<button data-testid="elsewhere">Elsewhere</button>
		</div>
		<div brnDialog [open]="overlay() === 'dialog'" (openChange)="overlay.set($event ? 'dialog' : null)">
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 10px; left: 10px">
				<button brnDialogClose data-testid="dialog-close">Close</button>
			</div>
		</div>
		<div brnPopover [open]="overlay() === 'popover'" (openChange)="overlay.set($event ? 'popover' : null)">
			<div brnPopoverContent *brnPopoverPortal data-testid="popover">
				@if (filled()) {
					<button data-testid="popover-button">Inside</button>
				}
			</div>
		</div>
	`,
})
class Host {
	public readonly kind = signal<'dialog' | 'popover' | null>(null);
	public readonly overlay = signal<'dialog' | 'popover' | null>(null);
	public readonly disabled = signal(false);
	public readonly filled = signal(true);
	public readonly changes: string[] = [];
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function parkPointer(): Promise<void> {
	const corner = document.body.appendChild(document.createElement('div'));
	corner.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 4px; height: 4px;';
	await userEvent.hover(corner);
	corner.remove();
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function pointer(type: string, target: Element, relatedTarget: Element | null = null): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget }));
}

async function tabTo(fixture: ComponentFixture<unknown>): Promise<void> {
	get('before').focus();
	await userEvent.keyboard('{Tab}');
	await settle(fixture, 20);
}

describe('BrnTooltip and focus', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(async () => {
		fixture.destroy();
		await parkPointer();
	});

	it('tells the popover that focus, not a pointer, opened it', async () => {
		await tabTo(fixture);
		const popover = fixture.debugElement.query(By.directive(BrnPopover)).injector.get(BrnPopover);
		const state = popover.api.state();
		expect(state.kind === 'open' && state.owner.kind === 'trigger' ? state.owner.gesture : null).toEqual({
			kind: 'hover',
			via: 'focus',
			warm: false,
		});
	});

	it('stays closed after Escape when the window loses and regains focus [tt-104]', async () => {
		await tabTo(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		await wait(600);

		const trigger = get('trigger');
		trigger.dispatchEvent(new FocusEvent('blur'));
		window.dispatchEvent(new Event('blur'));
		window.dispatchEvent(new Event('focus'));
		trigger.dispatchEvent(new FocusEvent('focus'));
		await settle(fixture, 50);
		expect(find('content')).toBeNull();
	});

	it('stays closed when a dialog closed with Escape hands focus back [ngtt-84]', async () => {
		fixture.componentInstance.kind.set('dialog');
		await tabTo(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		await userEvent.keyboard('{Enter}');
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('dialog-close'));
		expect(find('content')).toBeNull();

		await userEvent.keyboard('{Escape}');
		await settle(fixture, 100);
		expect(find('dialog')).toBeNull();
		expect(document.activeElement).toBe(get('trigger'));
		expect(find('content')).toBeNull();
	});

	it('stays closed when a dialog closed with its close button hands focus back [ngtt-85]', async () => {
		fixture.componentInstance.kind.set('dialog');
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture, 20);
		expect(find('content')).toBeNull();

		await userEvent.click(get('dialog-close'));
		await userEvent.hover(get('elsewhere'));
		await settle(fixture, 100);
		expect(document.activeElement).toBe(get('trigger'));
		expect(find('content')).toBeNull();
	});

	it('stays closed when a popover closed with Escape hands focus back [ngtt-86]', async () => {
		fixture.componentInstance.kind.set('popover');
		await tabTo(fixture);
		await userEvent.keyboard('{Enter}');
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('popover-button'));

		await userEvent.keyboard('{Escape}');
		await settle(fixture, 100);
		expect(document.activeElement).toBe(get('trigger'));
		expect(find('content')).toBeNull();
	});

	it('stays closed when a popover whose content is cleared hands focus back [ngtt-89]', async () => {
		fixture.componentInstance.kind.set('popover');
		await tabTo(fixture);
		await userEvent.keyboard('{Enter}');
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('popover-button'));
		await wait(600);

		fixture.componentInstance.filled.set(false);
		await settle(fixture, 20);
		get('trigger').focus();
		await settle(fixture, 50);
		expect(document.activeElement).toBe(get('trigger'));
		expect(find('content')).toBeNull();
	});

	it('opens on a focus() call that no key or pointer came before [ngtt-90]', async () => {
		get('trigger').focus();
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(fixture.componentInstance.changes).toEqual(['trigger-focus']);
	});

	it('stays closed when it is enabled on a focus a popover handed back [ngtt-91]', async () => {
		fixture.componentInstance.kind.set('popover');
		fixture.componentInstance.disabled.set(true);
		await tabTo(fixture);
		await userEvent.keyboard('{Enter}');
		await settle(fixture, 20);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 100);
		expect(document.activeElement).toBe(get('trigger'));

		fixture.componentInstance.disabled.set(false);
		await settle(fixture, 50);
		expect(find('content')).toBeNull();
	});

	it('opens when it is enabled on a trigger the user tabbed to [ngtt-23, ngtt-92]', async () => {
		fixture.componentInstance.disabled.set(true);
		await tabTo(fixture);
		expect(find('content')).toBeNull();

		fixture.componentInstance.disabled.set(false);
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
	});

	it('does not open on keyboard focus while disabled [ngtt-17]', async () => {
		fixture.componentInstance.disabled.set(true);
		await tabTo(fixture);
		expect(document.activeElement).toBe(get('trigger'));
		expect(find('content')).toBeNull();
	});

	it('stays open on keyboard focus while the mouse enters and leaves the trigger, and closes on blur', async () => {
		await tabTo(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('trigger'), get('elsewhere'));
		document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
		await settle(fixture, 50);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(fixture.componentInstance.changes).toEqual(['trigger-focus', 'trigger-focus']);
	});

	it('closes on blur while the pointer is on the tooltip [ngtt-31]', async () => {
		await tabTo(fixture);
		pointer('pointerenter', get('content'));
		await settle(fixture, 20);
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
	});

	it('closes after Escape and a later hover follows the pointer again', async () => {
		await tabTo(fixture);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 20);
		expect(find('content')).toBeNull();

		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		pointer('pointerleave', get('trigger'), get('elsewhere'));
		document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
		await settle(fixture, 50);
		expect(find('content')).toBeNull();
	});
});

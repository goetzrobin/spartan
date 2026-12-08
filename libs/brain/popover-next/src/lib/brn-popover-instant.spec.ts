import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false">
			<button brnPopoverTrigger id="first" openOnHover [delay]="0" data-testid="first">First</button>
			<button brnPopoverTrigger id="second" openOnHover [delay]="0" data-testid="second" style="margin-left: 80px">
				Second
			</button>
			<div brnPopoverContent *brnPopoverPortal class="slow-exit" data-testid="content">Shared</div>
		</div>
		<button data-testid="away">Away</button>
	`,
})
class HoverHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [open]="open()" [triggerId]="active()" (openChangeDetails)="onDetails($event)">
			<button brnPopoverTrigger id="first" openOnHover [delay]="0" data-testid="first">First</button>
			<button brnPopoverTrigger id="second" openOnHover [delay]="0" data-testid="second" style="margin-left: 80px">
				Second
			</button>
			<div brnPopoverContent *brnPopoverPortal class="slow-exit" data-testid="content">Shared</div>
		</div>
		<button data-testid="away">Away</button>
	`,
})
class LateCloseHost {
	public readonly open = signal(false);
	public readonly active = signal<string | null>(null);
	public closeRequests = 0;

	onDetails(details: BrnPopoverChangeDetails): void {
		if (!details.open) {
			this.closeRequests++;
			return;
		}
		this.active.set(details.trigger);
		this.open.set(true);
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover keepMounted [open]="open()" (openChange)="open.set($event)">
			<button brnPopoverTrigger data-testid="trigger">Trigger</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class ControlledHost {
	public readonly open = signal(false);
}

const css = `
	.slow-exit[data-ending-style] { animation: brn-slow-exit 10s linear forwards !important; }
	@keyframes brn-slow-exit { from { opacity: 1; } to { opacity: 0.01; } }
`;

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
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

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function pointer(type: string, target: Element, relatedTarget: Element | null = null): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget }));
}

function leaveToTheCorner(): void {
	const away = get('away').getBoundingClientRect();
	document.dispatchEvent(
		new PointerEvent('pointermove', { pointerType: 'mouse', clientX: away.right + 300, clientY: away.bottom + 300 }),
	);
}

function instant(): string | null {
	return get('content').getAttribute('data-instant');
}

describe.each(brnChangeDetectionModes)('BrnPopover data-instant (%s)', (_mode, providers) => {
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = css;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function switched<T>(host: new () => T): Promise<ComponentFixture<T>> {
		const fixture = TestBed.createComponent(host);
		await settle(fixture);
		pointer('pointerenter', get('first'));
		await wait(20);
		await settle(fixture);
		pointer('pointerleave', get('first'), get('second'));
		pointer('pointerenter', get('second'), get('first'));
		await wait(20);
		await settle(fixture);
		expect(get('second').getAttribute('aria-expanded')).toBe('true');
		expect(instant()).toBe('trigger-change');
		return fixture;
	}

	async function hoverAway(fixture: ComponentFixture<unknown>): Promise<void> {
		pointer('pointerleave', get('second'), get('away'));
		leaveToTheCorner();
		await wait(20);
		await settle(fixture);
	}

	it('a reopen on the same trigger during the exit does not bring the trigger-change instant back [detached-19]', async () => {
		const fixture = await switched(HoverHost);
		await hoverAway(fixture);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		expect(instant()).toBeNull();
		pointer('pointerenter', get('second'), get('away'));
		await wait(20);
		await settle(fixture);
		expect(get('content').hasAttribute('data-ending-style')).toBe(false);
		await wait(200);
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(instant()).toBeNull();
		fixture.destroy();
	});

	it('a controlled close committed late keeps the instant while it waits, and drops it once closing [detached-21]', async () => {
		const fixture = await switched(LateCloseHost);
		await hoverAway(fixture);
		expect(fixture.componentInstance.closeRequests).toBe(1);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(instant()).toBe('trigger-change');
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		expect(instant()).toBeNull();
		fixture.destroy();
	});

	it('once a hover close has started, the instant stays off for the rest of the exit [detached-22]', async () => {
		const fixture = await switched(HoverHost);
		await hoverAway(fixture);
		const samples: (string | null)[] = [];
		for (let frame = 0; frame < 10; frame++) {
			await wait(30);
			await settle(fixture);
			samples.push(instant());
		}
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		expect(samples.every((sample) => sample === null)).toBe(true);
		fixture.destroy();
	});

	async function openedByKeyboard(): Promise<ComponentFixture<ControlledHost>> {
		const fixture = TestBed.createComponent(ControlledHost);
		await settle(fixture);
		get('trigger').focus();
		get('trigger').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(instant()).toBe('click');
		return fixture;
	}

	async function escape(fixture: ComponentFixture<ControlledHost>): Promise<void> {
		get('content').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(false);
	}

	it('keeps the instant of a close request the parent accepts [root-85]', async () => {
		const fixture = await openedByKeyboard();
		await escape(fixture);
		expect(instant()).toBe('dismiss');
		fixture.destroy();
	});

	it('drops the instant of the open request when the prop closes the popup [root-86]', async () => {
		const fixture = await openedByKeyboard();
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(false);
		expect(instant()).toBeNull();
		fixture.destroy();
	});

	it('drops the instant of a dismissal when the prop reopens the popup [root-87]', async () => {
		const fixture = await openedByKeyboard();
		await escape(fixture);
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(instant()).toBeNull();
		fixture.destroy();
	});
});

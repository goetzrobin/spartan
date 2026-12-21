import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnHoverCard, BrnHoverCardImports } from '../index';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<div
				brnHoverCard
				#card="brnHoverCard"
				[defaultOpen]="defaultOpen"
				(openChangeDetails)="details($event)"
				(openChangeComplete)="completed.push($event)"
			>
				<a brnHoverCardTrigger href="#a" [delay]="delay" [closeDelay]="0" data-testid="trigger">Link</a>
				<div brnHoverCardPopup *brnHoverCardPortal data-testid="content">Content</div>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly card = viewChild.required<BrnHoverCard>('card');
	public defaultOpen = false;
	public delay = 0;
	public holds = 1;
	public cancels = 0;
	public readonly changes: string[] = [];
	public readonly completed: boolean[] = [];

	public details(details: BrnPopoverChangeDetails): void {
		this.changes.push(`${details.open} ${details.reason}`);
		if (details.open) return;
		if (this.holds > 0) {
			this.holds--;
			details.preventUnmountOnClose();
		}
		if (this.cancels > 0) {
			this.cancels--;
			details.cancel();
		}
	}
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<div
				brnHoverCard
				[open]="open()"
				(openChangeDetails)="details($event)"
				(openChangeComplete)="completed.push($event)"
			>
				<a brnHoverCardTrigger href="#a" [delay]="0" [closeDelay]="0" data-testid="trigger">Link</a>
				<div brnHoverCardPopup *brnHoverCardPortal data-testid="content">Content</div>
			</div>
		</div>
	`,
})
class ControlledHost {
	public readonly open = signal(true);
	public synchronous = false;
	public busy = false;
	public closes = 0;
	public readonly held = held();
	public readonly completed: boolean[] = [];

	public async details(details: BrnPopoverChangeDetails): Promise<void> {
		if (details.open) {
			this.open.set(true);
			return;
		}
		this.closes++;
		if (this.busy) return;
		this.busy = true;
		if (this.synchronous) details.preventUnmountOnClose();
		await this.held.promise;
		if (!this.synchronous) details.preventUnmountOnClose();
		this.open.set(false);
	}
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function held(): { readonly promise: Promise<void>; readonly resolve: () => void } {
	const release: (() => void)[] = [];
	const promise = new Promise<void>((resolve) => release.push(resolve));
	return { promise, resolve: () => release.forEach((resolve) => resolve()) };
}

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function enter(): void {
	get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
}

function leave(): void {
	get('trigger').dispatchEvent(
		new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: document.body }),
	);
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
}

const triggerOpen = () => get('trigger').hasAttribute('data-popup-open');
const contentOpen = () => find('content')?.hasAttribute('data-open') === true;

describe('BrnHoverCard preventUnmountOnClose()', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	function create(setup: (host: Host) => void): Promise<void> {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		setup(host);
		return settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('unmounts a card held mounted when code calls unmount() [pc-17]', async () => {
		await create(() => undefined);
		enter();
		await settle(fixture, 20);
		leave();
		await settle(fixture, 50);
		expect(find('content')).not.toBeNull();
		expect(host.completed).toEqual([true]);
		host.card().api.unmount();
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.completed).toEqual([true, false]);
	});

	it('cancels a pending hover open when code closes it while it is still mounted [pc-73]', async () => {
		await create((h) => {
			h.defaultOpen = true;
			h.delay = 100;
			h.holds = Number.POSITIVE_INFINITY;
		});
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 20);
		expect(find('content')).not.toBeNull();
		expect(contentOpen()).toBe(false);
		host.changes.length = 0;
		enter();
		host.card().api.close();
		await settle(fixture, 200);
		expect(host.changes).toEqual([]);
		expect(contentOpen()).toBe(false);
	});

	it('opens again in place once the hover delay ends while it is still mounted [pc-74]', async () => {
		await create((h) => {
			h.defaultOpen = true;
			h.delay = 100;
			h.holds = Number.POSITIVE_INFINITY;
		});
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 20);
		expect(find('content')).not.toBeNull();
		expect(contentOpen()).toBe(false);
		host.changes.length = 0;
		enter();
		await settle(fixture, 200);
		expect(host.changes).toEqual(['true trigger-hover']);
		expect(contentOpen()).toBe(true);
	});

	it('closes and completes normally after a cancelled close that asked to stay mounted [pc-77]', async () => {
		await create((h) => {
			h.defaultOpen = true;
			h.cancels = 1;
		});
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 20);
		expect(contentOpen()).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 50);
		expect(host.changes).toEqual(['false escape-key', 'false escape-key']);
		expect(find('content')).toBeNull();
		expect(host.completed.at(-1)).toBe(false);
	});
});

describe('BrnHoverCard preventUnmountOnClose() after an await', () => {
	let fixture: ComponentFixture<ControlledHost>;
	let host: ControlledHost;

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ name: 'one close', closes: 1, synchronous: false },
		{ name: 'a second close during the wait', closes: 2, synchronous: false },
		{ name: 'a synchronous request and a second close during the wait', closes: 2, synchronous: true },
	])('keeps a controlled card from finishing its close with $name [pc-78]', async ({ closes, synchronous }) => {
		fixture = TestBed.createComponent(ControlledHost);
		host = fixture.componentInstance;
		host.synchronous = synchronous;
		await settle(fixture, 20);
		expect(contentOpen()).toBe(true);
		for (let close = 0; close < closes; close++) await userEvent.keyboard('{Escape}');
		expect(host.closes).toBe(closes);
		host.held.resolve();
		await settle(fixture, 100);
		expect(triggerOpen()).toBe(false);
		expect(host.completed).not.toContain(false);
		expect(find('content')).not.toBeNull();
	});

	it('reports no close completion when the hold came after an await [pc-82]', async () => {
		fixture = TestBed.createComponent(ControlledHost);
		host = fixture.componentInstance;
		await settle(fixture, 20);
		await userEvent.keyboard('{Escape}');
		host.held.resolve();
		await settle(fixture, 150);
		expect(host.open()).toBe(false);
		expect(host.completed).not.toContain(false);
		expect(find('content')).not.toBeNull();
	});
});

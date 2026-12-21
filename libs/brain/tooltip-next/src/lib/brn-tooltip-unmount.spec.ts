import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnTooltipChangeDetails, BrnTooltip, BrnTooltipImports, createBrnTooltipHandle } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<span
				brnTooltip
				#tip="brnTooltip"
				[defaultOpen]="defaultOpen"
				(openChangeDetails)="details($event)"
				(openChangeComplete)="completed.push($event)"
			>
				<button brnTooltipTrigger [delay]="delay" closeDelay="0" data-testid="trigger">Toggle</button>
				<span brnTooltipPopup *brnTooltipPortal data-testid="content">Content</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly tooltip = viewChild.required<BrnTooltip>('tip');
	public defaultOpen = false;
	public delay = 0;
	public holds = 1;
	public cancels = 0;
	public readonly changes: string[] = [];
	public readonly completed: boolean[] = [];

	public details(details: BrnTooltipChangeDetails): void {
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
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<span
				brnTooltip
				[open]="open()"
				(openChangeDetails)="details($event)"
				(openChangeComplete)="completed.push($event)"
			>
				<button brnTooltipTrigger delay="0" data-testid="trigger">Toggle</button>
				<span brnTooltipPopup *brnTooltipPortal data-testid="content">Content</span>
			</span>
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

	public async details(details: BrnTooltipChangeDetails): Promise<void> {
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

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnTooltipTrigger [handle]="handle" id="trigger" delay="0" data-testid="trigger">Toggle</button>
		<button data-testid="open" (click)="handle.open('trigger')">Open tooltip</button>
		<button data-testid="close" (click)="handle.close()">Close tooltip</button>
		@if (showRoot()) {
			<span
				brnTooltip
				[handle]="handle"
				[defaultOpen]="remountOpen()"
				defaultTriggerId="trigger"
				(openChangeDetails)="details($event)"
			>
				<span brnTooltipPopup *brnTooltipPortal="let tip; handle: handle" data-testid="content">Content</span>
			</span>
		}
	`,
})
class RemountHost {
	public readonly handle = createBrnTooltipHandle();
	public readonly showRoot = signal(true);
	public readonly remountOpen = signal(false);
	public holdNext = true;

	public details(details: BrnTooltipChangeDetails): void {
		if (details.open || !this.holdNext) return;
		this.holdNext = false;
		details.preventUnmountOnClose();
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

describe('BrnTooltip preventUnmountOnClose()', () => {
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

	it('keeps the first close mounted and unmounts on the next one [tt-14]', async () => {
		await create(() => undefined);
		enter();
		await settle(fixture, 20);
		expect(find('content')).not.toBeNull();
		leave();
		await settle(fixture, 50);
		expect(triggerOpen()).toBe(false);
		expect(find('content')).not.toBeNull();
		enter();
		await settle(fixture, 20);
		expect(triggerOpen()).toBe(true);
		leave();
		await settle(fixture, 50);
		expect(find('content')).toBeNull();
	});

	it('unmounts a tooltip held mounted when code calls unmount() [tt-15]', async () => {
		await create(() => undefined);
		enter();
		await settle(fixture, 20);
		leave();
		await settle(fixture, 50);
		expect(find('content')).not.toBeNull();
		expect(host.completed).toEqual([true]);
		host.tooltip().api.unmount();
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.completed).toEqual([true, false]);
	});

	it('removes a closing tooltip at once, without its exit animation, when code calls unmount() [ngtt-98]', async () => {
		const style = document.createElement('style');
		style.textContent = `
			[data-testid='content'] { transition: opacity 10s !important; }
			[data-testid='content'][data-ending-style] { opacity: 0; }
		`;
		document.head.append(style);
		try {
			await create((h) => {
				h.holds = 0;
			});
			enter();
			await settle(fixture, 20);
			host.tooltip().api.close();
			await settle(fixture, 20);
			expect(find('content')?.hasAttribute('data-ending-style')).toBe(true);

			host.tooltip().api.unmount();
			await settle(fixture);
			expect(find('content')).toBeNull();
			expect(host.tooltip().api.isOpen()).toBe(false);
			expect(host.completed).toEqual([true, false]);
		} finally {
			style.remove();
		}
	});

	it('cancels a pending hover open when code closes it while it is still mounted [tt-129]', async () => {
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
		host.tooltip().api.close();
		await settle(fixture, 200);
		expect(host.changes).toEqual([]);
		expect(contentOpen()).toBe(false);
	});

	it('opens again in place once the hover delay ends while it is still mounted [tt-130]', async () => {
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

	it('closes and completes normally after a cancelled close that asked to stay mounted [tt-133]', async () => {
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

describe('BrnTooltip preventUnmountOnClose() after an await', () => {
	let fixture: ComponentFixture<ControlledHost>;
	let host: ControlledHost;

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ name: 'one close', closes: 1, synchronous: false },
		{ name: 'a second close during the wait', closes: 2, synchronous: false },
		{ name: 'a synchronous request and a second close during the wait', closes: 2, synchronous: true },
	])('keeps a controlled tooltip from finishing its close with $name [tt-134]', async ({ closes, synchronous }) => {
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

	it('reports no close completion when the hold came after an await [tt-138]', async () => {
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

describe('BrnTooltip preventUnmountOnClose() across a remount', () => {
	it('unmounts on a normal close after a held close and a remount that opens it [tt-41]', async () => {
		const fixture = TestBed.createComponent(RemountHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		get('open').click();
		await settle(fixture, 20);
		expect(find('content')).not.toBeNull();
		get('close').click();
		await settle(fixture, 50);
		expect(triggerOpen()).toBe(false);
		expect(find('content')).not.toBeNull();
		host.showRoot.set(false);
		await settle(fixture);
		expect(find('content')).toBeNull();
		host.remountOpen.set(true);
		host.showRoot.set(true);
		await settle(fixture, 20);
		expect(triggerOpen()).toBe(true);
		expect(find('content')).not.toBeNull();
		get('close').click();
		await settle(fixture, 50);
		expect(triggerOpen()).toBe(false);
		expect(find('content')).toBeNull();
		fixture.destroy();
	});
});

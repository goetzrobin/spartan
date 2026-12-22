import { ChangeDetectionStrategy, Component, signal, viewChild, viewChildren } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { BrnPopover } from './brn-popover';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

class CloseWatcherStub {
	public static readonly instances: CloseWatcherStub[] = [];
	public active = true;
	private readonly _events = new EventTarget();

	constructor() {
		CloseWatcherStub.instances.push(this);
	}

	public addEventListener(type: string, listener: EventListener): void {
		this._events.addEventListener(type, listener);
	}

	public removeEventListener(type: string, listener: EventListener): void {
		this._events.removeEventListener(type, listener);
	}

	public destroy(): void {
		this.active = false;
	}

	public closeWithoutCancel(): void {
		if (!this.active) return;
		this.destroy();
		this._events.dispatchEvent(new Event('close'));
	}

	public requestClose(cancelable: boolean): void {
		if (!this.active) return;
		const cancel = new Event('cancel', { cancelable });
		this._events.dispatchEvent(cancel);
		if (cancel.defaultPrevented) return;
		this.destroy();
		this._events.dispatchEvent(new Event('close'));
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<div brnPopover [open]="controlled() ? open() : undefined" (openChangeDetails)="changed($event)">
				<button brnPopoverTrigger data-testid="trigger">Open</button>
				<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
					step {{ step() }}
					<div brnPopover [modal]="false">
						<button brnPopoverTrigger data-testid="child-trigger">More</button>
						<div brnPopoverPopup *brnPopoverPortal data-testid="child">Child</div>
					</div>
				</div>
			</div>
		}
	`,
})
class WatcherHost {
	public readonly popover = viewChild(BrnPopover);
	public readonly popovers = viewChildren(BrnPopover);
	public readonly shown = signal(true);
	public readonly controlled = signal(false);
	public readonly open = signal(false);
	public readonly step = signal(0);
	public readonly cancels = signal(false);
	public readonly ignores = signal(false);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (this.step() > 0 && !details.open && details.event.cancelable) {
			details.cancel();
			this.step.update((step) => step - 1);
			return;
		}
		if (this.cancels() && !details.open) details.cancel();
		if (!this.ignores()) this.open.set(details.open);
	}
}

const win = window as Window & { CloseWatcher?: unknown };

function current(): CloseWatcherStub {
	const watcher = CloseWatcherStub.instances.at(-1);
	if (watcher === undefined) throw new Error('no CloseWatcher was created');
	return watcher;
}

const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover close watcher (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<WatcherHost>;
	let host: WatcherHost;
	const original = win.CloseWatcher;

	async function openWith(watches: boolean, setup: (host: WatcherHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(WatcherHost);
		host = fixture.componentInstance;
		setup(host);
		await settle(fixture);
		host.popover()?.behavior.add({ closeWatcher: () => watches });
		if (host.controlled()) {
			host.open.set(true);
		} else {
			const trigger = document.querySelector<HTMLElement>('[data-testid="trigger"]');
			trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
			trigger?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		}
		await settle(fixture);
		expect(popup()).not.toBeNull();
		host.changes.length = 0;
	}

	async function requestClose(cancelable = true): Promise<void> {
		current().requestClose(cancelable);
		await settle(fixture);
	}

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
		CloseWatcherStub.instances.length = 0;
		win.CloseWatcher = CloseWatcherStub;
	});

	afterEach(() => {
		fixture.destroy();
		win.CloseWatcher = original;
	});

	it('creates no watcher for a popover that does not ask for one', async () => {
		await openWith(false);
		expect(CloseWatcherStub.instances).toEqual([]);
	});

	it('closes when the watcher requests a close, with the reason close-watcher', async () => {
		await openWith(true);
		await requestClose();
		expect(host.changes.map(({ open, reason }) => ({ open, reason }))).toEqual([
			{ open: false, reason: 'close-watcher' },
		]);
		expect(popup()).toBeNull();
		expect(current().active).toBe(false);
	});

	it('keeps the same watcher active when a cancelable close request is canceled', async () => {
		await openWith(true, (host) => host.cancels.set(true));
		const watcher = current();
		await requestClose();
		expect(host.changes).toHaveLength(1);
		expect(popup()).not.toBeNull();
		expect(CloseWatcherStub.instances).toEqual([watcher]);
		expect(watcher.active).toBe(true);
		host.cancels.set(false);
		await requestClose();
		expect(host.changes).toHaveLength(2);
		expect(popup()).toBeNull();
		expect(watcher.active).toBe(false);
	});

	it('closes on a close request that skips the cancel event, as one without user activation does', async () => {
		await openWith(true, (host) => host.cancels.set(true));
		current().closeWithoutCancel();
		await settle(fixture);
		expect(host.changes.map(({ open, reason }) => ({ open, reason }))).toEqual([
			{ open: false, reason: 'close-watcher' },
		]);
		expect(popup()).toBeNull();
	});

	it('closes on a close request that cannot be prevented even if the change is canceled', async () => {
		await openWith(true, (host) => host.cancels.set(true));
		await requestClose(false);
		expect(host.changes).toHaveLength(1);
		expect(host.changes[0]?.event.cancelable).toBe(false);
		expect(popup()).toBeNull();
		expect(current().active).toBe(false);
	});

	it.each([false, true])(
		'steps through content on back presses until one cannot be prevented (controlled: %s)',
		async (controlled) => {
			await openWith(true, (host) => {
				host.controlled.set(controlled);
				host.step.set(2);
			});
			const watcher = current();
			await requestClose();
			expect(popup()?.textContent).toContain('step 1');
			expect(CloseWatcherStub.instances).toEqual([watcher]);
			expect(watcher.active).toBe(true);
			await requestClose(false);
			expect(popup()).toBeNull();
			expect(watcher.active).toBe(false);
		},
	);

	it('destroys the watcher when the popover is removed while open', async () => {
		await openWith(true, (host) => host.cancels.set(true));
		const watcher = current();
		await requestClose();
		expect(watcher.active).toBe(true);
		host.shown.set(false);
		await settle(fixture);
		expect(watcher.active).toBe(false);
	});

	it('leaves a watcher spent when a controlled parent keeps the popover open after an uncancelable request, as Base UI does', async () => {
		await openWith(true, (host) => {
			host.controlled.set(true);
			host.ignores.set(true);
		});
		const spent = current();
		await requestClose(false);
		expect(popup()).not.toBeNull();
		expect(spent.active).toBe(false);
		expect(CloseWatcherStub.instances).toEqual([spent]);
	});

	it('claims Escape for the popover, so the browser does not turn the key into a close request it would not take', async () => {
		await openWith(true, (host) => host.cancels.set(true));
		host.popover()?.behavior.add({ closeOnEscape: () => false });
		const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
		document.body.dispatchEvent(key);
		await settle(fixture);
		expect(key.defaultPrevented).toBe(true);
		expect(popup()).not.toBeNull();
	});

	it('claims Escape while a lower popover watches close requests, so the key reaches only the escape model', async () => {
		await openWith(true);
		const child = document.querySelector<HTMLElement>('[data-testid="child-trigger"]');
		child?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
		child?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		await settle(fixture);
		expect(document.querySelector('[data-testid="child"]')).not.toBeNull();
		host
			.popovers()
			.at(-1)
			?.behavior.add({ closeOnEscape: () => false });
		const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
		document.body.dispatchEvent(key);
		await settle(fixture);
		expect(key.defaultPrevented).toBe(true);
		expect(document.querySelector('[data-testid="child"]')).not.toBeNull();
		expect(popup()).not.toBeNull();
	});

	it('leaves Escape alone for a popover without a watcher that does not take it', async () => {
		await openWith(false);
		host.popover()?.behavior.add({ closeOnEscape: () => false });
		const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
		document.body.dispatchEvent(key);
		await settle(fixture);
		expect(key.defaultPrevented).toBe(false);
		expect(popup()).not.toBeNull();
	});
});

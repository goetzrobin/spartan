import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerChangeDetails } from '../index';
import { mockAndroid } from './brn-drawer-keyboard-testing.test';
import { find, need, settle } from './brn-drawer-testing.test';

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

	public requestClose(cancelable: boolean): void {
		if (!this.active) return;
		const cancelEvent = new Event('cancel', { cancelable });
		this._events.dispatchEvent(cancelEvent);
		if (cancelEvent.defaultPrevented) return;
		this.destroy();
		this._events.dispatchEvent(new Event('close'));
	}
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDrawer
			[defaultOpen]="true"
			[open]="controlled() ? open() : undefined"
			(openChangeDetails)="changed($event)"
		>
			<div brnDrawerViewport *brnDrawerPortal>
				<div brnDrawerPopup data-testid="popup">step {{ step() }}</div>
			</div>
		</div>
	`,
})
class WatchedHost {
	public readonly controlled = signal(false);
	public readonly open = signal(true);
	public readonly step = signal(0);
	public readonly cancels = signal(false);
	public readonly changes: BrnDrawerChangeDetails[] = [];

	public changed(details: BrnDrawerChangeDetails): void {
		this.changes.push(details);
		if (this.cancels()) details.cancel();
		if (this.step() > 0 && details.event.cancelable) {
			details.cancel();
			this.step.update((step) => step - 1);
			return;
		}
		this.open.set(details.open);
	}
}

const win = window as Window & { CloseWatcher?: unknown };
const originalCloseWatcher = win.CloseWatcher;
const restores: (() => void)[] = [];

function currentWatcher(): CloseWatcherStub {
	const watcher = CloseWatcherStub.instances.at(-1);
	if (watcher === undefined) throw new Error('the drawer created no CloseWatcher');
	return watcher;
}

async function render(setup: (host: WatchedHost) => void = () => undefined): Promise<ComponentFixture<WatchedHost>> {
	const fixture = TestBed.createComponent(WatchedHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	need('popup');
	return fixture;
}

async function requestClose(fixture: ComponentFixture<WatchedHost>, cancelable = true): Promise<void> {
	currentWatcher().requestClose(cancelable);
	await settle(fixture);
}

beforeEach(() => {
	CloseWatcherStub.instances.length = 0;
	win.CloseWatcher = CloseWatcherStub;
});

afterEach(() => {
	win.CloseWatcher = originalCloseWatcher;
	for (const restore of restores.splice(0)) restore();
});

describe('BrnDrawer CloseWatcher, from Base UI DrawerRoot.test.tsx', () => {
	describe('on Android', () => {
		beforeEach(() => {
			restores.push(mockAndroid());
		});

		it('closes when the watcher requests a close [drw-39]', async () => {
			const fixture = await render();

			await requestClose(fixture);

			const changes = fixture.componentInstance.changes.map(({ open, reason }) => ({ open, reason }));
			expect(changes).toEqual([{ open: false, reason: 'close-watcher' }]);
			expect(find('popup')).toBeNull();
			expect(currentWatcher().active).toBe(false);
		});

		it('keeps the same watcher active when a cancelable close request is canceled [drw-40]', async () => {
			const fixture = await render((host) => host.cancels.set(true));
			const watcher = currentWatcher();
			const instanceCount = CloseWatcherStub.instances.length;

			await requestClose(fixture);
			expect(fixture.componentInstance.changes).toHaveLength(1);
			expect(find('popup')).not.toBeNull();
			expect(CloseWatcherStub.instances).toHaveLength(instanceCount);
			expect(watcher.active).toBe(true);

			fixture.componentInstance.cancels.set(false);
			await requestClose(fixture);
			expect(fixture.componentInstance.changes).toHaveLength(2);
			expect(find('popup')).toBeNull();
			expect(watcher.active).toBe(false);
		});

		it('closes on a close request that cannot be prevented even if onOpenChange cancels it [drw-41]', async () => {
			const fixture = await render((host) => host.cancels.set(true));

			await requestClose(fixture, false);

			const changes = fixture.componentInstance.changes;
			expect(changes).toHaveLength(1);
			expect(changes[0]?.event.cancelable).toBe(false);
			expect(find('popup')).toBeNull();
			expect(currentWatcher().active).toBe(false);
		});

		it.each([false, true])(
			'steps through content on back presses until one cannot be prevented (controlled: %s) [drw-42]',
			async (controlled) => {
				const fixture = await render((host) => {
					host.controlled.set(controlled);
					host.step.set(2);
				});
				const watcher = currentWatcher();
				const instanceCount = CloseWatcherStub.instances.length;

				await requestClose(fixture);
				expect(need('popup')).toHaveTextContent('step 1');
				expect(CloseWatcherStub.instances).toHaveLength(instanceCount);
				expect(watcher.active).toBe(true);

				await requestClose(fixture, false);
				expect(find('popup')).toBeNull();
				expect(watcher.active).toBe(false);
			},
		);

		it('destroys the watcher on unmount [drw-43]', async () => {
			const fixture = await render((host) => host.cancels.set(true));
			const watcher = currentWatcher();

			await requestClose(fixture);
			expect(watcher.active).toBe(true);

			fixture.destroy();
			expect(watcher.active).toBe(false);
		});
	});

	it('creates no watcher away from Android, so Escape keeps its own path', async () => {
		await render();
		expect(CloseWatcherStub.instances).toEqual([]);
	});
});

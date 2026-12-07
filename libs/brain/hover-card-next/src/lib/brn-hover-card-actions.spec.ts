import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { type BrnHoverCard, BrnHoverCardImports, createBrnHoverCardHandle } from '../index';
import { find, get, isOpen, pointer, settle, wait } from './brn-hover-card-test-helpers';

type KeepMounted = 'never' | 'on-close' | 'on-first-close-then-cancel' | 'after-await';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<style>
			@keyframes hover-card-actions-exit {
				to {
					opacity: 0;
				}
			}
			.animated[data-ending-style] {
				animation: hover-card-actions-exit 200ms;
			}
		</style>
		<div
			brnHoverCard
			#card="brnHoverCard"
			[defaultOpen]="defaultOpen"
			(openChangeDetails)="onChange($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<a brnHoverCardTrigger href="#a" [delay]="delay" [closeDelay]="0" data-testid="trigger">Link</a>
			<div
				brnHoverCardContent
				*brnHoverCardPortal
				data-testid="content"
				[class.animated]="animated"
				style="width: 120px; height: 40px"
			>
				Content
			</div>
		</div>
	`,
})
class ActionsHost {
	public defaultOpen = false;
	public delay = 0;
	public animated = false;
	public keepMounted: KeepMounted = 'never';
	public readonly changes: { open: boolean; reason: string }[] = [];
	public readonly completed: boolean[] = [];
	private _closes = 0;

	public onChange(change: BrnPopoverChangeDetails): void {
		this.changes.push({ open: change.open, reason: change.reason });
		if (change.open) return;
		this._closes++;
		switch (this.keepMounted) {
			case 'never': {
				return;
			}
			case 'on-close': {
				change.preventUnmountOnClose();
				return;
			}
			case 'on-first-close-then-cancel': {
				if (this._closes > 1) return;
				change.preventUnmountOnClose();
				change.cancel();
				return;
			}
			case 'after-await': {
				void Promise.resolve().then(() => {
					change.preventUnmountOnClose();
				});
				return;
			}
		}
	}
}

async function create(setup: (host: ActionsHost) => void): Promise<{
	fixture: ComponentFixture<ActionsHost>;
	host: ActionsHost;
	card: BrnHoverCard;
}> {
	const fixture = TestBed.createComponent(ActionsHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	const card = fixture.debugElement.children
		.map((child) => child.references['card'] as BrnHoverCard | undefined)
		.find((ref) => ref !== undefined);
	if (card === undefined) throw new Error('no hover card');
	return { fixture, host: fixture.componentInstance, card };
}

describe('BrnHoverCard actions and close details', () => {
	let fixture: ComponentFixture<ActionsHost> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	it('reports a close from the close action with the reason imperative-action [pc-71]', async () => {
		const made = await create((host) => {
			host.defaultOpen = true;
		});
		fixture = made.fixture;
		made.card.api.close();
		await settle(made.fixture);
		expect(made.host.changes).toEqual([{ open: false, reason: 'imperative-action' }]);
		expect(find('content')).toBeNull();
	});

	it('reports the end of an open and of a close at once when nothing animates [pc-80, pc-81]', async () => {
		const made = await create(() => undefined);
		fixture = made.fixture;
		pointer('pointerenter', get('trigger'));
		await settle(made.fixture);
		expect(isOpen('content')).toBe(true);
		expect(made.host.completed).toEqual([true]);

		made.card.api.close();
		await settle(made.fixture);
		expect(made.host.completed).toEqual([true, false]);
	});

	it('keeps a closed card in the page when asked to, until the unmount action removes it [pc-17]', async () => {
		const made = await create((host) => {
			host.keepMounted = 'on-close';
		});
		fixture = made.fixture;
		pointer('pointerenter', get('trigger'));
		await settle(made.fixture);
		expect(isOpen('content')).toBe(true);

		pointer('pointerleave', get('trigger'), document.body);
		document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
		await settle(made.fixture, 30);
		expect(find('content')).not.toBeNull();
		expect(isOpen('content')).toBe(false);
		expect(made.host.completed).toEqual([true]);

		made.card.api.unmount();
		await settle(made.fixture);
		expect(find('content')).toBeNull();
		expect(made.host.completed).toEqual([true, false]);
	});

	it('drops a hover open pending on a card still in the page when the close action is called [pc-73]', async () => {
		const made = await create((host) => {
			host.defaultOpen = true;
			host.delay = 100;
			host.keepMounted = 'on-close';
		});
		fixture = made.fixture;
		await userEvent.keyboard('{Escape}');
		await settle(made.fixture);
		expect(find('content')).not.toBeNull();
		expect(isOpen('content')).toBe(false);
		made.host.changes.length = 0;

		pointer('pointerenter', get('trigger'));
		made.card.api.close();
		await settle(made.fixture, 200);
		expect(made.host.changes).toEqual([]);
		expect(isOpen('content')).toBe(false);
	});

	it('opens a card still in the page again once the hover delay ends [pc-74]', async () => {
		const made = await create((host) => {
			host.defaultOpen = true;
			host.delay = 100;
			host.keepMounted = 'on-close';
		});
		fixture = made.fixture;
		await userEvent.keyboard('{Escape}');
		await settle(made.fixture);
		expect(isOpen('content')).toBe(false);
		made.host.changes.length = 0;

		pointer('pointerenter', get('trigger'));
		await settle(made.fixture, 200);
		expect(made.host.changes).toEqual([{ open: true, reason: 'trigger-hover' }]);
		expect(isOpen('content')).toBe(true);
	});

	it('closes normally after a cancelled close that asked to stay in the page [pc-77]', async () => {
		const made = await create((host) => {
			host.defaultOpen = true;
			host.keepMounted = 'on-first-close-then-cancel';
		});
		fixture = made.fixture;
		await userEvent.keyboard('{Escape}');
		await settle(made.fixture);
		expect(isOpen('content')).toBe(true);

		await userEvent.keyboard('{Escape}');
		await settle(made.fixture);
		expect(find('content')).toBeNull();
		expect(made.host.completed).toEqual([true, false]);
	});

	it('does not finish a close asked to stay in the page after an await, once the exit animation ends [pc-82]', async () => {
		const made = await create((host) => {
			host.defaultOpen = true;
			host.animated = true;
			host.keepMounted = 'after-await';
		});
		fixture = made.fixture;
		await userEvent.keyboard('{Escape}');
		await settle(made.fixture);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		await settle(made.fixture, 400);
		expect(made.host.completed).not.toContain(false);
		expect(find('content')).not.toBeNull();
	});
});

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnHoverCard
			[open]="open()"
			(openChangeDetails)="onChange($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<a brnHoverCardTrigger href="#a" [delay]="0" data-testid="trigger">Link</a>
			<div brnHoverCardContent *brnHoverCardPortal data-testid="content">Content</div>
		</div>
	`,
})
class ControlledHoldHost {
	public readonly open = signal(true);
	public synchronous = false;
	public closes = 0;
	public readonly completed: boolean[] = [];
	private _busy = false;

	public async onChange(change: BrnPopoverChangeDetails): Promise<void> {
		if (change.open) {
			this.open.set(true);
			return;
		}
		this.closes++;
		if (this._busy) return;
		this._busy = true;
		if (this.synchronous) change.preventUnmountOnClose();
		await wait(50);
		if (!this.synchronous) change.preventUnmountOnClose();
		this.open.set(false);
	}
}

describe('BrnHoverCard controlled close kept mounted', () => {
	it.each([
		{ name: 'one close', closes: 1, synchronous: false },
		{ name: 'a second close during the wait', closes: 2, synchronous: false },
		{ name: 'a synchronous request and a second close during the wait', closes: 2, synchronous: true },
	])(
		'keeps a controlled card from finishing its close when it asks to stay after an await, with $name [pc-78]',
		async ({ closes, synchronous }) => {
			const fixture = TestBed.createComponent(ControlledHoldHost);
			const host = fixture.componentInstance;
			host.synchronous = synchronous;
			await settle(fixture);
			expect(isOpen('content')).toBe(true);

			for (let press = 0; press < closes; press++) {
				await userEvent.keyboard('{Escape}');
			}
			expect(host.closes).toBe(closes);
			await settle(fixture, 60);
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
			await settle(fixture, 100);

			expect(host.completed).not.toContain(false);
			expect(find('content')).not.toBeNull();
			fixture.destroy();
		},
	);
});

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<a brnHoverCardTrigger href="#a" id="detached" [handle]="handle" data-testid="detached">Link</a>
		@if (root()) {
			<div brnHoverCard [handle]="handle">
				<div brnHoverCardContent *brnHoverCardPortal="let card; handle: handle" data-testid="content">Content</div>
			</div>
		}
	`,
})
class HandleHost {
	public readonly handle = createBrnHoverCardHandle();
	public readonly root = signal(false);
}

describe('BrnHoverCard handle', () => {
	it('throws when opened with an id no trigger uses [pc-99]', async () => {
		const fixture = TestBed.createComponent(HandleHost);
		fixture.componentInstance.root.set(true);
		await settle(fixture);
		expect(() => fixture.componentInstance.handle.open('nope')).toThrow('no trigger uses the id "nope"');
		fixture.destroy();
	});

	it('does nothing and warns while no hover card uses the handle, then follows each new one [pc-100]', async () => {
		const fixture = TestBed.createComponent(HandleHost);
		const { handle } = fixture.componentInstance;
		await settle(fixture);
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		handle.open('detached');
		await settle(fixture);
		expect(warn).toHaveBeenCalled();
		expect(handle.isOpen()).toBe(false);
		expect(find('content')).toBeNull();
		warn.mockRestore();

		fixture.componentInstance.root.set(true);
		await settle(fixture);
		handle.open('detached');
		await settle(fixture);
		expect(isOpen('content')).toBe(true);

		fixture.componentInstance.root.set(false);
		await settle(fixture);
		expect(handle.isOpen()).toBe(false);
		fixture.componentInstance.root.set(true);
		await settle(fixture);
		handle.open('detached');
		await settle(fixture);
		expect(isOpen('content')).toBe(true);
		expect(get('detached').hasAttribute('data-popup-open')).toBe(true);
		fixture.destroy();
		await wait(0);
	});
});

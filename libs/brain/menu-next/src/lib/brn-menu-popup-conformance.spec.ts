import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, wait } from './brn-menu-testing';

const AWAITED_MS = 50;
const AFTER_AWAIT_MS = 100;
const EXIT_MS = 200;
const AFTER_EXIT_MS = 400;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			[open]="open()"
			[defaultOpen]="defaultOpen()"
			(openChangeDetails)="details($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnMenuTrigger [id]="triggerId()" data-testid="trigger">Actions</button>
			<div brnMenuContent *brnMenuPortal [id]="popupId()" data-testid="menu">
				<div brnMenuItem>Alpha</div>
			</div>
		</div>
	`,
})
class ConformanceHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly defaultOpen = signal(false);
	public readonly triggerId = signal<string | undefined>(undefined);
	public readonly popupId = signal<string | undefined>(undefined);
	public readonly completed: boolean[] = [];
	public readonly changes: BrnPopoverChangeDetails[] = [];
	public cancelOpen = false;
	public holdFirstClose = false;
	public closes = 0;

	public details(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (details.open && this.cancelOpen) details.cancel();
		if (details.open) return;
		this.closes++;
		if (!this.holdFirstClose || this.closes > 1) return;
		details.preventUnmountOnClose();
		details.cancel();
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="open()" (openChangeDetails)="details($event)" (openChangeComplete)="completed.push($event)">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuItem>Alpha</div>
			</div>
		</div>
	`,
})
class AwaitingHost {
	public readonly synchronous = input(false);
	public readonly open = signal(true);
	public readonly completed: boolean[] = [];
	public closes = 0;
	private readonly _busy = signal(false);

	public async details(details: BrnPopoverChangeDetails): Promise<void> {
		if (details.open) {
			this.open.set(true);
			return;
		}
		this.closes++;
		if (this._busy()) return;
		this._busy.set(true);
		if (this.synchronous()) details.preventUnmountOnClose();
		await wait(AWAITED_MS);
		if (!this.synchronous()) details.preventUnmountOnClose();
		this.open.set(false);
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<style>
			@keyframes brn-menu-test-held-exit {
				to {
					opacity: 0;
				}
			}
			.held-exit[data-ending-style] {
				animation: brn-menu-test-held-exit ${EXIT_MS}ms !important;
			}
		</style>
		<div
			brnMenu
			[defaultOpen]="true"
			(openChangeDetails)="details($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuContent *brnMenuPortal class="held-exit" data-testid="menu">
				<div brnMenuItem>Alpha</div>
			</div>
		</div>
	`,
})
class AnimatedHeldHost {
	public readonly completed: boolean[] = [];

	public async details(details: BrnPopoverChangeDetails): Promise<void> {
		if (details.open) return;
		await Promise.resolve();
		details.preventUnmountOnClose();
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<button brnMenuTrigger [id]="triggerId()" data-testid="trigger">Actions</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<ng-container brnSubmenu [open]="true">
					<div brnSubmenuTrigger [id]="submenuTriggerId()" data-testid="submenu-trigger">More</div>
					<div brnMenuContent *brnMenuPortal data-testid="submenu">
						<div brnMenuItem>Nested</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class OpenRenameHost {
	public readonly triggerId = signal('trigger-a');
	public readonly submenuTriggerId = signal('submenu-trigger-a');
}

describe('BrnMenu popup conformance', () => {
	let fixture: ComponentFixture<ConformanceHost>;
	let host: ConformanceHost;

	beforeEach(() => {
		fixture = TestBed.createComponent(ConformanceHost);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('is ignored when `open={false}` is passed [menu-566]', async () => {
		host.defaultOpen.set(true);
		host.open.set(false);
		await settle(fixture);
		expect(find('menu')).toBeNull();
	});

	it('is ignored when `open={true}` is passed, so Escape cannot close [menu-567]', async () => {
		host.defaultOpen.set(true);
		host.open.set(true);
		await settle(fixture);
		expect(get('menu')).toBeVisible();

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(host.changes.map((change) => change.reason)).toEqual(['escape-key']);
		expect(get('menu')).toBeVisible();
	});

	it('keeps the popup closed when the open change is canceled [menu-569]', async () => {
		host.cancelOpen = true;
		await settle(fixture);

		await userEvent.click(get('trigger'));
		await settle(fixture);

		expect(host.changes.map((change) => change.open)).toEqual([true]);
		expect(find('menu')).toBeNull();
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
	});

	it('closes normally after a canceled close that asked to keep the popup mounted [menu-578]', async () => {
		host.defaultOpen.set(true);
		host.holdFirstClose = true;
		await settle(fixture);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('menu')).toBeVisible();

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(host.closes).toBe(2);
		expect(find('menu')).toBeNull();
		expect(host.completed).toEqual([true, false]);
	});

	it('keeps the same node when the `id` prop changes [menu-581]', async () => {
		host.triggerId.set('trigger-a');
		await settle(fixture);
		const node = get('trigger');
		expect(node.id).toBe('trigger-a');

		host.triggerId.set('trigger-b');
		await settle(fixture);
		expect(get('trigger')).toBe(node);
		expect(node.id).toBe('trigger-b');
	});

	it('allows a custom `id` prop [menu-586]', async () => {
		host.open.set(true);
		host.popupId.set('TestId');
		await settle(fixture);
		expect(get('menu').id).toBe('TestId');
		expect(get('trigger').getAttribute('aria-controls')).toBe('TestId');
	});

	it('is called on open when there is no enter animation [menu-588]', async () => {
		host.open.set(false);
		await settle(fixture);

		host.open.set(true);
		await settle(fixture);
		expect(host.completed).toEqual([true]);
	});

	it('is called on close when there is no exit animation [menu-589]', async () => {
		host.open.set(true);
		await settle(fixture);

		host.open.set(false);
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(host.completed).toEqual([true, false]);
	});

	it('removes the popup when there is no exit animation defined [menu-593]', async () => {
		host.open.set(true);
		await settle(fixture);
		expect(find('menu')).not.toBeNull();

		host.open.set(false);
		await settle(fixture);
		expect(find('menu')).toBeNull();
	});
});

describe('BrnMenu popup conformance, held closes', () => {
	it.each([
		{ name: 'one close', closes: 1, synchronous: false },
		{ name: 'a second close during the wait', closes: 2, synchronous: false },
		{ name: 'a synchronous request and a second close during the wait', closes: 2, synchronous: true },
	])(
		'keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name [menu-579]',
		async ({ closes, synchronous }) => {
			const fixture = TestBed.createComponent(AwaitingHost);
			fixture.componentRef.setInput('synchronous', synchronous);
			const host = fixture.componentInstance;
			await settle(fixture);
			expect(get('menu')).toBeVisible();

			await userEvent.keyboard('{Escape}');
			if (closes === 2) await userEvent.keyboard('{Escape}');
			expect(host.closes).toBe(closes);
			await wait(AWAITED_MS);
			await settle(fixture);
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
			await wait(AFTER_AWAIT_MS);
			await settle(fixture);

			expect(host.completed).not.toContain(false);
			expect(find('menu')).not.toBeNull();
			fixture.destroy();
		},
	);

	it('is not called on close when onOpenChange prevents unmounting after an await [menu-590]', async () => {
		const fixture = TestBed.createComponent(AnimatedHeldHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		expect(get('menu')).toBeVisible();

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('menu').hasAttribute('data-ending-style')).toBe(true);
		await wait(AFTER_EXIT_MS);
		await settle(fixture);

		expect(host.completed).not.toContain(false);
		expect(find('menu')).not.toBeNull();
		fixture.destroy();
	});
});

describe('BrnMenu trigger id changes while open', () => {
	let fixture: ComponentFixture<OpenRenameHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(OpenRenameHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps the same node when the `id` prop changes while the menu is open [menu-581]', async () => {
		const node = get('trigger');
		expect(get('menu').getAttribute('aria-labelledby')).toBe('trigger-a');

		fixture.componentInstance.triggerId.set('trigger-b');
		await settle(fixture);
		expect(get('trigger')).toBe(node);
		expect(node.id).toBe('trigger-b');
		expect(node.hasAttribute('data-popup-open')).toBe(true);
		expect(node.getAttribute('aria-controls')).toBe(get('menu').id);
		expect(get('menu').getAttribute('aria-labelledby')).toBe('trigger-b');
	});

	it('renames a submenu trigger whose `id` changes while its submenu is open', async () => {
		const node = get('submenu-trigger');
		expect(get('submenu').getAttribute('aria-labelledby')).toBe('submenu-trigger-a');

		fixture.componentInstance.submenuTriggerId.set('submenu-trigger-b');
		await settle(fixture);
		expect(get('submenu-trigger')).toBe(node);
		expect(node.id).toBe('submenu-trigger-b');
		expect(node.hasAttribute('data-popup-open')).toBe(true);
		expect(node.getAttribute('aria-controls')).toBe(get('submenu').id);
		expect(get('submenu').getAttribute('aria-labelledby')).toBe('submenu-trigger-b');
	});
});

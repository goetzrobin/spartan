import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnDrawerSwipeDirection } from '@spartan-ng/brain/drawer-next';
import { userEvent } from 'vitest/browser';
import { HlmDrawerImports } from '../index';

@Component({
	imports: [HlmDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-drawer [swipeDirection]="swipeDirection()" [showSwipeHandle]="handle()" (openChange)="opens.push($event)">
			<button hlmDrawerTrigger data-testid="trigger">Open Drawer</button>
			<hlm-drawer-content *hlmDrawerPortal data-testid="content">
				<hlm-drawer-header>
					<h3 hlmDrawerTitle>Edit Profile</h3>
					<p hlmDrawerDescription>Change your name.</p>
				</hlm-drawer-header>
				<hlm-drawer-footer>
					<button hlmDrawerClose data-testid="close">Cancel</button>
				</hlm-drawer-footer>
			</hlm-drawer-content>
		</hlm-drawer>
	`,
})
class DrawerHost {
	public readonly swipeDirection = signal<BrnDrawerSwipeDirection>('down');
	public readonly handle = signal(false);
	public readonly opens: boolean[] = [];
}

@Component({
	imports: [HlmDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-drawer [initialFocus]="initialFocus()">
			<button hlmDrawerTrigger data-testid="trigger">Open Drawer</button>
			<hlm-drawer-content *hlmDrawerPortal data-testid="content">
				<input data-testid="field" aria-label="Name" />
			</hlm-drawer-content>
		</hlm-drawer>
	`,
})
class FocusDrawerHost {
	public readonly initialFocus = signal<boolean | undefined>(undefined);
}

@Component({
	imports: [HlmDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-drawer swipeDirection="down">
			<button hlmDrawerTrigger data-testid="outer-trigger">Open Drawer</button>
			<hlm-drawer-content *hlmDrawerPortal data-testid="outer">
				<hlm-drawer swipeDirection="right">
					<button hlmDrawerTrigger data-testid="nested-trigger">Open Nested</button>
					<hlm-drawer-content *hlmDrawerPortal data-testid="nested">
						<button hlmDrawerClose data-testid="nested-close">Close</button>
					</hlm-drawer-content>
				</hlm-drawer>
			</hlm-drawer-content>
		</hlm-drawer>
	`,
})
class NestedDrawerHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

function popup(id: string): HTMLElement {
	const element = get(id).querySelector<HTMLElement>('[data-slot="drawer-popup"]');
	if (element === null) throw new Error(`the drawer "${id}" has no popup`);
	return element;
}

const overlays = () => Array.from(document.querySelectorAll<HTMLElement>('[data-slot="drawer-overlay"]'));

const positioned = document.createElement('style');
positioned.textContent =
	'[data-slot="drawer-popup"] { position: fixed; bottom: 0; left: 0; z-index: 50; display: block }';

beforeAll(() => {
	document.head.append(positioned);
});

afterAll(() => {
	positioned.remove();
});

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	await userEvent.click(get(id));
	await settle(fixture);
}

describe('HlmDrawer', () => {
	let fixture: ComponentFixture<DrawerHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(DrawerHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('opens with content and a (modal) backdrop, and closes via the close button [old-drw-1]', async () => {
		expect(get('trigger').getAttribute('data-slot')).toBe('drawer-trigger');
		await press(fixture, 'trigger');

		const viewport = get('content');
		expect(viewport.getAttribute('data-slot')).toBe('drawer-viewport');
		expect(viewport.getAttribute('data-modal')).toBe('true');
		const content = popup('content');
		expect(content.textContent).toContain('Edit Profile');
		expect(content.getAttribute('role')).toBe('dialog');
		expect(content.getAttribute('aria-modal')).toBe('true');
		expect(content.className).toContain('spartan-drawer-popup');
		expect(content.getAttribute('data-swipe-axis')).toBe('y');
		expect(content.hasAttribute('data-snap-points')).toBe(false);
		const slots = Array.from(viewport.querySelectorAll('[data-slot]')).map((part) => part.getAttribute('data-slot'));
		expect(slots).toEqual([
			'drawer-overlay',
			'drawer-popup',
			'drawer-content',
			'drawer-header',
			'drawer-title',
			'drawer-description',
			'drawer-footer',
			'drawer-close',
		]);
		expect(content.querySelector('[data-slot="drawer-content"]')).toHaveAttribute('data-drawer-content', '');
		expect(content.querySelector('[data-slot="drawer-header"]')?.className).toContain('spartan-drawer-header-base');
		expect(content.querySelector('[data-slot="drawer-footer"]')?.className).toContain('spartan-drawer-footer-base');
		const title = content.querySelector('[data-slot="drawer-title"]');
		const description = content.querySelector('[data-slot="drawer-description"]');
		expect(title?.className).toContain('spartan-drawer-title');
		expect(description?.className).toContain('spartan-drawer-description');
		expect(content.getAttribute('aria-labelledby')).toBe(title?.id);
		expect(content.getAttribute('aria-describedby')).toBe(description?.id);
		expect(overlays()).toHaveLength(1);
		expect(overlays()[0]?.className).toContain('spartan-drawer-overlay');
		expect(overlays()[0]).toHaveAttribute('data-open', '');

		await press(fixture, 'close');
		expect(find('content')).toBeNull();
		expect(overlays()).toHaveLength(0);
		expect(fixture.componentInstance.opens).toEqual([true, false]);
		expect(document.activeElement).toBe(get('trigger'));
	});

	it.each([
		{ initialFocus: undefined, focused: () => popup('content') },
		{ initialFocus: true, focused: () => get('field') },
	])('moves focus into the drawer when it opens (initialFocus: $initialFocus)', async ({ initialFocus, focused }) => {
		fixture.destroy();
		const drawer = TestBed.createComponent(FocusDrawerHost);
		drawer.componentInstance.initialFocus.set(initialFocus);
		await settle(drawer);
		await press(drawer, 'trigger');
		expect(focused()).toHaveFocus();
		drawer.destroy();
	});

	it('renders the swipe handle before the content only when showSwipeHandle is set', async () => {
		await press(fixture, 'trigger');
		expect(popup('content').querySelector('[data-slot="drawer-swipe-handle"]')).toBeNull();

		fixture.componentInstance.handle.set(true);
		await settle(fixture);
		const handle = popup('content').firstElementChild;
		expect(handle?.getAttribute('data-slot')).toBe('drawer-swipe-handle');
		expect(handle?.getAttribute('aria-hidden')).toBe('true');
		expect(handle?.className).toContain('spartan-drawer-swipe-handle');
		expect(handle?.closest('[data-drawer-content]')).toBeNull();
	});

	it('closes on Escape [old-drw-2]', async () => {
		await press(fixture, 'trigger');
		expect(find('content')).not.toBeNull();

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('names the swipe direction and its axis on the popup for the shadcn classes, down unless told', async () => {
		await press(fixture, 'trigger');
		const content = popup('content');
		expect(content.getAttribute('data-swipe-direction')).toBe('down');
		const axes = { down: 'y', up: 'y', left: 'x', right: 'x' } as const;
		const names = content.className.split(/\s+/);
		for (const direction of ['up', 'left', 'right', 'down'] as const) {
			fixture.componentInstance.swipeDirection.set(direction);
			await settle(fixture);
			expect(content.getAttribute('data-swipe-direction')).toBe(direction);
			expect(content.getAttribute('data-swipe-axis')).toBe(axes[direction]);
			expect(names.some((name) => name.startsWith(`data-[swipe-direction=${direction}]:[--closed-transform:`))).toBe(
				true,
			);
		}
	});
});

describe('HlmDrawer nested', () => {
	it('uses the nested drawer direction instead of the parent drawer direction [old-drw-7]', async () => {
		const fixture = TestBed.createComponent(NestedDrawerHost);
		await settle(fixture);
		await press(fixture, 'outer-trigger');
		await press(fixture, 'nested-trigger');
		expect(popup('nested').getAttribute('data-swipe-direction')).toBe('right');
		expect(popup('nested').getAttribute('data-swipe-axis')).toBe('x');
		expect(popup('outer').getAttribute('data-swipe-direction')).toBe('down');
		expect(popup('outer')).toHaveAttribute('data-nested-drawer-open', '');
		expect(popup('outer').style.getPropertyValue('--nested-drawers')).toBe('1');
		expect(get('nested').querySelector('[data-slot="drawer-overlay"]')).toHaveStyle({ display: 'none' });
	});
});

@Component({
	imports: [HlmDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-drawer>
			<div hlmDrawerSwipeArea data-testid="swipe-area" [disabled]="disabled()" swipeDirection="left"></div>
		</hlm-drawer>
	`,
})
class SwipeAreaHost {
	public readonly disabled = signal(false);
}

describe('HlmDrawerSwipeArea', () => {
	it('marks its slot and forwards the swipe direction and disabled inputs to the brain swipe area', async () => {
		const fixture = TestBed.createComponent(SwipeAreaHost);
		await settle(fixture);
		const area = get('swipe-area');
		expect(area).toHaveAttribute('data-slot', 'drawer-swipe-area');
		expect(area).toHaveAttribute('data-swipe-direction', 'left');
		expect(area).toHaveAttribute('data-closed', '');
		expect(area).not.toHaveAttribute('data-disabled');
		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		expect(area).toHaveAttribute('data-disabled', '');
		expect(area).toHaveStyle({ pointerEvents: 'none' });
	});
});

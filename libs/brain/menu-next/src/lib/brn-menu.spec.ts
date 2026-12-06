import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, hover, pointer, settle } from './brn-menu-testing';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div
			brnMenu
			[modal]="modal()"
			[loopFocus]="loop()"
			[orientation]="orientation()"
			[highlightItemOnHover]="hoverHighlights()"
			(openChange)="opens.push($event)"
			(openChangeDetails)="reasons.push($event.reason)"
		>
			<button brnMenuTrigger data-testid="trigger" [disabled]="triggerDisabled()">Fruit</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="apple" (click)="clicks.push('apple')">Apple</div>
				<div brnMenuItem data-testid="banana" disabled (click)="clicks.push('banana')">Banana</div>
				<div brnMenuSeparator data-testid="separator"></div>
				<div brnMenuGroup data-testid="group">
					<div brnMenuGroupLabel data-testid="group-label">More</div>
					<div brnMenuItem data-testid="blueberry" [closeOnClick]="false" (click)="clicks.push('blueberry')">
						Blueberry
					</div>
					<button brnMenuItem data-testid="cherry" label="Sour cherry" (click)="clicks.push('cherry')">Cherry</button>
				</div>
				@if (extra()) {
					<div brnMenuItem data-testid="hidden" style="display: none">Avocado</div>
				}
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class Host {
	public readonly modal = signal(true);
	public readonly loop = signal(true);
	public readonly orientation = signal<'vertical' | 'horizontal'>('vertical');
	public readonly hoverHighlights = signal(true);
	public readonly triggerDisabled = signal(false);
	public readonly extra = signal(false);
	public readonly opens: boolean[] = [];
	public readonly reasons: string[] = [];
	public readonly clicks: string[] = [];
}

describe('BrnMenu', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	async function openWithMouse(): Promise<void> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
	}

	async function openWithKey(key = '{Enter}'): Promise<void> {
		get('trigger').focus();
		await press(key);
	}

	describe('opening', () => {
		it('opens on a click, focuses the menu itself and highlights nothing', async () => {
			await openWithMouse();
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('menu');
			expect(document.querySelector('[data-highlighted]')).toBeNull();
			expect(host.opens).toEqual([true]);
			expect(host.reasons).toEqual(['trigger-press']);
		});

		it.each(['{Enter}', ' ', '{ArrowDown}'])('opens with the %s key and highlights the first item', async (key) => {
			await openWithKey(key);
			expect(focused()).toBe('apple');
			expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
			expect(get('apple').getAttribute('tabindex')).toBe('0');
			expect(get('banana').getAttribute('tabindex')).toBe('-1');
		});

		it('opens with ArrowUp and highlights the last item', async () => {
			await openWithKey('{ArrowUp}');
			expect(focused()).toBe('cherry');
		});

		it('closes again on a second click of the trigger', async () => {
			await openWithMouse();
			await userEvent.click(get('trigger'));
			await settle(fixture);
			expect(find('menu')).toBeNull();
			expect(host.opens).toEqual([true, false]);
		});

		it('does not open from a disabled trigger', async () => {
			host.triggerDisabled.set(true);
			await settle(fixture);
			get('trigger').click();
			await settle(fixture);
			expect(find('menu')).toBeNull();
			expect(get('trigger').hasAttribute('data-disabled')).toBe(true);
		});
	});

	describe('accessibility', () => {
		it('marks the trigger as a menu button and points it at the open menu', async () => {
			const trigger = get('trigger');
			expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
			expect(trigger.getAttribute('aria-expanded')).toBe('false');
			expect(trigger.hasAttribute('aria-controls')).toBe(false);

			await openWithMouse();
			expect(trigger.getAttribute('aria-expanded')).toBe('true');
			expect(trigger.getAttribute('aria-controls')).toBe(get('menu').id);
			expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		});

		it('gives the menu its role and the name of its trigger', async () => {
			await openWithMouse();
			const menu = get('menu');
			expect(menu.getAttribute('role')).toBe('menu');
			expect(menu.getAttribute('aria-labelledby')).toBe(get('trigger').id);
			expect(menu.hasAttribute('aria-orientation')).toBe(false);
			expect(menu.getAttribute('tabindex')).toBe('-1');
		});

		it('sets aria-orientation on a horizontal menu only', async () => {
			host.orientation.set('horizontal');
			await openWithMouse();
			expect(get('menu').getAttribute('aria-orientation')).toBe('horizontal');
		});

		it('gives items, groups and separators their roles', async () => {
			await openWithMouse();
			expect(get('apple').getAttribute('role')).toBe('menuitem');
			expect(get('banana').getAttribute('aria-disabled')).toBe('true');
			expect(get('banana').hasAttribute('data-disabled')).toBe(true);
			expect(get('separator').getAttribute('role')).toBe('separator');
			expect(get('group').getAttribute('role')).toBe('group');
			expect(get('group').getAttribute('aria-labelledby')).toBe(get('group-label').id);
		});
	});

	describe('keyboard navigation', () => {
		it('moves the highlight with the arrow keys, disabled items included', async () => {
			await openWithKey();
			await press('{ArrowDown}');
			expect(focused()).toBe('banana');
			await press('{ArrowDown}');
			expect(focused()).toBe('blueberry');
			await press('{ArrowUp}{ArrowUp}');
			expect(focused()).toBe('apple');
			expect(document.querySelectorAll('[data-highlighted]').length).toBe(1);
		});

		it('wraps around at the ends', async () => {
			await openWithKey();
			await press('{ArrowUp}');
			expect(focused()).toBe('cherry');
			await press('{ArrowDown}');
			expect(focused()).toBe('apple');
		});

		it('stops at the ends when loopFocus is off', async () => {
			host.loop.set(false);
			await openWithKey();
			await press('{ArrowUp}');
			expect(focused()).toBe('apple');
			await press('{End}{ArrowDown}');
			expect(focused()).toBe('cherry');
		});

		it('jumps with Home and End', async () => {
			await openWithKey();
			await press('{End}');
			expect(focused()).toBe('cherry');
			await press('{Home}');
			expect(focused()).toBe('apple');
		});

		it('enters the list from the menu itself with ArrowDown and ArrowUp after a mouse open', async () => {
			await openWithMouse();
			await press('{ArrowDown}');
			expect(focused()).toBe('apple');
			get('menu').focus();
			await press('{ArrowUp}');
			expect(focused()).toBe('cherry');
		});

		it('skips items hidden with CSS', async () => {
			host.extra.set(true);
			await openWithKey();
			await press('{End}');
			expect(focused()).toBe('cherry');
			await press('a');
			expect(focused()).toBe('apple');
		});

		it('uses the left and right arrows in a horizontal menu', async () => {
			host.orientation.set('horizontal');
			await settle(fixture);
			await openWithKey('{ArrowRight}');
			expect(focused()).toBe('apple');
			await press('{ArrowRight}');
			expect(focused()).toBe('banana');
			await press('{ArrowLeft}');
			expect(focused()).toBe('apple');
		});
	});

	describe('typeahead', () => {
		it('highlights the item that starts with the typed text', async () => {
			await openWithKey();
			await press('b');
			expect(focused()).toBe('banana');
			await press('l');
			expect(focused()).toBe('blueberry');
		});

		it('uses the label input instead of the text', async () => {
			await openWithKey();
			await press('s');
			expect(focused()).toBe('cherry');
		});

		it('takes a space as text while typing, without activating the item', async () => {
			await openWithKey();
			await press('s');
			await press(' ');
			expect(host.clicks).toEqual([]);
			expect(find('menu')).not.toBeNull();
			await press('c');
			expect(focused()).toBe('cherry');
		});
	});

	describe('items', () => {
		it('runs the click handler, closes and returns focus to the trigger on a click', async () => {
			await openWithMouse();
			await userEvent.click(get('apple'));
			await settle(fixture);
			expect(host.clicks).toEqual(['apple']);
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
			expect(host.opens).toEqual([true, false]);
		});

		it.each(['{Enter}', ' '])('activates the highlighted item with the %s key', async (key) => {
			await openWithKey();
			await press(key);
			expect(host.clicks).toEqual(['apple']);
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
		});

		it('activates a native button item once per key press', async () => {
			await openWithKey('{ArrowUp}');
			await press('{Enter}');
			expect(host.clicks).toEqual(['cherry']);
			await openWithKey('{ArrowUp}');
			await press(' ');
			expect(host.clicks).toEqual(['cherry', 'cherry']);
		});

		it('stays open when the item has closeOnClick off', async () => {
			await openWithMouse();
			await userEvent.click(get('blueberry'));
			await settle(fixture);
			expect(host.clicks).toEqual(['blueberry']);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('can highlight a disabled item but not activate it', async () => {
			await openWithKey();
			await press('{ArrowDown}');
			expect(focused()).toBe('banana');
			await press('{Enter}');
			get('banana').click();
			await settle(fixture);
			expect(host.clicks).toEqual([]);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('highlights the item under the pointer and clears it when the pointer leaves the menu', async () => {
			await openWithMouse();
			hover(get('apple'));
			await settle(fixture);
			expect(focused()).toBe('apple');
			hover(get('blueberry'), get('apple'));
			await settle(fixture);
			expect(focused()).toBe('blueberry');
			pointer('pointerleave', get('blueberry'), { x: 0, y: 0 }, get('after'));
			await settle(fixture);
			expect(focused()).toBe('menu');
			expect(document.querySelector('[data-highlighted]')).toBeNull();
		});

		it('leaves the highlight alone under the pointer when highlightItemOnHover is off', async () => {
			host.hoverHighlights.set(false);
			await openWithMouse();
			hover(get('apple'));
			await settle(fixture);
			expect(focused()).toBe('menu');
		});
	});

	describe('closing', () => {
		it('closes on Escape and returns focus to the trigger', async () => {
			await openWithKey();
			await press('{Escape}');
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
			expect(host.reasons).toEqual(['trigger-press', 'escape-key']);
		});

		it('closes on Tab and moves focus to the element after the trigger', async () => {
			await openWithKey();
			await press('{Tab}');
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('after');
			expect(host.reasons).toEqual(['trigger-press', 'focus-out']);
		});

		it('closes on Shift+Tab and moves focus to the trigger', async () => {
			await openWithKey();
			await press('{Shift>}{Tab}{/Shift}');
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
		});

		it('closes on a press outside', async () => {
			host.modal.set(false);
			await openWithMouse();
			await userEvent.click(get('after'));
			await settle(fixture);
			expect(find('menu')).toBeNull();
			expect(host.reasons).toEqual(['trigger-press', 'outside-press']);
		});
	});

	describe('modal', () => {
		it('covers the page with a backdrop and locks scrolling by default', async () => {
			await openWithMouse();
			expect(document.querySelector('[data-brn-popover-backdrop]')).not.toBeNull();
			expect(document.documentElement.style.overflow).toBe('hidden');

			await userEvent.click(document.querySelector('[data-brn-popover-backdrop]') as HTMLElement, {
				position: { x: 5, y: 400 },
			});
			await settle(fixture);
			expect(find('menu')).toBeNull();
			expect(document.querySelector('[data-brn-popover-backdrop]')).toBeNull();
			expect(document.documentElement.style.overflow).toBe('');
		});

		it('has no backdrop and no scroll lock when modal is off', async () => {
			host.modal.set(false);
			await openWithMouse();
			expect(document.querySelector('[data-brn-popover-backdrop]')).toBeNull();
			expect(document.documentElement.style.overflow).toBe('');
		});
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">View</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div
					brnMenuCheckboxItem
					data-testid="grid"
					[checked]="grid()"
					(checkedChange)="grid.set($event); changes.push($event)"
				>
					<span brnMenuCheckboxItemIndicator data-testid="grid-indicator">✓</span>
					Grid
				</div>
				<div brnMenuCheckboxItem data-testid="rulers" defaultChecked disabled>Rulers</div>
				<div brnMenuCheckboxItem data-testid="guides" closeOnClick>Guides</div>
				<div brnMenuRadioGroup data-testid="sizes" [value]="size()" (valueChange)="size.set($event)">
					<div brnMenuGroupLabel data-testid="sizes-label">Size</div>
					<div brnMenuRadioItem value="small" data-testid="small">
						<span brnMenuRadioItemIndicator data-testid="small-indicator">•</span>
						Small
					</div>
					<div brnMenuRadioItem value="large" data-testid="large">Large</div>
					<div brnMenuRadioItem value="huge" data-testid="huge" disabled>Huge</div>
				</div>
				<div brnMenuRadioGroup defaultValue="a" disabled data-testid="locked">
					<div brnMenuRadioItem value="a" data-testid="a">A</div>
					<div brnMenuRadioItem value="b" data-testid="b">B</div>
				</div>
			</div>
		</div>
	`,
})
class ChecksHost {
	public readonly grid = signal(false);
	public readonly size = signal('small');
	public readonly changes: boolean[] = [];
}

describe('BrnMenu checkbox and radio items', () => {
	let fixture: ComponentFixture<ChecksHost>;
	let host: ChecksHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ChecksHost);
		host = fixture.componentInstance;
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('gives a checkbox item its role and state', () => {
		const grid = get('grid');
		expect(grid.getAttribute('role')).toBe('menuitemcheckbox');
		expect(grid.getAttribute('aria-checked')).toBe('false');
		expect(grid.hasAttribute('data-unchecked')).toBe(true);
		expect(get('grid-indicator').hidden).toBe(true);
		expect(get('rulers').getAttribute('aria-checked')).toBe('true');
		expect(get('rulers').hasAttribute('data-checked')).toBe(true);
	});

	it('toggles a checkbox item on a click and keeps the menu open', async () => {
		await userEvent.click(get('grid'));
		await settle(fixture);
		expect(host.changes).toEqual([true]);
		expect(get('grid').getAttribute('aria-checked')).toBe('true');
		expect(get('grid-indicator').hidden).toBe(false);
		expect(get('grid-indicator').hasAttribute('data-checked')).toBe(true);
		expect(get('menu').hasAttribute('data-open')).toBe(true);

		await userEvent.click(get('grid'));
		await settle(fixture);
		expect(host.changes).toEqual([true, false]);
		expect(get('grid').getAttribute('aria-checked')).toBe('false');
	});

	it.each(['{Enter}', ' '])('toggles the highlighted checkbox item with the %s key', async (key) => {
		expect(focused()).toBe('grid');
		await userEvent.keyboard(key);
		await settle(fixture);
		expect(get('grid').getAttribute('aria-checked')).toBe('true');
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	});

	it('does not toggle a disabled checkbox item', async () => {
		get('rulers').click();
		await settle(fixture);
		expect(get('rulers').getAttribute('aria-checked')).toBe('true');
	});

	it('closes after toggling when the checkbox item has closeOnClick', async () => {
		await userEvent.click(get('guides'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
	});

	it('gives radio items their role and state inside a labelled group', () => {
		expect(get('sizes').getAttribute('role')).toBe('group');
		expect(get('sizes').getAttribute('aria-labelledby')).toBe(get('sizes-label').id);
		expect(get('small').getAttribute('role')).toBe('menuitemradio');
		expect(get('small').getAttribute('aria-checked')).toBe('true');
		expect(get('large').getAttribute('aria-checked')).toBe('false');
		expect(get('small-indicator').hidden).toBe(false);
	});

	it('selects a radio item on a click and keeps the menu open', async () => {
		await userEvent.click(get('large'));
		await settle(fixture);
		expect(host.size()).toBe('large');
		expect(get('large').getAttribute('aria-checked')).toBe('true');
		expect(get('small').getAttribute('aria-checked')).toBe('false');
		expect(get('small-indicator').hidden).toBe(true);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	});

	it('selects the highlighted radio item with Enter', async () => {
		get('large').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(host.size()).toBe('large');
	});

	it('does not select a disabled radio item, or any item of a disabled group', async () => {
		get('huge').click();
		get('b').click();
		await settle(fixture);
		expect(host.size()).toBe('small');
		expect(get('a').getAttribute('aria-checked')).toBe('true');
		expect(get('b').getAttribute('aria-disabled')).toBe('true');
		expect(get('locked').hasAttribute('data-disabled')).toBe(true);
	});
});

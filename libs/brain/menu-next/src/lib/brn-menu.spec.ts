import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BRN_POPOVER_SURFACE } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, hover, pointer, settle } from './brn-menu-testing.test';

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
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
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
					<div brnMenuItem data-testid="unseen" style="visibility: hidden">Apricot</div>
				}
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
		<p data-testid="page" style="position: fixed; left: 0; bottom: 0">Page</p>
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
		it('opens on a click, focuses the menu itself and highlights nothing [menu-607, ngmenu-203, ngmenu-242]', async () => {
			await openWithMouse();
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('menu');
			expect(document.querySelector('[data-highlighted]')).toBeNull();
			expect(host.opens).toEqual([true]);
			expect(host.reasons).toEqual(['trigger-press']);
		});

		it.each(['{Enter}', ' ', '{ArrowDown}'])(
			'opens with the %s key and highlights the first item [menu-42, menu-43, menu-608, ngmenu-156]',
			async (key) => {
				await openWithKey(key);
				expect(focused()).toBe('apple');
				expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
				expect(get('apple').getAttribute('tabindex')).toBe('0');
				expect(get('banana').getAttribute('tabindex')).toBe('-1');
			},
		);

		it('opens with ArrowUp and highlights the last item [menu-44, menu-609]', async () => {
			await openWithKey('{ArrowUp}');
			expect(focused()).toBe('cherry');
		});

		it('closes again on a second click of the trigger [menu-640, ngmenu-204]', async () => {
			await openWithMouse();
			await userEvent.click(get('trigger'));
			await settle(fixture);
			expect(find('menu')).toBeNull();
			expect(host.opens).toEqual([true, false]);
		});

		it('does not open from a disabled trigger [menu-545, ngmenu-205]', async () => {
			host.triggerDisabled.set(true);
			await settle(fixture);
			get('trigger').click();
			await settle(fixture);
			expect(find('menu')).toBeNull();
			expect(get('trigger').hasAttribute('data-disabled')).toBe(true);
		});
	});

	describe('accessibility', () => {
		it('marks the trigger as a menu button and points it at the open menu [menu-583, menu-584, menu-585, ngmenu-56, ngmenu-199, ngmenu-200, ngmenu-201]', async () => {
			const trigger = get('trigger');
			expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
			expect(trigger.getAttribute('aria-expanded')).toBe('false');
			expect(trigger.hasAttribute('aria-controls')).toBe(false);

			await openWithMouse();
			expect(trigger.getAttribute('aria-expanded')).toBe('true');
			expect(trigger.getAttribute('aria-controls')).toBe(get('menu').id);
			expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		});

		it('gives the menu its role and the name of its trigger [menu-10, menu-582, ngmenu-21, ngmenu-54, ngmenu-188, ngmenu-189]', async () => {
			await openWithMouse();
			const menu = get('menu');
			expect(menu.getAttribute('role')).toBe('menu');
			expect(menu.getAttribute('aria-labelledby')).toBe(get('trigger').id);
			expect(menu.hasAttribute('aria-orientation')).toBe(false);
			expect(menu.getAttribute('tabindex')).toBe('-1');
		});

		it('sets aria-orientation on a horizontal menu only [menu-9]', async () => {
			host.orientation.set('horizontal');
			await openWithMouse();
			expect(get('menu').getAttribute('aria-orientation')).toBe('horizontal');
		});

		it('gives items, groups and separators their roles [menu-388, menu-396, ngmenu-55, ngmenu-207, ngmenu-219]', async () => {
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
		it('moves the highlight with the arrow keys, disabled items included [menu-11, menu-15, menu-617, menu-618, menu-621, ngmenu-159]', async () => {
			await openWithKey();
			await press('{ArrowDown}');
			expect(focused()).toBe('banana');
			await press('{ArrowDown}');
			expect(focused()).toBe('blueberry');
			await press('{ArrowUp}{ArrowUp}');
			expect(focused()).toBe('apple');
			expect(document.querySelectorAll('[data-highlighted]').length).toBe(1);
		});

		it('wraps around at the ends [menu-629, menu-630]', async () => {
			await openWithKey();
			await press('{ArrowUp}');
			expect(focused()).toBe('cherry');
			await press('{ArrowDown}');
			expect(focused()).toBe('apple');
		});

		it('stops at the ends when loopFocus is off [menu-629, menu-630]', async () => {
			host.loop.set(false);
			await openWithKey();
			await press('{ArrowUp}');
			expect(focused()).toBe('apple');
			await press('{End}{ArrowDown}');
			expect(focused()).toBe('cherry');
		});

		it('jumps with Home and End [menu-14, menu-622]', async () => {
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

		it('skips items hidden with CSS [menu-16]', async () => {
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
		it('highlights the item that starts with the typed text [menu-17, ngmenu-250]', async () => {
			await openWithKey();
			await press('b');
			expect(focused()).toBe('banana');
			await press('l');
			expect(focused()).toBe('blueberry');
		});

		it('uses the label input instead of the text [menu-20]', async () => {
			await openWithKey();
			await press('s');
			expect(focused()).toBe('cherry');
		});

		it('takes a space as text while typing, without activating the item [menu-24, ngmenu-261]', async () => {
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
		it('runs the click handler, closes and returns focus to the trigger on a click [menu-45, menu-398, menu-404, ngmenu-58, ngmenu-63, ngmenu-102, ngmenu-215]', async () => {
			await openWithMouse();
			await userEvent.click(get('apple'));
			await settle(fixture);
			expect(host.clicks).toEqual(['apple']);
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
			expect(host.opens).toEqual([true, false]);
		});

		it.each(['{Enter}', ' '])('activates the highlighted item with the %s key [ngmenu-158]', async (key) => {
			await openWithKey();
			await press(key);
			expect(host.clicks).toEqual(['apple']);
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
		});

		it('activates a native button item once per key press [menu-619]', async () => {
			await openWithKey('{ArrowUp}');
			await press('{Enter}');
			expect(host.clicks).toEqual(['cherry']);
			await openWithKey('{ArrowUp}');
			await press(' ');
			expect(host.clicks).toEqual(['cherry', 'cherry']);
		});

		it('stays open when the item has closeOnClick off [menu-405, ngmenu-220]', async () => {
			await openWithMouse();
			await userEvent.click(get('blueberry'));
			await settle(fixture);
			expect(host.clicks).toEqual(['blueberry']);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('can highlight a disabled item but not activate it [menu-406, menu-603, ngmenu-208]', async () => {
			await openWithKey();
			await press('{ArrowDown}');
			expect(focused()).toBe('banana');
			await press('{Enter}');
			get('banana').click();
			await settle(fixture);
			expect(host.clicks).toEqual([]);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('highlights the item under the pointer and clears it when the pointer leaves the menu [menu-91, menu-595, menu-596]', async () => {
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

		it('leaves the highlight alone under the pointer when highlightItemOnHover is off [menu-92]', async () => {
			host.hoverHighlights.set(false);
			await openWithMouse();
			hover(get('apple'));
			await settle(fixture);
			expect(focused()).toBe('menu');
		});
	});

	describe('closing', () => {
		it('closes on Escape and returns focus to the trigger [menu-635, ngmenu-59, ngmenu-193]', async () => {
			await openWithKey();
			await press('{Escape}');
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
			expect(host.reasons).toEqual(['trigger-press', 'escape-key']);
		});

		it('closes on Tab and moves focus to the element after the trigger [menu-48, menu-636]', async () => {
			await openWithKey();
			await press('{Tab}');
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('after');
			expect(host.reasons).toEqual(['trigger-press', 'focus-out']);
		});

		it('closes on Shift+Tab and moves focus to the trigger [menu-49]', async () => {
			await openWithKey();
			await press('{Shift>}{Tab}{/Shift}');
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
		});

		it('closes on a press outside [menu-638]', async () => {
			host.modal.set(false);
			await openWithMouse();
			await userEvent.click(get('page'));
			await settle(fixture);
			expect(find('menu')).toBeNull();
			expect(host.reasons).toEqual(['trigger-press', 'outside-press']);
		});
	});

	describe('modal', () => {
		it('covers the page with a backdrop and locks scrolling by default [menu-53]', async () => {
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

		it('has no backdrop and no scroll lock when modal is off [menu-54]', async () => {
			host.modal.set(false);
			await openWithMouse();
			expect(document.querySelector('[data-brn-popover-backdrop]')).toBeNull();
			expect(document.documentElement.style.overflow).toBe('');
		});
	});
	describe('more keyboard and pointer cases', () => {
		it('moves across grouped items with the arrow keys and with typing [menu-12]', async () => {
			await openWithKey();
			await press('{ArrowDown}{ArrowDown}');
			expect(focused()).toBe('blueberry');
			await press('{ArrowDown}');
			expect(focused()).toBe('cherry');
			await press('a');
			expect(focused()).toBe('apple');
		});

		it('does not find an item hidden with CSS by typing, and stays put when nothing matches [menu-18, ngmenu-257]', async () => {
			host.extra.set(true);
			await openWithKey();
			await press('av');
			expect(focused()).toBe('apple');
			await new Promise((resolve) => setTimeout(resolve, 600));
			await press('z');
			expect(focused()).toBe('apple');
		});

		it('starts without a highlight when the pointer reopens it after Escape, and is removed while closed [menu-480, menu-613]', async () => {
			await openWithKey();
			await press('{End}');
			expect(focused()).toBe('cherry');
			await press('{Escape}');
			expect(find('menu')).toBeNull();
			await openWithMouse();
			expect(focused()).toBe('menu');
			expect(get('cherry').hasAttribute('data-highlighted')).toBe(false);
		});

		it('cancels the default action of the navigation keys and of a typed letter, but not of a letter with Ctrl [menu-628, ngmenu-258, ngmenu-260]', async () => {
			await openWithKey();
			const send = (key: string, ctrlKey = false) => {
				const event = new KeyboardEvent('keydown', { key, ctrlKey, bubbles: true, cancelable: true });
				document.activeElement?.dispatchEvent(event);
				return event.defaultPrevented;
			};
			expect(send('ArrowDown')).toBe(true);
			expect(send('ArrowUp')).toBe(true);
			expect(send('End')).toBe(true);
			expect(send('Home')).toBe(true);
			await settle(fixture);
			expect(focused()).toBe('apple');
			expect(send('s', true)).toBe(false);
			await settle(fixture);
			expect(focused()).toBe('apple');
			expect(send('s')).toBe(true);
			await settle(fixture);
			expect(focused()).toBe('cherry');
		});

		it('lets the pointer take the highlight after the keyboard, and the arrow keys go on from there [menu-597, menu-599, ngmenu-115, ngmenu-116]', async () => {
			await openWithKey();
			await press('{ArrowDown}');
			expect(focused()).toBe('banana');
			hover(get('cherry'));
			await settle(fixture);
			expect(focused()).toBe('cherry');
			await press('{ArrowUp}');
			expect(focused()).toBe('blueberry');
		});

		it('ignores a right click on the trigger and on an item [menu-604]', async () => {
			await userEvent.click(get('trigger'), { button: 'right' });
			await settle(fixture);
			expect(find('menu')).toBeNull();
			await openWithMouse();
			await userEvent.click(get('apple'), { button: 'right' });
			await settle(fixture);
			expect(host.clicks).toEqual([]);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('returns focus to the trigger on Escape after the pointer opened it [ngmenu-64]', async () => {
			await openWithMouse();
			await press('{Escape}');
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
		});
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">View</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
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

	it('gives a checkbox item its role and state [menu-134, ngmenu-97, ngmenu-98]', () => {
		const grid = get('grid');
		expect(grid.getAttribute('role')).toBe('menuitemcheckbox');
		expect(grid.getAttribute('aria-checked')).toBe('false');
		expect(grid.hasAttribute('data-unchecked')).toBe(true);
		expect(get('grid-indicator').hidden).toBe(true);
		expect(get('rulers').getAttribute('aria-checked')).toBe('true');
		expect(get('rulers').hasAttribute('data-checked')).toBe(true);
	});

	it('toggles a checkbox item on a click and keeps the menu open [menu-135, menu-140, menu-144, ngmenu-99, ngmenu-101]', async () => {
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

	it.each(['{Enter}', ' '])(
		'toggles the highlighted checkbox item with the %s key [menu-136, menu-139]',
		async (key) => {
			expect(focused()).toBe('grid');
			await userEvent.keyboard(key);
			await settle(fixture);
			expect(get('grid').getAttribute('aria-checked')).toBe('true');
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		},
	);

	it('does not toggle a disabled checkbox item [menu-145, ngmenu-103]', async () => {
		get('rulers').click();
		await settle(fixture);
		expect(get('rulers').getAttribute('aria-checked')).toBe('true');
	});

	it('closes after toggling when the checkbox item has closeOnClick [menu-143]', async () => {
		await userEvent.click(get('guides'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
	});

	it('gives radio items their role and state inside a labelled group [menu-390, menu-493, ngmenu-125, ngmenu-126, ngmenu-132]', () => {
		expect(get('sizes').getAttribute('role')).toBe('group');
		expect(get('sizes').getAttribute('aria-labelledby')).toBe(get('sizes-label').id);
		expect(get('small').getAttribute('role')).toBe('menuitemradio');
		expect(get('small').getAttribute('aria-checked')).toBe('true');
		expect(get('large').getAttribute('aria-checked')).toBe('false');
		expect(get('small-indicator').hidden).toBe(false);
	});

	it('selects a radio item on a click and keeps the menu open [menu-496, menu-500, ngmenu-127, ngmenu-128]', async () => {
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

	it('does not select a disabled radio item, or any item of a disabled group [menu-501, menu-502, ngmenu-130]', async () => {
		get('huge').click();
		get('b').click();
		await settle(fixture);
		expect(host.size()).toBe('small');
		expect(get('a').getAttribute('aria-checked')).toBe('true');
		expect(get('b').getAttribute('aria-disabled')).toBe('true');
		expect(get('locked').hasAttribute('data-disabled')).toBe(true);
	});
});

@Directive({
	selector: '[brnTestSurface]',
	providers: [{ provide: BRN_POPOVER_SURFACE, useValue: { backdropClass: 'dialog-backdrop' } }],
})
class Surface {}

@Component({
	imports: [BrnMenuImports, Surface],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestSurface style="padding: 150px">
			<div brnMenu side="bottom" align="start">
				<button brnMenuTrigger data-testid="trigger">Actions</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu" style="width: 120px">
					<button brnMenuItem data-testid="rename">Rename</button>
					<button brnMenuItem disabled data-testid="archive">Archive</button>
				</div>
			</div>
		</div>
	`,
})
class InsideSurfaceHost {}

describe('BrnMenu inside a dialog', () => {
	let fixture: ComponentFixture<InsideSurfaceHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(InsideSurfaceHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('is placed against its own trigger and does not take the backdrop class of the dialog around it', async () => {
		const trigger = get('trigger').getBoundingClientRect();
		const menu = get('menu').getBoundingClientRect();
		expect(get('menu').getAttribute('data-side')).toBe('bottom');
		expect(Math.round(menu.top)).toBe(Math.round(trigger.bottom));
		expect(Math.round(menu.left)).toBe(Math.round(trigger.left));
		const backdrop = document.querySelector('[data-brn-popover-backdrop]');
		expect(backdrop).not.toBeNull();
		expect(backdrop?.className).toBe('');
	});

	it('can highlight a disabled item that is a native button', async () => {
		expect(get('archive').hasAttribute('disabled')).toBe(false);
		expect(get('archive').getAttribute('aria-disabled')).toBe('true');
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await settle(fixture);
		expect(focused()).toBe('archive');
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu keepMounted [open]="open()" [side]="side()" (openChange)="open.set($event)" style="padding: 150px">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="width: 120px">
				<div brnMenuItem data-testid="rename">Rename</div>
				<div brnMenuItem data-testid="archive">Archive</div>
			</div>
		</div>
	`,
})
class KeptMountedHost {
	public readonly open = signal(false);
	public readonly side = signal<'top' | 'bottom'>('bottom');
}

describe('BrnMenu kept mounted and controlled', () => {
	let fixture: ComponentFixture<KeptMountedHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(KeptMountedHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('highlights the first item when a key opens it, on the first and on a later opening [menu-47]', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(true);
		expect(focused()).toBe('rename');

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(focused()).toBe('trigger');
		await userEvent.keyboard('{ArrowUp}');
		await settle(fixture);
		expect(focused()).toBe('archive');
	});

	it('focuses the menu itself, with nothing highlighted, when the pointer opens it again', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{ArrowUp}');
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(focused()).toBe('menu');
		expect(find('archive')?.hasAttribute('data-highlighted')).toBe(false);
	});

	it('places the kept menu on the new side when the side changes between openings [old-menu-3]', async () => {
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('menu').getAttribute('data-side')).toBe('bottom');
		expect(Math.round(get('menu').getBoundingClientRect().top)).toBe(
			Math.round(get('trigger').getBoundingClientRect().bottom),
		);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		fixture.componentInstance.side.set('top');
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(get('menu').getAttribute('data-side')).toBe('top');
		expect(Math.round(get('menu').getBoundingClientRect().bottom)).toBe(
			Math.round(get('trigger').getBoundingClientRect().top),
		);
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu keepMounted [modal]="false" style="padding: 150px">
			<button brnMenuTrigger data-testid="trigger">View</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="width: 120px">
				<div brnMenuCheckboxItem data-testid="wrap">Wrap</div>
				<div brnMenuCheckboxItem defaultChecked data-testid="minimap">Minimap</div>
				<div brnMenuRadioGroup defaultValue="a" (valueChange)="values.push($event)">
					<div brnMenuRadioItem value="a" data-testid="a">A</div>
					<div brnMenuRadioItem value="b" data-testid="b">B</div>
				</div>
			</div>
		</div>
	`,
})
class KeptChecksHost {
	public readonly values: unknown[] = [];
}

describe('BrnMenu kept mounted with uncontrolled checkbox and radio items', () => {
	let fixture: ComponentFixture<KeptChecksHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(KeptChecksHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('stays in the page while closed [menu-479]', async () => {
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).not.toBeNull();
		expect(get('menu').hasAttribute('data-open')).toBe(false);
	});

	it('starts from the default, toggles on each click and keeps the state across close and reopen [menu-142, menu-498, ngmenu-100, ngmenu-113, ngmenu-135]', async () => {
		expect(get('wrap').getAttribute('aria-checked')).toBe('false');
		expect(get('minimap').getAttribute('aria-checked')).toBe('true');
		expect(get('a').getAttribute('aria-checked')).toBe('true');
		await userEvent.click(get('minimap'));
		await userEvent.click(get('wrap'));
		await userEvent.click(get('wrap'));
		await userEvent.click(get('wrap'));
		await userEvent.click(get('b'));
		await settle(fixture);
		expect(get('minimap').getAttribute('aria-checked')).toBe('false');

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('wrap').getAttribute('aria-checked')).toBe('true');
		expect(get('wrap').hasAttribute('data-checked')).toBe(true);
		expect(get('minimap').getAttribute('aria-checked')).toBe('false');
		expect(get('b').getAttribute('aria-checked')).toBe('true');
		expect(get('a').getAttribute('aria-checked')).toBe('false');
	});

	it('does not emit again when the selected radio item is picked a second time [ngmenu-133]', async () => {
		await userEvent.click(get('b'));
		await userEvent.click(get('b'));
		await userEvent.click(get('a'));
		await settle(fixture);
		expect(fixture.componentInstance.values).toEqual(['b', 'a']);
	});
});

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, hover, pointer, settle } from './brn-menu-testing';

const ITEMS = Array.from({ length: 12 }, (_, index) => `Item ${index}`);

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="$event.preventDefault(); submits.push(true)">
			<button type="button" data-testid="before">Before</button>
			<div brnMenu>
				<button brnMenuTrigger data-testid="trigger">Open menu</button>
				<div
					brnMenuContent
					*brnMenuPortal
					data-testid="menu"
					style="height: 100px; overflow-y: auto; padding: 0; width: 160px"
				>
					@for (item of items(); track item) {
						<div
							brnMenuItem
							[attr.data-testid]="item"
							[disabled]="disabled().includes(item)"
							style="height: 30px; box-sizing: border-box; margin: 0"
							(click)="clicks.push(item)"
						>
							<span>{{ item }}</span>
						</div>
					}
				</div>
			</div>
			<button type="button" data-testid="after" (click)="outsideClicks.push(true)">After</button>
			<button type="submit">Submit</button>
		</form>
	`,
})
class ListHost {
	public readonly items = signal<readonly string[]>(ITEMS);
	public readonly disabled = signal<readonly string[]>([]);
	public readonly clicks: string[] = [];
	public readonly submits: boolean[] = [];
	public readonly outsideClicks: boolean[] = [];
}

describe('BrnMenu as a popup list', () => {
	let fixture: ComponentFixture<ListHost>;
	let host: ListHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ListHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	function item(index: number): HTMLElement {
		return get(ITEMS[index]);
	}

	function highlighted(): number {
		const all = [...document.querySelectorAll<HTMLElement>('[role="menuitem"][data-highlighted]')];
		if (all.length > 1) throw new Error(`${all.length} items are highlighted`);
		return all.length === 0 ? -1 : ITEMS.indexOf(all[0].getAttribute('data-testid') ?? '');
	}

	function fullyVisible(element: HTMLElement): boolean {
		const box = element.getBoundingClientRect();
		const list = get('menu').getBoundingClientRect();
		return box.top >= list.top - 1 && box.bottom <= list.bottom + 1;
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	async function openWithMouse(): Promise<void> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
	}

	async function openWithKey(key = '{ArrowDown}'): Promise<number> {
		get('trigger').focus();
		await press(key);
		return highlighted();
	}

	async function moveTo(from: number, to: number): Promise<void> {
		const key = to > from ? '{ArrowDown}' : '{ArrowUp}';
		for (let step = 0; step < Math.abs(to - from); step++) await press(key);
		expect(highlighted()).toBe(to);
	}

	describe('pointer', () => {
		it('activates the hovered item with Enter [menu-598]', async () => {
			await openWithMouse();
			hover(item(2));
			await settle(fixture);
			expect(focused()).toBe(ITEMS[2]);
			await press('{Enter}');
			expect(find('menu')).toBeNull();
			expect(host.clicks).toEqual([ITEMS[2]]);
		});

		it('keeps the highlight when a touch scroll starts on the highlighted item [menu-600]', async () => {
			await openWithMouse();
			hover(item(2));
			await settle(fixture);
			expect(highlighted()).toBe(2);
			item(2).dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
			item(2).dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'touch', bubbles: true }));
			item(2).dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'touch', relatedTarget: get('after') }));
			await settle(fixture);
			expect(highlighted()).toBe(2);
		});

		it('keeps the highlight when the pointer moves straight onto content inside another item [menu-601]', async () => {
			await openWithMouse();
			hover(item(1));
			await settle(fixture);
			expect(highlighted()).toBe(1);
			pointer('pointerleave', item(1), undefined, item(2).firstElementChild);
			await settle(fixture);
			expect(highlighted()).toBe(1);
		});

		it('clears the highlight when the pointer leaves an item to outside the document [menu-602]', async () => {
			await openWithMouse();
			hover(item(1));
			await settle(fixture);
			expect(highlighted()).toBe(1);
			pointer('pointerleave', item(1), undefined, null);
			await settle(fixture);
			expect(highlighted()).toBe(-1);
		});

		it('keeps the keyboard highlight while the list scrolls under a resting pointer [menu-605]', async () => {
			await openWithMouse();
			await userEvent.hover(item(1));
			await settle(fixture);
			expect(highlighted()).toBe(1);
			await moveTo(1, 9);
			await settle(fixture);
			expect(highlighted()).toBe(9);
		});

		it('does not scroll the list when hovering a partially visible item at either edge [menu-606]', async () => {
			await openWithMouse();
			const list = get('menu');
			expect(list.scrollTop).toBe(0);
			hover(item(3));
			await settle(fixture);
			expect(highlighted()).toBe(3);
			expect(list.scrollTop).toBe(0);

			list.scrollTop = 45;
			await settle(fixture);
			hover(item(1), item(3));
			await settle(fixture);
			expect(highlighted()).toBe(1);
			expect(list.scrollTop).toBe(45);
		});
	});

	describe('opening', () => {
		it('scrolls the last item into view when opening with ArrowUp [menu-610]', async () => {
			expect(await openWithKey('{ArrowUp}')).toBe(11);
			expect(fullyVisible(item(11))).toBe(true);
		});

		it('opens past a disabled first item [menu-611]', async () => {
			host.disabled.set([ITEMS[0]]);
			await settle(fixture);
			expect(await openWithKey()).toBe(1);
			expect(focused()).toBe(ITEMS[1]);
		});

		it.each(['{Enter}', ' '])('opens with %s without activating an item [menu-612]', async (key) => {
			expect(await openWithKey(key)).toBe(0);
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
			expect(focused()).toBe(ITEMS[0]);
			expect(host.clicks).toEqual([]);
		});
	});

	describe('keyboard', () => {
		it('does not submit a surrounding form [menu-620]', async () => {
			await openWithMouse();
			await press('{Escape}');
			expect(find('menu')).toBeNull();
			get('trigger').focus();
			await press('{Enter}');
			expect(find('menu')).not.toBeNull();
			await press('{Escape}');
			const start = await openWithKey();
			await moveTo(start, start + 1);
			await press('{Enter}');
			expect(find('menu')).toBeNull();
			expect(host.clicks).toEqual([ITEMS[1]]);
			expect(host.submits).toEqual([]);
		});

		it('scrolls the last and first items into view with End and Home [menu-623]', async () => {
			await openWithKey();
			await press('{End}');
			expect(highlighted()).toBe(11);
			expect(fullyVisible(item(11))).toBe(true);
			await press('{Home}');
			expect(highlighted()).toBe(0);
			expect(fullyVisible(item(0))).toBe(true);
		});

		it('moves to disabled ends with End and Home [menu-624]', async () => {
			host.disabled.set([ITEMS[0], ITEMS[11]]);
			await settle(fixture);
			await openWithKey();
			await press('{End}');
			expect(highlighted()).toBe(11);
			await press('{Home}');
			expect(highlighted()).toBe(0);
		});

		it('scrolls the highlighted item into view in both directions, only as far as needed [menu-625]', async () => {
			const start = await openWithKey();
			const list = get('menu');
			await moveTo(start, 8);
			expect(fullyVisible(item(8))).toBe(true);

			const scrollTop = list.scrollTop;
			await moveTo(8, 7);
			expect(list.scrollTop).toBe(scrollTop);

			await moveTo(7, 9);
			expect(fullyVisible(item(9))).toBe(true);
			expect(list.scrollTop - scrollTop).toBeLessThanOrEqual(31);

			await moveTo(9, 2);
			expect(fullyVisible(item(2))).toBe(true);
		});

		it('reveals an item reached by typing its label [menu-626]', async () => {
			await openWithKey();
			await press('Item 9');
			expect(highlighted()).toBe(9);
			expect(fullyVisible(item(9))).toBe(true);
		});
	});

	describe('list boundaries', () => {
		it('scrolls the first item into view when wrapping past the last item [menu-631]', async () => {
			expect(await openWithKey('{ArrowUp}')).toBe(11);
			await press('{ArrowDown}');
			expect(highlighted()).toBe(0);
			expect(fullyVisible(item(0))).toBe(true);
		});

		it('keeps a single item reachable [menu-632]', async () => {
			host.items.set([ITEMS[0]]);
			await settle(fixture);
			expect(await openWithKey()).toBe(0);
			await press('{ArrowDown}');
			expect(highlighted()).toBe(0);
			await press('{Enter}');
			expect(find('menu')).toBeNull();
			expect(host.clicks).toEqual([ITEMS[0]]);
		});

		it('opens and handles keys without losing focus when the list is empty [menu-633]', async () => {
			host.items.set([]);
			await settle(fixture);
			get('trigger').focus();
			await press('{ArrowDown}');
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
			expect(focused()).toBe('menu');
			await press('{ArrowDown}{ArrowUp}{Enter}');
			expect(focused()).toBe('menu');
		});

		it('does not activate anything when every item is disabled [menu-634]', async () => {
			host.disabled.set(ITEMS);
			await settle(fixture);
			get('trigger').focus();
			await press('{ArrowDown}');
			expect(find('menu')).not.toBeNull();
			await press('{ArrowDown}{ArrowUp}{Enter}');
			expect(host.clicks).toEqual([]);
			const owner = document.activeElement;
			expect(owner === get('trigger') || get('menu').contains(owner)).toBe(true);
		});
	});

	describe('dismissal', () => {
		it('closes on Shift+Tab without committing, and moves focus to the trigger [menu-637]', async () => {
			const start = await openWithKey();
			await moveTo(start, start + 1);
			await press('{Shift>}{Tab}{/Shift}');
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
			expect(host.clicks).toEqual([]);
		});

		it('keeps the same trigger node from the first render through open and close [menu-580]', async () => {
			const trigger = get('trigger');
			await openWithMouse();
			expect(get('trigger')).toBe(trigger);
			await press('{Escape}');
			expect(find('menu')).toBeNull();
			expect(get('trigger')).toBe(trigger);
			expect(trigger.isConnected).toBe(true);
		});

		it('closes on a real outside click that the page underneath does not receive [menu-639]', async () => {
			await openWithMouse();
			await userEvent.click(get('after'), { force: true });
			await settle(fixture);
			expect(find('menu')).toBeNull();
			expect(host.outsideClicks).toEqual([]);
		});
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="$event.preventDefault(); submits.push(true)">
			<div brnMenu>
				<button brnMenuTrigger data-testid="plain">Plain</button>
				<div brnMenuContent *brnMenuPortal><div brnMenuItem>One</div></div>
			</div>
			<div brnMenu>
				<button brnMenuTrigger type="submit" data-testid="submit">Submit</button>
				<div brnMenuContent *brnMenuPortal><div brnMenuItem>Two</div></div>
			</div>
		</form>
	`,
})
class TriggerTypeHost {
	public readonly submits: boolean[] = [];
}

describe('BrnMenu trigger type', () => {
	it('is a plain button by default and keeps a type the consumer sets', async () => {
		const fixture = TestBed.createComponent(TriggerTypeHost);
		await settle(fixture);
		expect(get('plain').getAttribute('type')).toBe('button');
		expect(get('submit').getAttribute('type')).toBe('submit');
		await userEvent.click(get('plain'));
		await settle(fixture);
		expect(fixture.componentInstance.submits).toEqual([]);
		fixture.destroy();
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Fruit</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="apple">Apple</button>
				<button brnMenuItem disabled [focusableWhenDisabled]="false" data-testid="banana">Banana</button>
				<button brnMenuItem data-testid="blueberry">Blueberry</button>
				<fieldset disabled style="border: 0; margin: 0; padding: 0">
					<button brnMenuItem data-testid="cherry">Cherry</button>
				</fieldset>
			</div>
		</div>
	`,
})
class NativeDisabledHost {}

describe('BrnMenu natively disabled items', () => {
	let fixture: ComponentFixture<NativeDisabledHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(NativeDisabledHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(focused()).toBe('apple');
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('skips a natively disabled item with the arrow keys [menu-407]', async () => {
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(focused()).toBe('blueberry');
		await userEvent.keyboard('{ArrowUp}');
		await settle(fixture);
		expect(focused()).toBe('apple');
	});

	it('skips a last item disabled by a fieldset when ArrowUp wraps [menu-407, ngmenu-157]', async () => {
		await userEvent.keyboard('{ArrowUp}');
		await settle(fixture);
		expect(focused()).toBe('blueberry');
	});

	it('does not focus a natively disabled item under the pointer [ngmenu-121]', async () => {
		const box = get('banana').getBoundingClientRect();
		get('banana').dispatchEvent(
			new PointerEvent('pointermove', {
				pointerType: 'mouse',
				clientX: box.left + 5,
				clientY: box.top + 5,
				movementX: 2,
				movementY: 2,
				bubbles: true,
			}),
		);
		await settle(fixture);
		expect(focused()).toBe('apple');
		expect(get('banana').hasAttribute('data-highlighted')).toBe(false);
	});

	it('skips natively disabled items and items in a disabled fieldset when typing [menu-19, ngmenu-255]', async () => {
		await userEvent.keyboard('c');
		await settle(fixture);
		expect(focused()).toBe('apple');
		await new Promise((resolve) => setTimeout(resolve, 600));
		await userEvent.keyboard('b');
		await settle(fixture);
		expect(focused()).toBe('blueberry');
		expect(get('banana').hasAttribute('data-highlighted')).toBe(false);
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Fruit</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="apple">Apple</button>
				<fieldset disabled style="border: 0; margin: 0; padding: 0">
					<legend><button brnMenuItem data-testid="date">Date</button></legend>
					<button brnMenuItem data-testid="elder">Elder</button>
				</fieldset>
			</div>
		</div>
	`,
})
class LegendHost {}

describe('BrnMenu items in the first legend of a disabled fieldset', () => {
	it('keeps an item in the legend reachable and marks the rest of the fieldset disabled', async () => {
		const fixture = TestBed.createComponent(LegendHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(focused()).toBe('apple');
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(focused()).toBe('date');
		expect(get('date').hasAttribute('aria-disabled')).toBe(false);
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(focused()).toBe('apple');
		expect(get('elder').getAttribute('aria-disabled')).toBe('true');
		expect(get('elder').hasAttribute('data-disabled')).toBe(true);
		fixture.destroy();
	});
});

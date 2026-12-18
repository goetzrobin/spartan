import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { get, settle } from './brn-select-testing.test';

const DEFAULT_ITEM_OFFSETS = [0, 40, 80, 120, 160, 200, 240, 280, 320, 360];

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [open]="true">
			<button brnSelectTrigger>Open</button>
			@if (withPopup()) {
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectScrollUpArrow keepMounted data-testid="up">▲</div>
					@for (offset of itemOffsets(); track $index) {
						<div brnSelectItem [value]="'item-' + $index">Item {{ $index }}</div>
					}
					<div brnSelectScrollDownArrow keepMounted data-testid="down">▼</div>
				</div>
			} @else {
				<div brnSelectScrollDownArrow keepMounted data-testid="down">▼</div>
			}
		</div>
	`,
})
class ScrollHost {
	public readonly withPopup = signal(true);
	public readonly itemOffsets = signal<readonly number[]>(DEFAULT_ITEM_OFFSETS);
}

type Fixture = ComponentFixture<ScrollHost>;

interface Geometry {
	readonly initialScrollTop: number;
	readonly scrollHeight?: number;
	readonly clientHeight?: number;
	readonly itemOffsets?: readonly number[];
	readonly itemHeight?: number;
}

interface Scroller {
	readonly fixture: Fixture;
	readonly downArrow: HTMLElement;
	readonly upArrow: HTMLElement;
	scrollTop(): number;
	scrollWrites(): number;
}

function stubSize(node: HTMLElement, name: string, value: number): void {
	Object.defineProperty(node, name, { value, configurable: true });
}

async function renderScrollableSelect(geometry: Geometry): Promise<Scroller> {
	const { scrollHeight = 400, clientHeight = 200, itemOffsets = DEFAULT_ITEM_OFFSETS, itemHeight = 40 } = geometry;
	const position = { top: geometry.initialScrollTop, writes: 0 };
	const fixture = TestBed.createComponent(ScrollHost);
	fixture.componentInstance.itemOffsets.set(itemOffsets);
	await settle(fixture);
	const scroller = get('popup');
	Object.defineProperty(scroller, 'scrollTop', {
		configurable: true,
		get: () => position.top,
		set: (value: number) => {
			position.writes += 1;
			position.top = value;
		},
	});
	stubSize(scroller, 'scrollHeight', scrollHeight);
	stubSize(scroller, 'clientHeight', clientHeight);
	const items = Array.from(scroller.querySelectorAll<HTMLElement>('[role="option"]'));
	expect(items.length).toBe(itemOffsets.length);
	items.forEach((item, index) => {
		stubSize(item, 'offsetTop', itemOffsets[index] ?? 0);
		stubSize(item, 'offsetHeight', itemHeight);
	});
	stubSize(get('down'), 'offsetHeight', 0);
	stubSize(get('up'), 'offsetHeight', 0);
	vi.useFakeTimers();
	return {
		fixture,
		downArrow: get('down'),
		upArrow: get('up'),
		scrollTop: () => position.top,
		scrollWrites: () => position.writes,
	};
}

function mouseMove(arrow: HTMLElement, movementX: number, movementY: number): void {
	arrow.dispatchEvent(new MouseEvent('mousemove', { movementX, movementY, bubbles: true }));
}

function hoverArrow(arrow: HTMLElement, direction: 'up' | 'down'): void {
	mouseMove(arrow, 0, direction === 'down' ? 1 : -1);
}

function advanceTimers(ms: number): void {
	vi.advanceTimersByTime(ms);
}

describe('<Select.ScrollArrow />', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it.each([
		{
			name: 'down arrow snaps hover scrolling to the true bottom when the remaining space is fractional',
			direction: 'down' as const,
			initialScrollTop: 19.5,
			scrollHeight: 100.5,
			clientHeight: 60,
			itemOffsets: [0, 40, 80],
			itemHeight: 20,
			expected: 40.5,
		},
		{
			name: 'down arrow keeps advancing when the next item bottom is fractionally within the visible bottom',
			direction: 'down' as const,
			initialScrollTop: 71.81818389892578,
			scrollHeight: 598,
			clientHeight: 440,
			itemOffsets: [32, 64, 96, 128, 160, 192, 224, 256, 336, 368, 400, 432, 448, 480, 512, 544],
			itemHeight: 32,
			expected: 104,
		},
		{
			name: 'down arrow scrolls to the bottom when trailing content extends past the last item',
			direction: 'down' as const,
			initialScrollTop: 390,
			scrollHeight: 600,
			clientHeight: 200,
			itemOffsets: DEFAULT_ITEM_OFFSETS,
			itemHeight: 40,
			expected: 400,
		},
		{
			name: 'up arrow keeps advancing when the previous item top is fractionally within the visible top',
			direction: 'up' as const,
			initialScrollTop: 72.18181610107422,
			scrollHeight: 598,
			clientHeight: 440,
			itemOffsets: [32, 71.5, 110, 142],
			itemHeight: 32,
			expected: 32,
		},
		{
			name: 'up arrow scrolls to the very top when no earlier item remains to land on',
			direction: 'up' as const,
			initialScrollTop: 100,
			scrollHeight: 600,
			clientHeight: 200,
			itemOffsets: [300, 340, 380],
			itemHeight: 40,
			expected: 0,
		},
	])('$name [sel-357]', async ({ direction, expected, ...geometry }) => {
		const { downArrow, upArrow, scrollTop } = await renderScrollableSelect(geometry);

		hoverArrow(direction === 'down' ? downArrow : upArrow, direction);
		advanceTimers(40);

		expect(scrollTop()).toBe(expected);
	});

	it('does not start auto-scrolling for a mouse move that did not move the pointer [sel-358]', async () => {
		const { downArrow, scrollTop } = await renderScrollableSelect({ initialScrollTop: 0 });

		mouseMove(downArrow, 0, 0);
		advanceTimers(400);

		expect(scrollTop()).toBe(0);
	});

	it('does not let continuous pointer movement postpone the scheduled scroll [sel-359]', async () => {
		const { downArrow, scrollTop } = await renderScrollableSelect({ initialScrollTop: 0 });

		mouseMove(downArrow, 0, 1);
		advanceTimers(30);

		mouseMove(downArrow, 1, 1);
		advanceTimers(15);

		expect(scrollTop()).toBe(40);
	});

	it('stops auto-scrolling once the pointer leaves the arrow [sel-360]', async () => {
		const { downArrow, scrollTop } = await renderScrollableSelect({ initialScrollTop: 0 });

		hoverArrow(downArrow, 'down');
		advanceTimers(40);

		expect(scrollTop()).toBe(40);

		downArrow.dispatchEvent(new MouseEvent('mouseleave'));
		advanceTimers(400);

		expect(scrollTop()).toBe(40);
	});

	it('snaps a sub-pixel offset to the exact top edge and then stops scrolling [sel-361]', async () => {
		const { upArrow, scrollTop, scrollWrites } = await renderScrollableSelect({ initialScrollTop: 0.4 });

		hoverArrow(upArrow, 'up');
		advanceTimers(40);

		expect(scrollTop()).toBe(0);

		const writesAtEdge = scrollWrites();

		advanceTimers(400);

		expect(scrollTop()).toBe(0);
		expect(scrollWrites()).toBe(writesAtEdge);
	});

	it('scrolls the popup itself when no Select.List is rendered [sel-362]', async () => {
		const { downArrow, scrollTop } = await renderScrollableSelect({ initialScrollTop: 0 });

		hoverArrow(downArrow, 'down');
		advanceTimers(40);

		expect(scrollTop()).toBe(40);
	});

	it.each(['up' as const, 'down' as const])(
		'reflects scrollability on the %s arrow when the popup has no registered items [sel-363]',
		async (direction) => {
			const { fixture, downArrow, upArrow } = await renderScrollableSelect({ initialScrollTop: 100, itemOffsets: [] });
			const arrow = direction === 'down' ? downArrow : upArrow;

			hoverArrow(arrow, direction);
			advanceTimers(40);
			fixture.detectChanges();

			expect(arrow.hasAttribute('data-visible')).toBe(true);
		},
	);

	it('hides the arrow when an item-less popup is already scrolled to its edge [sel-364]', async () => {
		const { fixture, downArrow } = await renderScrollableSelect({ initialScrollTop: 200, itemOffsets: [] });

		hoverArrow(downArrow, 'down');
		advanceTimers(40);
		fixture.detectChanges();

		expect(downArrow.hasAttribute('data-visible')).toBe(false);
	});

	it('ignores pointer interaction when the arrow has no scrollable popup [sel-365]', async () => {
		const fixture = TestBed.createComponent(ScrollHost);
		fixture.componentInstance.withPopup.set(false);
		await settle(fixture);
		vi.useFakeTimers();

		hoverArrow(get('down'), 'down');

		expect(() => {
			advanceTimers(400);
		}).not.toThrow();
	});
});

describe('<Select.ScrollUpArrow /> and <Select.ScrollDownArrow />', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('shows each arrow only while the popup can scroll that way, once the popup has scrolled', async () => {
		const { fixture, upArrow, downArrow } = await renderScrollableSelect({ initialScrollTop: 0 });

		get('popup').dispatchEvent(new Event('scroll'));
		fixture.detectChanges();
		expect(upArrow.hasAttribute('data-visible')).toBe(false);
		expect(downArrow.hasAttribute('data-visible')).toBe(true);

		get('popup').scrollTop = 200;
		get('popup').dispatchEvent(new Event('scroll'));
		fixture.detectChanges();
		expect(upArrow.hasAttribute('data-visible')).toBe(true);
		expect(downArrow.hasAttribute('data-visible')).toBe(false);
	});

	it('is hidden from assistive technology, names its direction and is positioned absolutely', async () => {
		const { upArrow, downArrow } = await renderScrollableSelect({ initialScrollTop: 0 });

		expect(upArrow.getAttribute('aria-hidden')).toBe('true');
		expect(upArrow.getAttribute('data-direction')).toBe('up');
		expect(downArrow.getAttribute('data-direction')).toBe('down');
		expect(downArrow.style.position).toBe('absolute');
	});

	it('clears the highlight when the pointer starts to scroll with an arrow', async () => {
		const { fixture, downArrow } = await renderScrollableSelect({ initialScrollTop: 0 });
		const first = get('popup').querySelector<HTMLElement>('[role="option"]');
		first?.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', movementX: 1, movementY: 1 }));
		fixture.detectChanges();
		expect(first?.hasAttribute('data-highlighted')).toBe(true);

		hoverArrow(downArrow, 'down');
		fixture.detectChanges();

		expect(first?.hasAttribute('data-highlighted')).toBe(false);
	});
});

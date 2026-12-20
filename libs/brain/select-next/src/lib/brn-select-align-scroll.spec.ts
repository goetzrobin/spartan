import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect keepMounted defaultValue="selected" [open]="open()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
			<div
				brnSelectPopup
				*brnSelectPortal
				data-testid="popup"
				[style.max-height]="maxHeight()"
				[style.min-height]="minHeight()"
			>
				<div brnSelectScrollUpArrow keepMounted data-testid="up"></div>
				@if (withList()) {
					<div brnSelectList data-testid="list">
						<div brnSelectItem value="selected">
							<span brnSelectItemText data-testid="selected-text">Selected</span>
						</div>
						<div brnSelectItem value="other"><span brnSelectItemText>Other</span></div>
					</div>
				} @else {
					<div brnSelectItem value="selected"><span brnSelectItemText data-testid="selected-text">Selected</span></div>
					<div brnSelectItem value="other"><span brnSelectItemText>Other</span></div>
				}
			</div>
		</div>
	`,
})
class StubbedHost {
	public readonly open = signal(false);
	public readonly withList = signal(true);
	public readonly maxHeight = signal('none');
	public readonly minHeight = signal<string | null>(null);
}

interface Layout {
	readonly viewportHeight: number;
	readonly triggerTop: number;
	readonly positionerHeight: number;
	readonly scrollHeight: number;
	readonly clientHeight: number;
	readonly selectedTextTop?: number;
	readonly popupMaxHeight?: string;
	readonly popupMinHeight?: string;
	readonly withList?: boolean;
	readonly opens?: boolean;
}

interface Aligned {
	readonly fixture: ComponentFixture<StubbedHost>;
	readonly positioner: HTMLElement;
	readonly scroller: HTMLElement;
	readonly scroll: { top: number };
}

const NEAR_TOP: Layout = {
	viewportHeight: 720,
	triggerTop: 300,
	positionerHeight: 200,
	scrollHeight: 400,
	clientHeight: 200,
};
const NEAR_END: Layout = {
	viewportHeight: 400,
	triggerTop: 200,
	positionerHeight: 200,
	scrollHeight: 400,
	clientHeight: 300,
	selectedTextTop: 300,
};

describe('aligned popup scroll resizing', () => {
	const root = document.documentElement;
	const restores: (() => void)[] = [];

	function stubProperty(target: object, property: string, descriptor: PropertyDescriptor): void {
		const before = Object.getOwnPropertyDescriptor(target, property);
		Object.defineProperty(target, property, { ...descriptor, configurable: true });
		restores.push(() => {
			if (before === undefined) Reflect.deleteProperty(target, property);
			else Object.defineProperty(target, property, before);
		});
	}

	function stubRect(node: HTMLElement, left: number, top: number, width: number, height: number): void {
		stubProperty(node, 'getBoundingClientRect', { value: () => new DOMRect(left, top, width, height) });
		stubProperty(node, 'offsetWidth', { value: width });
		stubProperty(node, 'offsetHeight', { value: height });
	}

	afterEach(() => {
		for (let restore = restores.pop(); restore !== undefined; restore = restores.pop()) restore();
	});

	function positionerOf(popup: HTMLElement): HTMLElement {
		const element = popup.closest<HTMLElement>('[data-brn-popover-positioner]');
		if (element === null) throw new Error('Select align spec: the popup has no positioner.');
		return element;
	}

	async function renderAligned(layout: Layout): Promise<Aligned> {
		stubProperty(root, 'clientHeight', { value: layout.viewportHeight });
		stubProperty(root, 'clientWidth', { value: 400 });
		const fixture = TestBed.createComponent(StubbedHost);
		fixture.componentInstance.maxHeight.set(layout.popupMaxHeight ?? 'none');
		fixture.componentInstance.minHeight.set(layout.popupMinHeight ?? null);
		fixture.componentInstance.withList.set(layout.withList ?? true);
		await settle(fixture);

		const scroll = { top: 0 };
		const scroller = layout.withList === false ? get('popup') : get('list');
		const positioner = positionerOf(get('popup'));
		stubRect(get('trigger'), 10, layout.triggerTop, 80, 30);
		stubRect(get('value'), 10, layout.triggerTop, 60, 30);
		stubRect(positioner, 10, 0, 108, layout.positionerHeight);
		stubProperty(scroller, 'scrollTop', {
			get: () => scroll.top,
			set: (value: number) => {
				scroll.top = value;
			},
		});
		stubProperty(scroller, 'scrollHeight', { value: layout.scrollHeight });
		stubProperty(scroller, 'clientHeight', { value: layout.clientHeight });
		if (layout.selectedTextTop !== undefined) stubRect(get('selected-text'), 10, layout.selectedTextTop, 80, 30);
		if (layout.opens === false) return { fixture, positioner, scroller, scroll };

		fixture.componentInstance.open.set(true);
		await until(fixture, () => {
			expect(positioner.getAttribute('data-side')).toBe('none');
		});
		return { fixture, positioner, scroller, scroll };
	}

	async function scrollTo(aligned: Aligned, top: number, target: HTMLElement = aligned.scroller): Promise<void> {
		aligned.scroll.top = top;
		target.dispatchEvent(new Event('scroll'));
		await settle(aligned.fixture);
	}

	async function pinned(aligned: Aligned, edge: 'top' | 'bottom'): Promise<void> {
		await until(aligned.fixture, () => {
			expect(aligned.positioner.style[edge]).toBe('0px');
		});
	}

	it('anchors the popup to the viewport bottom when the selection sits near the list top [sel-142]', async () => {
		const aligned = await renderAligned(NEAR_TOP);

		await pinned(aligned, 'bottom');
		expect(aligned.positioner.style.top).toBe('');
	});

	it('grows a bottom-anchored popup as the list is scrolled and re-pins it to the top [sel-143]', async () => {
		const aligned = await renderAligned(NEAR_TOP);
		await pinned(aligned, 'bottom');

		await scrollTo(aligned, 100);

		expect(aligned.positioner.style.height).toBe('300px');
		expect(aligned.scroll.top).toBe(0);
	});

	it('consumes a sub-pixel overscroll into the popup height [sel-144]', async () => {
		const aligned = await renderAligned(NEAR_TOP);
		await pinned(aligned, 'bottom');

		await scrollTo(aligned, 0.5);

		expect(aligned.positioner.style.height).toBe('200.5px');
		expect(aligned.scroll.top).toBe(0);
	});

	it('leaves the popup height alone when the list is already at the anchored edge [sel-145]', async () => {
		const aligned = await renderAligned(NEAR_TOP);
		await pinned(aligned, 'bottom');
		const before = aligned.positioner.style.height;

		await scrollTo(aligned, 0);

		expect(before).not.toBe('');
		expect(aligned.positioner.style.height).toBe(before);
	});

	it('grows a top-anchored popup upward and keeps the list pinned to the bottom [sel-146]', async () => {
		const aligned = await renderAligned(NEAR_END);
		await pinned(aligned, 'top');
		expect(aligned.positioner.style.bottom).toBe('');

		await scrollTo(aligned, 0);

		expect(aligned.positioner.style.height).toBe('300px');
		expect(aligned.scroll.top).toBe(100);
	});

	it('stops growing a top-anchored popup once it fills the available height [sel-147]', async () => {
		const aligned = await renderAligned({ ...NEAR_END, positionerHeight: 300 });
		await pinned(aligned, 'top');

		await scrollTo(aligned, 0);
		expect(aligned.positioner.style.height).toBe('380px');

		await scrollTo(aligned, 50);
		expect(aligned.positioner.style.height).toBe('380px');
	});

	it('pins a top-anchored popup that already fills the viewport to the end of the list [sel-148]', async () => {
		const aligned = await renderAligned({ ...NEAR_END, positionerHeight: 380 });
		await pinned(aligned, 'top');
		const before = aligned.positioner.style.height;

		await scrollTo(aligned, 100);
		expect(aligned.scroll.top).toBe(100);
		expect(aligned.positioner.style.height).toBe(before);

		await scrollTo(aligned, 99.5);
		expect(aligned.positioner.style.height).toBe(before);
		expect(aligned.scroll.top).toBe(99.5);
	});

	it('stops resizing once a max-height constrained popup is fully grown [sel-149]', async () => {
		const aligned = await renderAligned({ ...NEAR_TOP, popupMaxHeight: '100px' });
		await pinned(aligned, 'bottom');
		const before = aligned.positioner.style.height;

		await scrollTo(aligned, 100);

		expect(before).not.toBe('');
		expect(aligned.positioner.style.height).toBe(before);
	});

	it('treats a zero max-height as unconstrained rather than collapsing the popup [sel-150]', async () => {
		const aligned = await renderAligned({ ...NEAR_TOP, popupMaxHeight: '0px' });
		await pinned(aligned, 'bottom');

		await scrollTo(aligned, 100);

		expect(aligned.positioner.style.height).toBe('300px');
	});

	it('centers the transform origin when the positioner has no measurable height [sel-151]', async () => {
		const aligned = await renderAligned({ ...NEAR_TOP, positionerHeight: 0, selectedTextTop: 100 });
		await pinned(aligned, 'bottom');

		expect(get('popup').style.getPropertyValue('--transform-origin')).toBe('50% 50%');
	});

	it('never applies a non-positive height when the viewport collapses below the margins [sel-152]', async () => {
		const aligned = await renderAligned(NEAR_TOP);
		await pinned(aligned, 'bottom');
		const before = aligned.positioner.style.height;
		stubProperty(root, 'clientHeight', { value: 20 });

		await scrollTo(aligned, 100);

		expect(before).not.toBe('');
		expect(aligned.positioner.style.height).toBe(before);
	});

	it('ignores a pinch-zoomed visual viewport outside WebKit [sel-153]', async () => {
		if (window.visualViewport !== null) stubProperty(window.visualViewport, 'scale', { value: 1.5 });

		const aligned = await renderAligned(NEAR_TOP);

		expect(aligned.positioner.getAttribute('data-side')).toBe('none');
	});

	it('ignores scroll events bubbling to the popup while a Select.List owns scrolling [sel-154]', async () => {
		const aligned = await renderAligned(NEAR_TOP);
		await pinned(aligned, 'bottom');
		const before = aligned.positioner.style.height;
		const popup = get('popup');
		stubProperty(popup, 'scrollTop', { value: 50 });
		stubProperty(popup, 'scrollHeight', { value: 400 });
		stubProperty(popup, 'clientHeight', { value: 200 });

		await scrollTo(aligned, 100, popup);
		expect(aligned.positioner.style.height).toBe(before);

		await scrollTo(aligned, 100);
		expect(aligned.positioner.style.height).toBe('300px');
	});

	it('grows the popup when it is itself the scroll container [sel-155]', async () => {
		const aligned = await renderAligned({ ...NEAR_TOP, withList: false });
		await pinned(aligned, 'bottom');

		await scrollTo(aligned, 100);

		expect(aligned.positioner.style.height).toBe('300px');
		expect(aligned.scroll.top).toBe(0);
	});

	it('keeps scrolling the aligned list at browser zoom after the popup fills the available height [sel-138]', async () => {
		const aligned = await renderAligned({
			viewportHeight: 420,
			triggerTop: 200,
			positionerHeight: 200,
			scrollHeight: 598,
			clientHeight: 226,
			popupMaxHeight: '225.538px',
		});
		await pinned(aligned, 'bottom');
		const zoomed = new DOMRect(10, 0, 108, 202.984375);
		stubProperty(aligned.positioner, 'getBoundingClientRect', { value: () => zoomed });
		stubProperty(aligned.positioner, 'offsetWidth', { value: 120 });
		stubProperty(aligned.positioner, 'offsetHeight', { value: 225.538 });

		await scrollTo(aligned, 14);

		expect(aligned.positioner.style.height).toBe('226px');
		expect(aligned.scroll.top).toBe(14);
	});

	it('treats short popups as top-positioned when maxScrollTop is off by 1px [sel-139]', async () => {
		const aligned = await renderAligned({
			viewportHeight: 646,
			triggerTop: 170.3793487548828,
			positionerHeight: 63.96739196777344,
			scrollHeight: 64,
			clientHeight: 63,
			withList: false,
		});

		await until(aligned.fixture, () => {
			expect({
				side: aligned.positioner.getAttribute('data-side'),
				hasTop: aligned.positioner.style.top !== '',
				bottom: aligned.positioner.style.bottom,
			}).toEqual({ side: 'none', hasTop: true, bottom: '' });
		});
	});

	it('keeps alignItemWithTrigger active when the aligned height is fractionally below minHeight [sel-140]', async () => {
		const aligned = await renderAligned({
			viewportHeight: 646,
			triggerTop: 170.3793487548828,
			positionerHeight: 63.96739196777344,
			scrollHeight: 64,
			clientHeight: 63,
			popupMinHeight: '65px',
			withList: false,
		});

		await settle(aligned.fixture);

		expect(aligned.positioner.getAttribute('data-side')).toBe('none');
		expect(aligned.positioner.style.top).not.toBe('');
	});

	it('does not resize the positioner when the list scrolls before the popup is placed [sel-141]', async () => {
		const aligned = await renderAligned({ ...NEAR_TOP, opens: false });
		const { positioner } = aligned;
		const before = { height: positioner.style.height, top: positioner.style.top, bottom: positioner.style.bottom };

		await scrollTo(aligned, 100);

		expect({ height: positioner.style.height, top: positioner.style.top, bottom: positioner.style.bottom }).toEqual(
			before,
		);
		expect(find('up')?.hasAttribute('data-visible')).toBe(false);
	});
});

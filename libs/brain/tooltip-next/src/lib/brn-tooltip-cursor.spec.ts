import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnTooltipCursorAxis, BrnTooltip, BrnTooltipImports, createBrnTooltipHandle } from '../index';

const TRIGGER_WIDTH = 300;
const TRIGGER_HEIGHT = 40;
const FAR_X = 240;
const NEAR_X = 60;
const CURSOR_Y = 20;
const OPEN_DELAY = 100;
const TOLERANCE = 2;

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 100px; padding-left: 40px">
			<button data-testid="before">Before</button>
			<span brnTooltip #tip="brnTooltip" side="bottom" [trackCursorAxis]="axis()" [keepMounted]="keepMounted()">
				<button
					brnTooltipTrigger
					data-testid="trigger"
					[delay]="delay()"
					closeDelay="0"
					[style.width.px]="triggerWidth"
					[style.height.px]="triggerHeight"
				>
					Trigger
				</button>
				<span
					brnTooltipContent
					*brnTooltipPortal
					data-testid="content"
					style="display: block; width: 40px; height: 20px"
				>
					Tooltip
				</span>
			</span>
		</div>
	`,
})
class AxisHost {
	public readonly axis = input<BrnTooltipCursorAxis>('x');
	public readonly delay = input(OPEN_DELAY);
	public readonly keepMounted = input(false);
	public readonly tooltip = viewChild.required<BrnTooltip>('tip');
	public readonly triggerWidth = TRIGGER_WIDTH;
	public readonly triggerHeight = TRIGGER_HEIGHT;
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<button brnTooltipTrigger [handle]="handle" id="trigger-1" data-testid="trigger-1">Trigger 1</button>
			<button brnTooltipTrigger [handle]="handle" id="trigger-2" data-testid="trigger-2">Trigger 2</button>
			<span brnTooltip [handle]="handle" trackCursorAxis="both">
				<span brnTooltipContent *brnTooltipPortal data-testid="content">Content</span>
			</span>
		</div>
	`,
})
class DetachedHost {
	public readonly handle = createBrnTooltipHandle();
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 100px; display: flex; flex-direction: column; gap: 160px; align-items: start">
			<button brnTooltipTrigger [handle]="handle" id="upper" data-testid="upper" delay="0">Upper</button>
			<button brnTooltipTrigger [handle]="handle" id="lower" data-testid="lower" delay="0">Lower</button>
		</div>
		<span brnTooltip [handle]="handle" side="bottom" trackCursorAxis="x">
			<span brnTooltipContent *brnTooltipPortal data-testid="content">Content</span>
		</span>
	`,
})
class StackedHost {
	public readonly handle = createBrnTooltipHandle();
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

function at(offsetX: number): { clientX: number; clientY: number } {
	const rect = get('trigger').getBoundingClientRect();
	return { clientX: rect.left + offsetX, clientY: rect.top + CURSOR_Y };
}

function hover(offsetX: number): void {
	const trigger = get('trigger');
	const point = at(offsetX);
	trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse', ...point }));
	trigger.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', ...point, bubbles: true }));
}

function leave(): void {
	get('trigger').dispatchEvent(
		new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: document.body }),
	);
	document.body.dispatchEvent(
		new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 0, clientY: 2000, bubbles: true }),
	);
}

function contentCentre(): number {
	const rect = get('content').getBoundingClientRect();
	return rect.left + rect.width / 2;
}

function triggerCentre(): number {
	const rect = get('trigger').getBoundingClientRect();
	return rect.left + rect.width / 2;
}

describe('BrnTooltip trackCursorAxis', () => {
	let fixture: ComponentFixture<AxisHost>;

	function create(setup: (fixture: ComponentFixture<AxisHost>) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(AxisHost);
		setup(fixture);
		return settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('lets pointer events through the tooltip when it tracks both axes [tt-30]', async () => {
		await create((f) => {
			f.componentRef.setInput('axis', 'both');
			f.componentRef.setInput('delay', 0);
		});
		hover(FAR_X);
		await settle(fixture, 20);
		expect(get('content').style.pointerEvents).toBe('none');
	});

	it('keeps the tooltip hoverable when it tracks one axis [tt-31]', async () => {
		await create((f) => {
			f.componentRef.setInput('delay', 0);
		});
		hover(FAR_X);
		await settle(fixture, 20);
		expect(get('content').style.pointerEvents).toBe('');
	});

	it('follows the cursor on the first delayed hover along x [tt-42]', async () => {
		await create();
		const cursor = at(FAR_X).clientX;
		hover(FAR_X);
		await settle(fixture, OPEN_DELAY + 50);
		expect(Math.abs(contentCentre() - cursor)).toBeLessThanOrEqual(TOLERANCE);
	});

	it('follows the cursor along y with the trigger as the x position', async () => {
		await create((f) => {
			f.componentRef.setInput('axis', 'y');
		});
		hover(FAR_X);
		await settle(fixture, OPEN_DELAY + 50);
		expect(Math.abs(contentCentre() - triggerCentre())).toBeLessThanOrEqual(TOLERANCE);
		const top = get('content').getBoundingClientRect().top;
		expect(Math.round(top)).toBe(Math.round(at(FAR_X).clientY));
	});

	it('stops following the cursor once trackCursorAxis is turned off while closed [tt-43]', async () => {
		await create();
		hover(FAR_X);
		await settle(fixture, OPEN_DELAY + 50);
		expect(Math.abs(contentCentre() - at(FAR_X).clientX)).toBeLessThanOrEqual(TOLERANCE);
		leave();
		await settle(fixture, 30);
		expect(find('content')).toBeNull();

		fixture.componentRef.setInput('axis', 'none');
		await settle(fixture);
		hover(FAR_X);
		await settle(fixture, OPEN_DELAY + 50);
		expect(Math.abs(contentCentre() - triggerCentre())).toBeLessThanOrEqual(TOLERANCE);
	});

	it('takes the new cursor position when it closes and opens again [tt-44]', async () => {
		await create();
		hover(FAR_X);
		await settle(fixture, OPEN_DELAY + 50);
		leave();
		await settle(fixture, 30);
		expect(find('content')).toBeNull();

		hover(NEAR_X);
		await settle(fixture, OPEN_DELAY + 50);
		expect(Math.abs(contentCentre() - at(NEAR_X).clientX)).toBeLessThanOrEqual(TOLERANCE);
	});

	it('opens from code at the last cursor position [tt-45]', async () => {
		await create((f) => {
			f.componentRef.setInput('delay', 0);
		});
		hover(FAR_X);
		await settle(fixture, 20);
		fixture.componentInstance.tooltip().api.close();
		await settle(fixture, 20);
		expect(find('content')).toBeNull();

		fixture.componentInstance.tooltip().api.open();
		await settle(fixture, 20);
		expect(Math.abs(contentCentre() - at(FAR_X).clientX)).toBeLessThanOrEqual(TOLERANCE);
	});

	it('keeps following the cursor while a kept-mounted tooltip is closed [tt-46]', async () => {
		await create((f) => {
			f.componentRef.setInput('delay', 0);
			f.componentRef.setInput('keepMounted', true);
		});
		hover(FAR_X);
		await settle(fixture, 20);
		fixture.componentInstance.tooltip().api.close();
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(false);

		const near = at(NEAR_X);
		document.body.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', ...near, bubbles: true }));
		fixture.componentInstance.tooltip().api.open();
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(Math.abs(contentCentre() - near.clientX)).toBeLessThanOrEqual(TOLERANCE);
	});
});

describe('BrnTooltip trackCursorAxis as a model', () => {
	let fixture: ComponentFixture<AxisHost>;
	let listeners: number;
	const added = (type: string) => type === 'pointermove' && (listeners += 1);
	const removed = (type: string) => type === 'pointermove' && (listeners -= 1);

	async function create(setup: (fixture: ComponentFixture<AxisHost>) => void = () => undefined): Promise<void> {
		listeners = 0;
		const add = document.addEventListener.bind(document);
		const remove = document.removeEventListener.bind(document);
		vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
			added(type);
			add(type, listener, options);
		});
		vi.spyOn(document, 'removeEventListener').mockImplementation((type, listener, options) => {
			removed(type);
			remove(type, listener, options);
		});
		fixture = TestBed.createComponent(AxisHost);
		setup(fixture);
		await settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
		vi.restoreAllMocks();
	});

	it('opens on the trigger and ignores the mouse when focus opens it after a hover', async () => {
		await create((f) => {
			f.componentRef.setInput('delay', 0);
		});
		hover(FAR_X);
		await settle(fixture, 20);
		expect(Math.abs(contentCentre() - at(FAR_X).clientX)).toBeLessThanOrEqual(TOLERANCE);
		leave();
		await settle(fixture, 30);
		expect(find('content')).toBeNull();

		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(find('content')).not.toBeNull();
		expect(Math.abs(contentCentre() - triggerCentre())).toBeLessThanOrEqual(TOLERANCE);
		document.body.dispatchEvent(
			new PointerEvent('pointermove', { pointerType: 'mouse', ...at(NEAR_X), bubbles: true }),
		);
		await settle(fixture, 20);
		expect(Math.abs(contentCentre() - triggerCentre())).toBeLessThanOrEqual(TOLERANCE);
	});

	it('stops following once the cursor enters the tooltip, until the trigger is entered again', async () => {
		await create((f) => {
			f.componentRef.setInput('delay', 0);
		});
		hover(FAR_X);
		await settle(fixture, 20);
		const content = get('content');
		const inside = content.getBoundingClientRect();
		content.dispatchEvent(
			new PointerEvent('pointermove', {
				pointerType: 'mouse',
				clientX: inside.left + 1,
				clientY: inside.top + 1,
				bubbles: true,
			}),
		);
		document.body.dispatchEvent(
			new PointerEvent('pointermove', { pointerType: 'mouse', ...at(NEAR_X), bubbles: true }),
		);
		await settle(fixture, 20);
		expect(Math.abs(contentCentre() - at(FAR_X).clientX)).toBeLessThanOrEqual(TOLERANCE);

		get('trigger').dispatchEvent(
			new PointerEvent('pointermove', { pointerType: 'mouse', ...at(NEAR_X), bubbles: true }),
		);
		await settle(fixture, 20);
		expect(Math.abs(contentCentre() - at(NEAR_X).clientX)).toBeLessThanOrEqual(TOLERANCE);
	});

	it('follows again from the trigger after code opened it and the cursor passed over the tooltip', async () => {
		await create((f) => {
			f.componentRef.setInput('delay', 0);
		});
		fixture.componentInstance.tooltip().api.open();
		await settle(fixture, 20);
		const content = get('content');
		const inside = content.getBoundingClientRect();
		content.dispatchEvent(
			new PointerEvent('pointermove', {
				pointerType: 'mouse',
				clientX: inside.left + 1,
				clientY: inside.top + 1,
				bubbles: true,
			}),
		);
		await settle(fixture, 20);
		expect(listeners).toBe(0);

		get('trigger').dispatchEvent(
			new PointerEvent('pointermove', { pointerType: 'mouse', ...at(NEAR_X), bubbles: true }),
		);
		await settle(fixture, 20);
		document.body.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', ...at(FAR_X), bubbles: true }));
		await settle(fixture, 20);
		expect(listeners).toBe(1);
		expect(Math.abs(contentCentre() - at(FAR_X).clientX)).toBeLessThanOrEqual(TOLERANCE);
	});

	it('listens to the document only while it follows the cursor', async () => {
		await create((f) => {
			f.componentRef.setInput('delay', 0);
		});
		expect(listeners).toBe(0);
		hover(FAR_X);
		await settle(fixture, 20);
		expect(listeners).toBe(1);
		leave();
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
		expect(listeners).toBe(0);
	});

	it('never listens to the document when it does not track the cursor', async () => {
		await create((f) => {
			f.componentRef.setInput('axis', 'none');
			f.componentRef.setInput('delay', 0);
		});
		hover(FAR_X);
		await settle(fixture, 20);
		expect(find('content')).not.toBeNull();
		expect(listeners).toBe(0);
	});

	it('marks the tooltip data-instant tracking-cursor while it tracks the cursor', async () => {
		await create((f) => {
			f.componentRef.setInput('delay', 0);
		});
		hover(FAR_X);
		await settle(fixture, 20);
		expect(get('content').getAttribute('data-instant')).toBe('tracking-cursor');
	});
});

describe('BrnTooltip trackCursorAxis with detached triggers', () => {
	it('takes the trigger it moves to from code for the untracked axis', async () => {
		const fixture = TestBed.createComponent(StackedHost);
		try {
			await settle(fixture);
			const upper = get('upper');
			const rect = upper.getBoundingClientRect();
			const point = { pointerType: 'mouse', clientX: rect.left + 4, clientY: rect.top + 4 };
			upper.dispatchEvent(new PointerEvent('pointerenter', point));
			upper.dispatchEvent(new PointerEvent('pointermove', { ...point, bubbles: true }));
			await settle(fixture, 20);
			expect(Math.abs(get('content').getBoundingClientRect().top - rect.bottom)).toBeLessThanOrEqual(TOLERANCE);

			fixture.componentInstance.handle.open('lower');
			await settle(fixture, 20);
			const lower = get('lower').getBoundingClientRect();
			expect(Math.abs(get('content').getBoundingClientRect().top - lower.bottom)).toBeLessThanOrEqual(TOLERANCE);
		} finally {
			fixture.destroy();
		}
	});

	it('closes when another trigger is pressed [tt-84]', async () => {
		const fixture = TestBed.createComponent(DetachedHost);
		try {
			await settle(fixture);
			fixture.componentInstance.handle.open('trigger-1');
			await settle(fixture, 20);
			expect(find('content')).not.toBeNull();

			const other = get('trigger-2');
			other.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
			other.click();
			await settle(fixture, 30);
			expect(find('content')).toBeNull();
		} finally {
			fixture.destroy();
		}
	});
});

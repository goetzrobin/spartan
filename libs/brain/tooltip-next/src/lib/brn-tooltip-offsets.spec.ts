import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnOffset, BrnOffsetData, BrnSide } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports } from '../index';

const SIDES: readonly BrnSide[] = ['top', 'right', 'bottom', 'left'];
const GAP = 10;
const RTL_GAP = 20;
const ANCHOR_WIDTH = 56;
const ANCHOR_HEIGHT = 24;
const POPUP_WIDTH = 80;
const POPUP_HEIGHT = 30;

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: flex; flex-direction: column; align-items: center; gap: 120px; padding: 150px 0">
			@for (side of sides; track side) {
				<span brnTooltip defaultOpen [side]="side" [sideOffset]="sideOffset()">
					<button brnTooltipTrigger [attr.data-testid]="'trigger-' + side" style="width: 60px; height: 30px">
						{{ side }}
					</button>
					<span brnTooltipContent *brnTooltipPortal [attr.data-testid]="'content-' + side">Tip</span>
				</span>
			}
		</div>
	`,
})
class SidesHost {
	public readonly sides = SIDES;
	public readonly sideOffset = signal(GAP);
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="position: fixed; inset: 0; display: flex; align-items: center; justify-content: center">
			<span brnTooltip defaultOpen side="right" [sideOffset]="gap">
				<button brnTooltipTrigger data-testid="trigger-right">trigger</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="content-right">Tip</span>
			</span>
		</div>
	`,
})
class RtlHost {
	public readonly gap = RTL_GAP;
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="position: fixed; top: 100px; left: 200px">
			<span brnTooltip defaultOpen side="bottom" [sideOffset]="sideOffset()" [alignOffset]="alignOffset()">
				<button
					brnTooltipTrigger
					data-testid="trigger-bottom"
					[style.width.px]="anchorWidth"
					[style.height.px]="anchorHeight"
					style="box-sizing: border-box; padding: 0; border: 0; overflow: hidden"
				>
					T
				</button>
				<span
					brnTooltipContent
					*brnTooltipPortal
					data-testid="content-bottom"
					[style.width.px]="popupWidth"
					[style.height.px]="popupHeight"
					style="display: block; box-sizing: border-box"
				></span>
			</span>
		</div>
	`,
})
class FunctionHost {
	public readonly sideOffset = signal<BrnOffset>(0);
	public readonly alignOffset = signal<BrnOffset>(0);
	public readonly anchorWidth = ANCHOR_WIDTH;
	public readonly anchorHeight = ANCHOR_HEIGHT;
	public readonly popupWidth = POPUP_WIDTH;
	public readonly popupHeight = POPUP_HEIGHT;
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function gap(side: BrnSide): number {
	const trigger = get(`trigger-${side}`).getBoundingClientRect();
	const content = get(`content-${side}`).getBoundingClientRect();
	switch (side) {
		case 'top': {
			return Math.round(trigger.top - content.bottom);
		}
		case 'bottom': {
			return Math.round(content.top - trigger.bottom);
		}
		case 'left': {
			return Math.round(trigger.left - content.right);
		}
		case 'right': {
			return Math.round(content.left - trigger.right);
		}
	}
}

const gaps = () => SIDES.map((side) => `${side} ${gap(side)}`);
const each = (value: number) => SIDES.map((side) => `${side} ${value}`);

describe('BrnTooltip sideOffset', () => {
	let fixture: ComponentFixture<SidesHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SidesHost);
		await settle(fixture, 30);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps the gap away from the trigger on each of the four sides [old-tip-4]', () => {
		expect(SIDES.map((side) => get(`content-${side}`).getAttribute('data-side'))).toEqual([...SIDES]);
		expect(gaps()).toEqual(each(GAP));
	});

	it('puts the tooltip against the trigger at 0 and over it with a negative offset [old-tip-5]', async () => {
		fixture.componentInstance.sideOffset.set(0);
		await settle(fixture, 30);
		expect(gaps()).toEqual(each(0));
		fixture.componentInstance.sideOffset.set(-5);
		await settle(fixture, 30);
		expect(gaps()).toEqual(each(-5));
	});

	it('moves an open tooltip when sideOffset changes [old-tip-19]', async () => {
		expect(gap('bottom')).toBe(GAP);
		fixture.componentInstance.sideOffset.set(GAP * 2);
		await settle(fixture, 30);
		expect(gaps()).toEqual(each(GAP * 2));
	});
});

describe('BrnTooltip sideOffset in a right-to-left page', () => {
	afterEach(() => {
		document.documentElement.dir = '';
	});

	it('keeps the gap pointing away from the trigger, with right meaning the physical right [old-tip-21]', async () => {
		document.documentElement.dir = 'rtl';
		const fixture = TestBed.createComponent(RtlHost);
		await settle(fixture, 30);
		expect(get('content-right').getAttribute('data-side')).toBe('right');
		expect(gap('right')).toBe(RTL_GAP);
		fixture.destroy();
	});
});

describe('BrnTooltip offset functions', () => {
	let fixture: ComponentFixture<FunctionHost>;

	beforeEach(() => {
		fixture = TestBed.createComponent(FunctionHost);
	});

	afterEach(() => {
		fixture.destroy();
	});

	const shift = () => {
		const trigger = get('trigger-bottom').getBoundingClientRect();
		const content = get('content-bottom').getBoundingClientRect();
		return {
			x: Math.round(content.left - (trigger.left + (ANCHOR_WIDTH - POPUP_WIDTH) / 2)),
			y: Math.round(content.top - trigger.bottom),
		};
	};

	it('offsets the tooltip by what the sideOffset and alignOffset functions return [tt-171]', async () => {
		const seen: BrnOffsetData[] = [];
		fixture.componentInstance.sideOffset.set((data) => {
			seen.push(data);
			return data.positioner.width + data.anchor.width;
		});
		await settle(fixture, 30);
		expect(shift()).toEqual({ x: 0, y: POPUP_WIDTH + ANCHOR_WIDTH });
		expect(seen.at(-1)).toEqual({
			side: 'bottom',
			align: 'center',
			anchor: { width: ANCHOR_WIDTH, height: ANCHOR_HEIGHT },
			positioner: { width: POPUP_WIDTH, height: POPUP_HEIGHT },
		});

		fixture.componentInstance.sideOffset.set(0);
		fixture.componentInstance.alignOffset.set((data) => data.positioner.width);
		await settle(fixture, 30);
		expect(shift()).toEqual({ x: POPUP_WIDTH, y: 0 });
	});

	it('moves a centred tooltip along by a number alignOffset', async () => {
		fixture.componentInstance.alignOffset.set(GAP);
		await settle(fixture, 30);
		expect(shift()).toEqual({ x: GAP, y: 0 });
	});
});

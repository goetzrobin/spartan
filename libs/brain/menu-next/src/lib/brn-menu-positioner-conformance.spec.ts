import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type {
	BrnAlign,
	BrnAlignCollision,
	BrnFallbackAxisSide,
	BrnOffset,
	BrnOffsetData,
	BrnSideCollision,
	BrnSideSetting,
} from '@spartan-ng/brain/popover-next';
import { BrnMenuImports } from '../index';
import { get } from './brn-menu-testing';

const ANCHOR_WIDTH = 72;
const ANCHOR_HEIGHT = 36;
const POPUP_WIDTH = 52;
const POPUP_HEIGHT = 24;
const BASELINE_X = (ANCHOR_WIDTH - POPUP_WIDTH) / 2;
const BASELINE_Y = ANCHOR_HEIGHT;
const NUMBER_OFFSET = 7;
const COLLISION_PADDING = 12;
const EDGE_SIDE_OFFSET = 8;
const TALL_POPUP = '75vh';
const WIDE_POPUP = '80vw';

type OffsetProp = 'sideOffset' | 'alignOffset';

interface OffsetCase {
	readonly prop: OffsetProp;
	readonly numberPosition: { readonly x: number; readonly y: number };
	readonly offset: (data: BrnOffsetData) => number;
	readonly functionPosition: { readonly x: number; readonly y: number };
}

const OFFSET_CASES: readonly OffsetCase[] = [
	{
		prop: 'sideOffset',
		numberPosition: { x: BASELINE_X, y: BASELINE_Y + NUMBER_OFFSET },
		offset: (data) => data.positioner.width + data.anchor.width,
		functionPosition: { x: BASELINE_X, y: BASELINE_Y + POPUP_WIDTH + ANCHOR_WIDTH },
	},
	{
		prop: 'alignOffset',
		numberPosition: { x: BASELINE_X + NUMBER_OFFSET, y: BASELINE_Y },
		offset: (data) => data.positioner.width,
		functionPosition: { x: BASELINE_X + POPUP_WIDTH, y: BASELINE_Y },
	},
];

interface DataCase {
	readonly description: string;
	readonly side: BrnSideSetting;
	readonly align: BrnAlign;
	readonly key: 'side' | 'align';
	readonly dir: 'ltr' | 'rtl';
	readonly expected: string;
}

const DATA_CASES: readonly DataCase[] = [
	{
		description: 'the latest side after a flip',
		side: 'left',
		align: 'center',
		key: 'side',
		dir: 'ltr',
		expected: 'right',
	},
	{
		description: 'the latest align after a flip',
		side: 'right',
		align: 'start',
		key: 'align',
		dir: 'ltr',
		expected: 'end',
	},
	{
		description: 'the logical side after a flip',
		side: 'inline-start',
		align: 'center',
		key: 'side',
		dir: 'ltr',
		expected: 'inline-end',
	},
	{
		description: 'the logical side in RTL mode',
		side: 'inline-start',
		align: 'center',
		key: 'side',
		dir: 'rtl',
		expected: 'inline-start',
	},
];

const DATA_FAMILY = OFFSET_CASES.flatMap(({ prop }) => DATA_CASES.map((test) => ({ ...test, prop })));

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()" [style]="frame()">
			<div
				brnMenu
				[open]="open()"
				[side]="side()"
				[align]="align()"
				[sideOffset]="sideOffset()"
				[alignOffset]="alignOffset()"
				[collisionPadding]="collisionPadding()"
				[fallbackAxisSide]="fallbackAxisSide()"
			>
				<button
					brnMenuTrigger
					style="box-sizing: border-box; padding: 0; border: 0; display: block"
					[style.width.px]="anchorWidth"
					[style.height.px]="anchorHeight"
				>
					T
				</button>
				<div
					brnMenuContent
					*brnMenuPortal
					data-testid="menu"
					style="display: block; box-sizing: border-box; padding: 0; border: 0; overflow: hidden"
					[style.width]="popupWidth()"
					[style.height]="popupHeight()"
					[style.max-height]="popupMaxHeight()"
				></div>
			</div>
		</div>
	`,
})
class PositionerHost {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly frame = signal('position: fixed; top: 0; left: 0');
	public readonly open = signal(true);
	public readonly side = signal<BrnSideSetting>('bottom');
	public readonly align = signal<BrnAlign>('center');
	public readonly sideOffset = signal<BrnOffset>(0);
	public readonly alignOffset = signal<BrnOffset>(0);
	public readonly collisionPadding = signal<number | undefined>(undefined);
	public readonly fallbackAxisSide = signal<BrnFallbackAxisSide | undefined>(undefined);
	public readonly popupWidth = signal(`${POPUP_WIDTH}px`);
	public readonly popupHeight = signal(`${POPUP_HEIGHT}px`);
	public readonly popupMaxHeight = signal<string | null>(null);
	public readonly anchorWidth = ANCHOR_WIDTH;
	public readonly anchorHeight = ANCHOR_HEIGHT;
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<button brnMenuTrigger style="position: fixed; top: 0; left: 0">Actions</button>
			<div brnMenuContent *brnMenuPortal style="width: 80px">
				<ng-container brnSubmenu [open]="true" [sideCollision]="sideCollision()" [alignCollision]="alignCollision()">
					<div brnSubmenuTrigger>More</div>
					<div
						brnMenuContent
						*brnMenuPortal
						data-testid="submenu"
						style="display: block; height: 24px"
						[style.width]="wideWidth"
					></div>
				</ng-container>
			</div>
		</div>
	`,
})
class SubmenuHost {
	public readonly sideCollision = signal<BrnSideCollision | undefined>(undefined);
	public readonly alignCollision = signal<BrnAlignCollision | undefined>(undefined);
	public readonly wideWidth = WIDE_POPUP;
}

const positioner = (id = 'menu') => get(id).parentElement ?? get(id);

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			check();
		},
		{ timeout: 3000, interval: 10 },
	);
}

describe('BrnMenu positioner conformance', () => {
	let fixture: ComponentFixture<PositionerHost>;
	let host: PositionerHost;

	beforeEach(() => {
		fixture = TestBed.createComponent(PositionerHost);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each(OFFSET_CASES)('$prop offsets the positioner when a number is specified [menu-670]', async (test) => {
		host[test.prop].set(NUMBER_OFFSET);
		const { x, y } = test.numberPosition;
		await until(fixture, () => {
			expect(positioner().style.transform).toBe(`translate(${x}px, ${y}px)`);
		});
		expect(positioner().getBoundingClientRect()).toMatchObject({ x, y });
	});

	it.each(OFFSET_CASES)('$prop offsets the positioner when a function is specified [menu-671]', async (test) => {
		host[test.prop].set(test.offset);
		const { x, y } = test.functionPosition;
		await until(fixture, () => {
			expect(positioner().style.transform).toBe(`translate(${x}px, ${y}px)`);
		});
		expect(positioner().getBoundingClientRect()).toMatchObject({ x, y });
	});

	it.each(DATA_FAMILY)('$prop reads $description inside the function [menu-672]', async (test) => {
		const seen: BrnOffsetData[] = [];
		host.dir.set(test.dir);
		host.side.set(test.side);
		host.align.set(test.align);
		host[test.prop].set((data) => {
			seen.push(data);
			return 0;
		});
		await until(fixture, () => {
			expect(positioner().getAttribute(`data-${test.key}`)).toBe(test.expected);
		});
		expect(seen.at(-1)?.[test.key]).toBe(test.expected);
	});

	it('rests exactly at collisionPadding from the colliding edge [menu-673]', async () => {
		host.open.set(false);
		host.frame.set('position: fixed; bottom: 8px; left: 16px');
		host.sideOffset.set(EDGE_SIDE_OFFSET);
		host.collisionPadding.set(COLLISION_PADDING);
		host.fallbackAxisSide.set('none');
		host.popupWidth.set('200px');
		host.popupHeight.set('1000px');
		host.popupMaxHeight.set('var(--available-height)');
		fixture.detectChanges();
		await fixture.whenStable();

		host.open.set(true);
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('top');
		});
		await until(fixture, () => {
			expect(Math.round(positioner().getBoundingClientRect().top)).toBe(COLLISION_PADDING);
		});
	});

	it('places the popup on the default side when it fits [menu-674]', async () => {
		host.frame.set('position: fixed; top: 200px; left: 200px');
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('bottom');
		});
	});

	it('uses the dropdown default when the prop is not set [menu-675]', async () => {
		host.frame.set('position: fixed; top: 50%; left: 16px');
		host.popupHeight.set(TALL_POPUP);
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toMatch(/^(top|bottom)$/);
			expect(positioner().style.transform).not.toBe('');
		});
	});

	it('uses the prop over the default [menu-676]', async () => {
		host.frame.set('position: fixed; top: 50%; left: 16px');
		host.popupHeight.set(TALL_POPUP);
		host.fallbackAxisSide.set('end');
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('right');
		});
	});

	it('uses transform positioning without Viewport [menu-677]', async () => {
		await until(fixture, () => {
			expect(positioner().style.transform).toBe(`translate(${BASELINE_X}px, ${BASELINE_Y}px)`);
		});
	});
});

describe('BrnMenu submenu collision avoidance', () => {
	let fixture: ComponentFixture<SubmenuHost>;

	beforeEach(() => {
		fixture = TestBed.createComponent(SubmenuHost);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('uses the popup default for a submenu [menu-465]', async () => {
		await until(fixture, () => {
			expect(positioner('submenu').getAttribute('data-side')).toBe('bottom');
		});
	});

	it('uses the collisionAvoidance prop over the default [menu-466]', async () => {
		fixture.componentInstance.sideCollision.set('none');
		fixture.componentInstance.alignCollision.set('none');
		await until(fixture, () => {
			expect(positioner('submenu').getAttribute('data-side')).toBe('inline-end');
		});
	});
});

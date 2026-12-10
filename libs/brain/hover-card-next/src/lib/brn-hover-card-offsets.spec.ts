import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnAlign, BrnOffset, BrnOffsetData, BrnSideSetting } from '@spartan-ng/brain/popover-next';
import { BrnHoverCardImports } from '../index';

const ANCHOR_WIDTH = 72;
const ANCHOR_HEIGHT = 36;
const POPUP_WIDTH = 52;
const POPUP_HEIGHT = 24;
const BASELINE_X = (ANCHOR_WIDTH - POPUP_WIDTH) / 2;
const BASELINE_Y = ANCHOR_HEIGHT;

type OffsetProp = 'sideOffset' | 'alignOffset';

const FUNCTIONS: readonly { prop: OffsetProp; offset: BrnOffset; x: number; y: number }[] = [
	{
		prop: 'sideOffset',
		offset: (data) => data.positioner.width + data.anchor.width,
		x: BASELINE_X,
		y: BASELINE_Y + POPUP_WIDTH + ANCHOR_WIDTH,
	},
	{ prop: 'alignOffset', offset: (data) => data.positioner.width, x: BASELINE_X + POPUP_WIDTH, y: BASELINE_Y },
];

interface DataCase {
	readonly description: string;
	readonly side: BrnSideSetting;
	readonly align: BrnAlign;
	readonly key: 'side' | 'align';
	readonly dir: 'ltr' | 'rtl';
	readonly expected: string;
}

const CASES: readonly DataCase[] = [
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

const FAMILY = FUNCTIONS.flatMap(({ prop }) => CASES.map((test) => ({ ...test, prop })));

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div
				brnHoverCard
				[open]="true"
				[side]="side()"
				[align]="align()"
				[sideOffset]="sideOffset()"
				[alignOffset]="alignOffset()"
			>
				<a
					brnHoverCardTrigger
					href="#"
					style="position: fixed; top: 0; left: 0; display: block; box-sizing: border-box; overflow: hidden"
					[style.width.px]="anchorWidth"
					[style.height.px]="anchorHeight"
				>
					Link
				</a>
				<div brnHoverCardContent *brnHoverCardPortal data-testid="card">
					<div brnHoverCardViewport>
						<span
							*brnHoverCardViewportContent
							style="display: block"
							[style.width.px]="popupWidth"
							[style.height.px]="popupHeight"
						></span>
					</div>
				</div>
			</div>
		</div>
	`,
})
class OffsetHost {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly side = signal<BrnSideSetting>('bottom');
	public readonly align = signal<BrnAlign>('center');
	public readonly sideOffset = signal<BrnOffset>(0);
	public readonly alignOffset = signal<BrnOffset>(0);
	public readonly anchorWidth = ANCHOR_WIDTH;
	public readonly anchorHeight = ANCHOR_HEIGHT;
	public readonly popupWidth = POPUP_WIDTH;
	public readonly popupHeight = POPUP_HEIGHT;
}

const positioner = () => document.querySelector<HTMLElement>('[data-testid="card"]')?.parentElement ?? null;

async function until(fixture: ComponentFixture<unknown>, check: () => boolean): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			expect(check()).toBe(true);
		},
		{ timeout: 3000, interval: 10 },
	);
}

describe('BrnHoverCard offset functions', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each(FUNCTIONS)(
		'$prop offsets the positioner when a function is specified [pc-116]',
		async ({ prop, offset, x, y }) => {
			const fixture = TestBed.createComponent(OffsetHost);
			fixture.componentInstance[prop].set(offset);
			await until(fixture, () => {
				const box = positioner()?.getBoundingClientRect();
				return box !== undefined && box.x === x && box.y === y;
			});
			fixture.destroy();
		},
	);

	it.each(FAMILY)('$prop reads $description inside the offset function [pc-117]', async (test) => {
		const fixture = TestBed.createComponent(OffsetHost);
		const seen: BrnOffsetData[] = [];
		const host = fixture.componentInstance;
		host.dir.set(test.dir);
		host.side.set(test.side);
		host.align.set(test.align);
		host[test.prop].set((data) => {
			seen.push(data);
			return 0;
		});
		await until(fixture, () => positioner()?.getAttribute(`data-${test.key}`) === test.expected);
		expect(seen.at(-1)?.[test.key]).toBe(test.expected);
		fixture.destroy();
	});
});

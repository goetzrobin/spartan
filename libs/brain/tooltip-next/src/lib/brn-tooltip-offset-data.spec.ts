import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnAlign, BrnOffset, BrnOffsetData, BrnSideSetting } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports } from '../index';

const ANCHOR_WIDTH = 72;
const ANCHOR_HEIGHT = 36;
const POPUP_WIDTH = 52;
const POPUP_HEIGHT = 24;

type OffsetProp = 'sideOffset' | 'alignOffset';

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

const PROPS: readonly OffsetProp[] = ['sideOffset', 'alignOffset'];

const FAMILY = PROPS.flatMap((prop) => CASES.map((test) => ({ ...test, prop })));

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<span
				brnTooltip
				defaultOpen
				[side]="side()"
				[align]="align()"
				[sideOffset]="sideOffset()"
				[alignOffset]="alignOffset()"
			>
				<button
					brnTooltipTrigger
					style="position: fixed; top: 0; left: 0; box-sizing: border-box; padding: 0; border: 0"
					[style.width.px]="anchorWidth"
					[style.height.px]="anchorHeight"
				>
					T
				</button>
				<span
					brnTooltipContent
					*brnTooltipPortal
					data-testid="content"
					style="display: block; box-sizing: border-box"
					[style.width.px]="popupWidth"
					[style.height.px]="popupHeight"
				></span>
			</span>
		</div>
	`,
})
class DataHost {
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

const positioner = () => document.querySelector<HTMLElement>('[data-testid="content"]')?.parentElement ?? null;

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

describe('BrnTooltip offset function data', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each(FAMILY)('$prop reads $description inside the function [tt-172]', async (test) => {
		const fixture = TestBed.createComponent(DataHost);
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

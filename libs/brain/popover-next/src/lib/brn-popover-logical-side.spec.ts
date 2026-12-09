import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import type { BrnOffsetData, BrnSide, BrnSideCollision, BrnSideSetting } from './positioning/brn-placement';

const TRIGGER_LEFT = 400;
const EDGE_TRIGGER_LEFT = 0;
const POPUP_WIDTH = 80;

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div
				brnPopover
				[open]="true"
				[side]="side()"
				[sideCollision]="sideCollision()"
				alignCollision="none"
				[sideOffset]="sideOffset"
			>
				<button
					brnPopoverTrigger
					id="trigger"
					style="position: fixed; top: 300px; width: 100px"
					[style.left.px]="triggerLeft()"
				>
					Trigger
				</button>
				<div brnPopoverContent *brnPopoverPortal data-testid="popup" style="height: 40px" [style.width.px]="popupWidth">
					Content
					<div brnPopoverArrow data-testid="arrow"></div>
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly side = signal<BrnSideSetting>('bottom');
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly sideCollision = signal<BrnSideCollision>('none');
	public readonly triggerLeft = signal(TRIGGER_LEFT);
	public readonly popupWidth = POPUP_WIDTH;
	public readonly seen: BrnOffsetData['side'][] = [];
	public readonly popover = viewChild.required(BrnPopover);
	public readonly sideOffset = (data: BrnOffsetData) => {
		this.seen.push(data.side);
		return 0;
	};
}

const positioner = () => document.querySelector<HTMLElement>('[data-brn-popover-positioner]');
const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');
const arrow = () => document.querySelector<HTMLElement>('[data-testid="arrow"]');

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

const CASES: readonly { side: BrnSideSetting; dir: 'ltr' | 'rtl'; physical: BrnSide }[] = [
	{ side: 'inline-start', dir: 'ltr', physical: 'left' },
	{ side: 'inline-start', dir: 'rtl', physical: 'right' },
	{ side: 'inline-end', dir: 'ltr', physical: 'right' },
	{ side: 'inline-end', dir: 'rtl', physical: 'left' },
];

const FLIPS: readonly { side: BrnSideSetting; dir: 'ltr' | 'rtl'; reported: BrnSideSetting; physical: BrnSide }[] = [
	{ side: 'inline-start', dir: 'ltr', reported: 'inline-end', physical: 'right' },
	{ side: 'inline-end', dir: 'rtl', reported: 'inline-start', physical: 'right' },
	{ side: 'left', dir: 'ltr', reported: 'right', physical: 'right' },
];

describe.each(brnChangeDetectionModes)('BrnPopover logical sides (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each(CASES)(
		'side=$side in $dir places the popup on the $physical side and reports $side [ng-32]',
		async ({ side, dir, physical }) => {
			const fixture = TestBed.createComponent(Host);
			fixture.componentInstance.side.set(side);
			fixture.componentInstance.dir.set(dir);
			await until(fixture, () => positioner()?.getAttribute('data-side') === side);
			const trigger = (document.getElementById('trigger') as HTMLElement).getBoundingClientRect();
			const box = (popup() as HTMLElement).getBoundingClientRect();
			if (physical === 'left') expect(Math.round(box.right)).toBe(Math.round(trigger.left));
			else expect(Math.round(box.left)).toBe(Math.round(trigger.right));
			expect([popup()?.getAttribute('data-side'), arrow()?.getAttribute('data-side')]).toEqual([side, side]);
			expect(fixture.componentInstance.popover().api.placement()).toEqual({
				side,
				physicalSide: physical,
				align: 'center',
			});
			expect(fixture.componentInstance.seen.at(-1)).toBe(side);
			fixture.destroy();
		},
	);

	it('keeps the logical name and moves to the other side when the direction changes while open [ng-32]', async () => {
		const fixture = TestBed.createComponent(Host);
		fixture.componentInstance.side.set('inline-start');
		await until(fixture, () => fixture.componentInstance.popover().api.placement()?.physicalSide === 'left');
		expect(positioner()?.getAttribute('data-side')).toBe('inline-start');
		fixture.componentInstance.dir.set('rtl');
		await until(fixture, () => fixture.componentInstance.popover().api.placement()?.physicalSide === 'right');
		expect(positioner()?.getAttribute('data-side')).toBe('inline-start');
		fixture.destroy();
	});

	it.each(FLIPS)(
		'side=$side in $dir flipped to the $physical side reports $reported [ng-32]',
		async ({ side, dir, reported, physical }) => {
			const fixture = TestBed.createComponent(Host);
			fixture.componentInstance.side.set(side);
			fixture.componentInstance.dir.set(dir);
			fixture.componentInstance.sideCollision.set('flip');
			fixture.componentInstance.triggerLeft.set(EDGE_TRIGGER_LEFT);
			await until(fixture, () => positioner()?.getAttribute('data-side') === reported);
			expect(fixture.componentInstance.popover().api.placement()?.physicalSide).toBe(physical);
			expect(fixture.componentInstance.seen.at(-1)).toBe(reported);
			fixture.destroy();
		},
	);

	it('reports a physical side by its own name in either direction [ng-32]', async () => {
		const fixture = TestBed.createComponent(Host);
		fixture.componentInstance.side.set('right');
		fixture.componentInstance.dir.set('rtl');
		await until(fixture, () => positioner()?.getAttribute('data-side') === 'right');
		expect(fixture.componentInstance.popover().api.placement()?.physicalSide).toBe('right');
		expect(fixture.componentInstance.seen.at(-1)).toBe('right');
		fixture.destroy();
	});
});

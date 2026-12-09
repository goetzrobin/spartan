import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import type { BrnSide, BrnSideSetting } from './positioning/brn-placement';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div brnPopover [open]="true" [side]="side()" sideCollision="none" alignCollision="none">
				<button brnPopoverTrigger id="trigger" style="position: fixed; top: 300px; left: 400px; width: 100px">
					Trigger
				</button>
				<div brnPopoverContent *brnPopoverPortal data-testid="popup" style="width: 80px; height: 40px">Content</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly side = signal<BrnSideSetting>('bottom');
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
}

const positioner = () => document.querySelector<HTMLElement>('[data-brn-popover-positioner]');
const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');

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

describe.each(brnChangeDetectionModes)('BrnPopover logical sides (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each(CASES)(
		'side=$side in $dir places the popup on the $physical side [ng-32]',
		async ({ side, dir, physical }) => {
			const fixture = TestBed.createComponent(Host);
			fixture.componentInstance.side.set(side);
			fixture.componentInstance.dir.set(dir);
			await until(fixture, () => positioner()?.getAttribute('data-side') === physical);
			const trigger = (document.getElementById('trigger') as HTMLElement).getBoundingClientRect();
			const box = (popup() as HTMLElement).getBoundingClientRect();
			if (physical === 'left') expect(Math.round(box.right)).toBe(Math.round(trigger.left));
			else expect(Math.round(box.left)).toBe(Math.round(trigger.right));
			fixture.destroy();
		},
	);

	it('moves to the other side when the direction changes while open [ng-32]', async () => {
		const fixture = TestBed.createComponent(Host);
		fixture.componentInstance.side.set('inline-start');
		await until(fixture, () => positioner()?.getAttribute('data-side') === 'left');
		fixture.componentInstance.dir.set('rtl');
		await until(fixture, () => positioner()?.getAttribute('data-side') === 'right');
		fixture.destroy();
	});
});

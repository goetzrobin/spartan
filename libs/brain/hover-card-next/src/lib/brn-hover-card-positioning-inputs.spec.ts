import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { BrnHoverCard } from './brn-hover-card';

@Component({
	imports: [BrnHoverCard],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnHoverCard
			sideCollision="none"
			alignCollision="shift"
			fallbackAxisSide="end"
			arrowPadding="7"
			trackPosition
		></div>
	`,
})
class Positioned {
	public readonly popover = viewChild.required(BrnHoverCard, { read: BrnPopover });
}

@Component({
	imports: [BrnHoverCard],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '<div brnHoverCard [arrowPadding]="null" [trackPosition]="null"></div>',
})
class Unset {
	public readonly popover = viewChild.required(BrnHoverCard, { read: BrnPopover });
}

describe('BrnHoverCard positioning inputs', () => {
	it('takes the positioning inputs the popover has', () => {
		const fixture = TestBed.createComponent(Positioned);
		fixture.detectChanges();
		const popover = fixture.componentInstance.popover();
		expect(popover.sideCollision()).toBe('none');
		expect(popover.alignCollision()).toBe('shift');
		expect(popover.fallbackAxisSide()).toBe('end');
		expect(popover.arrowPadding()).toBe(7);
		expect(popover.trackPosition()).toBe(true);
	});

	it('reads null as not set', () => {
		const fixture = TestBed.createComponent(Unset);
		fixture.detectChanges();
		const popover = fixture.componentInstance.popover();
		expect(popover.arrowPadding()).toBeUndefined();
		expect(popover.trackPosition()).toBeUndefined();
	});
});

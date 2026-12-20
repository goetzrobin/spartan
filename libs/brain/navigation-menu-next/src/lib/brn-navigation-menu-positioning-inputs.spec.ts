import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BRN_POPOVER_ROOT_BOUNDARY, BrnPopover } from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu } from './brn-navigation-menu';

@Component({
	imports: [BrnNavigationMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnNavigationMenu
			sideCollision="none"
			alignCollision="shift"
			fallbackAxisSide="end"
			arrowPadding="7"
			trackPosition
		></div>
	`,
})
class Positioned {
	public readonly popover = viewChild.required(BrnNavigationMenu, { read: BrnPopover });
}

@Component({
	imports: [BrnNavigationMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '<div brnNavigationMenu [arrowPadding]="null" [trackPosition]="null"></div>',
})
class Unset {
	public readonly popover = viewChild.required(BrnNavigationMenu, { read: BrnPopover });
}

describe('BrnNavigationMenu positioning inputs', () => {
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

	it('uses the layout viewport [nav-17]', () => {
		const fixture = TestBed.createComponent(Positioned);
		fixture.detectChanges();
		const menu = fixture.debugElement.query(By.directive(BrnNavigationMenu));
		expect(menu.injector.get(BRN_POPOVER_ROOT_BOUNDARY, null, { self: true })).toBe('layoutViewport');
	});

	it('reads null as not set', () => {
		const fixture = TestBed.createComponent(Unset);
		fixture.detectChanges();
		const popover = fixture.componentInstance.popover();
		expect(popover.arrowPadding()).toBeUndefined();
		expect(popover.trackPosition()).toBeUndefined();
	});
});

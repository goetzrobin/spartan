import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnAlignInput, brnMilliseconds, brnModalInput, brnPixels, brnSideInput } from './brn-popover-inputs';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

describe('BrnPopover input checks', () => {
	it('names the allowed values for an unknown side, align or modal [ng-16]', () => {
		expect(() => brnSideInput('up')).toThrow('side must be one of top, right, bottom, left, got "up"');
		expect(() => brnAlignInput('middle')).toThrow('align must be one of start, center, end, got "middle"');
		expect(() => brnModalInput('yes')).toThrow('modal must be one of true, false, trap-focus, got "yes"');
		expect(brnModalInput('trap-focus')).toBe('trap-focus');
		expect(brnSideInput('left')).toBe('left');
	});

	it.each([Number.NaN, Number.POSITIVE_INFINITY, -1, 'soon'])('throws for a delay of %s [ng-18]', (value) => {
		expect(() => brnMilliseconds('delay', 300)(value)).toThrow('delay must be 0 or more milliseconds');
	});

	it('keeps a valid delay and falls back for an empty attribute [ng-18]', () => {
		expect(brnMilliseconds('delay', 300)(0)).toBe(0);
		expect(brnMilliseconds('delay', 300)('120')).toBe(120);
		expect(brnMilliseconds('delay', 300)('')).toBe(300);
	});

	it.each([Number.NaN, Number.POSITIVE_INFINITY])('throws for an offset of %s [ng-18]', (value) => {
		expect(() => brnPixels('sideOffset')(value)).toThrow('sideOffset must be a number of pixels');
	});
});

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger openOnHover [delay]="delay()">Open</button>
		</div>
	`,
})
class DelayHost {
	public readonly delay = signal<unknown>(100);
}

describe.each(brnChangeDetectionModes)('BrnPopover trigger delay input (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('rejects a negative delay bound on the trigger [ng-18]', () => {
		const fixture = TestBed.createComponent(DelayHost);
		fixture.detectChanges();
		fixture.componentInstance.delay.set(-5);
		expect(() => fixture.detectChanges()).toThrow('delay must be 0 or more milliseconds, got "-5"');
	});
});

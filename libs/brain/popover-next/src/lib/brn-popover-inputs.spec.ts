import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MiddlewareState } from '@floating-ui/dom';
import { type BrnPx, brnPx } from '@spartan-ng/brain/core';
import { BrnPopoverImports } from '../index';
import {
	brnAlignInput,
	brnFinalFocusMode,
	brnMilliseconds,
	brnModalInput,
	brnPixels,
	brnPositivePixels,
	brnSideInput,
} from './brn-popover-inputs';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import type { BrnFloatOptions } from './positioning/brn-float';
import { brnFloatOptions, brnResolveOffset } from './positioning/brn-float';
import { BRN_POPOVER_DEFAULTS } from './settings/brn-popover-settings';

const brnFloatPadding = (options: BrnFloatOptions): BrnFloatOptions['collisionPadding'] => options.collisionPadding;

describe('BrnPopover input checks', () => {
	it('lets a custom or false finalFocus input win over the behaviour trigger rule, and true use it', () => {
		const rule = { kind: 'trigger' as const, when: 'lost' as const, blockedBy: ['escape-key' as const] };
		expect(brnFinalFocusMode(document.createElement('button'), rule)).toEqual({ kind: 'custom' });
		expect(brnFinalFocusMode(() => true, rule)).toEqual({ kind: 'custom' });
		expect(brnFinalFocusMode(false, rule)).toEqual({ kind: 'none' });
		expect(brnFinalFocusMode(null, rule)).toEqual({ kind: 'none' });
		expect(brnFinalFocusMode(true, rule)).toBe(rule);
	});

	it('reads an undefined modal as not set', () => {
		expect(brnModalInput(undefined)).toBeUndefined();
		expect([true, false, 'trap-focus'].map(brnModalInput)).toEqual([true, false, 'trap-focus']);
	});

	it('names the allowed values for an unknown side, align or modal [ng-16]', () => {
		expect(() => brnSideInput('up')).toThrow(
			'side must be one of top, right, bottom, left, inline-start, inline-end, got "up"',
		);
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

	it('measures arrow padding and resolved offsets in branded pixels', () => {
		const fromInput: BrnPx | undefined = brnPositivePixels('arrowPadding')('3');
		const fromDefaults: BrnPx = BRN_POPOVER_DEFAULTS.arrowPadding;
		const resolved: BrnPx = brnResolveOffset('sideOffset', brnPx(4), {} as MiddlewareState, {
			requested: 'bottom',
			rtl: false,
		});
		expect([fromInput, fromDefaults, resolved]).toEqual([brnPx(3), brnPx(5), brnPx(4)]);
	});

	it('measures collision padding in branded pixels', () => {
		const padding: BrnPx = BRN_POPOVER_DEFAULTS.collisionPadding;
		const options: BrnPx = brnFloatPadding(
			brnFloatOptions({ ...BRN_POPOVER_DEFAULTS, collisionPadding: brnPx(7) }, false),
		);
		expect([padding, options]).toEqual([brnPx(5), brnPx(7)]);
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

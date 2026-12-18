import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnScrollAreaImports } from '../index';
import {
	brnScrollAreaOrientation,
	brnScrollAreaOverflowEdgeThreshold,
	brnScrollAreaThreshold,
} from './brn-scroll-area-token';

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollArea [overflowEdgeThreshold]="threshold()">
			<div brnScrollAreaScrollbar [orientation]="orientation()"></div>
		</div>
	`,
})
class Inputs {
	public readonly threshold = signal<unknown>(undefined);
	public readonly orientation = signal<unknown>('vertical');
}

describe('BrnScrollArea inputs', () => {
	it('reads an unset threshold as not set, and a number or an object as the edges', () => {
		expect(brnScrollAreaOverflowEdgeThreshold(undefined)).toBe(undefined);
		expect(brnScrollAreaOverflowEdgeThreshold(null)).toBe(undefined);
		expect(brnScrollAreaOverflowEdgeThreshold('20')).toBe(20);
		expect(brnScrollAreaOverflowEdgeThreshold({ yStart: 5 })).toEqual({
			xStart: undefined,
			xEnd: undefined,
			yStart: 5,
			yEnd: undefined,
		});
		expect(brnScrollAreaThreshold({ yStart: -3, xEnd: 7 })).toEqual({ xStart: 0, xEnd: 7, yStart: 0, yEnd: 0 });
	});

	it('throws a TypeError for a threshold that is neither a number nor an object', () => {
		expect(() => brnScrollAreaOverflowEdgeThreshold(true)).toThrow(
			new TypeError(
				'BrnScrollArea: overflowEdgeThreshold must be a number or an object with xStart, xEnd, yStart and yEnd, got "true". ' +
					'It sets how far the viewport must scroll before an overflow edge attribute appears. ' +
					'Fix: pass a number such as `20`, or an object such as `{ yStart: 20 }`.',
			),
		);
		expect(() => brnScrollAreaOverflowEdgeThreshold({ yStart: '5' })).toThrow(TypeError);
	});

	it('throws a RangeError for a threshold edge that is not finite', () => {
		expect(() => brnScrollAreaOverflowEdgeThreshold(Number.NaN)).toThrow(
			new RangeError(
				'BrnScrollArea: overflowEdgeThreshold.xStart must be a finite number of pixels, got NaN. ' +
					'The overflow edge attributes compare the scroll distance with it. ' +
					'Fix: pass a finite number such as `20`, or leave the edge out for 0.',
			),
		);
		expect(() => brnScrollAreaOverflowEdgeThreshold({ yEnd: Infinity })).toThrow(RangeError);
	});

	it('throws for a scrollbar orientation that is not vertical or horizontal', () => {
		expect(brnScrollAreaOrientation(undefined)).toBe(undefined);
		expect(() => brnScrollAreaOrientation('diagonal')).toThrow(
			'BrnScrollAreaScrollbar: orientation must be vertical or horizontal, got "diagonal". ' +
				'A scrollbar controls one scroll axis. ' +
				'Fix: set `orientation` to `vertical` or `horizontal`.',
		);
	});

	it('rejects a bad threshold and a bad orientation where they are bound', () => {
		const fixture = TestBed.createComponent(Inputs);
		fixture.componentInstance.threshold.set(Infinity);
		expect(() => fixture.detectChanges()).toThrow(RangeError);
		const second = TestBed.createComponent(Inputs);
		second.componentInstance.orientation.set('diagonal');
		expect(() => second.detectChanges()).toThrow('orientation must be vertical or horizontal');
	});
});

import { ChangeDetectionStrategy, ChangeDetectorRef, Component } from '@angular/core';
import { render } from '@testing-library/angular';
import { BrnProgressImports } from '../index';
import { BrnProgress, type BrnProgressLabelFn } from './brn-progress';
import { BrnProgressIndicator } from './brn-progress-indicator';

@Component({
	imports: [BrnProgressImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-progress [value]="value" [max]="max" [getValueLabel]="getValueLabel">
			<brn-progress-indicator />
		</brn-progress>
	`,
})
class TestHost {
	public value: number | null | undefined = 0;
	public max = 100;
	public getValueLabel: BrnProgressLabelFn = (value, max) => `${Math.round((value / max) * 100)}%`;
}

describe('BrnProgressComponent', () => {
	it('should initialize with default values and set aria attributes [ngprg-10, ngprg-24, ngprg-25]', async () => {
		const { container } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
		});
		const progressBar = container.querySelector('brn-progress');

		expect(progressBar?.getAttribute('aria-valuemax')).toBe('100');
		expect(progressBar?.getAttribute('aria-valuemin')).toBe('0');
		expect(progressBar?.getAttribute('aria-valuenow')).toBe('0');
		expect(progressBar?.getAttribute('aria-valuetext')).toBe('0%');
	});

	it('should display "indeterminate" state when value is null or undefined [ngprg-37, ngprg-39]', async () => {
		const { fixture, container } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
			componentProperties: { value: null },
		});
		fixture.detectChanges();

		const progressBar = container.querySelector('brn-progress');
		expect(progressBar?.getAttribute('data-state')).toBe('indeterminate');
		expect(progressBar?.getAttribute('aria-valuetext')).toBe(null);
	});

	it('should set aria attributes based on provided value and max [prg-11, ngprg-27, ngprg-28, ngprg-29, ngprg-33]', async () => {
		const { fixture, container } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
			componentProperties: { value: 50, max: 200 },
		});
		fixture.detectChanges();

		const progressBar = container.querySelector('brn-progress');
		expect(progressBar?.getAttribute('aria-valuenow')).toBe('50');
		expect(progressBar?.getAttribute('aria-valuemax')).toBe('200');
		expect(progressBar?.getAttribute('aria-valuetext')).toBe('25%');
	});

	it('should set state to "complete" when value equals max [ngprg-15, ngprg-17]', async () => {
		const { fixture, container } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
			componentProperties: { value: 100, max: 100 },
		});
		fixture.detectChanges();

		const progressBar = container.querySelector('brn-progress');
		expect(progressBar?.getAttribute('data-state')).toBe('complete');
	});

	it('should set state to "loading" when value is within bounds and not equal to max [ngprg-14, ngprg-18]', async () => {
		const { fixture, container } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
			componentProperties: { value: 50, max: 100 },
		});
		fixture.detectChanges();

		const progressBar = container.querySelector('brn-progress');
		expect(progressBar?.getAttribute('data-state')).toBe('loading');
	});

	it('should throw an error if value is out of bounds [ng-prg-2]', async () => {
		const { fixture } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
		});

		expect(() => {
			fixture.componentInstance.value = 150;
			fixture.componentRef.injector.get(ChangeDetectorRef).detectChanges();
		}).toThrow('Value must be 0 or greater and less or equal to max');

		expect(() => {
			fixture.componentInstance.value = -10;
			fixture.componentRef.injector.get(ChangeDetectorRef).detectChanges();
		}).toThrow('Value must be 0 or greater and less or equal to max');
	});

	it('should throw an error if max is set to a negative number [ng-prg-2]', async () => {
		const { fixture } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
		});

		expect(() => {
			fixture.componentInstance.max = -50;
			fixture.componentRef.injector.get(ChangeDetectorRef).detectChanges();
		}).toThrow('Value must be 0 or greater and less or equal to max');
	});

	it('should reflect state, value, and max in BrnProgressIndicatorComponent [ng-prg-3]', async () => {
		const { fixture, container } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
			componentProperties: { value: 30, max: 100 },
		});
		fixture.detectChanges();

		const indicator = container.querySelector('brn-progress-indicator');
		expect(indicator?.getAttribute('data-state')).toBe('loading');
		expect(indicator?.getAttribute('data-value')).toBe('30');
		expect(indicator?.getAttribute('data-max')).toBe('100');
	});

	it('should size the indicator relative to the max [prg-2, ngprg-42]', async () => {
		const { fixture, container } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
			componentProperties: { value: 15, max: 20 },
		});
		fixture.detectChanges();

		const indicator = container.querySelector('brn-progress-indicator') as HTMLElement;
		expect(indicator.style.width).toBe('75%');
	});

	it('should keep the indicator full width while indeterminate [ng-prg-1]', async () => {
		const { fixture, container } = await render(TestHost, {
			imports: [BrnProgress, BrnProgressIndicator],
			componentProperties: { value: null },
		});
		fixture.detectChanges();

		const indicator = container.querySelector('brn-progress-indicator') as HTMLElement;
		expect(indicator.style.width).toBe('100%');
	});
});

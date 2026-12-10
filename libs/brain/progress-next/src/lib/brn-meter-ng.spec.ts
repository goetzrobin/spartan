import { ChangeDetectionStrategy, Component, input, numberAttribute } from '@angular/core';
import { render } from '@testing-library/angular';
import { BrnMeter, BrnMeterImports } from '../index';
import { imports } from './brn-progress-testing.test';

@Component({
	selector: 'brn-test-meter',
	imports: [BrnMeterImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnMeter, inputs: ['value', 'min', 'max'] }],
	template: `
		<span brnMeterLabel>{{ label() }}</span>
		<span brnMeterValue>{{ value() }}%</span>
		<div brnMeterTrack>
			<div brnMeterIndicator></div>
		</div>
	`,
})
class MeterFixture {
	public readonly value = input<number, unknown>(0, { transform: numberAttribute });
	public readonly label = input.required<string>();
}

describe('Meter as a reusable component', () => {
	const fixture = [MeterFixture];

	it('renders the label and value text [ngmtr-1]', async () => {
		const view = await render(`<brn-test-meter label="Label" value="40" />`, { imports: fixture });
		expect(view.getByText('Label')).toBeVisible();
		expect(view.getByText('40%')).toBeVisible();
	});

	it('sets the indicator width based on value [ngmtr-3]', async () => {
		const view = await render(`<brn-test-meter label="Label" value="40" />`, { imports: fixture });
		expect((view.container.querySelector('[brnMeterIndicator]') as HTMLElement).style.width).toBe('40%');
	});

	it('updates the indicator width when value changes [ngmtr-4]', async () => {
		const view = await render(`<brn-test-meter label="Label" [value]="value" />`, {
			imports: fixture,
			componentProperties: { value: 40 },
		});
		const indicator = view.container.querySelector('[brnMeterIndicator]') as HTMLElement;
		expect(indicator.style.width).toBe('40%');

		await view.rerender({ componentProperties: { value: 75 } });
		view.detectChanges();
		expect(indicator.style.width).toBe('75%');
	});
});

describe('BrnMeter, as ng-primitives tests it', () => {
	const bare = (attributes: string, componentProperties: Record<string, unknown> = {}) =>
		render(`<div brnMeter ${attributes} data-testid="meter"></div>`, { imports, componentProperties }).then((view) =>
			view.getByTestId('meter'),
		);

	it('should initialise correctly [ngmtr-5, ngmtr-7, ngmtr-8]', async () => {
		const meter = await bare('');
		expect(meter).toHaveAttribute('role', 'meter');
		expect(meter).toHaveAttribute('aria-valuemin', '0');
		expect(meter).toHaveAttribute('aria-valuemax', '100');
		expect(meter.id).toMatch(/^brn-meter-/);
	});

	it('should set aria-valuenow and aria-valuetext based on percentage [ngmtr-9, ngmtr-10]', async () => {
		const meter = await bare('value="50"');
		expect(meter).toHaveAttribute('aria-valuenow', '50');
		expect(meter).toHaveAttribute('aria-valuetext', '50%');
	});

	it('should set custom aria-valuemin and aria-valuemax [ngmtr-11, ngmtr-12]', async () => {
		const meter = await bare('min="10" max="200"');
		expect(meter).toHaveAttribute('aria-valuemin', '10');
		expect(meter).toHaveAttribute('aria-valuemax', '200');
	});

	it('should expose the raw value via aria-valuenow, on the same scale as min/max [ngmtr-13]', async () => {
		const meter = await bare('value="50" min="0" max="200"');
		expect(meter).toHaveAttribute('aria-valuenow', '50');
		expect(meter).toHaveAttribute('aria-valuemin', '0');
		expect(meter).toHaveAttribute('aria-valuemax', '200');
	});

	describe('aria-valuenow clamping', () => {
		it('should clamp aria-valuenow to min when value is below min [ngmtr-17]', async () => {
			expect(await bare('value="-10" min="0" max="100"')).toHaveAttribute('aria-valuenow', '0');
		});

		it('should clamp aria-valuenow to max when value is above max [ngmtr-18]', async () => {
			expect(await bare('value="150" min="0" max="100"')).toHaveAttribute('aria-valuenow', '100');
		});

		it('should expose the raw mid-range value via aria-valuenow [ngmtr-19]', async () => {
			expect(await bare('value="75" min="50" max="100"')).toHaveAttribute('aria-valuenow', '75');
		});
	});

	describe('aria-valuetext', () => {
		it('should default to the percentage within the [min, max] range [ngmtr-20]', async () => {
			expect(await bare('value="75" min="50" max="100"')).toHaveAttribute('aria-valuetext', '50%');
		});

		it('should support a legacy (value, max) custom valueLabel (backward compatible) [ngmtr-21]', async () => {
			const meter = await bare('value="75" min="0" max="100" [getValueLabel]="valueLabel"', {
				valueLabel: (value: number, max: number) => `${value} of ${max}`,
			});
			expect(meter).toHaveAttribute('aria-valuetext', '75 of 100');
		});

		it('should pass (value, max, min) to a custom valueLabel [ngmtr-22]', async () => {
			const meter = await bare('value="75" min="50" max="100" [getValueLabel]="valueLabel"', {
				valueLabel: (value: number, max: number, min: number) => `${value} in [${min}, ${max}]`,
			});
			expect(meter).toHaveAttribute('aria-valuetext', '75 in [50, 100]');
		});
	});

	describe('parts', () => {
		it('should set aria-hidden="true" on the value [ngmtr-29]', async () => {
			const view = await render(`<div brnMeter value="50"><span brnMeterValue data-testid="value">50%</span></div>`, {
				imports,
			});
			expect(view.getByTestId('value')).toHaveAttribute('aria-hidden', 'true');
			expect(view.getByTestId('value').textContent).toBe('50%');
		});

		it('should render the track as a container element [ngmtr-30]', async () => {
			const view = await render(
				`<div brnMeter><div brnMeterTrack data-testid="track"><div brnMeterIndicator></div></div></div>`,
				{ imports },
			);
			expect(view.getByTestId('track').firstElementChild).toHaveAttribute('brnMeterIndicator');
		});
	});
});

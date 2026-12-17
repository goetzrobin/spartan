import { ChangeDetectionStrategy, Component, input, numberAttribute } from '@angular/core';
import { render } from '@testing-library/angular';
import { BrnProgress, BrnProgressImports } from '../index';
import { imports } from './brn-progress-testing.test';

@Component({
	selector: 'brn-test-progress',
	imports: [BrnProgressImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnProgress, inputs: ['value', 'max', 'getValueLabel'] }],
	template: `
		<label brnProgressLabel>{{ label() }}</label>
		<span brnProgressValue>{{ value() }}%</span>
		<div brnProgressTrack>
			<div brnProgressIndicator></div>
		</div>
	`,
})
class ProgressFixture {
	public readonly value = input<number, unknown>(0, { transform: numberAttribute });
	public readonly label = input.required<string>();
}

describe('Progress as a reusable component', () => {
	const fixture = [ProgressFixture];

	it('renders the label and value text [ngprg-1]', async () => {
		const view = await render(`<brn-test-progress label="Loading" value="40" />`, { imports: fixture });
		expect(view.getByText('Loading')).toBeVisible();
		expect(view.getByText('40%')).toBeVisible();
	});

	it('associates the label via aria-labelledby [ngprg-3]', async () => {
		const view = await render(`<brn-test-progress label="Loading" value="40" />`, { imports: fixture });
		const label = view.getByText('Loading');
		expect(label.id).not.toBe('');
		expect(view.getByRole('progressbar')).toHaveAttribute('aria-labelledby', label.id);
	});

	it('sets the indicator width based on value [ngprg-4]', async () => {
		const view = await render(`<brn-test-progress label="Loading" value="40" />`, { imports: fixture });
		expect((view.container.querySelector('[brnProgressIndicator]') as HTMLElement).style.width).toBe('40%');
	});

	it('updates the indicator width when value changes [ngprg-5]', async () => {
		const view = await render(`<brn-test-progress label="Loading" [value]="value" />`, {
			imports: fixture,
			componentProperties: { value: 40 },
		});
		const indicator = view.container.querySelector('[brnProgressIndicator]') as HTMLElement;
		expect(indicator.style.width).toBe('40%');

		await view.rerender({ componentProperties: { value: 75 } });
		view.detectChanges();
		expect(indicator.style.width).toBe('75%');
	});

	it('marks the value element as aria-hidden [ngprg-6, ngprg-50]', async () => {
		const view = await render(`<brn-test-progress label="Loading" value="40" />`, { imports: fixture });
		expect(view.container.querySelector('[brnProgressValue]')).toHaveAttribute('aria-hidden', 'true');
	});
});

describe('BrnProgress, as ng-primitives tests it', () => {
	const bare = (attributes: string) =>
		render(`<div brnProgress ${attributes} data-testid="progress"></div>`, { imports }).then((view) =>
			view.getByTestId('progress'),
		);

	describe('roles & attributes', () => {
		it('should initialise correctly [ngprg-10, ngprg-24, ngprg-25]', async () => {
			const progress = await bare('');
			expect(progress).toHaveAttribute('role', 'progressbar');
			expect(progress).toHaveAttribute('aria-valuemin', '0');
			expect(progress).toHaveAttribute('aria-valuemax', '100');
		});

		it('should set an auto-generated id [ngprg-12]', async () => {
			expect((await bare('value="100"')).id).toMatch(/^brn-progress-/);
		});

		it('should use a custom id when provided [ngprg-13]', async () => {
			expect(await bare('id="my-progress"')).toHaveAttribute('id', 'my-progress');
		});
	});

	describe('value & max state', () => {
		it('should set data-progressing when value is between min and max [ngprg-14, ngprg-18]', async () => {
			const progress = await bare('value="50"');
			expect(progress).toHaveAttribute('data-progressing');
			expect(progress).not.toHaveAttribute('data-complete');
		});

		it('should set data-complete and not data-progressing when value equals max [ngprg-15, ngprg-17]', async () => {
			const progress = await bare('value="100"');
			expect(progress).toHaveAttribute('data-complete');
			expect(progress).not.toHaveAttribute('data-progressing');
		});

		it('is progressing at the start of the range, as in Base UI and 1.x', async () => {
			const view = await render(
				`<div brnProgress value="0" data-testid="zero"></div>
				<div brnProgress value="50" min="50" max="100" data-testid="start"></div>`,
				{ imports },
			);
			expect(view.getByTestId('zero')).toHaveAttribute('data-progressing');
			expect(view.getByTestId('start')).toHaveAttribute('data-progressing');
		});
	});

	describe('ARIA value attributes', () => {
		it('should reflect a custom min via aria-valuemin [ngprg-26]', async () => {
			expect(await bare('min="10"')).toHaveAttribute('aria-valuemin', '10');
		});

		it('should reflect a custom max via aria-valuemax [ngprg-27]', async () => {
			expect(await bare('max="200"')).toHaveAttribute('aria-valuemax', '200');
		});

		it('should keep aria-valuenow on the same scale as aria-valuemin/aria-valuemax [ngprg-28, ngprg-29]', async () => {
			const progress = await bare('value="50" min="0" max="200"');
			expect(progress).toHaveAttribute('aria-valuenow', '50');
			expect(progress).toHaveAttribute('aria-valuemin', '0');
			expect(progress).toHaveAttribute('aria-valuemax', '200');
		});

		it('should expose the raw mid-range value via aria-valuenow with a custom min [ngprg-30]', async () => {
			expect(await bare('value="75" min="50" max="100"')).toHaveAttribute('aria-valuenow', '75');
		});
	});

	describe('aria-valuetext', () => {
		it('should default to the percentage within [min, max] [ngprg-33]', async () => {
			expect(await bare('value="50"')).toHaveAttribute('aria-valuetext', '50%');
		});
	});

	describe('BrnProgressTrack', () => {
		it('should render as a container element [ngprg-51]', async () => {
			const view = await render(
				`<div brnProgress><div brnProgressTrack data-testid="track"><div brnProgressIndicator></div></div></div>`,
				{ imports },
			);
			expect(view.getByTestId('track').firstElementChild).toHaveAttribute('brnProgressIndicator');
		});
	});
});

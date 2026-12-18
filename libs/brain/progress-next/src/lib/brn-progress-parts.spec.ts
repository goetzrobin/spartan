import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { BrnProgress } from './brn-progress';
import { formatPercent, imports, renderProgress, status } from './brn-progress-testing.test';

describe('BrnProgress parts', () => {
	describe('BrnProgressValue', () => {
		it('renders the value when children is not provided [prg-28]', async () => {
			const { valueText } = await renderProgress({ value: 30 });
			expect(valueText.textContent).toBe(formatPercent(0.3));
		});

		it('renders its own content in place of the formatted value, and offers the text to it', async () => {
			const view = await render(
				`<brn-progress [value]="30">
					<span brnProgressValue #shown="brnProgressValue" data-testid="value">{{ shown.text() }} done</span>
				</brn-progress>`,
				{ imports },
			);
			expect(view.getByTestId('value').textContent).toBe('30% done');
		});
	});

	describe('BrnProgressIndicator', () => {
		it('determinate [prg-2, ngprg-42]', async () => {
			const view = await render(
				`<brn-progress [value]="15" [max]="20">
					<brn-progress-track style="display: block; position: relative; width: 200px; height: 8px">
						<span brnProgressIndicator data-testid="indicator" style="display: block; position: absolute"></span>
					</brn-progress-track>
				</brn-progress>`,
				{ imports },
			);
			const indicator = view.getByTestId('indicator');

			expect(indicator.style.width).toBe('75%');
			expect(getComputedStyle(indicator).insetInlineStart).toBe('0px');
			expect(getComputedStyle(indicator).width).toBe('150px');
			expect(getComputedStyle(indicator).height).toBe('8px');
		});

		it('sets zero width when value is 0 [prg-3, ngprg-43]', async () => {
			const { indicator } = await renderProgress({ value: 0 });

			expect(indicator.style.width).toBe('0%');
			expect(indicator.style.insetInlineStart).toBe('0px');
		});

		it('should set width to 100% when value equals max [ngprg-44]', async () => {
			const { indicator } = await renderProgress({ value: 100 });
			expect(indicator.style.width).toBe('100%');
		});

		it('should update width dynamically when value changes [ngprg-46]', async () => {
			const { indicator, set } = await renderProgress({ value: 25 });
			expect(indicator.style.width).toBe('25%');

			await set({ value: 80 });
			expect(indicator.style.width).toBe('80%');
		});
	});

	describe('1.x tests', () => {
		it('should initialize with default values and set aria attributes [old-prg-1]', async () => {
			const { root } = await renderProgress({ value: 0 });

			expect(root).toHaveAttribute('aria-valuemax', '100');
			expect(root).toHaveAttribute('aria-valuemin', '0');
			expect(root).toHaveAttribute('aria-valuenow', '0');
			expect(root).toHaveAttribute('aria-valuetext', '0%');
		});

		it('should set aria attributes based on provided value and max [old-prg-3]', async () => {
			const { root } = await renderProgress({ value: 50, max: 200 });

			expect(root).toHaveAttribute('aria-valuenow', '50');
			expect(root).toHaveAttribute('aria-valuemax', '200');
			expect(root).toHaveAttribute('aria-valuetext', '25%');
		});

		it('should set state to "complete" when value equals max [old-prg-4]', async () => {
			const { root } = await renderProgress({ value: 100, max: 100 });
			expect(status(root)).toBe('data-complete');
		});

		it('should set state to "loading" when value is within bounds and not equal to max [old-prg-5]', async () => {
			const { root, debugElement } = await renderProgress({ value: 50, max: 100 });
			expect(debugElement.query(By.directive(BrnProgress)).injector.get(BrnProgress).state()).toBe('loading');
			expect(status(root)).toBe('data-progressing');
		});

		it('should reflect state, value, and max in BrnProgressIndicatorComponent [old-prg-8]', async () => {
			const { indicator } = await renderProgress({ value: 30, max: 100 });

			expect(status(indicator)).toBe('data-progressing');
			expect(indicator).toHaveAttribute('data-value', '30');
			expect(indicator).toHaveAttribute('data-max', '100');
		});

		it('should size the indicator relative to the max [old-prg-9]', async () => {
			const { indicator } = await renderProgress({ value: 15, max: 20 });
			expect(indicator.style.width).toBe('75%');
		});

		it('exposes the 1.x members on the exported directive', async () => {
			const view = await render(
				`<brn-progress [value]="15" [max]="20" #bar="brnProgress">
					<span data-testid="read">{{ bar.state() }} {{ bar.percentage() }} {{ bar.status() }}</span>
				</brn-progress>`,
				{ imports },
			);
			expect(view.getByTestId('read').textContent).toBe('loading 75 progressing');
		});
	});
});

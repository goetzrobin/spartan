import { render } from '@testing-library/angular';
import {
	EUR,
	formatNumber,
	formatPercent,
	imports,
	mockRuntimeLocale,
	renderProgress,
	status,
	USD,
} from './brn-progress-testing.test';

function expectStatus(parts: readonly HTMLElement[], status: 'indeterminate' | 'progressing' | 'complete') {
	for (const part of parts) {
		for (const name of ['indeterminate', 'progressing', 'complete']) {
			expect(part.hasAttribute(`data-${name}`), `${part.tagName} data-${name}`).toBe(name === status);
		}
	}
}

describe('BrnProgress', () => {
	afterEach(() => vi.restoreAllMocks());

	describe('ARIA attributes', () => {
		it('sets the correct aria attributes [prg-11, ngprg-2, ngprg-11, ngprg-47]', async () => {
			const { root, label } = await renderProgress({ value: 30 });

			expect(root).toHaveAttribute('role', 'progressbar');
			expect(root).toHaveAttribute('aria-valuenow', '30');
			expect(root).toHaveAttribute('aria-valuemin', '0');
			expect(root).toHaveAttribute('aria-valuemax', '100');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.3));
			expect(label.id).not.toBe('');
			expect(root.getAttribute('aria-labelledby')).toBe(label.id);
		});

		it('should update aria-valuenow when value changes [prg-12, ngprg-41]', async () => {
			const { root, set } = await renderProgress({ value: 50 });
			expect(root).toHaveAttribute('aria-valuenow', '50');
			expect(root).toHaveAttribute('aria-valuetext', '50%');

			await set({ value: 77 });
			expect(root).toHaveAttribute('aria-valuenow', '77');
			expect(root).toHaveAttribute('aria-valuetext', '77%');
		});
	});

	describe('data attributes', () => {
		it('keeps every composed part synchronized through the status cycle [prg-13, prg-4, ngprg-37, ngprg-38, ngprg-40]', async () => {
			const { root, label, valueText, track, indicator, set } = await renderProgress({ value: null });
			const parts = [root, label, valueText, track, indicator];

			expectStatus(parts, 'indeterminate');
			expect(root).not.toHaveAttribute('aria-valuenow');
			expect(root).toHaveAttribute('aria-valuetext', 'indeterminate progress');
			expect(valueText.textContent).toBe('');
			expect(indicator.style.width).toBe('');
			expect(indicator.style.insetInlineStart).toBe('');
			expect(indicator.style.height).toBe('');

			await set({ value: 50 });
			expectStatus(parts, 'progressing');
			expect(root).toHaveAttribute('aria-valuenow', '50');
			expect(valueText.textContent).toBe(formatPercent(0.5));
			expect(indicator.style.width).toBe('50%');

			await set({ value: 100 });
			expectStatus(parts, 'complete');
			expect(root).toHaveAttribute('aria-valuenow', '100');
			expect(valueText.textContent).toBe(formatPercent(1));
			expect(indicator.style.width).toBe('100%');

			await set({ value: null });
			expectStatus(parts, 'indeterminate');
			expect(root).not.toHaveAttribute('aria-valuenow');
			expect(root).toHaveAttribute('aria-valuetext', 'indeterminate progress');
			expect(valueText.textContent).toBe('');
			expect(indicator.style.width).toBe('');
		});

		it('mirrors the status, data-value and data-max of the root on the indicator, without data-state [ng-prg-3]', async () => {
			const { root, indicator, set } = await renderProgress({ value: 30 });
			for (const part of [root, indicator]) {
				expect(status(part)).toBe('data-progressing');
				expect(part).toHaveAttribute('data-value', '30');
				expect(part).toHaveAttribute('data-max', '100');
				expect(part).not.toHaveAttribute('data-state');
			}

			await set({ value: 100 });
			for (const part of [root, indicator]) expect(status(part)).toBe('data-complete');

			await set({ value: null });
			for (const part of [root, indicator]) {
				expect(status(part)).toBe('data-indeterminate');
				expect(part).not.toHaveAttribute('data-value');
			}

			await set({ value: undefined as never });
			expect(status(root)).toBe('data-indeterminate');
		});
	});

	describe('range', () => {
		it('normalizes the formatted value, aria-valuetext, and indicator within a custom range [prg-14, ngprg-34, ngprg-45]', async () => {
			const { root, valueText, indicator } = await renderProgress({ min: 20, max: 40, value: 30 });

			expect(indicator.style.width).toBe('50%');
			expect(valueText.textContent).toBe(formatPercent(0.5));
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.5));
		});

		it('clamps aria-valuenow, the value text, and the indicator when the value overshoots max [prg-15, ngprg-21, ngprg-32]', async () => {
			const { root, valueText, indicator } = await renderProgress({ min: 0, max: 40, value: 50 });

			expect(root).toHaveAttribute('aria-valuenow', '40');
			expect(root).toHaveAttribute('aria-valuemax', '40');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(1));
			expect(valueText.textContent).toBe(formatPercent(1));
			expect(indicator.style.width).toBe('100%');
		});

		it('clamps aria-valuenow, the value text, and the indicator when the value undershoots min [prg-16, ngprg-23, ngprg-31]', async () => {
			const { root, valueText, indicator } = await renderProgress({ min: 20, max: 40, value: 10 });

			expect(root).toHaveAttribute('aria-valuenow', '20');
			expect(root).toHaveAttribute('aria-valuemin', '20');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0));
			expect(valueText.textContent).toBe(formatPercent(0));
			expect(indicator.style.width).toBe('0%');
		});

		it.each([
			{ value: 50, expectedValue: 40 },
			{ value: 10, expectedValue: 20 },
		])(
			'formats the clamped value $expectedValue when a custom-formatted value $value is outside the range [prg-17]',
			async ({ value, expectedValue }) => {
				const expected = formatNumber(expectedValue, USD);
				const getAriaValueText = vi.fn((formatted: string, raw: number | null) => `${formatted} (raw: ${raw})`);
				const { root, valueText } = await renderProgress({ min: 20, max: 40, value, format: USD, getAriaValueText });

				expect(root).toHaveAttribute('aria-valuenow', String(expectedValue));
				expect(valueText.textContent).toBe(expected);
				expect(getAriaValueText).toHaveBeenLastCalledWith(expected, value);
				expect(root).toHaveAttribute('aria-valuetext', `${expected} (raw: ${value})`);
			},
		);

		it('reports complete when the value reaches or exceeds max [prg-18, ngprg-20]', async () => {
			const { root } = await renderProgress({ min: 0, max: 40, value: 45 });

			expect(root).toHaveAttribute('data-complete');
			expect(root).not.toHaveAttribute('data-progressing');
			expect(root).toHaveAttribute('aria-valuenow', '40');
		});

		it('normalizes aria attributes when min equals max [prg-19]', async () => {
			const { root, valueText, indicator } = await renderProgress({ min: 5, max: 5, value: 5 });

			expect(root).toHaveAttribute('aria-valuenow', '5');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0));
			expect(valueText.textContent).toBe(formatPercent(0));
			expect(indicator.style.width).toBe('0%');
		});

		it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
			'keeps non-finite value %s indeterminate [prg-20]',
			async (value) => {
				const { root, valueText, indicator } = await renderProgress({ value });

				expect(root).toHaveAttribute('data-indeterminate');
				expect(root).not.toHaveAttribute('aria-valuenow');
				expect(root).toHaveAttribute('aria-valuetext', 'indeterminate progress');
				expect(valueText.textContent).toBe('');
				expect(indicator.style.width).toBe('');
			},
		);

		it('clamps instead of throwing when the value is out of bounds or max is negative [ng-prg-2]', async () => {
			const { root, indicator, set } = await renderProgress({ value: 0 });

			await set({ value: 150 });
			expect(root).toHaveAttribute('aria-valuenow', '100');
			await set({ value: -10 });
			expect(root).toHaveAttribute('aria-valuenow', '0');
			await set({ value: 10, max: -50 });
			expect(root).toHaveAttribute('aria-valuenow', '0');
			expect(indicator.style.width).toBe('0%');
		});
	});

	describe('prop: getAriaValueText', () => {
		it('receives the formatted and raw values for determinate and indeterminate states [prg-21]', async () => {
			const getAriaValueText = vi.fn((formatted: string | null, value: number | null) =>
				value == null ? 'Waiting to start' : `${formatted} uploaded`,
			);
			const { root, valueText, set } = await renderProgress({ value: 30, getAriaValueText });
			const formatted = formatPercent(0.3);

			expect(getAriaValueText).toHaveBeenLastCalledWith(formatted, 30);
			expect(root).toHaveAttribute('aria-valuetext', `${formatted} uploaded`);
			expect(valueText.textContent).toBe(formatted);

			await set({ value: null });
			expect(getAriaValueText).toHaveBeenLastCalledWith('', null);
			expect(root).toHaveAttribute('aria-valuetext', 'Waiting to start');
			expect(valueText.textContent).toBe('');
		});

		it('lets an aria-valuetext written by hand win over the computed text', async () => {
			const view = await render(`<brn-progress [value]="30" aria-valuetext="Step 3 of 10" />`, { imports });
			expect(view.getByRole('progressbar')).toHaveAttribute('aria-valuetext', 'Step 3 of 10');
		});
	});

	describe('prop: getValueLabel', () => {
		it('sets aria-valuetext from the 1.x (value, max) label function [ngprg-35]', async () => {
			const { root } = await renderProgress({
				value: 50,
				max: 200,
				getValueLabel: (value: number, max: number) => `${Math.round((value / max) * 100)}%`,
			});

			expect(root).toHaveAttribute('aria-valuenow', '50');
			expect(root).toHaveAttribute('aria-valuemax', '200');
			expect(root).toHaveAttribute('aria-valuetext', '25%');
		});

		it('should pass (value, max, min) to a custom valueLabel [ngprg-36]', async () => {
			const { root } = await renderProgress({
				value: 75,
				min: 50,
				max: 100,
				getValueLabel: (value, max, min) => `${value} in [${min}, ${max}]`,
			});

			expect(root).toHaveAttribute('aria-valuetext', '75 in [50, 100]');
		});
	});

	describe('prop: format', () => {
		it('formats the value [prg-22, prg-29]', async () => {
			const { root, valueText } = await renderProgress({ value: 30, format: USD });

			expect(valueText.textContent).toBe(formatNumber(30, USD));
			expect(root).toHaveAttribute('aria-valuetext', formatNumber(30, USD));
		});

		it('reflects format changes without lagging a commit [prg-23]', async () => {
			const { valueText, set } = await renderProgress({ value: 30, format: USD });
			expect(valueText.textContent).toBe(formatNumber(30, USD));

			await set({ format: EUR });
			expect(valueText.textContent).toBe(formatNumber(30, EUR));
		});
	});

	describe('prop: locale', () => {
		it('sets the locale when formatting the value [prg-24]', async () => {
			const format = { style: 'decimal', minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
			const { valueText } = await renderProgress({ value: 70.51, format, locale: 'de-DE' });

			expect(valueText).toHaveTextContent(new Intl.NumberFormat('de-DE').format(70.51));
		});

		it('formats with the runtime locale in the browser [prg-25]', async () => {
			mockRuntimeLocale('de-DE');
			const format = { maximumFractionDigits: 1 };
			const { root } = await renderProgress({ value: 1234.5, max: 2000, format });

			expect(root.getAttribute('aria-valuetext')).toBe((1234.5).toLocaleString('de-DE', format));
		});
	});
});

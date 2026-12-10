import { render } from '@testing-library/angular';
import { formatNumber, formatPercent, imports, mockRuntimeLocale, renderMeter, USD } from './brn-progress-testing.test';

describe('BrnMeter', () => {
	afterEach(() => vi.restoreAllMocks());

	describe('ARIA attributes', () => {
		it('sets the correct aria attributes [mtr-13, ngmtr-2, ngmtr-6, ngmtr-15, ngmtr-28]', async () => {
			const { root, label } = await renderMeter({ value: 30 });

			expect(root).toHaveAttribute('role', 'meter');
			expect(root).toHaveAttribute('aria-valuenow', '30');
			expect(root).toHaveAttribute('aria-valuemin', '0');
			expect(root).toHaveAttribute('aria-valuemax', '100');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.3));
			expect(label.id).toMatch(/^brn-meter-label-/);
			expect(label.textContent).toContain('Battery level');
			expect(root.getAttribute('aria-labelledby')).toBe(label.id);
		});

		it('defaults aria-valuetext to the localized formatted value, matching Meter.Value [mtr-14]', async () => {
			const { root, valueText } = await renderMeter({ value: 30, locale: 'de-DE' });

			expect(root).toHaveAttribute('aria-valuetext', formatNumber(0.3, { style: 'percent' }, 'de-DE'));
			expect(root.getAttribute('aria-valuetext')).toBe(valueText.textContent);
		});

		it('rounds the default aria-valuetext like the displayed value [mtr-15]', async () => {
			const { root, valueText } = await renderMeter({ value: 33.333 });

			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.33333));
			expect(root.getAttribute('aria-valuetext')).toBe(valueText.textContent);
		});

		it('refreshes aria-valuenow, aria-valuetext, the value text, and the indicator when value changes [mtr-16, ngmtr-23, ngmtr-25]', async () => {
			const { root, valueText, indicator, set } = await renderMeter({ value: 50 });
			expect(root).toHaveAttribute('aria-valuenow', '50');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.5));
			expect(valueText.textContent).toBe(formatPercent(0.5));
			expect(indicator.style.width).toBe('50%');

			await set({ value: 77 });
			expect(root).toHaveAttribute('aria-valuenow', '77');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.77));
			expect(valueText.textContent).toBe(formatPercent(0.77));
			expect(indicator.style.width).toBe('77%');
		});
	});

	describe('prop: getAriaValueText', () => {
		it('uses the returned text and receives the formatted and raw value [mtr-17]', async () => {
			const formatted = formatPercent(0.3);
			const getAriaValueText = vi.fn((text: string, value: number) => `${value} of 100 (${text})`);
			const { root, valueText } = await renderMeter({ value: 30, getAriaValueText });

			expect(getAriaValueText).toHaveBeenCalledWith(formatted, 30);
			expect(root).toHaveAttribute('aria-valuetext', `30 of 100 (${formatted})`);
			expect(valueText.textContent).toBe(formatted);
		});
	});

	describe('range', () => {
		it('formats the value as its position within a custom range and keeps the indicator in sync [mtr-18]', async () => {
			const { root, valueText, indicator } = await renderMeter({ value: 0.5, min: 0, max: 1 });

			expect(root).toHaveAttribute('aria-valuenow', '0.5');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.5));
			expect(valueText.textContent).toBe(formatPercent(0.5));
			expect(indicator.style.width).toBe('50%');
		});

		it('formats the value relative to a non-zero min [mtr-19]', async () => {
			const { root, valueText } = await renderMeter({ value: 30, min: 20, max: 40 });

			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.5));
			expect(valueText.textContent).toBe(formatPercent(0.5));
		});

		it('keeps range attributes, formatted text, and the indicator synchronized on rerender [mtr-20]', async () => {
			const { root, valueText, indicator, set } = await renderMeter({ value: 20, min: 10, max: 30 });
			expect(root).toHaveAttribute('aria-valuemin', '10');
			expect(root).toHaveAttribute('aria-valuemax', '30');
			expect(root).toHaveAttribute('aria-valuenow', '20');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.5));
			expect(valueText).toHaveTextContent(formatPercent(0.5));
			expect(indicator.style.width).toBe('50%');

			await set({ min: 20, max: 60, value: 50 });
			expect(root).toHaveAttribute('aria-valuemin', '20');
			expect(root).toHaveAttribute('aria-valuemax', '60');
			expect(root).toHaveAttribute('aria-valuenow', '50');
			expect(root).toHaveAttribute('aria-valuetext', formatPercent(0.75));
			expect(valueText).toHaveTextContent(formatPercent(0.75));
			expect(indicator.style.width).toBe('75%');
		});

		it.each([
			{ label: 'value exceeds max', props: { value: 150 }, now: '100', text: formatPercent(1), width: '100%' },
			{ label: 'value is below min', props: { value: -10 }, now: '0', text: formatPercent(0), width: '0%' },
			{
				label: 'min equals max',
				props: { value: 5, min: 5, max: 5 },
				now: '5',
				text: formatPercent(0),
				width: '0%',
			},
			{ label: 'value is NaN', props: { value: Number.NaN }, now: '0', text: formatPercent(0), width: '0%' },
		])('normalizes aria attributes when $label [mtr-21, mtr-2, mtr-3, mtr-4]', async ({ props, now, text, width }) => {
			const { root, indicator } = await renderMeter(props);

			expect(root).toHaveAttribute('aria-valuenow', now);
			expect(root).toHaveAttribute('aria-valuetext', text);
			expect(indicator.style.width).toBe(width);
		});
	});

	describe('prop: format', () => {
		it('formats the value [mtr-22, mtr-29]', async () => {
			const { root, valueText } = await renderMeter({ value: 30, format: USD });

			expect(valueText.textContent).toBe(formatNumber(30, USD));
			expect(root).toHaveAttribute('aria-valuetext', formatNumber(30, USD));
		});

		it('formats the clamped value while clamping range attributes and indicator width [mtr-23]', async () => {
			const expected = formatNumber(100, USD);
			const getAriaValueText = vi.fn((text: string, raw: number) => `${text} (raw: ${raw})`);
			const { root, valueText, indicator } = await renderMeter({ value: 150, format: USD, getAriaValueText });

			expect(valueText.textContent).toBe(expected);
			expect(root).toHaveAttribute('aria-valuenow', '100');
			expect(getAriaValueText).toHaveBeenLastCalledWith(expected, 150);
			expect(root).toHaveAttribute('aria-valuetext', `${expected} (raw: 150)`);
			expect(indicator.style.width).toBe('100%');
		});
	});

	describe('prop: locale', () => {
		it('sets the locale when formatting the value [mtr-24]', async () => {
			const format = { style: 'decimal', minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
			const { valueText } = await renderMeter({ value: 86.49, format, locale: 'de-DE' });

			expect(valueText.textContent).toBe(new Intl.NumberFormat('de-DE').format(86.49));
		});

		it('formats with the runtime locale in the browser [mtr-25]', async () => {
			mockRuntimeLocale('de-DE');
			const format = { maximumFractionDigits: 1 };
			const { root } = await renderMeter({ value: 1234.5, max: 2000, format });

			expect(root.getAttribute('aria-valuetext')).toBe((1234.5).toLocaleString('de-DE', format));
		});
	});

	describe('BrnMeterValue', () => {
		it('renders the value when children is not provided [mtr-28]', async () => {
			const { valueText } = await renderMeter({ value: 30 });
			expect(valueText.textContent).toBe(formatPercent(0.3));
			expect(valueText).toHaveAttribute('aria-hidden', 'true');
		});
	});

	describe('BrnMeterIndicator', () => {
		it('sets positioning styles [mtr-5, ngmtr-24]', async () => {
			const view = await render(
				`<brn-meter [value]="33" style="display: block; width: 100px">
					<brn-meter-track style="display: block; position: relative; height: 8px">
						<brn-meter-indicator data-testid="indicator" style="display: block; position: absolute" />
					</brn-meter-track>
				</brn-meter>`,
				{ imports },
			);
			const indicator = view.getByTestId('indicator');

			expect(indicator.style.width).toBe('33%');
			expect(getComputedStyle(indicator).left).toBe('0px');
			expect(getComputedStyle(indicator).width).toBe('33px');
			expect(getComputedStyle(indicator).height).toBe('8px');
		});

		it('sets zero width when value is 0 [mtr-6, ngmtr-26]', async () => {
			const view = await render(
				`<brn-meter [value]="0" style="display: block; width: 100px">
					<brn-meter-track style="display: block; position: relative; height: 8px">
						<brn-meter-indicator data-testid="indicator" style="display: block; position: absolute" />
					</brn-meter-track>
				</brn-meter>`,
				{ imports },
			);
			const indicator = view.getByTestId('indicator');

			expect(indicator.style.width).toBe('0%');
			expect(getComputedStyle(indicator).insetInlineStart).toBe('0px');
			expect(getComputedStyle(indicator).width).toBe('0px');
		});

		it('should set width to 100% when value equals max [ngmtr-27]', async () => {
			const { indicator } = await renderMeter({ value: 100 });
			expect(indicator.style.width).toBe('100%');
		});
	});

	describe('BrnMeterLabel', () => {
		it('updates and clears the meter label association [mtr-8, ngmtr-14, ngmtr-16]', async () => {
			const view = await render(
				`<brn-meter [value]="50">
					@if (showLabel) {
						<brn-meter-label [id]="labelId">Battery level</brn-meter-label>
					}
				</brn-meter>`,
				{ imports, componentProperties: { labelId: 'label-a', showLabel: true } },
			);
			const meter = view.getByRole('meter');
			expect(meter).toHaveAttribute('aria-labelledby', 'label-a');

			await view.rerender({ componentProperties: { labelId: 'label-b' }, partialUpdate: true });
			view.detectChanges();
			expect(meter).toHaveAttribute('aria-labelledby', 'label-b');

			await view.rerender({ componentProperties: { showLabel: false }, partialUpdate: true });
			view.detectChanges();
			expect(meter).not.toHaveAttribute('aria-labelledby');
		});

		it.each(['brn-meter-label', 'brn-meter-value', 'brn-meter-track', 'brn-meter-indicator'])(
			'throws a descriptive error when %s is rendered outside brn-meter [mtr-9]',
			async (part) => {
				await expect(render(`<${part} />`, { imports })).rejects.toThrow(
					'BrnMeter is missing. Meter parts must be placed within brn-meter.',
				);
			},
		);
	});
});

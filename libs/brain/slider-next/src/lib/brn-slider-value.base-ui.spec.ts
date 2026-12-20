import { renderSlider } from './brn-slider-host.test';
import { BRN_SLIDER_EMPTY_RANGE } from './brn-slider-root-options';
import { byTestId, inputs } from './brn-slider-testing.test';

describe('BrnSliderValue (Base UI)', () => {
	it('renders a single value [sld-215]', async () => {
		await renderSlider((h) => h.defaultValue.set(40));
		expect(byTestId('value')).toHaveTextContent('40');
	});

	it('renders a range [sld-216]', async () => {
		await renderSlider((h) => {
			h.defaultValue.set([40, 65]);
			h.thumbCount.set(0);
		});
		expect(byTestId('value')).toHaveTextContent('40 – 65');
	});

	it('associates the output with every thumb input [sld-217]', async () => {
		await renderSlider((h) => {
			h.defaultValue.set([40, 65]);
			h.thumbCount.set(2);
		});
		const ids = inputs().map((input) => input.id);
		expect(ids).not.toContain('');
		expect(new Set(ids).size).toBe(ids.length);
		expect(byTestId('value')).toHaveAttribute('for', ids.join(' '));
	});

	it('renders all thumb values [sld-218]', async () => {
		await renderSlider((h) => {
			h.defaultValue.set([40, 60, 80, 95]);
			h.thumbCount.set(0);
		});
		expect(byTestId('value')).toHaveTextContent('40 – 60 – 80 – 95');
	});

	it('recomputes the formatted output when the format option changes [sld-219]', async () => {
		const format = (value: number, options?: Intl.NumberFormatOptions) =>
			new Intl.NumberFormat(undefined, options).format(value);
		const { host, update } = await renderSlider((h) => h.defaultValue.set(40));
		expect(byTestId('value').textContent).toBe(format(40));
		host.format.set({ style: 'currency', currency: 'USD' });
		await update();
		expect(byTestId('value').textContent).toBe(format(40, { style: 'currency', currency: 'USD' }));
	});
});

describe('BrnSliderRoot range warning (Base UI)', () => {
	it('warns when max is not greater than min [sld-31]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			await renderSlider((h) => {
				h.defaultValue.set(10);
				h.min.set(10);
				h.max.set(10);
			});
			expect(warn).toHaveBeenCalledWith(BRN_SLIDER_EMPTY_RANGE);
		} finally {
			warn.mockRestore();
		}
	});
});

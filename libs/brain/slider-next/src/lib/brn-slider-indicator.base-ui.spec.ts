import { userEvent } from 'vitest/browser';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, thumbInput } from './brn-slider-testing.test';

const CASES = ['horizontal-ltr', 'horizontal-rtl', 'vertical-ltr'].flatMap((axis) =>
	['center', 'edge'].flatMap((alignment) => ['single', 'range'].map((shape) => ({ axis, alignment, shape }))),
);

describe('BrnSliderIndicator (Base UI)', () => {
	it.each(CASES)(
		'preserves keyboard and indicator parity for $axis $alignment $shape sliders [sld-21]',
		async ({ axis, alignment, shape }) => {
			const vertical = axis === 'vertical-ltr';
			const rtl = axis === 'horizontal-rtl';
			const range = shape === 'range';
			const edge = alignment === 'edge';
			const { update } = await renderSlider((h) => {
				h.defaultValue.set(range ? [30, 70] : 30);
				h.thumbCount.set(range ? 2 : 1);
				h.orientation.set(vertical ? 'vertical' : 'horizontal');
				h.alignment.set(edge ? 'edge' : 'center');
				h.dir.set(rtl ? 'rtl' : 'ltr');
			});
			await update();
			const indicator = byTestId('indicator');
			const startSide = vertical ? 'bottom' : 'inset-inline-start';
			const sizeSide = vertical ? 'height' : 'width';
			const start = edge ? '32%' : '30%';
			const size = edge ? '36%' : '40%';
			let expectedStart = range ? start : '0px';
			let expectedSize = range ? size : start;
			if (edge) {
				expectedStart = range ? 'var(--start-position)' : '0px';
				expectedSize = range ? 'var(--relative-size)' : 'var(--start-position)';
			}
			expect(indicator.style.visibility).toBe('');
			expect(indicator.style.getPropertyValue(startSide)).toBe(expectedStart);
			expect(indicator.style.getPropertyValue(sizeSide)).toBe(expectedSize);
			expect(indicator.style.getPropertyValue('--start-position')).toBe(edge ? start : '');
			expect(indicator.style.getPropertyValue('--relative-size')).toBe(edge && range ? size : '');
			let increment = 'ArrowRight';
			if (vertical) increment = 'ArrowUp';
			else if (rtl) increment = 'ArrowLeft';
			await userEvent.keyboard('{Tab}');
			await userEvent.keyboard(`{${increment}}{PageUp}{PageDown}{End}`);
			expect(thumbInput(0)).toHaveAttribute('aria-valuenow', range ? '70' : '100');
			await userEvent.keyboard('{Home}');
			expect(thumbInput(0)).toHaveAttribute('aria-valuenow', '0');
		},
	);
});

import { render } from '@testing-library/angular';
import { BrnSliderImports } from '../index';
import { type BrnTestSlider, renderSlider } from './brn-slider-host.test';
import { byTestId, inputs, key, pointer, thumbInput, thumbs, x, y } from './brn-slider-testing.test';

function pin(element: HTMLElement, left: number): void {
	const control = byTestId('control').getBoundingClientRect();
	vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(control.left + left - 5, control.top, 10, 10));
}

const range = (h: BrnTestSlider) => {
	h.thumbCount.set(2);
	h.defaultValue.set([20, 80]);
};

describe('BrnSliderThumb (ng-primitives)', () => {
	it('renders two thumbs with the slider role and initial values [ngsld-1]', async () => {
		await renderSlider(range);
		expect(inputs()).toHaveLength(2);
		expect(inputs().map((input) => input.getAttribute('aria-valuenow'))).toEqual(['20', '80']);
	});

	it('should have correct ARIA attributes on thumbs [ngsld-16]', async () => {
		await renderSlider(range);
		for (const input of inputs()) {
			expect(input).toHaveAttribute('min', '0');
			expect(input).toHaveAttribute('max', '100');
			expect(input).toHaveAttribute('aria-orientation', 'horizontal');
		}
		expect(thumbInput(0)).toHaveAttribute('aria-valuenow', '20');
		expect(thumbInput(1)).toHaveAttribute('aria-valuenow', '80');
	});

	it('should fall back to the declared defaults when the default bindings are explicitly undefined [ngsld-100]', async () => {
		await renderSlider((h) => {
			h.thumbCount.set(2);
			h.defaultValue.set(null);
		});
		expect(thumbInput(0)).toHaveAttribute('aria-valuenow', '0');
	});

	it('forwards aria-label onto the thumb [ngsld-108]', async () => {
		await render(
			`<div brnSliderRoot><div brnSliderControl><div brnSliderThumb aria-label="Volume"></div></div></div>`,
			{
				imports: [...BrnSliderImports],
			},
		);
		expect(thumbInput()).toHaveAttribute('aria-label', 'Volume');
	});

	it('increments the value with the ArrowRight key [ngsld-109]', async () => {
		const { host } = await renderSlider((h) => h.defaultValue.set(50));
		key(thumbInput(), 'ArrowRight');
		expect(host.changes).toEqual([51]);
	});

	describe('pointer ids during a drag', () => {
		async function grabbed() {
			const rendered = await renderSlider((h) => h.defaultValue.set(20));
			const thumb = thumbs()[0] as HTMLElement;
			pin(thumb, 20);
			pointer('pointerdown', thumb, x(20), { pointerId: 1 });
			return { ...rendered, thumb };
		}

		it('should ignore pointermove from a different pointer during drag [ngsld-170]', async () => {
			const { host } = await grabbed();
			pointer('pointermove', document, x(60), { pointerId: 2 });
			expect(host.changes).toEqual([]);
		});

		it.each(['pointerup', 'pointercancel'])(
			'should ignore %s from a different pointer during drag [ngsld-171, ngsld-172]',
			async (type) => {
				const { host } = await grabbed();
				pointer(type, document, x(60), { pointerId: 2 });
				pointer('pointermove', document, x(40), { pointerId: 1 });
				expect(host.changes).toEqual([40]);
			},
		);

		it('should focus the thumb with mouse origin on pointerdown [ngsld-173]', async () => {
			await grabbed();
			expect(thumbInput()).toHaveFocus();
			expect(thumbInput().matches(':focus-visible')).toBe(false);
		});

		it('should not focus the thumb on pointerdown when disabled [ngsld-175]', async () => {
			await renderSlider((h) => {
				h.defaultValue.set(20);
				h.disabled.set(true);
			});
			pointer('pointerdown', thumbs()[0] as HTMLElement, x(20));
			expect(thumbInput()).not.toHaveFocus();
		});
	});

	it('should keep the point where the thumb was grabbed under the pointer [ngsld-179]', async () => {
		const { host } = await renderSlider((h) => h.defaultValue.set(20));
		const thumb = thumbs()[0] as HTMLElement;
		pin(thumb, 20);
		pointer('pointerdown', thumb, x(23));
		expect(host.changes).toEqual([]);
		pointer('pointermove', document, x(33));
		expect(host.changes).toEqual([30]);
	});

	it('should use the grab offset vertically [ngsld-180]', async () => {
		const { host } = await renderSlider((h) => {
			h.defaultValue.set(20);
			h.orientation.set('vertical');
		});
		const control = byTestId('control').getBoundingClientRect();
		const thumb = thumbs()[0] as HTMLElement;
		vi.spyOn(thumb, 'getBoundingClientRect').mockReturnValue(new DOMRect(control.left, control.bottom - 25, 10, 10));
		pointer('pointerdown', thumb, y(23));
		expect(host.changes).toEqual([]);
		pointer('pointermove', document, y(33));
		expect(host.changes).toEqual([30]);
	});
});

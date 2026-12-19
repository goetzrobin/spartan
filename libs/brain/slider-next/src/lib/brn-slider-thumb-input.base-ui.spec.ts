import { render } from '@testing-library/angular';
import { BrnSliderImports } from '../index';
import { byTestId, thumbInput } from './brn-slider-testing.test';

describe('BrnSliderThumb input (Base UI)', () => {
	it('places the hidden input exactly over the thumb [sld-247]', async () => {
		await render(
			`<div brnSliderRoot [defaultValue]="50">
				<div brnSliderControl style="position: relative; width: 100px; height: 10px">
					<div brnSliderThumb data-testid="thumb" style="width: 10px; height: 10px"></div>
				</div>
			</div>`,
			{ imports: [...BrnSliderImports] },
		);
		const thumbRect = byTestId('thumb').getBoundingClientRect();
		const inputRect = thumbInput().getBoundingClientRect();
		expect(inputRect.top).toBe(thumbRect.top);
		expect(inputRect.left).toBe(thumbRect.left);
		expect(inputRect.width).toBe(thumbRect.width);
		expect(inputRect.height).toBe(thumbRect.height);
	});
});

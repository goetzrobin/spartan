import { fireEvent } from '@testing-library/angular';
import { renderSlider } from './brn-slider-host.test';
import { thumbInput } from './brn-slider-testing.test';

describe('BrnSliderRoot, a change to the value it holds', () => {
	it('announces and commits nothing, as Base UI (slider/root/SliderRoot.tsx:187)', async () => {
		const { host, update } = await renderSlider((created) => {
			created.defaultValue.set(100);
			created.max.set(100);
		});

		fireEvent.keyDown(thumbInput(), { key: 'ArrowRight' });
		await update();
		expect(host.changes).toEqual([]);
		expect(host.commits).toEqual([]);

		fireEvent.keyDown(thumbInput(), { key: 'ArrowLeft' });
		await update();
		expect(host.changes).toEqual([99]);
		expect(host.commits).toEqual([99]);
	});
});

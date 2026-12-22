import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';
import { fireEvent } from '@testing-library/angular';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, pointAt, pointer, thumbInput, thumbs } from './brn-slider-testing.test';
import type { BrnSliderThumbAlignment } from './model/brn-slider-model';

interface Case {
	readonly orientation: BrnOrientation;
	readonly dir: BrnTextDirection;
	readonly alignment?: BrnSliderThumbAlignment;
	readonly value?: readonly number[];
	readonly inverted?: boolean;
}

async function rendered({ orientation, dir, alignment, value = [20], inverted = true }: Case) {
	const view = await renderSlider((h) => {
		h.defaultValue.set([...value]);
		h.thumbCount.set(value.length);
		h.orientation.set(orientation);
		h.dir.set(dir);
		h.alignment.set(alignment);
		h.inverted.set(inverted);
	});
	const track = byTestId('track');
	track.style.cssText = 'position: relative; width: 100%; height: 100%';
	await view.update();
	return view;
}

function spanOf(element: Element, orientation: BrnOrientation): readonly [number, number] {
	const box = byTestId('control').getBoundingClientRect();
	const rect = element.getBoundingClientRect();
	const span =
		orientation === 'vertical'
			? [rect.top - box.top, rect.bottom - box.top]
			: [rect.left - box.left, rect.right - box.left];
	return [Math.round(span[0] ?? 0), Math.round(span[1] ?? 0)];
}

const middle = ([start, end]: readonly [number, number]) => (start + end) / 2;
const isFromFarSide = ({ orientation, dir }: Case) => orientation === 'horizontal' && dir === 'ltr';

const cases: readonly Case[] = [
	{ orientation: 'horizontal', dir: 'ltr' },
	{ orientation: 'horizontal', dir: 'rtl' },
	{ orientation: 'vertical', dir: 'ltr' },
	{ orientation: 'vertical', dir: 'rtl' },
];

describe('BrnSlider inverted', () => {
	it.each(cases)('inverted fills from the other end ($orientation, $dir) [ng-sld-10]', async (at) => {
		const { host } = await rendered(at);
		const place = (value: number) => (isFromFarSide(at) ? 100 - value : value);
		expect(byTestId('root')).toHaveAttribute('data-inverted', '');
		expect(spanOf(byTestId('indicator'), at.orientation)).toEqual(isFromFarSide(at) ? [80, 100] : [0, 20]);
		expect(middle(spanOf(thumbs()[0] ?? document.body, at.orientation))).toBe(place(20));

		const control = byTestId('control');
		const box = control.getBoundingClientRect();
		const point =
			at.orientation === 'vertical'
				? { x: box.left + 10, y: box.top + 70 }
				: { x: box.left + place(70), y: box.top + 10 };
		pointer('pointerdown', control, point);
		pointer('pointerup', document, point, { buttons: 0 });
		expect(host.changes).toEqual([[70]]);
	});

	it.each(cases)('places a range from the other end ($orientation, $dir)', async (at) => {
		await rendered({ ...at, value: [20, 60] });
		expect(spanOf(byTestId('indicator'), at.orientation)).toEqual(isFromFarSide(at) ? [40, 80] : [20, 60]);
	});

	it.each(cases)('keeps an edge-aligned thumb inside at the minimum ($orientation, $dir)', async (at) => {
		await rendered({ ...at, alignment: 'edge', value: [0] });
		expect(spanOf(thumbs()[0] ?? document.body, at.orientation)).toEqual(isFromFarSide(at) ? [90, 100] : [0, 10]);
	});

	it.each([
		['horizontal', 'ltr', { ArrowRight: 19, ArrowLeft: 21, ArrowUp: 21, ArrowDown: 19 }],
		['horizontal', 'rtl', { ArrowRight: 21, ArrowLeft: 19, ArrowUp: 21, ArrowDown: 19 }],
		['vertical', 'ltr', { ArrowRight: 21, ArrowLeft: 19, ArrowUp: 19, ArrowDown: 21 }],
		['vertical', 'rtl', { ArrowRight: 19, ArrowLeft: 21, ArrowUp: 19, ArrowDown: 21 }],
	] as const)('flips the arrow keys along the slider only (%s, %s)', async (orientation, dir, expected) => {
		for (const [key, value] of Object.entries({ ...expected, PageUp: 30, PageDown: 10, Home: 0, End: 100 })) {
			const { host, fixture } = await rendered({ orientation, dir });
			thumbInput().focus();
			fireEvent.keyDown(thumbInput(), { key });
			expect({ key, changes: host.changes }).toEqual({ key, changes: [[value]] });
			fixture.destroy();
		}
	});

	it('drags the range the way the pointer goes', async () => {
		const { host } = await renderSlider((h) => {
			h.defaultValue.set([20, 60]);
			h.thumbCount.set(2);
			h.inverted.set(true);
			h.rangeDrag.set('range');
		});
		const control = byTestId('control');
		pointer('pointerdown', byTestId('indicator'), pointAt(control, 0.6));
		pointer('pointermove', document, pointAt(control, 0.5));
		pointer('pointerup', document, pointAt(control, 0.5), { buttons: 0 });
		expect(host.changes).toEqual([[30, 70]]);
	});

	it('is off by default', async () => {
		await rendered({ orientation: 'horizontal', dir: 'ltr', inverted: false });
		expect(byTestId('root')).not.toHaveAttribute('data-inverted');
		expect(spanOf(byTestId('indicator'), 'horizontal')).toEqual([0, 20]);
	});
});

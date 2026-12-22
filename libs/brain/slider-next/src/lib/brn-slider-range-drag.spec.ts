import { fireEvent } from '@testing-library/angular';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, pointer, thumbInput, thumbs, x } from './brn-slider-testing.test';
import type { BrnSliderRangeDrag } from './model/brn-slider-model';

const rendered = (rangeDrag: BrnSliderRangeDrag | undefined, value: readonly number[] = [20, 60]) =>
	renderSlider((h) => {
		h.defaultValue.set([...value]);
		h.thumbCount.set(value.length);
		h.rangeDrag.set(rangeDrag);
	});

const indicator = () => byTestId('indicator');

function drag(target: Element, ...points: readonly [number, ...number[]]): void {
	const [from, ...moves] = points;
	pointer('pointerdown', target, x(from));
	for (const to of moves) pointer('pointermove', document, x(to));
	pointer('pointerup', document, x(points[points.length - 1] ?? from), { buttons: 0 });
}

describe('BrnSlider rangeDrag', () => {
	it('draggableRange drags the whole range by its range part [ng-sld-8]', async () => {
		const { host, update } = await rendered('range');
		drag(indicator(), 40, 50, 65);
		await update();
		expect(host.details.map(({ value, reason }) => ({ value, reason }))).toEqual([
			{ value: [30, 70], reason: 'drag' },
			{ value: [45, 85], reason: 'drag' },
		]);
		expect(host.commitDetails.map(({ value, reason }) => ({ value, reason }))).toEqual([
			{ value: [45, 85], reason: 'drag' },
		]);
		expect([0, 1].map((index) => thumbInput(index).getAttribute('aria-valuenow'))).toEqual(['45', '85']);

		drag(byTestId('control'), 95);
		expect(host.changes.at(-1)).toEqual([45, 95]);
		drag(thumbs()[0] ?? document.body, 45, 50);
		expect(host.changes.at(-1)).toEqual([50, 95]);
	});

	it('draggableRangeOnly drags every thumb together [ng-sld-9]', async () => {
		const { host, update } = await rendered('only', [20, 40, 60]);
		drag(thumbs()[1] ?? document.body, 40, 50, 55);
		await update();
		expect(host.changes).toEqual([
			[30, 50, 70],
			[35, 55, 75],
		]);
		expect(host.commits).toEqual([[35, 55, 75]]);

		drag(indicator(), 40, 35);
		expect(host.changes.at(-1)).toEqual([30, 50, 70]);

		const before = host.changes.length;
		drag(byTestId('control'), 95, 80);
		expect(host.changes).toHaveLength(before);
	});

	it.each([
		['ArrowRight', false, [21, 61]],
		['ArrowLeft', false, [19, 59]],
		['ArrowRight', true, [30, 70]],
		['PageDown', false, [10, 50]],
		['Home', false, [0, 40]],
		['End', false, [60, 100]],
	])('moves every thumb with %s (shift: %s) when only the range drags', async (key, shiftKey, expected) => {
		const { host } = await rendered('only');
		thumbInput(1).focus();
		fireEvent.keyDown(thumbInput(1), { key, shiftKey });
		expect(host.changes).toEqual([expected]);
	});

	it.each([
		['PageUp', [40, 60]],
		['PageDown', [20, 40]],
	])('moves every thumb by the large step with %s when a step is larger', async (key, expected) => {
		const { host } = await renderSlider((h) => {
			h.defaultValue.set([30, 50]);
			h.thumbCount.set(2);
			h.step.set(25);
			h.rangeDrag.set('only');
		});
		thumbInput(1).focus();
		fireEvent.keyDown(thumbInput(1), { key });
		expect(host.changes).toEqual([expected]);
	});

	it('known difference from Base UI (useSetFieldFocused.ts:22-40 keeps it): disabling the second thumb releases the focus of the first with one value', async () => {
		const { host, update } = await renderSlider((h) => {
			h.value.set([20]);
			h.thumbCount.set(2);
		});
		thumbInput(0).focus();
		await update();
		expect(byTestId('root')).toHaveAttribute('data-focused', '');
		host.disabledThumbs.set([1]);
		await update();
		expect(byTestId('root')).not.toHaveAttribute('data-focused');
	});

	it('knows which thumb was enabled while there were fewer values than thumbs', async () => {
		const { host, update } = await renderSlider((h) => {
			h.value.set([20]);
			h.thumbCount.set(2);
			h.disabledThumbs.set([1]);
			h.rangeDrag.set('range');
		});
		host.disabledThumbs.set([]);
		await update();
		host.value.set([20, 60]);
		await update();
		drag(indicator(), 40, 50);
		expect(host.changes).toEqual([[30, 70]]);
	});

	it('moves one thumb with a key when the range only drags by its range part', async () => {
		const { host } = await rendered('range');
		thumbInput(1).focus();
		fireEvent.keyDown(thumbInput(1), { key: 'ArrowRight' });
		expect(host.changes).toEqual([[20, 61]]);
	});

	it('keeps the distance at both ends and does not lose the grabbed point', async () => {
		const { host } = await rendered('range');
		pointer('pointerdown', indicator(), x(40));
		for (const to of [-50, 40, 150]) pointer('pointermove', document, x(to));
		expect(host.changes).toEqual([
			[0, 40],
			[20, 60],
			[60, 100],
		]);
		pointer('pointerup', document, x(150), { buttons: 0 });
	});

	it('keeps values that are between two steps apart by the same distance', async () => {
		const { host } = await renderSlider((h) => {
			h.defaultValue.set([12, 47]);
			h.thumbCount.set(2);
			h.step.set(10);
			h.rangeDrag.set('range');
		});
		drag(indicator(), 30, 34, 36);
		expect(host.changes).toEqual([[22, 57]]);
	});

	it.each(['range', 'only'] as const)('cannot be grabbed by the range while a thumb is disabled (%s)', async (mode) => {
		const { host, update } = await rendered(mode);
		host.disabledThumbs.set([1]);
		await update();
		pointer('pointerdown', indicator(), x(40));
		await update();
		expect(byTestId('control')).not.toHaveAttribute('data-dragging');
		pointer('pointermove', document, x(50));
		pointer('pointerup', document, x(50), { buttons: 0 });
		expect(host.changes).toEqual([]);
		thumbInput(0).focus();
		fireEvent.keyDown(thumbInput(0), { key: 'ArrowRight' });
		expect(host.changes).toEqual(mode === 'only' ? [] : [[21, 60]]);
	});

	it('stops moving the range while a thumb becomes disabled, and commits what it had moved', async () => {
		const { host, update } = await rendered('range');
		pointer('pointerdown', indicator(), x(40));
		pointer('pointermove', document, x(50));
		host.disabledThumbs.set([1]);
		await update();
		pointer('pointermove', document, x(60));
		expect(host.changes).toEqual([[30, 70]]);
		host.disabledThumbs.set([]);
		await update();
		pointer('pointermove', document, x(55));
		expect(host.changes).toEqual([
			[30, 70],
			[35, 75],
		]);
		pointer('pointerup', document, x(55), { buttons: 0 });
		expect(host.commits).toEqual([[35, 75]]);
	});

	it.each(['touch', 'pen'])('drags the range with a %s pointer', async (pointerType) => {
		const { host } = await rendered('range');
		pointer('pointerdown', indicator(), x(40), { pointerType });
		pointer('pointermove', document, x(50), { pointerType });
		pointer('pointerup', document, x(50), { pointerType, buttons: 0 });
		expect(host.changes).toEqual([[30, 70]]);
		expect(host.commits).toEqual([[30, 70]]);
	});

	it('is off by default and with a single thumb', async () => {
		const { host } = await rendered(undefined);
		expect(indicator()).not.toHaveAttribute('data-range-drag');
		drag(indicator(), 50, 55);
		expect(host.changes).toEqual([
			[20, 50],
			[20, 55],
		]);
	});

	it.each(['range', 'only'] as const)('is a plain slider with one thumb and %s', async (mode) => {
		const { host } = await rendered(mode, [20]);
		expect(indicator()).not.toHaveAttribute('data-range-drag');
		drag(byTestId('control'), 50);
		expect(host.changes).toEqual([[50]]);
	});

	it.each(['range', 'only'] as const)('marks the indicator with %s', async (mode) => {
		await rendered(mode);
		expect(indicator()).toHaveAttribute('data-range-drag', mode);
	});
});

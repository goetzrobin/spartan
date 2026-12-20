import { brnMs } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnToastPlacements } from './brn-toast-derived';
import { type ToastHarness, toastHarness } from './brn-toast-harness.test';

function seeded(toasts: readonly { id: string; height?: number; data?: unknown; onRemove?: () => void }[]) {
	const harness = toastHarness();
	[...toasts].reverse().forEach((toast) => {
		harness.add(toast.id, {
			...(toast.data === undefined ? {} : { data: toast.data }),
			...(toast.onRemove === undefined ? {} : { onRemove: toast.onRemove }),
		});
		if (toast.height !== undefined) harness.measure(toast.id, toast.height);
	});
	return harness;
}

function expectPlacementsToMatchToasts(harness: ToastHarness) {
	const placements = brnToastPlacements(harness.state(), harness.contextValue());
	const expected = harness.ids().reduce<{ rows: unknown[]; offset: number; visible: number }>(
		(acc, id, index) => {
			const ending = harness.ending(id);
			return {
				rows: [...acc.rows, { id, domIndex: index, visibleIndex: ending ? -1 : acc.visible, offsetY: acc.offset }],
				offset: acc.offset + (harness.toast(id)?.height ?? 0),
				visible: ending ? acc.visible : acc.visible + 1,
			};
		},
		{ rows: [], offset: 0, visible: 0 },
	);
	expect(
		placements.map(({ id, domIndex, visibleIndex, offsetY }) => ({ id, domIndex, visibleIndex, offsetY })),
	).toEqual(expected.rows);
}

describe('BrnToast store', () => {
	it('keeps toast metadata synchronized after mutations [toast-88]', () => {
		const harness = seeded([
			{ id: 'newest', height: 30 },
			{ id: 'middle', height: 40 },
			{ id: 'oldest', height: 50 },
		]);
		expectPlacementsToMatchToasts(harness);
		harness.measure('middle', 45);
		expectPlacementsToMatchToasts(harness);
		harness.close('middle');
		expectPlacementsToMatchToasts(harness);
		expect(harness.ending('middle')).toBe(true);
		harness.remove('middle');
		expectPlacementsToMatchToasts(harness);
		harness.add('front', { title: 'Front', timeout: brnMs(0) });
		expectPlacementsToMatchToasts(harness);
		expect(harness.ids()).toEqual(['front', 'newest', 'oldest']);
	});

	it('ignores height recalculations while a toast is transitioning out [toast-89]', () => {
		const harness = seeded([{ id: 'a', height: 40 }]);
		harness.close('a');
		expect(harness.ending('a')).toBe(true);
		harness.measure('a', 80);
		expect(harness.ending('a')).toBe(true);
		expect(harness.toast('a')?.height).toBe(0);
		harness.remove('a');
		expect(harness.toast('a')).toBe(undefined);
	});

	it('ignores mutations that target an unknown toast [toast-90]', () => {
		const harness = seeded([{ id: 'a' }]);
		const before = harness.state();
		harness.remove('missing');
		harness.close('missing');
		harness.update('missing', { title: 'nope' });
		expect(harness.state()).toBe(before);
		expect(harness.ending('a')).toBe(false);
	});

	it('replaces custom data wholesale when updating a toast [toast-91]', () => {
		const harness = seeded([{ id: 'a', data: { name: 'Draft', count: 1 } }]);
		const nextData = { count: 2 };
		harness.update('a', { data: nextData });
		expect(harness.toast('a')?.content.data).toBe(nextData);
		harness.update('a', { title: 'Saved' });
		expect(harness.toast('a')?.content.data).toBe(nextData);
		harness.update('a', { data: null });
		expect(harness.toast('a')?.content.data).toBe(null);
	});

	it('stores a function passed as custom data instead of calling it [toast-94]', () => {
		const harness = seeded([{ id: 'a', data: () => 'first' }]);
		const nextValue = () => 'second';
		harness.update('a', { data: nextValue });
		expect(harness.toast('a')?.content.data).toBe(nextValue);
	});

	it('stores a function as the value when re-adding a toast under an existing id [toast-98]', () => {
		const harness = toastHarness();
		const value = () => 'first';
		const nextValue = () => 'second';
		harness.add('a', { data: value });
		harness.add('a', { data: nextValue });
		expect(harness.toast('a')?.content.data).toBe(nextValue);
	});

	it('replaces custom data when re-adding a toast under an existing id [toast-99]', () => {
		const harness = toastHarness();
		harness.add('a', { data: { status: 'error', errorCode: 42 } });
		harness.add('a', { data: { status: 'ok' } });
		expect(harness.toast('a')?.content.data).toEqual({ status: 'ok' });
		harness.add('a', { title: 'Still uploading' });
		expect(harness.toast('a')?.content.data).toEqual({ status: 'ok' });
	});

	it('uses the loading id to update an existing toast while the promise is pending [toast-100]', () => {
		const harness = toastHarness();
		harness.add('custom-id', { title: 'Previous' });
		expect(harness.toast('custom-id')?.content.title).toBe('Previous');
		harness.add('custom-id', { title: 'Saving', type: 'loading' });
		expect(harness.ids()).toHaveLength(1);
		expect(harness.toast('custom-id')?.content).toMatchObject({ title: 'Saving', type: 'loading' });
		harness.update('custom-id', { title: 'Still saving' });
		expect(harness.toast('custom-id')?.content.title).toBe('Still saving');
		harness.send({
			type: 'promise-settled',
			id: 'custom-id',
			outcome: 'success',
			changes: { title: 'Saved' },
			timeout: null,
			at: brnMs(0),
		});
		expect(harness.toast('custom-id')?.content).toMatchObject({ title: 'Saved', type: 'success' });
	});

	it('stores a function passed as custom data on a promise toast [toast-101]', () => {
		const harness = toastHarness();
		const loadingValue = () => 'loading';
		const successValue = () => 'done';
		harness.add('p', { title: 'Saving', type: 'loading', data: loadingValue });
		expect(harness.toast('p')?.content.data).toBe(loadingValue);
		harness.send({
			type: 'promise-settled',
			id: 'p',
			outcome: 'success',
			changes: { title: 'Saved', data: successValue },
			timeout: null,
			at: brnMs(0),
		});
		expect(harness.toast('p')?.content.data).toBe(successValue);
	});

	it('does not invoke onRemove for a toast that is no longer in the store [toast-102]', () => {
		const onRemove = () => undefined;
		const harness = seeded([{ id: 'a', onRemove }]);
		harness.close('a');
		harness.remove('a');
		expect(harness.notified()).toEqual(['a']);
		harness.remove('a');
		expect(harness.notified()).toEqual(['a']);
	});

	describe('limit', () => {
		it('recomputes limited flags when the limit changes [toast-103]', () => {
			const harness = seeded([{ id: 'c' }, { id: 'b' }, { id: 'a' }]);
			const limited = (limit: number) =>
				brnToastPlacements(harness.state(), { timeout: brnMs(0), limit }).map((placement) => [
					placement.id,
					placement.limited,
				]);
			expect(limited(1)).toEqual([
				['c', false],
				['b', true],
				['a', true],
			]);
			expect(limited(3)).toEqual([
				['c', false],
				['b', false],
				['a', false],
			]);
		});
	});
});

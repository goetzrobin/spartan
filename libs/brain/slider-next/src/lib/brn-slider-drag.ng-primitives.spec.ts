import { renderSlider } from './brn-slider-host.test';
import { byTestId, pointer, thumbs, x } from './brn-slider-testing.test';

const summary = (details: readonly { readonly reason: string; readonly activeThumbIndex?: number }[]) =>
	details.map(({ reason, activeThumbIndex }) => ({ reason, activeThumbIndex }));

describe('BrnSlider drag through valueChangeDetails (ng-primitives)', () => {
	describe('single thumb', () => {
		const single = () => renderSlider((h) => h.defaultValue.set(50));

		it('should emit dragStart on the thumb when the track is pressed [ngsld-176]', async () => {
			const { host } = await single();
			pointer('pointerdown', byTestId('control'), x(30));
			expect(summary(host.details)).toEqual([{ reason: 'track-press', activeThumbIndex: 0 }]);
			expect(host.commitDetails).toEqual([]);
			pointer('pointerup', document, x(30), { buttons: 0 });
		});

		it('should emit dragEnd on the thumb when the pointer is released [ngsld-177]', async () => {
			const { host } = await single();
			pointer('pointerdown', byTestId('control'), x(30));
			pointer('pointerup', document, x(30), { buttons: 0 });
			expect(host.commitDetails.map(({ value, reason }) => ({ value, reason }))).toEqual([
				{ value: 30, reason: 'track-press' },
			]);
		});

		it('should emit dragEnd on the thumb when the pointer is cancelled [ngsld-178]', async () => {
			const { host } = await single();
			pointer('pointerdown', byTestId('control'), x(30));
			pointer('pointercancel', document, x(30), { buttons: 0 });
			expect(host.commitDetails.map(({ value, reason }) => ({ value, reason }))).toEqual([
				{ value: 30, reason: 'track-press' },
			]);
		});

		it('should emit dragStart before the value jumps to a track press [ngsld-165]', async () => {
			const { host } = await single();
			const events: string[] = [];
			pointer('pointerdown', byTestId('control'), x(30));
			events.push(...host.details.map((detail) => `${detail.reason}:${String(detail.value)}`));
			events.push(...host.commitDetails.map((detail) => `commit:${detail.reason}`));
			pointer('pointerup', document, x(30), { buttons: 0 });
			events.push(...host.commitDetails.map((detail) => `commit:${detail.reason}`));
			expect(events).toEqual(['track-press:30', 'commit:track-press']);
			expect(host.changes).toEqual([30]);
		});

		it('should not emit dragStart when slider is disabled [ngsld-168]', async () => {
			const { host } = await renderSlider((h) => {
				h.defaultValue.set(50);
				h.disabled.set(true);
			});
			pointer('pointerdown', thumbs()[0] ?? document.body, x(50));
			pointer('pointermove', document, x(75));
			pointer('pointerup', document, x(75), { buttons: 0 });
			expect(host.details).toEqual([]);
			expect(host.commitDetails).toEqual([]);
		});

		it('should emit both events during a complete drag operation [ngsld-169]', async () => {
			const { host } = await single();
			pointer('pointerdown', thumbs()[0] ?? document.body, x(50));
			expect(host.details).toEqual([]);
			pointer('pointermove', document, x(75));
			pointer('pointerup', document, x(75), { buttons: 0 });
			expect(summary(host.details)).toEqual([{ reason: 'drag', activeThumbIndex: 0 }]);
			expect(host.commitDetails.map(({ value, reason }) => ({ value, reason }))).toEqual([
				{ value: 75, reason: 'drag' },
			]);
		});
	});

	describe('range', () => {
		const range = () =>
			renderSlider((h) => {
				h.defaultValue.set([20, 80]);
				h.thumbCount.set(2);
			});

		it('should emit dragStart and dragEnd on the low thumb when pressing near it [ngsld-83]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(25));
			expect(summary(host.details)).toEqual([{ reason: 'track-press', activeThumbIndex: 0 }]);
			pointer('pointerup', document, x(25), { buttons: 0 });
			expect(host.commitDetails.map(({ value, reason }) => ({ value, reason }))).toEqual([
				{ value: [25, 80], reason: 'track-press' },
			]);
		});

		it('should emit dragStart and dragEnd on the high thumb when pressing near it [ngsld-84]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(75));
			expect(summary(host.details)).toEqual([{ reason: 'track-press', activeThumbIndex: 1 }]);
			pointer('pointercancel', document, x(75), { buttons: 0 });
			expect(host.commitDetails.map(({ value, reason }) => ({ value, reason }))).toEqual([
				{ value: [20, 75], reason: 'track-press' },
			]);
		});

		it('range: should emit dragStart before the value jumps to the press [ngsld-85]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(25));
			const started = summary(host.details);
			const committedAtStart = host.commitDetails.length;
			pointer('pointerup', document, x(25), { buttons: 0 });
			expect(started).toEqual([{ reason: 'track-press', activeThumbIndex: 0 }]);
			expect(committedAtStart).toBe(0);
			expect(host.changes).toEqual([[25, 80]]);
			expect(host.commitDetails.map(({ reason }) => reason)).toEqual(['track-press']);
		});

		it('range: should not emit drag events when slider is disabled [ngsld-91]', async () => {
			const { host } = await renderSlider((h) => {
				h.defaultValue.set([20, 80]);
				h.thumbCount.set(2);
				h.disabled.set(true);
			});
			pointer('pointerdown', thumbs()[0] ?? document.body, x(20));
			pointer('pointermove', document, x(40));
			pointer('pointerup', document, x(40), { buttons: 0 });
			expect(host.details).toEqual([]);
			expect(host.commitDetails).toEqual([]);
		});
	});
});

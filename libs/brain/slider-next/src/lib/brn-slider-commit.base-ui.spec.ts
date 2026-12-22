import { By } from '@angular/platform-browser';
import { BrnFormControl } from '@spartan-ng/brain/form-control-next';
import { BrnSliderRoot } from '../index';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, inputs, key, pointer, thumbInput, thumbs, x } from './brn-slider-testing.test';

function changeInput(input: HTMLInputElement, value: number): void {
	input.value = String(value);
	input.dispatchEvent(new Event('input', { bubbles: true }));
}

function pin(element: HTMLElement, left: number): void {
	const control = byTestId('control').getBoundingClientRect();
	vi.spyOn(element, 'getBoundingClientRect').mockImplementation(
		() => new DOMRect(control.left + left, control.top, 0, 0),
	);
}

describe('BrnSliderRoot commits (Base UI)', () => {
	describe('prop: onValueCommitted', () => {
		it('single value [sld-62]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(0));
			pointer('pointerdown', byTestId('control'), x(10));
			pointer('pointerup', byTestId('control'), x(10));
			expect(host.commitDetails).toHaveLength(1);
			expect(host.commitDetails.at(-1)?.value).toBe(10);
			expect(host.commitDetails.at(-1)?.reason).toBe('track-press');
			await update();
			thumbInput().focus();
			changeInput(thumbInput(), 23);
			expect(host.commitDetails).toHaveLength(2);
			expect(host.commitDetails.at(-1)?.reason).toBe('input-change');
		});

		it.each(['touch', 'pen'])('commits a %s track tap [sld-63]', async (pointerType) => {
			const { host } = await renderSlider((h) => h.value.set(0));
			pointer('pointerdown', byTestId('control'), x(50), { pointerType, pointerId: 1 });
			pointer('pointerup', byTestId('control'), x(50), { pointerType, pointerId: 1 });
			expect(host.commits).toEqual([50]);
		});

		it.each(['mouse', 'pen', 'touch'])(
			'handles a touch press normally after a cancelled %s gesture [sld-66]',
			async (pointerType) => {
				const { host } = await renderSlider((h) => h.defaultValue.set(0));
				const control = byTestId('control');
				pointer('pointerdown', control, x(50), { pointerType, pointerId: 1 });
				expect(host.changes.at(-1)).toBe(50);
				pointer('pointercancel', control, x(50), { pointerType, pointerId: 1 });
				host.commits.length = 0;
				pointer('pointerdown', control, x(30), { pointerType: 'touch', pointerId: 2 });
				expect(host.changes.at(-1)).toBe(30);
				pointer('pointerup', control, x(30), { pointerType: 'touch', pointerId: 2 });
				expect(host.commits).toEqual([30]);
			},
		);

		it.each(['touch', 'pen'])('does not change the value on a %s tap on the thumb [sld-67]', async (pointerType) => {
			const { host } = await renderSlider((h) => {
				h.defaultValue.set(100);
				h.step.set(3);
			});
			const thumb = thumbs()[0] as HTMLElement;
			pin(thumb, 100);
			pointer('pointerdown', thumb, x(100), { pointerType, pointerId: 1 });
			pointer('pointerup', thumb, x(100), { pointerType, pointerId: 1 });
			expect(host.changes).toEqual([]);
		});

		it('array value [sld-68]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([10, 20]);
			});
			const second = thumbInput(1);
			pointer('pointerdown', second, x(20));
			pointer('pointermove', second, x(30));
			expect(host.commitDetails).toHaveLength(0);
			pointer('pointerup', second, x(30));
			expect(host.commitDetails).toHaveLength(1);
			expect(host.commitDetails.at(-1)?.reason).toBe('drag');
			await update();
			thumbInput(0).focus();
			changeInput(thumbInput(0), 23);
			expect(host.commitDetails).toHaveLength(2);
			expect(host.commitDetails.at(-1)?.reason).toBe('input-change');
		});

		it('does not commit a canceled change [sld-69]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.defaultValue.set(50);
				h.cancelWhen.set(() => true);
			});
			const slider = thumbInput();
			slider.focus();
			key(slider, 'ArrowRight');
			await update();
			expect(host.details).toHaveLength(1);
			expect(host.commits).toEqual([]);
			expect(slider).toHaveAttribute('aria-valuenow', '50');
		});

		it('does not commit when keyboard interaction leaves the value unchanged [sld-70]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(100));
			const slider = thumbInput();
			slider.focus();
			key(slider, 'ArrowRight');
			await update();
			expect(host.changes).toEqual([]);
			expect(host.commits).toEqual([]);
			expect(slider).toHaveAttribute('aria-valuenow', '100');
		});

		it('does not commit when keyboard interaction leaves a range value unchanged [sld-71]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([50, 50]);
			});
			thumbInput(0).focus();
			key(thumbInput(0), 'ArrowRight');
			await update();
			expect(host.changes).toEqual([]);
			expect(host.commits).toEqual([]);
			expect(thumbInput(0)).toHaveAttribute('aria-valuenow', '50');
			expect(thumbInput(1)).toHaveAttribute('aria-valuenow', '50');
		});

		it('does not commit when thumb press leaves the value unchanged [sld-72]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(50));
			const thumb = thumbs()[0] as HTMLElement;
			pin(thumb, 50);
			pointer('pointerdown', thumb, x(50));
			pointer('pointerup', document.body, x(50));
			await update();
			expect(host.changes).toEqual([]);
			expect(host.commits).toEqual([]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '50');
		});

		it('does not commit a canceled track press [sld-73]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(0));
			const control = byTestId('control');
			pointer('pointerdown', control, x(10));
			pointer('pointerup', control, x(10));
			expect(host.commits).toEqual([10]);
			await update();
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '10');
			host.cancelWhen.set(() => true);
			host.changes.length = 0;
			host.commits.length = 0;
			pointer('pointerdown', control, x(20));
			pointer('pointerup', control, x(20));
			await update();
			expect(host.details.at(-1)?.value).toBe(20);
			expect(host.commits).toEqual([]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '10');
		});

		it('does not commit a canceled drag [sld-74]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(0));
			const control = byTestId('control');
			pointer('pointerdown', control, x(10));
			pointer('pointerup', control, x(10));
			expect(host.commits).toEqual([10]);
			await update();
			const thumb = thumbs()[0] as HTMLElement;
			pin(thumb, 10);
			host.cancelWhen.set(() => true);
			const before = host.details.length;
			host.commits.length = 0;
			pointer('pointerdown', thumb, x(10));
			pointer('pointermove', document.body, x(20));
			pointer('pointerup', document.body, x(20));
			await update();
			expect(host.details.length - before).toBe(1);
			expect(host.details.at(-1)?.value).toBe(20);
			expect(host.commits).toEqual([]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '10');
		});

		it('commits the last applied value when a later move is canceled [sld-75]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(20));
			const thumb = thumbs()[0] as HTMLElement;
			pin(thumb, 20);
			pointer('pointerdown', thumb, x(20));
			pointer('pointermove', document.body, x(40));
			host.cancelWhen.set(() => true);
			pointer('pointermove', document.body, x(60));
			pointer('pointerup', document.body, x(60));
			await update();
			expect(host.details).toHaveLength(2);
			expect(host.commits).toEqual([40]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '40');
		});

		it('commits the last applied range value when a later move is canceled [sld-76]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([20, 80]);
			});
			const thumb = thumbs()[0] as HTMLElement;
			pin(thumb, 20);
			pointer('pointerdown', thumb, x(20));
			pointer('pointermove', document.body, x(40));
			host.cancelWhen.set(() => true);
			pointer('pointermove', document.body, x(60));
			pointer('pointerup', document.body, x(60));
			await update();
			expect(host.details).toHaveLength(2);
			expect(host.commits).toEqual([[40, 80]]);
			expect(thumbInput(0)).toHaveAttribute('aria-valuenow', '40');
			expect(thumbInput(1)).toHaveAttribute('aria-valuenow', '80');
		});
	});

	describe('events', () => {
		it('should call handlers [sld-77]', async () => {
			const { host } = await renderSlider((h) => {
				h.value.set(0);
				h.roundTrip.set(false);
			});
			pointer('pointerdown', byTestId('control'), x(10));
			pointer('pointerup', byTestId('control'), x(10));
			expect(host.changes).toEqual([10]);
			expect(host.commitDetails).toHaveLength(1);
			expect(host.commitDetails[0]?.value).toBe(10);
			expect(host.commitDetails[0]?.reason).toBe('track-press');
			thumbInput().focus();
			changeInput(thumbInput(), 23);
			expect(host.changes).toHaveLength(2);
			expect(host.commitDetails).toHaveLength(2);
			expect(host.commitDetails[1]?.reason).toBe('input-change');
		});

		it('should support touch events [sld-78]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([20, 30]);
			});
			const control = byTestId('control');
			const touch = { pointerType: 'touch' };
			for (const [from, to] of [
				[20, 21],
				[21, 22],
				[22, 22.1],
			] as const) {
				pointer('pointerdown', control, x(from), touch);
				pointer('pointermove', control, x(to), touch);
				pointer('pointerup', control, x(to), touch);
				await update();
			}
			expect(host.changes).toEqual([
				[21, 30],
				[22, 30],
			]);
		});

		it('should only listen to changes from the same touchpoint [sld-79]', async () => {
			const { host } = await renderSlider((h) => h.value.set(0));
			const control = byTestId('control');
			pointer('pointerdown', control, x(0), { pointerType: 'touch', pointerId: 1 });
			expect(host.changes).toHaveLength(0);
			pointer('pointerdown', document.body, x(40), { pointerType: 'touch', pointerId: 2 });
			expect(host.changes).toHaveLength(0);
			pointer('pointermove', document.body, x(60), { pointerType: 'touch', pointerId: 2 });
			expect(host.changes).toHaveLength(0);
			pointer('pointermove', document.body, x(1), { pointerType: 'touch', pointerId: 1 });
			expect(host.changes).toHaveLength(1);
			expect(host.commits).toHaveLength(0);
			pointer('pointerup', document.body, x(60), { pointerType: 'touch', pointerId: 2 });
			expect(host.commits).toHaveLength(0);
			pointer('pointerup', document.body, x(1), { pointerType: 'touch', pointerId: 1 });
			expect(host.changes).toHaveLength(1);
			expect(host.commitDetails).toHaveLength(1);
			expect(host.commitDetails[0]?.reason).toBe('drag');
		});

		it('does not call onValueCommitted on outside taps after a touch interaction [sld-80]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(0));
			const control = byTestId('control');
			const touch = { pointerType: 'touch', pointerId: 1 };
			pointer('pointerdown', control, x(20), touch);
			pointer('pointermove', document.body, x(30), touch);
			pointer('pointerup', document.body, x(30), touch);
			expect(host.commits).toHaveLength(1);
			pointer('pointerdown', document.body, x(60), { pointerType: 'touch', pointerId: 2 });
			pointer('pointerup', document.body, x(60), { pointerType: 'touch', pointerId: 2 });
			expect(host.commits).toHaveLength(1);
		});

		it('removes the document pointerup listener after a touch interaction [sld-81]', async () => {
			await renderSlider((h) => h.defaultValue.set(0));
			const control = byTestId('control');
			const added: { listener: EventListenerOrEventListenerObject; signal: AbortSignal | null }[] = [];
			const removed: EventListenerOrEventListenerObject[] = [];
			const add = document.addEventListener.bind(document);
			const remove = document.removeEventListener.bind(document);
			const addSpy = vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
				if (type === 'pointerup' && listener !== null) {
					added.push({ listener, signal: typeof options === 'object' ? (options.signal ?? null) : null });
				}
				add(type, listener, options);
			});
			const removeSpy = vi.spyOn(document, 'removeEventListener').mockImplementation((type, listener, options) => {
				if (type === 'pointerup' && listener !== null) removed.push(listener);
				remove(type, listener, options);
			});
			try {
				const touch = { pointerId: 1, pointerType: 'touch' };
				pointer('pointerdown', control, x(5), touch);
				pointer('pointermove', document.body, x(10), touch);
				pointer('pointerup', document.body, x(20), { ...touch, buttons: 0 });
				expect(added.length).toBeGreaterThan(0);
				expect(added.every(({ listener, signal }) => signal?.aborted === true || removed.includes(listener))).toBe(
					true,
				);
			} finally {
				addSpy.mockRestore();
				removeSpy.mockRestore();
			}
		});

		it('should hedge against a dropped mouseup event [sld-82]', async () => {
			const { host } = await renderSlider((h) => h.value.set(0));
			pointer('pointerdown', byTestId('control'), x(1));
			expect(host.changes).toEqual([1]);
			pointer('pointermove', document.body, x(10));
			expect(host.changes).toEqual([1, 10]);
			pointer('pointermove', document.body, x(11), { buttons: 0 });
			expect(host.changes).toEqual([1, 10]);
		});

		it('should focus the slider when touching [sld-83]', async () => {
			await renderSlider((h) => h.defaultValue.set(30));
			pointer('pointerdown', byTestId('control'), x(0), { pointerType: 'touch' });
			expect(thumbInput()).toHaveFocus();
		});

		it('should focus the slider when dragging [sld-84]', async () => {
			await renderSlider((h) => {
				h.defaultValue.set(30);
				h.step.set(10);
			});
			pointer('pointerdown', thumbs()[0] as HTMLElement, x(1));
			expect(thumbInput()).toHaveFocus();
		});
	});

	describe('prop: onValueChange', () => {
		it('is called when clicking on the control [sld-89]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(50));
			pointer('pointerdown', byTestId('control'), x(41));
			expect(host.changes).toHaveLength(1);
		});

		it('a second press during a drag commits the first drag and releases its pointer [ng-sld-12]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(20));
			const control = byTestId('control');
			const released = vi.spyOn(control, 'hasPointerCapture');
			pointer('pointerdown', control, x(40), { pointerId: 1, pointerType: 'touch' });
			expect(host.commits).toEqual([]);
			pointer('pointerdown', control, x(60), { pointerId: 2, pointerType: 'touch' });
			expect(host.commits).toEqual([40]);
			expect(host.commitDetails[0]?.reason).toBe('track-press');
			expect(released).toHaveBeenCalledWith(1);
			pointer('pointerup', control, x(60), { pointerId: 1, pointerType: 'touch' });
			expect(host.commits).toEqual([40]);
			pointer('pointerup', control, x(60), { pointerId: 2, pointerType: 'touch' });
			expect(host.commits).toEqual([40, 60]);
		});

		it('a repeated press with the same pointer keeps one document watch [ng-sld-18]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(20));
			const control = byTestId('control');
			const added = vi.spyOn(document, 'addEventListener');
			pointer('pointerdown', control, x(40));
			pointer('pointerdown', control, x(50));
			expect(added.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(1);
			added.mockRestore();
			pointer('pointermove', document.body, x(70));
			pointer('pointerup', document.body, x(70), { buttons: 0 });
			expect(host.commits).toEqual([40, 70]);
		});

		it('focuses the thumb that takes a track press when thumbs swap, also when the change is canceled', async () => {
			const { host } = await renderSlider((h) => {
				h.defaultValue.set([50, 50]);
				h.thumbCount.set(2);
				h.collision.set('swap');
				h.cancelWhen.set(() => true);
			});
			pointer('pointerdown', byTestId('control'), x(30));
			expect(host.details.map(({ activeThumbIndex }) => activeThumbIndex)).toEqual([0]);
			expect(thumbInput(0)).toHaveFocus();
			pointer('pointerup', document, x(30), { buttons: 0 });
		});

		it('prevents the mousedown default only after a press the slider takes [ng-sld-13]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(20));
			const control = byTestId('control');
			const mouse = (at: number) =>
				control.dispatchEvent(
					new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, clientX: x(at).x }),
				);
			pointer('pointerdown', control, x(40));
			expect(mouse(40)).toBe(false);
			pointer('pointerup', control, x(40), { buttons: 0 });
			host.disabled.set(true);
			await update();
			pointer('pointerdown', control, x(60));
			expect(mouse(60)).toBe(true);
		});

		it('proposes each change to the form control with its reason [sld-92, sld-93, sld-95]', async () => {
			const { fixture } = await renderSlider((h) => h.defaultValue.set(20));
			const control = fixture.debugElement.query(By.directive(BrnSliderRoot)).injector.get(BrnFormControl);
			const propose = vi.spyOn(control, 'propose');
			pointer('pointerdown', byTestId('control'), x(40));
			pointer('pointermove', document.body, x(60));
			pointer('pointerup', document.body, x(60), { buttons: 0 });
			key(inputs()[0] as HTMLInputElement, 'ArrowRight');
			const slider = inputs()[0] as HTMLInputElement;
			slider.value = '10';
			slider.dispatchEvent(new Event('input', { bubbles: true }));
			expect(propose.mock.calls.map(([, reason]) => reason)).toEqual([
				'track-press',
				'drag',
				'keyboard',
				'input-change',
			]);
		});

		it('provides the change reason for input events [sld-92]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(30));
			const slider = inputs()[0] as HTMLInputElement;
			slider.value = '35';
			slider.dispatchEvent(new Event('input', { bubbles: true }));
			expect(host.details).toHaveLength(1);
			expect(host.details[0]?.reason).toBe('input-change');
			expect(host.details[0]?.activeThumbIndex).toBe(0);
		});

		it('provides the change reason for keyboard interactions [sld-93]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(40));
			const slider = inputs()[0] as HTMLInputElement;
			slider.focus();
			key(slider, 'ArrowRight');
			expect(host.details).toHaveLength(1);
			expect(host.details[0]?.reason).toBe('keyboard');
		});

		it('provides the change reason for track presses [sld-95]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(0));
			pointer('pointerdown', byTestId('control'), x(80));
			expect(host.details).toHaveLength(1);
			expect(host.details[0]?.reason).toBe('track-press');
		});

		it('is not called when clicking on the thumb [sld-90]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(50));
			pointer('pointerdown', thumbs()[0] as HTMLElement, x(51));
			expect(host.changes).toHaveLength(0);
		});

		it('should not react to right clicks [sld-91]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(50));
			pointer('pointerdown', byTestId('control'), x(41), { button: 2 });
			expect(host.changes).toHaveLength(0);
		});

		it('drags the intended thumb when 3 thumbs are present [sld-96]', async () => {
			const { host } = await renderSlider((h) => {
				h.thumbCount.set(3);
				h.defaultValue.set([10, 40, 60]);
			});
			const third = thumbs()[2] as HTMLElement;
			pin(third, 60);
			pointer('pointerdown', third, x(60), { pointerId: 1 });
			pointer('pointermove', document, x(80), { pointerId: 1 });
			expect(host.changes.length).toBeGreaterThan(0);
			const last = host.changes.at(-1) as readonly number[];
			expect(last[0]).toBe(10);
			expect(last[1]).toBe(40);
			expect(last[2]).not.toBe(60);
			expect(host.details.at(-1)?.activeThumbIndex).toBe(2);
		});

		it.each(['thumb drag', 'track press'])(
			'keeps focus and the active index on the logical thumb after a swap from a %s [sld-97]',
			async (interaction) => {
				const { host } = await renderSlider((h) => {
					h.thumbCount.set(2);
					h.defaultValue.set([20, 40]);
					h.collision.set('swap');
				});
				const [first, second] = thumbs() as [HTMLElement, HTMLElement];
				pin(first, 20);
				pin(second, 40);
				pointer('pointerdown', interaction === 'thumb drag' ? first : byTestId('control'), x(20), { pointerId: 1 });
				pointer('pointermove', document.body, x(70), { pointerId: 1 });
				expect(inputs()[1]).toHaveFocus();
				expect(host.changes.at(-1)).toEqual([40, 70]);
				expect(host.details.at(-1)?.activeThumbIndex).toBe(1);
				pointer('pointerup', document.body, x(70), { pointerId: 1, buttons: 0 });
				expect(host.commitDetails.at(-1)?.value).toEqual([40, 70]);
				expect(host.commitDetails.at(-1)?.reason).toBe('drag');
			},
		);

		it('keeps the original pressed thumb after a canceled swap and commits the next accepted move [sld-98]', async () => {
			const { host } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([20, 40]);
				h.collision.set('swap');
				h.cancelWhen.set((value) => Array.isArray(value) && value[1] === 70);
			});
			const first = thumbs()[0] as HTMLElement;
			pin(first, 20);
			thumbInput(0).focus();
			pointer('pointerdown', first, x(20), { pointerId: 1 });
			pointer('pointermove', document.body, x(70), { pointerId: 1 });
			expect(thumbInput(0)).toHaveFocus();
			pointer('pointermove', document.body, x(30), { pointerId: 1 });
			pointer('pointerup', document.body, x(30), { pointerId: 1, buttons: 0 });
			expect(host.changes.at(-1)).toEqual([30, 40]);
			expect(host.commitDetails.at(-1)?.value).toEqual([30, 40]);
			expect(host.commitDetails.at(-1)?.reason).toBe('drag');
		});

		it('should fire only when the value changes [sld-99]', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(20));
			pointer('pointerdown', byTestId('control'), x(21));
			pointer('pointermove', document.body, x(22));
			pointer('pointermove', document.body, x(22));
			expect(host.changes).toEqual([21, 22]);
		});

		it.each([
			{ name: 'readonly range', value: Object.freeze([2, 1]) },
			{ name: 'range', value: [2, 1] },
		])('is called even if the $name did not change [sld-100]', async ({ value }) => {
			const { host } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.min.set(0);
				h.max.set(5);
				h.value.set(value);
				h.roundTrip.set(false);
			});
			pointer('pointerdown', byTestId('control'), x(41));
			expect(host.changes).toHaveLength(1);
			expect(host.changes[0]).not.toBe(value);
			expect(host.changes[0]).toEqual([1, 2]);
		});
	});
});

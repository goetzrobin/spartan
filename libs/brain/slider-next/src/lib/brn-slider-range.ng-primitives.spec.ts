import { userEvent } from 'vitest/browser';
import { type BrnTestSlider, renderSlider } from './brn-slider-host.test';
import { byTestId, key, pointer, thumbInput, thumbs, x, y } from './brn-slider-testing.test';

function range(low = 20, high = 80, configure: (h: BrnTestSlider) => void = () => undefined) {
	return renderSlider((h) => {
		h.thumbCount.set(2);
		h.value.set([low, high]);
		h.collision.set('swap');
		configure(h);
	});
}

const now = (index: number) => thumbInput(index).getAttribute('aria-valuenow');
const values = (host: BrnTestSlider) => host.value() as readonly number[];

function pin(element: HTMLElement, left: number): void {
	const control = byTestId('control').getBoundingClientRect();
	vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(control.left + left - 5, control.top, 10, 10));
}

describe('BrnSlider (ng-primitives range slider)', () => {
	it('reflects custom min/max on the thumbs [ngsld-2]', async () => {
		await range(30, 60, (h) => {
			h.min.set(10);
			h.max.set(90);
		});
		for (const index of [0, 1]) {
			expect(thumbInput(index)).toHaveAttribute('min', '10');
			expect(thumbInput(index)).toHaveAttribute('max', '90');
		}
	});

	it('updates the low thumb value with the keyboard [ngsld-3]', async () => {
		const { host } = await range();
		key(thumbInput(0), 'ArrowRight');
		expect(host.changes).toEqual([[21, 80]]);
	});

	it('clamps the low thumb so it cannot cross the high thumb [ngsld-4]', async () => {
		const { host } = await range(50, 50);
		key(thumbInput(0), 'ArrowRight');
		expect(host.changes).toEqual([]);
		expect(now(0)).toBe('50');
	});

	it('marks the thumbs disabled and removes them from the tab order when disabled [ngsld-5]', async () => {
		await range(20, 80, (h) => h.disabled.set(true));
		for (const index of [0, 1]) {
			expect(thumbInput(index)).toBeDisabled();
			expect(thumbs()[index]).toHaveAttribute('data-disabled', '');
		}
		await userEvent.keyboard('{Tab}');
		expect(document.body).toHaveFocus();
	});

	it('supports vertical orientation [ngsld-6]', async () => {
		await range(20, 80, (h) => h.orientation.set('vertical'));
		expect(byTestId('root')).toHaveAttribute('data-orientation', 'vertical');
		expect(thumbInput(0)).toHaveAttribute('aria-orientation', 'vertical');
	});

	it('should initialize correctly with default values [ngsld-15]', async () => {
		await renderSlider((h) => h.thumbCount.set(1));
		expect(now(0)).toBe('0');
	});

	it('should update low value and emit lowChange event [ngsld-17]', async () => {
		const { host, update } = await range();
		key(thumbInput(0), 'ArrowRight');
		await update();
		expect(host.changes).toEqual([[21, 80]]);
		expect(now(0)).toBe('21');
	});

	it('should update high value and emit highChange event [ngsld-18]', async () => {
		const { host, update } = await range();
		key(thumbInput(1), 'ArrowLeft');
		await update();
		expect(host.changes).toEqual([[20, 79]]);
		expect(now(1)).toBe('79');
	});

	it('should prevent low value from exceeding high value [ngsld-19]', async () => {
		const { update } = await range(79, 80);
		key(thumbInput(0), 'ArrowRight');
		await update();
		key(thumbInput(0), 'ArrowRight');
		await update();
		expect(now(0)).toBe('80');
		expect(now(1)).toBe('80');
	});

	it('should prevent high value from going below low value [ngsld-20]', async () => {
		const { update } = await range(20, 21);
		key(thumbInput(1), 'ArrowLeft');
		await update();
		key(thumbInput(1), 'ArrowLeft');
		await update();
		expect(now(0)).toBe('20');
		expect(now(1)).toBe('20');
	});

	it('should handle equal low and high values [ngsld-21]', async () => {
		await range(50, 50);
		expect(now(0)).toBe('50');
		expect(now(1)).toBe('50');
	});

	it('should handle navigation with arrow keys [ngsld-22]', async () => {
		const { update } = await range();
		key(thumbInput(0), 'ArrowUp');
		await update();
		expect(now(0)).toBe('21');
		key(thumbInput(1), 'ArrowDown');
		await update();
		expect(now(1)).toBe('79');
	});

	it('should handle Home and End keys [ngsld-23]', async () => {
		const { update } = await range();
		key(thumbInput(0), 'Home');
		await update();
		expect(now(0)).toBe('0');
		key(thumbInput(1), 'End');
		await update();
		expect(now(1)).toBe('100');
	});

	describe('RTL', () => {
		const rtl = (h: BrnTestSlider) => {
			h.dir.set('rtl');
			h.step.set(10);
		};
		it.each([
			['ArrowLeft', [30, 80]],
			['ArrowRight', [10, 80]],
		] as const)('range: moves on %s in RTL [ngsld-24, ngsld-25]', async (name, expected) => {
			const { host } = await range(20, 80, rtl);
			key(thumbInput(0), name);
			expect(host.changes).toEqual([expected]);
		});

		it.each([
			['ArrowUp', [30, 80]],
			['ArrowDown', [10, 80]],
			['Home', [0, 80]],
		] as const)('range: %s ignores RTL [ngsld-26, ngsld-27, ngsld-28]', async (name, expected) => {
			const { host } = await range(20, 80, rtl);
			key(thumbInput(0), name);
			expect(host.changes).toEqual([expected]);
		});

		it('range: should move to the maximum on End regardless of RTL (clamped to high) [ngsld-29]', async () => {
			const { host } = await range(20, 80, rtl);
			key(thumbInput(0), 'End');
			expect(host.changes).toEqual([[80, 80]]);
		});
	});

	it('should handle Shift modifier for larger steps [ngsld-30]', async () => {
		const { host } = await range();
		thumbInput(0).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
		expect(host.changes).toEqual([[30, 80]]);
	});

	it('should respect step value [ngsld-31]', async () => {
		const { host } = await range(20, 80, (h) => h.step.set(5));
		key(thumbInput(0), 'ArrowRight');
		expect(host.changes).toEqual([[25, 80]]);
	});

	it('should work with custom min/max values [ngsld-32]', async () => {
		await range(30, 70, (h) => {
			h.min.set(10);
			h.max.set(90);
		});
		expect(now(0)).toBe('30');
		expect(now(1)).toBe('70');
	});

	it('should respect min and max value while stepping [ngsld-33]', async () => {
		const { host } = await range(0, 100);
		key(thumbInput(0), 'ArrowLeft');
		key(thumbInput(1), 'ArrowRight');
		expect(host.changes).toEqual([]);
	});

	it('should handle negative ranges [ngsld-34]', async () => {
		await range(-20, 20, (h) => {
			h.min.set(-50);
			h.max.set(50);
		});
		expect(now(0)).toBe('-20');
		expect(now(1)).toBe('20');
	});

	it('should handle decimal step values [ngsld-35]', async () => {
		const { host } = await range(0.2, 0.8, (h) => {
			h.min.set(0);
			h.max.set(1);
			h.step.set(0.1);
		});
		key(thumbInput(0), 'ArrowRight');
		expect(host.changes).toEqual([[0.3, 0.8]]);
	});

	it('should reflect horizontal orientation attributes [ngsld-36]', async () => {
		await range();
		expect(byTestId('root')).toHaveAttribute('data-orientation', 'horizontal');
		expect(byTestId('track')).toHaveAttribute('data-orientation', 'horizontal');
		expect(thumbInput(0)).toHaveAttribute('aria-orientation', 'horizontal');
	});

	it('should work correctly in vertical orientation [ngsld-37]', async () => {
		await range(20, 80, (h) => h.orientation.set('vertical'));
		expect(byTestId('control')).toHaveAttribute('data-orientation', 'vertical');
		expect(thumbs()[0]?.style.bottom).toBe('20%');
		expect(thumbs()[1]?.style.bottom).toBe('80%');
	});

	it('should handle vertical keyboard navigation [ngsld-38]', async () => {
		const { host } = await range(20, 80, (h) => h.orientation.set('vertical'));
		key(thumbInput(0), 'ArrowUp');
		expect(host.changes).toEqual([[21, 80]]);
	});

	it('range: should invert thumb positions for vertical orientation (higher value = lower inset) [ngsld-39]', async () => {
		await range(25, 75, (h) => h.orientation.set('vertical'));
		expect(thumbs()[0]?.style.bottom).toBe('25%');
		expect(thumbs()[1]?.style.bottom).toBe('75%');
	});

	it('should position range correctly for vertical orientation [ngsld-40]', async () => {
		await range(20, 80, (h) => h.orientation.set('vertical'));
		expect(byTestId('indicator').style.bottom).toBe('20%');
		expect(byTestId('indicator').style.height).toBe('60%');
	});

	it('range: should set higher value when clicking near top of vertical track [ngsld-41]', async () => {
		const { host } = await range(20, 80, (h) => h.orientation.set('vertical'));
		pointer('pointerdown', byTestId('control'), y(90));
		expect(host.changes).toEqual([[20, 90]]);
	});

	it('range: should set lower value when clicking near bottom of vertical track [ngsld-42]', async () => {
		const { host } = await range(20, 80, (h) => h.orientation.set('vertical'));
		pointer('pointerdown', byTestId('control'), y(10));
		expect(host.changes).toEqual([[10, 80]]);
	});

	it('should set data-disabled on the host when disabled from the first render [ngsld-43]', async () => {
		await range(20, 80, (h) => h.disabled.set(true));
		expect(byTestId('root')).toHaveAttribute('data-disabled', '');
	});

	it('should set and remove data-disabled on the host when disabled changes [ngsld-44]', async () => {
		const { host, update } = await range();
		expect(byTestId('root')).not.toHaveAttribute('data-disabled');
		host.disabled.set(true);
		await update();
		expect(byTestId('root')).toHaveAttribute('data-disabled', '');
		host.disabled.set(false);
		await update();
		expect(byTestId('root')).not.toHaveAttribute('data-disabled');
	});

	it('should respect disabled state [ngsld-45]', async () => {
		await range(20, 80, (h) => h.disabled.set(true));
		expect(thumbInput(0)).toBeDisabled();
		expect(thumbInput(1)).toBeDisabled();
	});

	it('should not respond to interactions when disabled [ngsld-46]', async () => {
		const { host } = await range(20, 80, (h) => h.disabled.set(true));
		key(thumbInput(0), 'ArrowRight');
		pointer('pointerdown', byTestId('control'), x(10));
		expect(host.changes).toEqual([]);
	});

	it('range: should not focus thumb when clicking the track while disabled [ngsld-47]', async () => {
		await range(20, 80, (h) => h.disabled.set(true));
		pointer('pointerdown', byTestId('control'), x(10));
		expect(thumbInput(0)).not.toHaveFocus();
	});

	it('track: should have correct orientation attributes [ngsld-48]', async () => {
		await range(20, 80, (h) => h.orientation.set('vertical'));
		expect(byTestId('track')).toHaveAttribute('data-orientation', 'vertical');
	});

	it('should handle track clicks to move closest thumb [ngsld-49]', async () => {
		const { host } = await range();
		pointer('pointerdown', byTestId('control'), x(10));
		expect(host.changes).toEqual([[10, 80]]);
	});

	it('should move either thumb when clicking the track [ngsld-50]', async () => {
		const { host, update } = await range();
		pointer('pointerdown', byTestId('control'), x(90));
		pointer('pointerup', byTestId('control'), x(90));
		await update();
		pointer('pointerdown', byTestId('control'), x(10));
		expect(host.changes).toEqual([
			[20, 90],
			[10, 90],
		]);
	});

	it('range: should focus the closest thumb with mouse origin when clicking the track [ngsld-51]', async () => {
		const { update } = await range();
		pointer('pointerdown', byTestId('control'), x(10));
		pointer('pointerup', byTestId('control'), x(10));
		await update();
		expect(thumbInput(0)).toHaveFocus();
		expect(thumbInput(0).matches(':focus-visible')).toBe(false);
		pointer('pointerdown', byTestId('control'), x(90));
		expect(thumbInput(1)).toHaveFocus();
	});

	it('range: should prevent mousedown default to preserve thumb focus after track click [ngsld-53]', async () => {
		await range();
		pointer('pointerdown', byTestId('control'), x(30));
		const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
		byTestId('control').dispatchEvent(event);
		expect(event.defaultPrevented).toBe(true);
	});

	it('should respect step value when setting low value via pointer [ngsld-54]', async () => {
		const { host } = await range(20, 80, (h) => h.step.set(10));
		pointer('pointerdown', byTestId('control'), x(33));
		expect(host.changes).toEqual([[30, 80]]);
	});

	it('should respect step value when setting high value via pointer [ngsld-55]', async () => {
		const { host } = await range(20, 80, (h) => h.step.set(10));
		pointer('pointerdown', byTestId('control'), x(73));
		expect(host.changes).toEqual([[20, 70]]);
	});

	describe('dragging from the track', () => {
		it('should move the low thumb with the pointer after pressing near it [ngsld-56]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(25));
			expect(values(host)[0]).toBe(25);
			pointer('pointermove', document, x(40));
			expect(values(host)).toEqual([40, 80]);
		});

		it('should move the high thumb with the pointer after pressing near it [ngsld-57]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(75));
			expect(values(host)[1]).toBe(75);
			pointer('pointermove', document, x(90));
			expect(values(host)).toEqual([20, 90]);
		});

		it('range: should stop following the pointer after pointerup [ngsld-58]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(25));
			pointer('pointerup', document, x(25));
			pointer('pointermove', document, x(50));
			expect(values(host)[0]).toBe(25);
		});

		it('range: should stop following the pointer after pointercancel [ngsld-59]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(25));
			pointer('pointercancel', document, x(25));
			pointer('pointermove', document, x(50));
			expect(values(host)[0]).toBe(25);
		});

		it('range: should ignore moves from a different pointer [ngsld-60]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(25), { pointerId: 1 });
			pointer('pointermove', document, x(50), { pointerId: 2 });
			expect(values(host)[0]).toBe(25);
		});

		it('should move the high thumb when pressing above thumbs stacked at the minimum [ngsld-61]', async () => {
			const { host, update } = await range(0, 0);
			pointer('pointerdown', byTestId('control'), x(30));
			await update();
			expect(values(host)).toEqual([0, 30]);
			pointer('pointermove', document, x(50));
			expect(values(host)).toEqual([0, 50]);
		});

		it('should move the low thumb when pressing exactly on thumbs stacked at the maximum [ngsld-62]', async () => {
			const { host, update } = await range(100, 100);
			pointer('pointerdown', byTestId('control'), x(100));
			await update();
			pointer('pointermove', document, x(70));
			expect(values(host)).toEqual([70, 100]);
		});

		it('should move the low thumb when pressing exactly between separated thumbs [ngsld-63]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(50));
			expect(values(host)).toEqual([20, 50]);
		});

		it('range: should ignore presses from a non-primary mouse button [ngsld-64]', async () => {
			const { host } = await range();
			pointer('pointerdown', byTestId('control'), x(10), { button: 2 });
			pointer('pointermove', document, x(5));
			expect(values(host)[0]).toBe(20);
		});

		it('should move the low thumb when pressing below thumbs stacked at the maximum [ngsld-65]', async () => {
			const { host } = await range(100, 100);
			pointer('pointerdown', byTestId('control'), x(70));
			expect(values(host)).toEqual([70, 100]);
		});

		it('should keep dragging the low thumb up after pressing below stacked thumbs [ngsld-66]', async () => {
			const { host, update } = await range(50, 50);
			pointer('pointerdown', byTestId('control'), x(20));
			await update();
			pointer('pointermove', document, x(30));
			expect(values(host)).toEqual([30, 50]);
		});

		it('should only drag the pressed thumb when the press lands on a thumb [ngsld-67]', async () => {
			const { host } = await range(50, 50);
			const high = thumbs()[1] as HTMLElement;
			pin(high, 50);
			pointer('pointerdown', high, x(50));
			pointer('pointermove', document, x(70));
			expect(values(host)).toEqual([50, 70]);
		});
	});

	it('range: should have correct orientation attributes [ngsld-68]', async () => {
		await range();
		expect(byTestId('indicator')).toHaveAttribute('data-orientation', 'horizontal');
	});

	it('should update visual representation when values change [ngsld-69]', async () => {
		const { host, update } = await range();
		expect(byTestId('indicator').style.insetInlineStart).toBe('20%');
		expect(byTestId('indicator').style.width).toBe('60%');
		host.value.set([30, 70]);
		await update();
		expect(byTestId('indicator').style.insetInlineStart).toBe('30%');
		expect(byTestId('indicator').style.width).toBe('40%');
	});

	it('should identify thumbs correctly as low and high [ngsld-70]', async () => {
		await range();
		expect(thumbs()[0]).toHaveAttribute('data-index', '0');
		expect(thumbs()[1]).toHaveAttribute('data-index', '1');
	});

	it('range: should ignore pointermove from a different pointer during drag [ngsld-72]', async () => {
		const { host } = await range();
		const low = thumbs()[0] as HTMLElement;
		pin(low, 20);
		pointer('pointerdown', low, x(20), { pointerId: 1 });
		pointer('pointermove', document, x(50), { pointerId: 2 });
		expect(values(host)).toEqual([20, 80]);
	});

	describe('grabbing a thumb', () => {
		async function grabbing(low: number, high: number, configure: (h: BrnTestSlider) => void = () => undefined) {
			const rendered = await range(low, high, configure);
			const [first, second] = thumbs() as [HTMLElement, HTMLElement];
			pin(first, low);
			pin(second, high);
			return { ...rendered, first, second };
		}

		it('range: should keep the point where the thumb was grabbed under the pointer [ngsld-73]', async () => {
			const { host, first } = await grabbing(20, 80);
			pointer('pointerdown', first, x(23));
			expect(values(host)[0]).toBe(20);
			pointer('pointermove', document, x(33));
			expect(values(host)[0]).toBe(30);
		});

		it('should drag the low thumb when pressing thumbs stacked at the maximum [ngsld-74]', async () => {
			const { host, second } = await grabbing(100, 100);
			pointer('pointerdown', second, x(100));
			pointer('pointermove', document, x(70));
			expect(values(host)).toEqual([70, 100]);
		});

		it('should focus the low thumb when pressing thumbs stacked at the maximum [ngsld-75]', async () => {
			const { second } = await grabbing(100, 100);
			pointer('pointerdown', second, x(100));
			expect(document.activeElement).toBe(thumbInput(0));
		});

		it('should keep focus on the pressed thumb when min and max are equal [ngsld-76]', async () => {
			const { second } = await grabbing(50, 50, (h) => {
				h.min.set(50);
				h.max.set(50);
			});
			pointer('pointerdown', second, x(100));
			expect(document.activeElement).toBe(thumbInput(0));
		});

		it('should drag the high thumb when pressing thumbs stacked at the minimum [ngsld-77]', async () => {
			const { host, first } = await grabbing(0, 0);
			pointer('pointerdown', first, x(0));
			pointer('pointermove', document, x(30));
			expect(values(host)).toEqual([0, 30]);
		});

		it('should drag the high thumb when stacked mid-track thumbs are dragged up [ngsld-78]', async () => {
			const { host, second } = await grabbing(50, 50);
			pointer('pointerdown', second, x(50));
			pointer('pointermove', document, x(70));
			expect(values(host)).toEqual([50, 70]);
		});

		it('should drag the low thumb when stacked mid-track thumbs are dragged down [ngsld-79]', async () => {
			const { host, second, update } = await grabbing(50, 50);
			pointer('pointerdown', second, x(50));
			pointer('pointermove', document, x(40));
			await update();
			expect(values(host)).toEqual([40, 50]);
			expect(document.activeElement).toBe(thumbInput(0));
			pointer('pointermove', document, x(30));
			expect(values(host)).toEqual([30, 50]);
			pointer('pointermove', document, x(45));
			await update();
			expect(values(host)).toEqual([45, 50]);
			expect(document.activeElement).toBe(thumbInput(0));
		});

		it('should keep the low thumb after a hand-off when the next move reverses [ngsld-80]', async () => {
			const { host, second, update } = await grabbing(50, 50);
			pointer('pointerdown', second, x(50));
			pointer('pointermove', document, x(40));
			await update();
			pointer('pointermove', document, x(45));
			expect(values(host)).toEqual([45, 50]);
			expect(document.activeElement).toBe(thumbInput(0));
		});
	});

	describe('pointer ids during a drag', () => {
		it.each(['pointerup', 'pointercancel'])(
			'range: ignores %s from a different pointer during drag [ngsld-93, ngsld-94]',
			async (type) => {
				const { host } = await range();
				pointer('pointerdown', byTestId('control'), x(25), { pointerId: 1 });
				pointer(type, document, x(25), { pointerId: 2 });
				pointer('pointermove', document, x(40), { pointerId: 1 });
				expect(values(host)[0]).toBe(40);
			},
		);

		it('should focus the low thumb with mouse origin on pointerdown [ngsld-95]', async () => {
			await range();
			const low = thumbs()[0] as HTMLElement;
			pin(low, 20);
			pointer('pointerdown', low, x(20));
			expect(thumbInput(0)).toHaveFocus();
			expect(thumbInput(0).matches(':focus-visible')).toBe(false);
		});

		it('should focus the high thumb with mouse origin on pointerdown [ngsld-96]', async () => {
			await range();
			const high = thumbs()[1] as HTMLElement;
			pin(high, 80);
			pointer('pointerdown', high, x(80));
			expect(thumbInput(1)).toHaveFocus();
			expect(thumbInput(1).matches(':focus-visible')).toBe(false);
		});

		it('range: should not focus the thumb on pointerdown when disabled [ngsld-97]', async () => {
			await range(20, 80, (h) => h.disabled.set(true));
			pointer('pointerdown', thumbs()[0] as HTMLElement, x(20));
			expect(thumbInput(0)).not.toHaveFocus();
		});
	});

	it('should emit lowChange but not move the thumb when the parent does not update the binding [ngsld-98]', async () => {
		const { host, update } = await range(20, 80, (h) => h.roundTrip.set(false));
		key(thumbInput(0), 'ArrowRight');
		await update();
		expect(host.changes).toEqual([[21, 80]]);
		expect(now(0)).toBe('20');
	});

	it('should start from the default low/high and let interaction move a thumb [ngsld-99]', async () => {
		const { update } = await renderSlider((h) => {
			h.thumbCount.set(2);
			h.defaultValue.set([20, 80]);
		});
		expect(now(0)).toBe('20');
		key(thumbInput(0), 'ArrowRight');
		await update();
		expect(now(0)).toBe('21');
	});
});

import { userEvent } from 'vitest/browser';
import { type BrnTestSlider, renderSlider } from './brn-slider-host.test';
import { byTestId, key, pointer, thumbInput, thumbs, x, y } from './brn-slider-testing.test';

const rtl =
	(value = 50) =>
	(h: BrnTestSlider) => {
		h.dir.set('rtl');
		h.value.set(value);
		h.min.set(0);
		h.max.set(100);
		h.step.set(10);
	};

describe('BrnSlider (ng-primitives slider)', () => {
	it('renders a thumb with the correct slider ARIA [ngsld-107]', async () => {
		await renderSlider((h) => h.defaultValue.set(40));
		const input = thumbInput();
		expect(input).toHaveAttribute('type', 'range');
		expect(input).toHaveAttribute('aria-valuenow', '40');
		expect(input).toHaveAttribute('min', '0');
		expect(input).toHaveAttribute('max', '100');
		expect(input).toHaveAttribute('aria-orientation', 'horizontal');
	});

	it('does not change the value with the keyboard when disabled [ngsld-110]', async () => {
		const { host } = await renderSlider((h) => {
			h.defaultValue.set(40);
			h.disabled.set(true);
		});
		key(thumbInput(), 'ArrowRight');
		expect(host.changes).toEqual([]);
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '40');
	});

	it('should render with generated id and orientation [ngsld-119]', async () => {
		await renderSlider();
		expect(byTestId('root').id).toMatch(/^brn-slider-root-/);
		expect(byTestId('root')).toHaveAttribute('data-orientation', 'horizontal');
	});

	it('should respect disabled state (attributes and interactions) [ngsld-120]', async () => {
		const { host, update } = await renderSlider((h) => h.disabled.set(true));
		expect(byTestId('root')).toHaveAttribute('data-disabled', '');
		expect(thumbs()[0]).toHaveAttribute('data-disabled', '');
		expect(thumbInput()).toBeDisabled();
		pointer('pointerdown', byTestId('control'), x(30));
		expect(host.changes).toEqual([]);
		host.disabled.set(false);
		await update();
		expect(thumbInput()).not.toBeDisabled();
		expect(thumbInput().tabIndex).toBe(0);
	});

	it('should adjust value with keyboard on thumb [ngsld-121]', async () => {
		const { host, update } = await renderSlider((h) => {
			h.defaultValue.set(5);
			h.min.set(0);
			h.max.set(10);
		});
		key(thumbInput(), 'ArrowRight');
		await update();
		expect(host.changes).toEqual([6]);
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '6');
	});

	describe('keyboard navigation (RTL)', () => {
		it('should increase the value on ArrowLeft in RTL [ngsld-122]', async () => {
			const { host } = await renderSlider(rtl());
			key(thumbInput(), 'ArrowLeft');
			expect(host.changes).toEqual([60]);
		});

		it('should decrease the value on ArrowRight in RTL [ngsld-123]', async () => {
			const { host } = await renderSlider(rtl());
			key(thumbInput(), 'ArrowRight');
			expect(host.changes).toEqual([40]);
		});

		it('should increase the value on ArrowUp regardless of RTL [ngsld-124]', async () => {
			const { host } = await renderSlider(rtl());
			key(thumbInput(), 'ArrowUp');
			expect(host.changes).toEqual([60]);
		});

		it('should decrease the value on ArrowDown regardless of RTL [ngsld-125]', async () => {
			const { host } = await renderSlider(rtl());
			key(thumbInput(), 'ArrowDown');
			expect(host.changes).toEqual([40]);
		});

		it('should move to the minimum on Home regardless of RTL [ngsld-126]', async () => {
			const { host } = await renderSlider(rtl());
			key(thumbInput(), 'Home');
			expect(host.changes).toEqual([0]);
		});

		it('should move to the maximum on End regardless of RTL [ngsld-127]', async () => {
			const { host } = await renderSlider(rtl());
			key(thumbInput(), 'End');
			expect(host.changes).toEqual([100]);
		});
	});

	describe('layout and pointer', () => {
		const vertical = (value: number) => (h: BrnTestSlider) => {
			h.orientation.set('vertical');
			h.value.set(value);
			h.min.set(0);
			h.max.set(100);
		};

		it('should render vertical orientation styles [ngsld-128]', async () => {
			await renderSlider(vertical(25));
			expect(byTestId('root')).toHaveAttribute('data-orientation', 'vertical');
			expect(byTestId('indicator').style.height).toBe('25%');
			expect(thumbs()[0]?.style.bottom).toBe('25%');
		});

		it('should invert thumb position for vertical orientation (higher value = lower inset) [ngsld-129]', async () => {
			await renderSlider(vertical(75));
			expect(thumbs()[0]?.style.bottom).toBe('75%');
		});

		it('should position thumb at top (0% inset) for max value in vertical orientation [ngsld-130]', async () => {
			await renderSlider(vertical(100));
			expect(thumbs()[0]?.style.bottom).toBe('100%');
		});

		it('should position thumb at bottom (100% inset) for min value in vertical orientation [ngsld-131]', async () => {
			await renderSlider(vertical(0));
			expect(thumbs()[0]?.style.bottom).toBe('0%');
		});

		it('should anchor range at bottom with inset-block-end and correct height for vertical orientation [ngsld-132]', async () => {
			await renderSlider(vertical(50));
			expect(byTestId('indicator').style.bottom).toBe('0px');
			expect(byTestId('indicator').style.height).toBe('50%');
		});

		it('should set higher value when clicking near top of vertical track [ngsld-133]', async () => {
			const { host } = await renderSlider(vertical(50));
			pointer('pointerdown', byTestId('control'), y(90));
			expect(host.changes).toEqual([90]);
		});

		it('should set lower value when clicking near bottom of vertical track [ngsld-134]', async () => {
			const { host } = await renderSlider(vertical(50));
			pointer('pointerdown', byTestId('control'), y(10));
			expect(host.changes).toEqual([10]);
		});

		it('should respect step value when adjusting with keyboard [ngsld-135]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.defaultValue.set(4);
				h.min.set(0);
				h.max.set(10);
				h.step.set(2);
			});
			key(thumbInput(), 'ArrowRight');
			await update();
			expect(host.changes).toEqual([6]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '6');
			key(thumbInput(), 'ArrowLeft');
			await update();
			expect(host.changes).toEqual([6, 4]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '4');
		});

		it('should focus the thumb with mouse origin when clicking the track [ngsld-136]', async () => {
			await renderSlider((h) => h.value.set(50));
			await userEvent.click(byTestId('control'), { position: { x: 30, y: 10 } });
			expect(thumbInput()).toHaveFocus();
			expect(thumbInput().matches(':focus-visible')).toBe(false);
		});

		it('should allow arrow key interaction after clicking the track [ngsld-138]', async () => {
			const { update } = await renderSlider((h) => h.defaultValue.set(50));
			pointer('pointerdown', byTestId('control'), x(30));
			pointer('pointerup', byTestId('control'), x(30));
			await update();
			expect(document.activeElement).toBe(thumbInput());
			await userEvent.keyboard('{ArrowRight}');
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '31');
		});

		it('should prevent mousedown default to preserve thumb focus after track click [ngsld-139]', async () => {
			await renderSlider((h) => h.value.set(50));
			pointer('pointerdown', byTestId('control'), x(30));
			const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
			byTestId('control').dispatchEvent(event);
			expect(event.defaultPrevented).toBe(true);
		});

		it('should not focus the thumb when clicking the track while disabled [ngsld-140]', async () => {
			await renderSlider((h) => {
				h.value.set(50);
				h.disabled.set(true);
			});
			pointer('pointerdown', byTestId('control'), x(30));
			expect(thumbInput()).not.toHaveFocus();
		});

		it('should respect step value when setting value via pointer [ngsld-141]', async () => {
			const { host } = await renderSlider((h) => {
				h.value.set(50);
				h.step.set(10);
			});
			pointer('pointerdown', byTestId('control'), x(73));
			expect(host.changes).toEqual([70]);
		});
	});

	describe('dragging from the track', () => {
		const setup = (configure: (h: BrnTestSlider) => void = () => undefined) =>
			renderSlider((h) => {
				h.value.set(0);
				configure(h);
			});

		it('should jump to the press position and follow the pointer while held [ngsld-142]', async () => {
			const { host, update } = await setup();
			pointer('pointerdown', byTestId('control'), x(30));
			expect(host.changes.at(-1)).toBe(30);
			pointer('pointermove', document, x(60));
			await update();
			expect(host.changes.at(-1)).toBe(60);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '60');
		});

		it('should stop following the pointer after pointerup [ngsld-143]', async () => {
			const { host } = await setup();
			pointer('pointerdown', byTestId('control'), x(30));
			pointer('pointerup', document, x(30));
			pointer('pointermove', document, x(60));
			expect(host.changes.at(-1)).toBe(30);
		});

		it('should stop following the pointer after pointercancel [ngsld-144]', async () => {
			const { host } = await setup();
			pointer('pointerdown', byTestId('control'), x(30));
			pointer('pointercancel', document, x(30));
			pointer('pointermove', document, x(60));
			expect(host.changes.at(-1)).toBe(30);
		});

		it('should ignore moves from a different pointer [ngsld-145]', async () => {
			const { host } = await setup();
			pointer('pointerdown', byTestId('control'), x(30), { pointerId: 1 });
			pointer('pointermove', document, x(60), { pointerId: 2 });
			expect(host.changes.at(-1)).toBe(30);
		});

		it('should clamp to the track bounds while dragging [ngsld-146]', async () => {
			const { host } = await setup();
			pointer('pointerdown', byTestId('control'), x(30));
			pointer('pointermove', document, x(500));
			expect(host.changes.at(-1)).toBe(100);
		});

		it('should ignore presses from a non-primary mouse button [ngsld-147]', async () => {
			const { host } = await setup();
			pointer('pointerdown', byTestId('control'), x(30), { button: 2 });
			expect(host.changes).toEqual([]);
		});

		it('should not drag when disabled [ngsld-148]', async () => {
			const { host } = await setup((h) => h.disabled.set(true));
			pointer('pointerdown', byTestId('control'), x(30));
			pointer('pointermove', document, x(60));
			expect(host.changes).toEqual([]);
		});
	});

	describe('values', () => {
		const ten = (h: BrnTestSlider) => {
			h.min.set(0);
			h.max.set(10);
		};

		it('should emit valueChange but not update the DOM when the parent does not update the binding [ngsld-149]', async () => {
			const { host, update } = await renderSlider((h) => {
				ten(h);
				h.value.set(5);
				h.roundTrip.set(false);
			});
			key(thumbInput(), 'ArrowRight');
			await update();
			expect(host.changes).toEqual([6]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '5');
		});

		it('should round-trip a two-way binding and move the thumb on interaction [ngsld-150]', async () => {
			const { host, update } = await renderSlider((h) => {
				ten(h);
				h.value.set(5);
			});
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '5');
			key(thumbInput(), 'ArrowRight');
			await update();
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '6');
			host.value.set(5);
			await update();
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '5');
		});

		it('should start from the default value and let interaction override it [ngsld-151]', async () => {
			const { update } = await renderSlider((h) => {
				ten(h);
				h.defaultValue.set(5);
			});
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '5');
			key(thumbInput(), 'ArrowRight');
			await update();
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '6');
		});

		it('should prefer a controlled value over the default value [ngsld-152]', async () => {
			await renderSlider((h) => {
				ten(h);
				h.value.set(3);
				h.defaultValue.set(8);
			});
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '3');
		});

		it('should stay uncontrolled when the value binding is explicitly undefined [ngsld-153]', async () => {
			const { update } = await renderSlider((h) => {
				ten(h);
				h.value.set(undefined);
				h.defaultValue.set(5);
			});
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '5');
			key(thumbInput(), 'ArrowRight');
			await update();
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '6');
		});

		it('should fall back to the declared default when defaultValue is explicitly undefined [ngsld-154]', async () => {
			await renderSlider((h) => {
				ten(h);
				h.defaultValue.set(null);
			});
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '0');
		});
	});
});

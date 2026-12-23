import { render } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnSliderImports } from '../index';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, inputs, key, pointer, settle, thumbInput, thumbs, x, y } from './brn-slider-testing.test';

const touch = { pointerType: 'touch' } as const;

function changeInput(input: HTMLInputElement, value: number): void {
	input.value = String(value);
	input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('BrnSliderRoot (Base UI)', () => {
	it('should not break when initial value is out of range [sld-33]', async () => {
		const { host, update } = await renderSlider((h) => {
			h.thumbCount.set(2);
			h.value.set([19, 41]);
			h.roundTrip.set(false);
			h.min.set(20);
			h.max.set(40);
		});
		const control = byTestId('control');
		const rect = control.getBoundingClientRect();
		control.style.width = '1000px';
		await update();
		vi.spyOn(control, 'getBoundingClientRect').mockImplementation(() => new DOMRect(rect.left, rect.top, 100, 10));
		pointer('pointerdown', control, x(100), touch);
		pointer('pointermove', control, x(20), touch);
		expect(inputs()).toHaveLength(2);
		expect(host.changes.at(-1)).toEqual([24, 40]);
	});

	describe('ARIA attributes', () => {
		it('has the correct aria attributes [sld-34]', async () => {
			await renderSlider((h) => {
				h.defaultValue.set(30);
				h.labelledBy.set('labelId');
			});
			const slider = thumbInput();
			expect(slider.tagName).toBe('INPUT');
			expect(byTestId('root')).toHaveAttribute('aria-labelledby', 'labelId');
			expect(slider).toHaveAttribute('aria-valuenow', '30');
			expect(slider).toHaveAttribute('aria-orientation', 'horizontal');
			expect(slider).toHaveAttribute('aria-labelledby', 'labelId');
			expect(slider).toHaveAttribute('step', '1');
		});

		it('should update aria-valuenow [sld-35]', async () => {
			const { update } = await renderSlider((h) => h.defaultValue.set(50));
			const slider = thumbInput();
			slider.focus();
			changeInput(slider, 51);
			await update();
			expect(slider).toHaveAttribute('aria-valuenow', '51');
			key(slider, 'ArrowRight');
			await update();
			expect(slider).toHaveAttribute('aria-valuenow', '52');
		});

		it('should set default aria-valuetext on range slider thumbs [sld-36]', async () => {
			await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([44, 50]);
			});
			expect(thumbInput(0)).toHaveAttribute('aria-valuetext', '44 start range');
			expect(thumbInput(1)).toHaveAttribute('aria-valuetext', '50 end range');
		});
	});

	describe('rtl', () => {
		it('should handle RTL [sld-37]', async () => {
			const { host } = await renderSlider((h) => {
				h.value.set(30);
				h.roundTrip.set(false);
				h.dir.set('rtl');
			});
			expect(thumbs()[0]?.style.insetInlineStart).toBe('30%');
			const control = byTestId('control');
			const box = control.getBoundingClientRect();
			expect(thumbs()[0]?.getBoundingClientRect().right).toBeCloseTo(box.right - 30 + 5, 0);
			pointer('pointerdown', control, x(20), touch);
			pointer('pointermove', control, x(22), touch);
			expect(host.changes).toEqual([80, 78]);
		});
	});

	it('reads the direction of an rtl ancestor for both the layout and the pointer [ng-sld-14]', async () => {
		const { fixture } = await render(
			`<div dir="rtl"><div brnSliderRoot [defaultValue]="30" (valueChange)="changes.push($event)">
				<div brnSliderControl data-testid="control" style="position: relative; display: block; width: 100px; height: 20px">
					<div brnSliderThumb style="display: block; width: 10px; height: 10px"></div>
				</div>
			</div></div>`,
			{ imports: [...BrnSliderImports], componentProperties: { changes: [] as unknown[] } },
		);
		await settle(fixture);
		const thumb = thumbs()[0] as HTMLElement;
		const box = byTestId('control').getBoundingClientRect();
		expect(thumb.style.translate).toBe('50% -50%');
		expect(thumb.getBoundingClientRect().right).toBeCloseTo(box.right - 30 + 5, 0);
		const control = byTestId('control');
		pointer('pointerdown', control, x(20), touch);
		expect((fixture.componentInstance as { changes: unknown[] }).changes).toEqual([80]);
	});

	describe('prop: disabled', () => {
		it('should render data-disabled on all subcomponents [sld-38]', async () => {
			await renderSlider((h) => {
				h.defaultValue.set(30);
				h.disabled.set(true);
			});
			for (const id of ['root', 'value', 'control', 'track', 'indicator', 'thumb']) {
				expect(byTestId(id)).toHaveAttribute('data-disabled', '');
			}
		});

		it('explicitly blurs the focused thumb when disabled [sld-39]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(30));
			const slider = thumbInput();
			slider.focus();
			expect(slider).toHaveFocus();
			const blurSpy = vi.spyOn(slider, 'blur');
			host.disabled.set(true);
			await update();
			expect(blurSpy).toHaveBeenCalled();
			expect(slider).not.toHaveFocus();
		});

		it('should not respond to drag events after becoming disabled [sld-40]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(0));
			const control = byTestId('control');
			pointer('pointerdown', control, x(21), touch);
			await update();
			const slider = thumbInput();
			expect(slider).toHaveAttribute('aria-valuenow', '21');
			expect(slider).toHaveFocus();
			host.disabled.set(true);
			await update();
			expect(slider).not.toHaveFocus();
			expect(control).not.toHaveAttribute('data-dragging');
			pointer('pointermove', control, x(30), touch);
			await update();
			expect(slider).toHaveAttribute('aria-valuenow', '21');
			pointer('pointerup', control, x(30), touch);
			await update();
			expect(host.commits).toEqual([]);
		});

		it('should not respond to drag events if disabled [sld-41]', async () => {
			const { update } = await renderSlider((h) => {
				h.defaultValue.set(21);
				h.disabled.set(true);
			});
			const control = byTestId('control');
			pointer('pointerdown', control, x(21), touch);
			pointer('pointermove', control, x(30), touch);
			pointer('pointerup', control, x(30), touch);
			await update();
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '21');
		});

		it('does not drag a thumb disabled via the `disabled` prop [sld-42]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([20, 80]);
				h.disabledThumbs.set([1]);
			});
			const disabled = thumbInput(1);
			expect(disabled).toBeDisabled();
			pointer('pointerdown', thumbs()[1] as HTMLElement, x(80));
			pointer('pointermove', document.body, x(40));
			pointer('pointerup', document.body, x(40));
			await update();
			expect(host.changes).toEqual([]);
			expect(disabled).toHaveAttribute('aria-valuenow', '80');
		});

		it('does not drag a disabled thumb with touch events [sld-43]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([20, 80]);
				h.disabledThumbs.set([1]);
			});
			expect(thumbInput(1)).toBeDisabled();
			pointer('pointerdown', thumbs()[1] as HTMLElement, x(80), touch);
			pointer('pointermove', document.body, x(40), touch);
			pointer('pointerup', document.body, x(40), touch);
			await update();
			expect(host.changes).toEqual([]);
			expect(thumbInput(0)).toHaveAttribute('aria-valuenow', '20');
			expect(thumbInput(1)).toHaveAttribute('aria-valuenow', '80');
		});

		it('does not change a single disabled thumb when pressing the track [sld-44]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.defaultValue.set(20);
				h.disabledThumbs.set([0]);
			});
			expect(thumbInput()).toBeDisabled();
			pointer('pointerdown', byTestId('control'), x(80));
			pointer('pointerup', byTestId('control'), x(80));
			await update();
			expect(host.changes).toEqual([]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '20');
		});

		it('does not select a disabled thumb when pressing the track [sld-45]', async () => {
			const { update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([20, 80]);
				h.collision.set('none');
				h.disabledThumbs.set([1]);
			});
			const control = byTestId('control');
			control.style.width = '1000px';
			await update();
			expect(thumbInput(1)).toBeDisabled();
			pointer('pointerdown', control, x(950));
			pointer('pointerup', control, x(950));
			await update();
			expect(thumbInput(1)).toHaveAttribute('aria-valuenow', '80');
		});
	});

	describe('prop: orientation', () => {
		it('sets the `aria-orientation` attribute [sld-46]', async () => {
			await renderSlider((h) => h.orientation.set('vertical'));
			expect(thumbInput()).toHaveAttribute('aria-orientation', 'vertical');
		});

		it('sets the data-orientation attribute [sld-47]', async () => {
			await renderSlider();
			expect(byTestId('root')).toHaveAttribute('role', 'group');
			expect(byTestId('root')).toHaveAttribute('data-orientation', 'horizontal');
			expect(byTestId('control')).toHaveAttribute('data-orientation', 'horizontal');
			expect(byTestId('value')).toHaveAttribute('data-orientation', 'horizontal');
		});

		it('does not set the orientation via appearance [sld-48]', async () => {
			await renderSlider((h) => h.orientation.set('vertical'));
			const slider = thumbInput();
			expect(slider).toHaveProperty('tagName', 'INPUT');
			expect(slider).toHaveProperty('type', 'range');
			expect(CSS.supports('-webkit-appearance', 'slider-vertical')).toBe(true);
			expect(getComputedStyle(slider).webkitAppearance).not.toBe('slider-vertical');
		});

		it('should report the right position [sld-49]', async () => {
			const { host } = await renderSlider((h) => {
				h.orientation.set('vertical');
				h.defaultValue.set(20);
			});
			const control = byTestId('control');
			pointer('pointerdown', control, y(80), touch);
			pointer('pointermove', control, y(78), touch);
			expect(host.changes).toEqual([80, 78]);
		});
	});

	describe('prop: step', () => {
		it('supports non-integer values [sld-50]', async () => {
			const nows: (string | null)[] = [];
			for (const value of [51.1, 0.00000005, 1e-7]) {
				const { fixture } = await renderSlider((h) => {
					h.value.set(value);
					h.min.set(-100);
					h.max.set(100);
					h.step.set(0.00000001);
				});
				nows.push(thumbInput(0, fixture.nativeElement).getAttribute('aria-valuenow'));
			}
			expect(nows).toEqual(['51.1', '5e-8', '1e-7']);
		});

		it('should round value to step precision [sld-51]', async () => {
			const { update } = await renderSlider((h) => {
				h.defaultValue.set(0.2);
				h.min.set(0);
				h.max.set(1);
				h.step.set(0.1);
			});
			const slider = thumbInput();
			slider.focus();
			expect(slider).toHaveAttribute('aria-valuenow', '0.2');
			const control = byTestId('control');
			pointer('pointerdown', control, x(20), touch);
			pointer('pointermove', control, x(80), touch);
			await update();
			expect(slider).toHaveAttribute('aria-valuenow', '0.8');
			pointer('pointermove', control, x(40), touch);
			await update();
			expect(slider).toHaveAttribute('aria-valuenow', '0.4');
		});

		it('should not fail to round value to step precision when step is very small [sld-52]', async () => {
			const { update } = await renderSlider((h) => {
				h.defaultValue.set(0.00000002);
				h.min.set(0);
				h.max.set(0.0000001);
				h.step.set(0.00000001);
			});
			const slider = thumbInput();
			expect(slider).toHaveAttribute('aria-valuenow', '2e-8');
			pointer('pointerdown', byTestId('control'), x(20), touch);
			pointer('pointermove', byTestId('control'), x(80), touch);
			await update();
			expect(slider).toHaveAttribute('aria-valuenow', '8e-8');
		});

		it('should not fail to round value to step precision when step is very small and negative [sld-53]', async () => {
			const { update } = await renderSlider((h) => {
				h.defaultValue.set(-0.00000002);
				h.min.set(-0.0000001);
				h.max.set(0);
				h.step.set(0.00000001);
			});
			const slider = thumbInput();
			expect(slider).toHaveAttribute('aria-valuenow', '-2e-8');
			pointer('pointerdown', byTestId('control'), x(80), touch);
			pointer('pointermove', byTestId('control'), x(20), touch);
			await update();
			expect(slider).toHaveAttribute('aria-valuenow', '-8e-8');
		});
	});

	describe('prop: max', () => {
		it('sets the max attribute on the input [sld-54]', async () => {
			await renderSlider((h) => {
				h.defaultValue.set(150);
				h.step.set(100);
				h.max.set(750);
			});
			expect(thumbInput()).toHaveAttribute('max', '750');
		});

		it('should not go more than the max [sld-55]', async () => {
			await renderSlider((h) => {
				h.defaultValue.set(100);
				h.step.set(100);
				h.max.set(200);
			});
			await userEvent.keyboard('{Tab}');
			await userEvent.keyboard('{ArrowRight}');
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '200');
			await userEvent.keyboard('{ArrowRight}');
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '200');
		});

		it('should reach right edge value [sld-56]', async () => {
			const { update } = await renderSlider((h) => {
				h.defaultValue.set(90);
				h.min.set(6);
				h.max.set(108);
				h.step.set(10);
			});
			const slider = thumbInput();
			expect(slider).toHaveAttribute('aria-valuenow', '90');
			const control = byTestId('control');
			pointer('pointerdown', control, x(20), touch);
			for (const [at, expected] of [
				[100, '106'],
				[200, '106'],
				[50, '56'],
				[-100, '6'],
			] as const) {
				pointer('pointermove', control, x(at), touch);
				await update();
				expect(slider).toHaveAttribute('aria-valuenow', expected);
			}
		});
	});

	describe('prop: min', () => {
		it('sets the min attribute on the input [sld-57]', async () => {
			await renderSlider((h) => {
				h.defaultValue.set(150);
				h.step.set(100);
				h.min.set(150);
				h.max.set(200);
			});
			expect(thumbInput()).toHaveAttribute('min', '150');
		});

		it('should use min as the step origin [sld-58]', async () => {
			await renderSlider((h) => {
				h.defaultValue.set(150);
				h.step.set(100);
				h.max.set(750);
				h.min.set(150);
			});
			thumbInput().focus();
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '150');
		});

		it('should not go less than the min [sld-59]', async () => {
			await renderSlider((h) => {
				h.defaultValue.set(1);
				h.step.set(1);
				h.min.set(0);
			});
			await userEvent.keyboard('{Tab}');
			await userEvent.keyboard('{ArrowLeft}');
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '0');
			await userEvent.keyboard('{ArrowLeft}');
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '0');
		});

		it('clamps range values that fall outside the min and max bounds [sld-60]', async () => {
			await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([19, 41]);
				h.min.set(20);
				h.max.set(40);
			});
			expect(inputs().map((input) => input.getAttribute('aria-valuenow'))).toEqual(['20', '40']);
		});
	});

	describe('prop: minStepsBetweenValues', () => {
		it('should enforce a minimum difference between range slider values [sld-61]', async () => {
			const { host } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([44, 50]);
				h.step.set(2);
				h.minSteps.set(2);
			});
			await userEvent.keyboard('{Tab}');
			await userEvent.keyboard('{ArrowUp}');
			expect(host.changes).toEqual([[46, 50]]);
			await userEvent.keyboard('{ArrowUp}');
			expect(host.changes).toHaveLength(1);
			await userEvent.keyboard('{Tab}');
			await userEvent.keyboard('{ArrowUp}');
			expect(host.changes).toEqual([
				[46, 50],
				[46, 52],
			]);
			await userEvent.keyboard('{ArrowDown}');
			await userEvent.keyboard('{ArrowDown}');
			expect(host.changes).toHaveLength(3);
			expect(host.changes[2]).toEqual([46, 50]);
		});
	});
});

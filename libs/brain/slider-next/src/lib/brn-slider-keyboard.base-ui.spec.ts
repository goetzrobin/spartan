import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';
import { userEvent } from 'vitest/browser';
import { BrnSliderImports } from '../index';
import { type BrnTestSlider, renderSlider } from './brn-slider-host.test';
import { byTestId, pointer, settle, thumbInput, x } from './brn-slider-testing.test';

const CASES: readonly {
	readonly direction: BrnTextDirection;
	readonly orientation: BrnOrientation;
	readonly decrement: readonly string[];
	readonly increment: readonly string[];
}[] = [
	{
		direction: 'ltr',
		orientation: 'horizontal',
		decrement: ['ArrowLeft', 'ArrowDown'],
		increment: ['ArrowRight', 'ArrowUp'],
	},
	{
		direction: 'ltr',
		orientation: 'vertical',
		decrement: ['ArrowLeft', 'ArrowDown'],
		increment: ['ArrowRight', 'ArrowUp'],
	},
	{
		direction: 'rtl',
		orientation: 'horizontal',
		decrement: ['ArrowRight', 'ArrowDown'],
		increment: ['ArrowLeft', 'ArrowUp'],
	},
	{
		direction: 'rtl',
		orientation: 'vertical',
		decrement: ['ArrowRight', 'ArrowDown'],
		increment: ['ArrowLeft', 'ArrowUp'],
	},
];

async function focused(configure: (host: BrnTestSlider) => void) {
	const rendered = await renderSlider(configure);
	await userEvent.keyboard('{Tab}');
	expect(thumbInput()).toHaveFocus();
	return rendered;
}

function pairs(cases: typeof CASES, pick: 'decrement' | 'increment') {
	return cases.flatMap(({ direction, orientation, ...keys }) =>
		keys[pick].map((key) => ({ direction, orientation, key })),
	);
}

describe('BrnSlider keyboard interactions (Base UI)', () => {
	describe.each(pairs(CASES, 'decrement'))('$direction, $orientation, key: $key', ({ direction, orientation, key }) => {
		const setup = (h: BrnTestSlider) => {
			h.dir.set(direction);
			h.orientation.set(orientation);
			h.defaultValue.set(20);
		};

		it('decrements the value [sld-105]', async () => {
			const { host } = await focused(setup);
			await userEvent.keyboard(`{${key}}`);
			expect(host.changes).toEqual([19]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '19');
		});

		it('decrements the value by largeStep when Shift is pressed [sld-106]', async () => {
			const { host } = await focused((h) => {
				setup(h);
				h.largeStep.set(10);
			});
			await userEvent.keyboard(`{Shift>}{${key}}{/Shift}`);
			expect(host.changes).toEqual([10]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '10');
		});

		it('stops at min when decrementing while Shift is pressed [sld-107]', async () => {
			const { host } = await focused((h) => {
				setup(h);
				h.largeStep.set(10);
				h.min.set(15);
			});
			await userEvent.keyboard(`{Shift>}{${key}}{/Shift}`);
			expect(host.changes).toEqual([15]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '15');
		});
	});

	describe.each(pairs(CASES, 'increment'))('$direction, $orientation, key: $key', ({ direction, orientation, key }) => {
		const setup = (h: BrnTestSlider) => {
			h.dir.set(direction);
			h.orientation.set(orientation);
			h.defaultValue.set(20);
		};

		it('increments the value [sld-108]', async () => {
			const { host } = await focused(setup);
			await userEvent.keyboard(`{${key}}`);
			expect(host.changes).toEqual([21]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '21');
		});

		it('rounds fractional values to the configured step [sld-109]', async () => {
			const { host } = await focused((h) => {
				setup(h);
				h.defaultValue.set(0.2);
				h.min.set(0);
				h.max.set(1);
				h.step.set(0.1);
			});
			await userEvent.keyboard(`{${key}}`);
			expect(host.changes).toEqual([0.3]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '0.3');
		});

		it('increments the value by largeStep when Shift is pressed [sld-110]', async () => {
			const { host } = await focused((h) => {
				setup(h);
				h.largeStep.set(10);
			});
			await userEvent.keyboard(`{Shift>}{${key}}{/Shift}`);
			expect(host.changes).toEqual([30]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '30');
		});

		it('stops at max when incrementing while Shift is pressed [sld-111]', async () => {
			const { host } = await focused((h) => {
				setup(h);
				h.largeStep.set(10);
				h.max.set(21);
			});
			await userEvent.keyboard(`{Shift>}{${key}}{/Shift}`);
			expect(host.changes).toEqual([21]);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '21');
		});
	});

	describe.each(CASES.map(({ direction, orientation }) => ({ direction, orientation })))(
		'$direction, $orientation',
		({ direction, orientation }) => {
			const setup = (h: BrnTestSlider) => {
				h.dir.set(direction);
				h.orientation.set(orientation);
				h.defaultValue.set(20);
			};

			it('sets value to max in a single value slider [sld-112]', async () => {
				const { host } = await focused((h) => {
					setup(h);
					h.max.set(77);
				});
				await userEvent.keyboard('{End}');
				expect(host.changes).toEqual([77]);
				expect(thumbInput()).toHaveAttribute('aria-valuenow', '77');
			});

			it('sets value to the maximum possible value in a range slider [sld-113]', async () => {
				const { host } = await focused((h) => {
					setup(h);
					h.thumbCount.set(2);
					h.defaultValue.set([20, 50]);
					h.max.set(77);
				});
				await userEvent.keyboard('{End}');
				expect(host.changes).toEqual([[50, 50]]);
				await userEvent.keyboard('{End}');
				expect(host.changes).toHaveLength(1);
				await userEvent.keyboard('{Tab}');
				await userEvent.keyboard('{End}');
				expect(host.changes).toHaveLength(2);
				expect(host.changes[1]).toEqual([50, 77]);
			});

			it('sets value to min in a single value slider [sld-114]', async () => {
				const { host } = await focused((h) => {
					setup(h);
					h.min.set(17);
				});
				await userEvent.keyboard('{Home}');
				expect(host.changes).toEqual([17]);
				expect(thumbInput()).toHaveAttribute('aria-valuenow', '17');
			});

			it('sets value to the minimum possible value in a range slider [sld-115]', async () => {
				const { host } = await renderSlider((h) => {
					setup(h);
					h.thumbCount.set(2);
					h.defaultValue.set([20, 50]);
					h.min.set(7);
				});
				await userEvent.keyboard('{Tab}{Tab}');
				expect(thumbInput(1)).toHaveFocus();
				await userEvent.keyboard('{Home}');
				expect(host.changes).toEqual([[20, 20]]);
				await userEvent.keyboard('{Home}');
				expect(host.changes).toHaveLength(1);
				await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
				await userEvent.keyboard('{Home}');
				expect(host.changes).toHaveLength(2);
				expect(host.changes[1]).toEqual([7, 20]);
			});

			it('increments the value by largeStep [sld-116]', async () => {
				const { host } = await focused((h) => {
					setup(h);
					h.largeStep.set(5);
				});
				await userEvent.keyboard('{PageUp}');
				expect(host.changes).toEqual([25]);
				expect(thumbInput()).toHaveAttribute('aria-valuenow', '25');
			});

			it('preserves largeStep increments when step uses a different grid [sld-117]', async () => {
				const { host } = await focused((h) => {
					setup(h);
					h.step.set(2);
					h.largeStep.set(5);
				});
				await userEvent.keyboard('{PageUp}');
				expect(host.changes).toEqual([25]);
				expect(thumbInput()).toHaveAttribute('aria-valuenow', '25');
			});

			it('does not exceed max [sld-118]', async () => {
				const { host } = await focused((h) => {
					setup(h);
					h.largeStep.set(5);
					h.max.set(21);
				});
				await userEvent.keyboard('{PageUp}');
				expect(host.changes).toEqual([21]);
				expect(thumbInput()).toHaveAttribute('aria-valuenow', '21');
			});

			it('decrements the value by largeStep [sld-119]', async () => {
				const { host } = await focused((h) => {
					setup(h);
					h.largeStep.set(5);
				});
				await userEvent.keyboard('{PageDown}');
				expect(host.changes).toEqual([15]);
				expect(thumbInput()).toHaveAttribute('aria-valuenow', '15');
			});

			it('does not go below min [sld-120]', async () => {
				const { host } = await focused((h) => {
					setup(h);
					h.largeStep.set(5);
					h.min.set(17);
				});
				await userEvent.keyboard('{PageDown}');
				expect(host.changes).toEqual([17]);
				expect(thumbInput()).toHaveAttribute('aria-valuenow', '17');
			});
		},
	);

	it('keypresses should correct invalid values [sld-121]', async () => {
		await focused((h) => {
			h.value.set(5.4698);
			h.min.set(0);
			h.max.set(10);
			h.step.set(1);
		});
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '5.4698');
		await userEvent.keyboard('{ArrowRight}');
		expect(thumbInput()).toHaveAttribute('aria-valuenow', '6');
	});

	it('shows :focus-visible after keyboard interaction following a pointer press [sld-94]', async () => {
		const { update } = await renderSlider((h) => h.defaultValue.set(40));
		const slider = thumbInput();
		await userEvent.click(byTestId('control'), { position: { x: 40, y: 10 } });
		await update();
		expect(slider).toHaveFocus();
		expect(slider.matches(':focus-visible')).toBe(false);
		await userEvent.keyboard('{ArrowRight}');
		await update();
		expect(slider.matches(':focus-visible')).toBe(true);
	});

	it('onValueCommitted is called with the same value as the latest onValueChange when pointerUp occurs at a different location than onValueChange [sld-104]', async () => {
		const { host } = await renderSlider((h) => h.defaultValue.set(0));
		const control = byTestId('control');
		pointer('pointerdown', control, x(10));
		pointer('pointermove', control, x(15));
		pointer('pointerup', control, x(20));
		expect(host.changes).toEqual([10, 15]);
		expect(host.commitDetails).toHaveLength(1);
		expect(host.commitDetails[0]?.value).toBe(15);
		expect(host.commitDetails[0]?.reason).toBe('drag');
	});
});

@Component({
	selector: 'brn-shadow-slider',
	imports: [BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSliderRoot name="shadow" [value]="value()" (valueChange)="changes.push($event)">
			<div brnSliderControl><div brnSliderThumb></div></div>
		</div>
	`,
})
class ShadowSlider {
	public readonly value = signal(3);
	public readonly changes: unknown[] = [];
}

describe('BrnSlider in a shadow root (Base UI)', () => {
	it('should handle keyboard changes inside a shadow root [sld-103]', async () => {
		const host = document.createElement('div');
		document.body.appendChild(host);
		const shadow = host.attachShadow({ mode: 'open' });
		const container = document.createElement('div');
		shadow.appendChild(container);
		try {
			const fixture = TestBed.createComponent(ShadowSlider);
			container.appendChild(fixture.nativeElement);
			await settle(fixture);
			const slider = shadow.querySelector<HTMLInputElement>('input[type="range"]');
			expect(slider).not.toBeNull();
			slider?.focus();
			slider?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
			expect(fixture.componentInstance.changes).toHaveLength(1);
		} finally {
			host.remove();
		}
	});
});

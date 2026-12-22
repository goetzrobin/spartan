import { signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnSliderImports } from '../index';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, inputs, pointer, thumbInput, thumbs, x } from './brn-slider-testing.test';

const imports = [...BrnFieldImports, ...BrnSliderImports];

function changeInput(input: HTMLInputElement, value: number | string): void {
	input.value = String(value);
	input.dispatchEvent(new Event('input', { bubbles: true }));
}

function frames(): Promise<void> {
	return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

async function until(check: () => void): Promise<void> {
	for (let attempt = 0; attempt < 20; attempt++) {
		try {
			check();
			return;
		} catch {
			await frames();
		}
	}
	check();
}

describe('BrnSliderThumb (Base UI)', () => {
	it('adds data-disabled when only the thumb is disabled [sld-162]', async () => {
		await renderSlider((h) => {
			h.defaultValue.set(50);
			h.disabledThumbs.set([0]);
		});
		expect(thumbs()[0]).toHaveAttribute('data-disabled');
	});

	it('sets the thumb index data attribute [sld-163]', async () => {
		await renderSlider((h) => h.defaultValue.set(50));
		expect(thumbs()[0]).toHaveAttribute('data-index', '0');
	});

	describe('ARIA attributes', () => {
		it.each(['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-valuetext'])(
			'forwards %s to the input [sld-165]',
			async (attr) => {
				await render(
					`<div brnSliderRoot [defaultValue]="50"><div brnSliderControl><div brnSliderThumb ${attr}="test"></div></div></div>`,
					{ imports },
				);
				expect(thumbInput()).toHaveAttribute(attr, 'test');
			},
		);

		it('prefers getAriaValueText over a direct aria-valuetext prop [sld-166]', async () => {
			await render(
				`<div brnSliderRoot [defaultValue]="50"><div brnSliderControl><div brnSliderThumb aria-valuetext="ignored" [getAriaValueText]="text"></div></div></div>`,
				{ imports, componentProperties: { text: (formatted: string) => `${formatted} percent` } },
			);
			expect(thumbInput()).toHaveAttribute('aria-valuetext', '50 percent');
		});
	});

	describe('prop: onKeyDown', () => {
		async function keyHost(handle: (event: KeyboardEvent) => void, value: unknown = 50) {
			await render(
				`<div brnSliderRoot [defaultValue]="value"><div brnSliderControl>@for (index of count; track index) {<div brnSliderThumb (keydown)="handle($event)"></div>}</div></div>`,
				{
					imports,
					componentProperties: { handle, value, count: Array.isArray(value) ? [0, 1, 2] : [0] },
				},
			);
		}

		it('forwards key events that the slider does not handle [sld-168]', async () => {
			const handle = vi.fn();
			await keyHost(handle);
			thumbInput().focus();
			fireEvent.keyDown(thumbInput(), { key: 'Enter' });
			expect(handle).toHaveBeenCalledTimes(1);
		});

		it.each(['ArrowRight', 'PageUp'])('forwards handled %s key events [sld-169]', async (key) => {
			const handle = vi.fn();
			await keyHost(handle);
			thumbInput().focus();
			fireEvent.keyDown(thumbInput(), { key });
			expect(handle).toHaveBeenCalledTimes(1);
		});

		it('allows preventing the internal key handling [sld-170]', async () => {
			const handle = vi.fn((event: KeyboardEvent) => {
				event.preventDefault();
			});
			await keyHost(handle);
			thumbInput().focus();
			fireEvent.keyDown(thumbInput(), { key: 'ArrowRight' });
			expect(handle).toHaveBeenCalledTimes(1);
			expect(thumbInput()).toHaveAttribute('aria-valuenow', '50');
		});

		it('does not commit NaN when more thumbs are rendered than values [sld-171]', async () => {
			const changes = vi.fn();
			const commits = vi.fn();
			await render(
				`<div brnSliderRoot [defaultValue]="[10, 20]" (valueChange)="changes($event)" (valueCommitted)="commits($event)">
					<div brnSliderControl><div brnSliderThumb></div><div brnSliderThumb></div><div brnSliderThumb></div></div>
				</div>`,
				{ imports, componentProperties: { changes, commits } },
			);
			const extra = thumbInput(2);
			extra.focus();
			fireEvent.keyDown(extra, { key: 'ArrowRight' });
			expect(changes).not.toHaveBeenCalled();
			expect(commits).not.toHaveBeenCalled();
		});
	});

	describe('focus and blur', () => {
		it('single thumb [sld-172]', async () => {
			const targets: EventTarget[] = [];
			const spy = (event: FocusEvent) => targets.push(event.target as EventTarget);
			await render(
				`<div brnSliderRoot [defaultValue]="50"><div brnSliderControl><div brnSliderThumb (focusin)="spy($event)" (focusout)="spy($event)"></div></div></div>`,
				{ imports, componentProperties: { spy } },
			);
			expect(document.body).toHaveFocus();
			const input = thumbInput();
			expect(input.tagName).toBe('INPUT');
			expect(input).toHaveAttribute('type', 'range');
			await userEvent.keyboard('{Tab}');
			expect(input).toHaveFocus();
			expect(targets).toEqual([input]);
			await userEvent.keyboard('{Tab}');
			expect(document.body).toHaveFocus();
			expect(targets).toEqual([input, input]);
		});

		it('multiple thumbs [sld-173]', async () => {
			const focused: EventTarget[] = [];
			const blurred: EventTarget[] = [];
			await render(
				`<div brnSliderRoot [defaultValue]="[50, 70]"><div brnSliderControl>
					<div brnSliderThumb (focusin)="focus($event)" (focusout)="blur($event)"></div>
					<div brnSliderThumb (focusin)="focus($event)" (focusout)="blur($event)"></div>
				</div></div>`,
				{
					imports,
					componentProperties: {
						focus: (event: FocusEvent) => focused.push(event.target as EventTarget),
						blur: (event: FocusEvent) => blurred.push(event.target as EventTarget),
					},
				},
			);
			const [first, second] = inputs();
			await userEvent.keyboard('{Tab}');
			expect(first).toHaveFocus();
			expect(focused).toEqual([first]);
			await userEvent.keyboard('{Tab}');
			expect(blurred).toEqual([first]);
			expect(second).toHaveFocus();
			expect(focused).toEqual([first, second]);
			await userEvent.keyboard('{Tab}');
			expect(blurred).toEqual([first, second]);
			expect(document.body).toHaveFocus();
		});

		it('does not emit extra blur and focus events when restoring focus-visible [sld-174]', async () => {
			const focus = vi.fn();
			const blur = vi.fn();
			await render(
				`<div brnSliderRoot [defaultValue]="40"><div brnSliderControl data-testid="control" style="position: relative; display: block; width: 100px; height: 20px">
					<div brnSliderThumb (focusin)="focus($event)" (focusout)="blur($event)"></div>
				</div></div>`,
				{ imports, componentProperties: { focus, blur } },
			);
			await userEvent.click(screen.getByTestId('control'), { position: { x: 40, y: 10 } });
			expect(thumbInput()).toHaveFocus();
			expect(focus).toHaveBeenCalledTimes(1);
			expect(blur).not.toHaveBeenCalled();
			fireEvent.keyDown(thumbInput(), { key: 'ArrowRight' });
			expect(thumbInput().matches(':focus-visible')).toBe(true);
			expect(focus).toHaveBeenCalledTimes(1);
			expect(blur).not.toHaveBeenCalled();
		});

		it('does not commit field validation when moving focus between range thumbs [sld-176]', async () => {
			const validate = vi.fn((_value: unknown) => null);
			const { fixture } = await render(
				`<div brnField validationMode="onBlur" [validate]="validate"><div brnSliderRoot [defaultValue]="[20, 50]">
					<div brnSliderControl><div brnSliderThumb></div><div brnSliderThumb></div></div>
				</div></div>`,
				{ imports, componentProperties: { validate } },
			);
			await userEvent.keyboard('{Tab}');
			expect(thumbInput(0)).toHaveFocus();
			validate.mockClear();
			await userEvent.keyboard('{Tab}');
			expect(thumbInput(1)).toHaveFocus();
			expect(validate).not.toHaveBeenCalled();
			await userEvent.keyboard('{Tab}');
			expect(thumbInput(1)).not.toHaveFocus();
			await fixture.whenStable();
			expect(validate).toHaveBeenCalledTimes(1);
		});
	});

	describe('change', () => {
		it('handles change events [sld-178]', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(50));
			const slider = thumbInput();
			expect(slider).toHaveAttribute('aria-valuenow', '50');
			changeInput(slider, '51');
			await update();
			expect(host.changes).toHaveLength(1);
			expect(slider).toHaveAttribute('aria-valuenow', '51');
		});

		it('does not change the value beyond min and max [sld-179]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.defaultValue.set(50);
				h.min.set(40);
				h.max.set(60);
			});
			const slider = thumbInput();
			expect(slider).toHaveAttribute('aria-valuenow', '50');
			const step = async (value: number, count: number, now: string) => {
				changeInput(slider, value);
				await update();
				expect(slider).toHaveAttribute('aria-valuenow', now);
				expect(host.changes).toHaveLength(count);
			};
			await step(30, 1, '40');
			await step(30, 1, '40');
			await step(70, 2, '60');
			await step(70, 2, '60');
		});

		it('handles non-integer values [sld-180]', async () => {
			const { update } = await renderSlider((h) => {
				h.defaultValue.set(50);
				h.min.set(-100);
				h.max.set(100);
				h.step.set(0.00000001);
			});
			const slider = thumbInput();
			expect(slider).toHaveAttribute('aria-valuenow', '50');
			expect(slider).toHaveAttribute('step', '1e-8');
			for (const [value, now] of [
				['51.1', '51.1'],
				['0.00000005', '5e-8'],
				['1e-7', '1e-7'],
			] as const) {
				changeInput(slider, value);
				await update();
				expect(slider).toHaveAttribute('aria-valuenow', now);
			}
		});
	});

	describe('prop: tabIndex', () => {
		it('does not apply tabIndex to the thumb element by default [sld-181]', async () => {
			await render(
				`<div brnSliderRoot [defaultValue]="50"><div brnSliderControl><div brnSliderThumb data-testid="thumb"></div></div></div>`,
				{ imports },
			);
			expect(screen.getByTestId('thumb')).not.toHaveAttribute('tabindex');
			expect(screen.getByRole('slider')).toHaveProperty('tabIndex', 0);
		});

		it('can be removed from the tab sequence [sld-182]', async () => {
			await render(
				`<div brnSliderRoot [defaultValue]="50"><div brnSliderControl><div brnSliderThumb [tabIndex]="-1"></div></div></div>`,
				{ imports },
			);
			expect(thumbInput()).toHaveProperty('tabIndex', -1);
			expect(document.body).toHaveFocus();
			await userEvent.keyboard('{Tab}');
			expect(document.body).toHaveFocus();
		});
	});

	it('keeps the focused thumb on top after an earlier thumb is removed [ng-sld-15]', async () => {
		const ids = signal(['a', 'b', 'c']);
		const { fixture } = await render(
			`<div brnSliderRoot [defaultValue]="[10, 40, 60]"><div brnSliderControl style="position: relative; display: block; width: 100px; height: 20px">
				@for (id of ids(); track id) {<div brnSliderThumb [attr.data-testid]="id"></div>}
			</div></div>`,
			{ imports, componentProperties: { ids } },
		);
		const last = screen.getByTestId('c');
		(last.querySelector('input') as HTMLInputElement).focus();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(last.style.zIndex).toBe('2');
		ids.set(['b', 'c']);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(last.querySelector('input')).toHaveFocus();
		expect(last.style.zIndex).toBe('2');
	});

	it('places an edge-aligned thumb by the size along the new orientation [ng-sld-16]', async () => {
		const orientation = signal<'horizontal' | 'vertical'>('horizontal');
		const { fixture } = await render(
			`<div brnSliderRoot thumbAlignment="edge" [orientation]="orientation()" [defaultValue]="0">
				<div brnSliderControl style="position: relative; display: block; width: 100px; height: 100px">
					<div brnSliderThumb data-testid="thumb" style="display: block; width: 10px; height: 20px"></div>
				</div>
			</div>`,
			{ imports, componentProperties: { orientation } },
		);
		const thumb = screen.getByTestId('thumb');
		await until(() => expect(thumb.style.getPropertyValue('--position')).toBe('5%'));
		orientation.set('vertical');
		fixture.detectChanges();
		await fixture.whenStable();
		await until(() => expect(thumb.style.getPropertyValue('--position')).toBe('10%'));
	});

	describe('prop: children', () => {
		it('renders the nested input as a sibling to children [sld-183]', async () => {
			await render(
				`<div brnSliderRoot [defaultValue]="50"><div brnSliderControl><div brnSliderThumb data-testid="thumb"><span data-testid="child"></span></div></div></div>`,
				{ imports },
			);
			const thumb = screen.getByTestId('thumb');
			const input = thumb.querySelector('input[type="range"]');
			expect(input).toBe(screen.getByRole('slider'));
			expect(thumb.querySelector('[data-testid="child"]')).toBe(screen.getByTestId('child'));
			expect(input?.parentElement).toBe(screen.getByTestId('child').parentElement);
		});
	});

	describe('prop: inputRef', () => {
		it('can focus the input element [sld-186]', async () => {
			await render(
				`<div brnSliderRoot [defaultValue]="50"><div brnSliderControl><div brnSliderThumb #thumb="brnSliderThumb"></div></div></div>
				<button type="button" (click)="thumb.input().nativeElement.focus()">Button</button>`,
				{ imports },
			);
			expect(document.body).toHaveFocus();
			await userEvent.click(screen.getByRole('button', { name: 'Button' }));
			expect(screen.getByRole('slider')).toHaveFocus();
		});
	});

	it('preserves the grab offset when dragging a vertical thumb [sld-187]', async () => {
		const { host } = await renderSlider((h) => {
			h.defaultValue.set(50);
			h.orientation.set('vertical');
		});
		const control = byTestId('control');
		const rect = control.getBoundingClientRect();
		vi.spyOn(control, 'getBoundingClientRect').mockReturnValue(new DOMRect(rect.left, rect.top, 10, 100));
		const thumb = thumbs()[0] as HTMLElement;
		vi.spyOn(thumb, 'getBoundingClientRect').mockReturnValue(new DOMRect(rect.left, rect.top + 40, 10, 20));
		pointer('pointerdown', thumb, { x: rect.left + 5, y: rect.top + 60 });
		pointer('pointermove', document.body, { x: rect.left + 5, y: rect.top + 80 });
		expect(host.changes.at(-1)).toBe(30);
	});

	describe('stacking order', () => {
		it('relies on DOM order before any thumb is used [sld-188]', async () => {
			await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([20, 20]);
			});
			expect(thumbs()[0]?.style.zIndex).toBe('');
			expect(thumbs()[1]?.style.zIndex).toBe('');
		});

		it('keeps the most recently active thumb on top after focus moves away [sld-189]', async () => {
			const { update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([20, 20]);
			});
			const [first, second] = thumbs() as [HTMLElement, HTMLElement];
			await userEvent.keyboard('{Tab}');
			await update();
			expect(thumbInput(0)).toHaveFocus();
			expect(first.style.zIndex).toBe('2');
			await userEvent.keyboard('{Tab}');
			await update();
			expect(thumbInput(1)).toHaveFocus();
			expect(second.style.zIndex).toBe('2');
			await userEvent.keyboard('{Tab}');
			await update();
			expect(document.body).toHaveFocus();
			expect(second.style.zIndex).toBe('1');
			expect(first.style.zIndex).toBe('');
		});
	});

	describe('positioning styles', () => {
		const left = (index: number) => getComputedStyle(thumbs()[index] as HTMLElement).getPropertyValue('left');

		it('single thumb [sld-200]', async () => {
			const { update } = await renderSlider();
			const control = byTestId('control');
			control.style.width = '1000px';
			await update();
			const touch = { pointerType: 'touch' };
			pointer('pointerdown', control, x(20), touch);
			for (let move = 0; move < 3; move++) pointer('pointermove', control, x(199), touch);
			await update();
			expect(left(0)).toBe('200px');
			pointer('pointerup', control, x(0), touch);
			await update();
			expect(left(0)).toBe('200px');
		});

		it('multiple thumbs [sld-201]', async () => {
			const { update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.defaultValue.set([20, 40]);
			});
			const control = byTestId('control');
			control.style.width = '1000px';
			await update();
			const touch = { pointerType: 'touch' };
			pointer('pointerdown', control, x(400), touch);
			for (let move = 0; move < 3; move++) pointer('pointermove', control, x(699), touch);
			await update();
			expect(left(1)).toBe('700px');
			pointer('pointerup', control, x(0), touch);
			await update();
			expect(left(0)).toBe('200px');
			expect(left(1)).toBe('700px');
		});

		async function collide(
			collision: 'none' | 'push' | 'swap',
			start: readonly number[],
			moves: readonly number[],
			minSteps = 0,
		) {
			const { update } = await renderSlider((h) => {
				h.thumbCount.set(start.length);
				h.defaultValue.set(start);
				h.collision.set(collision);
				h.minSteps.set(minSteps);
			});
			const control = byTestId('control');
			control.style.width = '1000px';
			await update();
			const touch = { pointerType: 'touch' };
			pointer('pointerdown', control, x(200), touch);
			for (const at of moves) pointer('pointermove', control, x(at), touch);
			pointer('pointerup', control, x(moves.at(-1) ?? 0), touch);
			await update();
			return inputs().map((input) => Number(input.getAttribute('aria-valuenow')));
		}

		it('prevents thumbs from passing each other when set to "none" [sld-202]', async () => {
			expect(await collide('none', [20, 40], [600])).toEqual([40, 40]);
		});

		it('pushes adjacent thumbs forward when set to "push" [sld-203]', async () => {
			expect(await collide('push', [20, 40], [650])).toEqual([65, 65]);
		});

		it('allows thumbs to swap when set to "swap" [sld-204]', async () => {
			expect(await collide('swap', [20, 40], [700])).toEqual([40, 70]);
		});

		it('maintains minimum steps between values when swapping [sld-205]', async () => {
			expect(await collide('swap', [20, 40, 60], [500, 550, 800], 10)).toEqual([30, 50, 80]);
		});

		it('single thumb, controlled value changes externally [sld-206]', async () => {
			const { host, update } = await renderSlider((h) => h.value.set(20));
			expect(left(0)).toBe('20px');
			host.value.set(55);
			await update();
			expect(left(0)).toBe('55px');
		});

		it('multiple thumbs, controlled value changes externally [sld-207]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.thumbCount.set(2);
				h.value.set([20, 50]);
			});
			expect(left(0)).toBe('20px');
			expect(left(1)).toBe('50px');
			host.value.set([33, 72]);
			await update();
			expect(left(0)).toBe('33px');
			expect(left(1)).toBe('72px');
		});

		it('thumb should not go out of bounds when the controlled value goes out of bounds [sld-208]', async () => {
			const { host, update } = await renderSlider((h) => {
				h.value.set(50);
				h.min.set(0);
				h.max.set(100);
			});
			expect(left(0)).toBe('50px');
			host.value.set(119.9);
			await update();
			expect(left(0)).toBe('100px');
			host.value.set(-7.31);
			await update();
			expect(left(0)).toBe('0px');
		});
	});

	describe('prop: thumbAlignment', () => {
		const style = (element: Element | undefined, property: string) =>
			element instanceof HTMLElement ? element.style.getPropertyValue(property) : '';

		async function hidden(range: boolean) {
			const rendered = await renderSlider((h) => {
				h.defaultValue.set(range ? [30, 70] : 30);
				h.thumbCount.set(range ? 2 : 1);
				h.alignment.set('edge');
			});
			const host = rendered.fixture.nativeElement as HTMLElement;
			host.style.display = 'none';
			await rendered.update();
			await frames();
			await rendered.update();
			return { ...rendered, host };
		}

		it('positions edge-aligned thumbs (strict) [sld-190]', async () => {
			const { host, update } = await hidden(false);
			const thumb = thumbs()[0];
			const indicator = byTestId('indicator');
			await until(() => {
				expect(thumb?.style.visibility).toBe('hidden');
				expect(style(thumb, '--position')).toBe('0%');
				expect(indicator.style.visibility).toBe('hidden');
				expect(style(indicator, '--start-position')).toBe('0%');
			});
			host.style.display = '';
			await frames();
			await update();
			await until(() => {
				expect(thumb?.style.visibility).toBe('');
				expect(style(thumb, '--position')).toBe('32%');
				expect(indicator.style.visibility).toBe('');
				expect(style(indicator, '--start-position')).toBe('32%');
			});
		});

		it('positions edge-aligned range thumbs (strict) [sld-191]', async () => {
			const { host, update } = await hidden(true);
			const [start, end] = thumbs();
			const indicator = byTestId('indicator');
			await until(() => {
				expect(style(start, '--position')).toBe('0%');
				expect(style(end, '--position')).toBe('0%');
				expect(indicator.style.visibility).toBe('hidden');
				expect(style(indicator, '--relative-size')).toBe('0%');
			});
			host.style.display = '';
			await frames();
			await update();
			await until(() => {
				expect(start?.style.visibility).toBe('');
				expect(style(start, '--position')).toBe('32%');
				expect(end?.style.visibility).toBe('');
				expect(style(end, '--position')).toBe('68%');
				expect(indicator.style.visibility).toBe('');
				expect(style(indicator, '--start-position')).toBe('32%');
				expect(style(indicator, '--relative-size')).toBe('36%');
			});
		});

		async function wideEdge(value: number | readonly number[] = 0, count = 1) {
			const rendered = await renderSlider((h) => {
				h.defaultValue.set(value);
				h.thumbCount.set(count);
				h.alignment.set('edge');
			});
			const control = byTestId('control');
			control.style.width = '200px';
			for (const thumb of thumbs()) thumb.style.width = '40px';
			await frames();
			await rendered.update();
			return { ...rendered, control };
		}

		const startGap = (control: HTMLElement, thumb: Element | undefined) =>
			(thumb?.getBoundingClientRect().left ?? 0) - control.getBoundingClientRect().left;

		it('recomputes inset positions when the control resizes [sld-192]', async () => {
			const { control, update } = await wideEdge();
			await until(() => expect(startGap(control, thumbs()[0])).toBeCloseTo(0));
			control.style.width = '600px';
			await frames();
			await update();
			expect(control.getBoundingClientRect().width).toBe(600);
			await until(() => expect(startGap(control, thumbs()[0])).toBeCloseTo(0));
		});

		it('recomputes inset positions when the value changes [sld-193]', async () => {
			const { control, update } = await wideEdge();
			await until(() => expect(startGap(control, thumbs()[0])).toBeCloseTo(0));
			const slider = thumbInput();
			slider.focus();
			fireEvent.keyDown(slider, { key: 'End' });
			await update();
			expect(slider).toHaveAttribute('aria-valuenow', '100');
			const endGap = () => control.getBoundingClientRect().right - (thumbs()[0]?.getBoundingClientRect().right ?? 0);
			await until(() => expect(endGap()).toBeCloseTo(0));
		});

		it('hides the thumb when min and max become equal [sld-194]', async () => {
			const { host, update } = await wideEdge();
			await until(() => expect(thumbs()[0]?.style.visibility).toBe(''));
			host.max.set(0);
			await update();
			await until(() => expect(thumbs()[0]?.style.visibility).toBe('hidden'));
		});
	});
});

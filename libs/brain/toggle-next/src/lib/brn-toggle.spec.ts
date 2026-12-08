import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnToggle, type BrnToggleChangeDetails } from './brn-toggle';

@Component({
	imports: [BrnToggle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input type="checkbox" [checked]="pressed()" (change)="pressed.set(!pressed())" />
		<button brnToggle [pressed]="pressed()" (pressedChange)="changes.push($event)">Toggle</button>
	`,
})
class Controlled {
	public readonly pressed = signal(false);
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnToggle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			brnToggle
			#toggle="brnToggle"
			[pressed]="pressed()"
			[defaultPressed]="defaultPressed()"
			[disabled]="disabled()"
			(pressedChange)="changes.push($event)"
			(pressedChangeDetails)="asked($event)"
		>
			Toggle
		</button>
	`,
})
class Host {
	public readonly toggle = viewChild.required<BrnToggle<unknown>>('toggle');
	public readonly pressed = signal<boolean | undefined>(undefined);
	public readonly defaultPressed = signal(false);
	public readonly disabled = signal(false);
	public readonly cancels = signal(false);
	public readonly changes: boolean[] = [];
	public readonly asks: boolean[] = [];
	public readonly kept: BrnToggleChangeDetails[] = [];

	public firstDetails(): BrnToggleChangeDetails {
		const [details] = this.kept;
		if (details === undefined) throw new Error('nothing was asked');
		return details;
	}

	public asked(details: BrnToggleChangeDetails): void {
		this.asks.push(details.pressed);
		this.kept.push(details);
		if (this.cancels()) details.cancel();
	}
}

@Component({
	imports: [BrnToggle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnToggle [(pressed)]="pressed">Toggle</button>
	`,
})
class TwoWay {
	public readonly pressed = signal(false);
}

async function host() {
	const fixture = TestBed.createComponent(Host);
	await fixture.whenStable();
	return { fixture, host: fixture.componentInstance, button: screen.getByRole('button') };
}

describe('BrnToggle', () => {
	describe('Base UI: pressed state', () => {
		it('controlled [tgl-2]', async () => {
			const fixture = TestBed.createComponent(Controlled);
			await fixture.whenStable();
			const checkbox = screen.getByRole('checkbox');
			const button = screen.getByRole('button');

			expect(button).toHaveAttribute('aria-pressed', 'false');
			checkbox.click();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');
			checkbox.click();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');
		});

		it('controlled: a click asks for the change and the toggle keeps showing the input', async () => {
			const fixture = TestBed.createComponent(Controlled);
			await fixture.whenStable();
			const button = screen.getByRole('button');

			button.click();
			await fixture.whenStable();
			expect(fixture.componentInstance.changes).toEqual([true]);
			expect(button).toHaveAttribute('aria-pressed', 'false');

			fixture.componentInstance.pressed.set(true);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');
			button.click();
			await fixture.whenStable();
			expect(fixture.componentInstance.changes).toEqual([true, false]);
			expect(button).toHaveAttribute('aria-pressed', 'true');
		});

		it('binds both ways with [(pressed)]', async () => {
			const fixture = TestBed.createComponent(TwoWay);
			await fixture.whenStable();
			const button = screen.getByRole('button');

			button.click();
			await fixture.whenStable();
			expect(fixture.componentInstance.pressed()).toBe(true);
			expect(button).toHaveAttribute('aria-pressed', 'true');

			fixture.componentInstance.pressed.set(false);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');
		});

		it('uncontrolled [tgl-3]', async () => {
			const { fixture } = await render(`<button brnToggle [defaultPressed]="false">Toggle</button>`, {
				imports: [BrnToggle],
			});
			const button = screen.getByRole('button');

			expect(button).toHaveAttribute('aria-pressed', 'false');
			button.click();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');
			expect(button).toHaveAttribute('data-pressed', '');
			button.click();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');
			expect(button).not.toHaveAttribute('data-pressed');
		});
	});

	describe('Base UI: pressedChange', () => {
		it('is called when the pressed state changes [tgl-4]', async () => {
			const { fixture, host: instance, button } = await host();

			button.click();
			await fixture.whenStable();

			expect(instance.changes.length).toBe(1);
			expect(instance.changes).toEqual([true]);
			expect(instance.asks).toEqual([true]);
		});

		it('does not change the pressed state when the event is canceled [tgl-5]', async () => {
			const { fixture, host: instance, button } = await host();
			instance.cancels.set(true);

			button.click();
			await fixture.whenStable();

			expect(button).toHaveAttribute('aria-pressed', 'false');
			expect(instance.asks).toEqual([true]);
			expect(instance.changes).toEqual([]);

			instance.cancels.set(false);
			button.click();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');
			expect(instance.changes).toEqual([true]);
		});

		it('ignores a cancel that comes after the change was made', async () => {
			const { fixture, host: instance, button } = await host();

			button.click();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');

			instance.firstDetails().cancel();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');

			button.click();
			await fixture.whenStable();
			instance.firstDetails().cancel();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');
			expect(instance.changes).toEqual([true, false]);
		});
	});

	describe('Base UI: disabled', () => {
		it('disables the component [tgl-7]', async () => {
			const { fixture, host: instance, button } = await host();
			instance.disabled.set(true);
			await fixture.whenStable();

			expect(button).toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled');
			expect(button).toHaveAttribute('aria-pressed', 'false');

			button.click();
			await fixture.whenStable();

			expect(instance.changes.length).toBe(0);
			expect(instance.asks.length).toBe(0);
			expect(button).toHaveAttribute('aria-pressed', 'false');
		});

		it('does not toggle from toggle() while disabled, and does once enabled again', async () => {
			const { fixture, host: instance, button } = await host();
			instance.disabled.set(true);
			await fixture.whenStable();

			instance.toggle().toggle();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');
			expect(instance.toggle().isDisabled()).toBe(true);

			instance.disabled.set(false);
			await fixture.whenStable();
			expect(button).not.toHaveAttribute('disabled');
			expect(button).not.toHaveAttribute('data-disabled');
			instance.toggle().toggle();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');
			expect(instance.toggle().isPressed()).toBe(true);
			expect(instance.changes).toEqual([true]);
		});
	});

	describe('ng-primitives: primitive', () => {
		it('should initialize with default values [ngtgl-10]', async () => {
			await render(`<button brnToggle [pressed]="false">Toggle</button>`, { imports: [BrnToggle] });
			const button = screen.getByRole('button');
			expect(button).toHaveAttribute('type', 'button');
			expect(button).toHaveAttribute('aria-pressed', 'false');
			expect(button).not.toHaveAttribute('data-pressed');
			expect(button).toHaveAttribute('data-state', 'off');
			expect(button).not.toHaveAttribute('data-disabled');
		});

		it('should apply the correct aria-pressed attribute [ngtgl-11]', async () => {
			await render(`<button brnToggle [pressed]="true">Toggle</button>`, { imports: [BrnToggle] });
			expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
		});

		it('should apply the correct data-pressed attribute [ngtgl-12]', async () => {
			await render(`<button brnToggle [pressed]="true">Toggle</button>`, { imports: [BrnToggle] });
			expect(screen.getByRole('button')).toHaveAttribute('data-pressed', '');
			expect(screen.getByRole('button')).toHaveAttribute('data-state', 'on');
		});

		it('should apply the correct data-disabled attribute [ngtgl-13]', async () => {
			await render(`<button brnToggle [disabled]="true">Toggle</button>`, { imports: [BrnToggle] });
			expect(screen.getByRole('button')).toHaveAttribute('data-disabled', '');
		});

		it('should toggle the pressed state on click [ngtgl-14]', async () => {
			const fixture = TestBed.createComponent(TwoWay);
			const spy = vi.fn();
			await fixture.whenStable();
			fixture.debugElement.query(By.directive(BrnToggle)).injector.get(BrnToggle).pressedChange.subscribe(spy);

			const button = screen.getByRole('button');
			fireEvent.click(button);
			await fixture.whenStable();
			expect(spy).toHaveBeenCalledWith(true);
			fireEvent.click(button);
			await fixture.whenStable();
			expect(spy).toHaveBeenCalledWith(false);
			expect(spy).toHaveBeenCalledTimes(2);
		});

		it('should not toggle the pressed state when disabled [ngtgl-15]', async () => {
			const spy = vi.fn();
			await render(
				`<button brnToggle [pressed]="pressed" [disabled]="true" (pressedChange)="onChange($event)">Toggle</button>`,
				{ imports: [BrnToggle], componentProperties: { pressed: false, onChange: spy } },
			);

			const button = screen.getByRole('button');
			fireEvent.click(button);
			expect(spy).not.toHaveBeenCalled();
			expect(button).toHaveAttribute('aria-pressed', 'false');
			expect(button).not.toHaveAttribute('data-pressed');
			expect(button).toHaveAttribute('data-disabled', '');
		});
	});

	describe('ng-primitives: defaultPressed (uncontrolled)', () => {
		it('should initialize as unpressed when no defaultPressed is provided [ngtgl-16]', async () => {
			await render(`<button brnToggle>Toggle</button>`, { imports: [BrnToggle] });
			const button = screen.getByRole('button');
			expect(button).toHaveAttribute('aria-pressed', 'false');
			expect(button).not.toHaveAttribute('data-pressed');
		});

		it('should initialize as pressed when defaultPressed is true [ngtgl-17]', async () => {
			await render(`<button brnToggle defaultPressed>Toggle</button>`, { imports: [BrnToggle] });
			const button = screen.getByRole('button');
			expect(button).toHaveAttribute('aria-pressed', 'true');
			expect(button).toHaveAttribute('data-pressed', '');
		});

		it('should stay uncontrolled when the pressed binding is explicitly undefined [ngtgl-18]', async () => {
			const { fixture } = await render(`<button brnToggle [pressed]="pressed" defaultPressed>Toggle</button>`, {
				imports: [BrnToggle],
				componentProperties: { pressed: undefined },
			});
			const button = screen.getByRole('button');
			expect(button).toHaveAttribute('aria-pressed', 'true');

			fireEvent.click(button);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');
		});

		it('should toggle from defaultPressed state on click [ngtgl-19]', async () => {
			const spy = vi.fn();
			const { fixture } = await render(
				`<button brnToggle defaultPressed (pressedChange)="onChange($event)">Toggle</button>`,
				{ imports: [BrnToggle], componentProperties: { onChange: spy } },
			);
			const button = screen.getByRole('button');
			expect(button).toHaveAttribute('aria-pressed', 'true');

			fireEvent.click(button);
			await fixture.whenStable();
			expect(spy).toHaveBeenCalledWith(false);
			expect(button).toHaveAttribute('aria-pressed', 'false');

			fireEvent.click(button);
			await fixture.whenStable();
			expect(spy).toHaveBeenCalledWith(true);
			expect(button).toHaveAttribute('aria-pressed', 'true');
		});

		it('should not reset internal state when parent re-renders with same defaultPressed [ngtgl-20]', async () => {
			const { fixture, host: instance, button } = await host();
			instance.defaultPressed.set(true);
			await fixture.whenStable();
			button.click();
			await fixture.whenStable();
			const before = button.getAttribute('aria-pressed');

			instance.disabled.set(false);
			instance.defaultPressed.set(true);
			fixture.componentRef.changeDetectorRef.markForCheck();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', before ?? '');
		});

		it('should not reset internal state when defaultPressed changes after user interaction [ngtgl-21]', async () => {
			const fixture = TestBed.createComponent(Host);
			fixture.componentInstance.defaultPressed.set(true);
			await fixture.whenStable();
			const instance = fixture.componentInstance;
			const button = screen.getByRole('button');
			expect(button).toHaveAttribute('aria-pressed', 'true');

			fireEvent.click(button);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');

			instance.defaultPressed.set(false);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');

			fireEvent.click(button);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');

			instance.defaultPressed.set(true);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');

			instance.defaultPressed.set(false);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');
		});

		it('should not toggle when disabled in uncontrolled mode [ngtgl-22]', async () => {
			const spy = vi.fn();
			await render(
				`<button brnToggle defaultPressed [disabled]="true" (pressedChange)="onChange($event)">Toggle</button>`,
				{ imports: [BrnToggle], componentProperties: { onChange: spy } },
			);
			const button = screen.getByRole('button');
			expect(button).toHaveAttribute('aria-pressed', 'true');

			fireEvent.click(button);
			expect(spy).not.toHaveBeenCalled();
			expect(button).toHaveAttribute('aria-pressed', 'true');
		});

		it('should use controlled pressed over defaultPressed when both provided [ngtgl-23]', async () => {
			await render(`<button brnToggle [pressed]="false" defaultPressed>Toggle</button>`, { imports: [BrnToggle] });
			expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
		});

		it('uses the controlled value over the default whatever the order of the attributes', async () => {
			await render(`<button brnToggle defaultPressed [pressed]="false">Toggle</button>`, { imports: [BrnToggle] });
			expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
		});

		it('should toggle on click with no defaultPressed and no pressed binding [ngtgl-24]', async () => {
			const spy = vi.fn();
			const { fixture } = await render(`<button brnToggle (pressedChange)="onChange($event)">Toggle</button>`, {
				imports: [BrnToggle],
				componentProperties: { onChange: spy },
			});
			const button = screen.getByRole('button');
			expect(button).toHaveAttribute('aria-pressed', 'false');

			fireEvent.click(button);
			await fixture.whenStable();
			expect(spy).toHaveBeenCalledWith(true);
			expect(button).toHaveAttribute('aria-pressed', 'true');

			fireEvent.click(button);
			await fixture.whenStable();
			expect(spy).toHaveBeenCalledWith(false);
			expect(button).toHaveAttribute('aria-pressed', 'false');
		});

		it('keeps the shown value when the pressed binding goes back to undefined', async () => {
			const { fixture, host: instance, button } = await host();
			instance.pressed.set(true);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');

			instance.pressed.set(undefined);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'true');
			button.click();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');
		});
	});

	describe('ng-primitives: accessibility', () => {
		it('should be disabled for assistive technology when disabled [ngtgl-25]', async () => {
			await render(`<button brnToggle [disabled]="true">Toggle</button>`, { imports: [BrnToggle] });
			expect(screen.getByRole('button')).toBeDisabled();
			expect(screen.getByRole('button')).not.toHaveAttribute('aria-disabled');
		});

		it('should not be disabled for assistive technology when enabled [ngtgl-26]', async () => {
			await render(`<button brnToggle>Toggle</button>`, { imports: [BrnToggle] });
			expect(screen.getByRole('button')).toBeEnabled();
			expect(screen.getByRole('button')).not.toHaveAttribute('aria-disabled');
		});
	});

	describe('1.x', () => {
		const setup = async (disabled = false) => {
			const container = await render(`<button ${disabled ? 'disabled' : ''} brnToggle>Toggle</button>`, {
				imports: [BrnToggle],
			});
			return { user: userEvent.setup(), container, toggle: screen.getByRole('button') };
		};

		it('should be toggled off by default and then toggle between on and off on for click [old-tgl-1]', async () => {
			const { toggle, container, user } = await setup();
			expect(toggle).not.toHaveAttribute('data-disabled');
			expect(toggle).not.toHaveAttribute('disabled');

			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'off');

			await user.click(toggle);
			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'on');

			await user.click(toggle);
			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'off');
		});

		it('should be toggled off by default and then toggle between on and off on for enter [old-tgl-2, ng-tgl-1]', async () => {
			const { toggle, container, user } = await setup();
			expect(toggle).not.toHaveAttribute('data-disabled');
			expect(toggle).not.toHaveAttribute('disabled');

			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'off');

			await user.keyboard('[Tab][Enter]');
			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'on');

			await user.keyboard('[Enter]');
			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'off');
		});

		it('should be toggled off by default and then toggle between on and off on for space [old-tgl-3, ng-tgl-1]', async () => {
			const { toggle, container, user } = await setup();
			expect(toggle).not.toHaveAttribute('data-disabled');
			expect(toggle).not.toHaveAttribute('disabled');

			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'off');

			await user.keyboard('[Tab][Space]');
			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'on');

			await user.keyboard('[Space]');
			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'off');
		});

		it('should add correct id, aria and disabled toggling when disabled [old-tgl-4, ng-tgl-2]', async () => {
			const { toggle, container, user } = await setup(true);
			expect(toggle).toHaveAttribute('data-state', 'off');
			expect(toggle).toHaveAttribute('id', expect.stringMatching(/^brn-toggle-\w+-\d+$/));
			expect(toggle).toHaveAttribute('data-disabled');
			expect(toggle).toHaveAttribute('disabled');

			await user.keyboard('[Tab][Space]');
			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'off');

			await user.click(toggle);
			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'off');

			await user.keyboard('[Enter]');
			container.detectChanges();
			expect(toggle).toHaveAttribute('data-state', 'off');
		});
	});

	describe('Angular', () => {
		it('the type input sets the button type, button by default [ng-tgl-3]', async () => {
			await render(
				`<button brnToggle id="plain">Plain</button><button brnToggle id="submit" type="submit">Submit</button>`,
				{ imports: [BrnToggle] },
			);
			expect(document.getElementById('plain')).toHaveAttribute('type', 'button');
			expect(document.getElementById('submit')).toHaveAttribute('type', 'submit');
		});

		it('gives two toggles different generated ids and takes an id from outside', async () => {
			await render(`<button brnToggle>A</button><button brnToggle>B</button><button brnToggle id="mine">C</button>`, {
				imports: [BrnToggle],
			});
			const ids = screen.getAllByRole('button').map((button) => button.id);
			expect(ids[0]).toMatch(/^brn-toggle-/);
			expect(ids[1]).toMatch(/^brn-toggle-/);
			expect(ids[0]).not.toBe(ids[1]);
			expect(ids[2]).toBe('mine');
		});

		it('writes aria-label from the input and leaves it off without one', async () => {
			await render(`<button brnToggle aria-label="Bold">B</button><button brnToggle id="bare">I</button>`, {
				imports: [BrnToggle],
			});
			expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-label', 'Bold');
			expect(document.getElementById('bare')).not.toHaveAttribute('aria-label');
		});

		it('exposes the value it stands for', async () => {
			const { fixture } = await render(`<button brnToggle value="bold">B</button>`, { imports: [BrnToggle] });
			expect(fixture.debugElement.query(By.directive(BrnToggle)).injector.get(BrnToggle).value()).toBe('bold');
		});

		it('takes pressed and defaultPressed as attributes', async () => {
			await render(
				`<button brnToggle id="on" pressed>A</button><button brnToggle id="off" pressed="false" defaultPressed>B</button>`,
				{ imports: [BrnToggle] },
			);
			expect(document.getElementById('on')).toHaveAttribute('aria-pressed', 'true');
			expect(document.getElementById('off')).toHaveAttribute('aria-pressed', 'false');
		});

		it('a toggle() from inside a pressedChange handler runs after the change it reacts to', async () => {
			const { fixture, host: instance, button } = await host();
			const seen: boolean[] = [];
			instance.toggle().pressedChange.subscribe((pressed) => {
				seen.push(pressed);
				if (pressed && seen.length === 1) instance.toggle().toggle();
			});

			button.click();
			await fixture.whenStable();
			expect(seen).toEqual([true, false]);
			expect(button).toHaveAttribute('aria-pressed', 'false');
		});

		it('a toggle() from inside the question is ignored: the change is still being decided', async () => {
			const { fixture, host: instance, button } = await host();
			instance.toggle().pressedChangeDetails.subscribe(() => instance.toggle().toggle());

			button.click();
			await fixture.whenStable();
			expect(instance.changes).toEqual([true]);
			expect(button).toHaveAttribute('aria-pressed', 'true');
		});

		it('a handler of the question that throws does not leave the toggle stuck', async () => {
			const { fixture, host: instance, button } = await host();
			const failing = instance.toggle().pressedChangeDetails.subscribe(() => {
				throw new Error('handler failed');
			});
			const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);

			button.click();
			failing.unsubscribe();
			await fixture.whenStable();
			expect(reported).toHaveBeenCalled();
			reported.mockRestore();
			expect(instance.toggle().state().kind).toBe('resting');
			expect(button).toHaveAttribute('aria-pressed', 'true');

			button.click();
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');
			expect(instance.changes).toEqual([true, false]);
		});
	});
});

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { type BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnSwitch, BrnSwitchImports, BrnSwitchThumb } from '../index';

const imports = [...BrnSwitchImports];

function hiddenInput(): HTMLInputElement {
	return screen.getByRole('checkbox', { hidden: true });
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="checked.set(!checked())">Toggle</button>
		<brn-switch [checked]="checked()" />
	`,
})
class ControlledFromOutside {
	public readonly checked = signal(false);
}

describe('BrnSwitch, Base UI SwitchRoot', () => {
	describe('interactions', () => {
		it('should change its state when clicked [sw-3]', async () => {
			await render(`<brn-switch />`, { imports });
			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(switchElement);
			expect(switchElement).toHaveAttribute('aria-checked', 'true');
		});

		it('should update its state when changed from outside [sw-4]', async () => {
			await render(ControlledFromOutside);
			const switchElement = screen.getByRole('switch');
			const button = screen.getByText('Toggle');
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(button);
			expect(switchElement).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(button);
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
		});

		it('should update its state if the underlying input is toggled [sw-5]', async () => {
			const view = await render(`<brn-switch />`, { imports });
			const input = hiddenInput();
			input.click();
			view.detectChanges();
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
			expect(input.checked).toBe(true);
		});

		it.each([{ key: 'Enter' }, { key: 'Space' }])('can be activated with $key key [sw-7]', async ({ key }) => {
			const user = userEvent.setup();
			await render(`<brn-switch />`, { imports });
			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			await user.keyboard('[Tab]');
			expect(switchElement).toHaveFocus();
			await user.keyboard(`[${key}]`);
			expect(switchElement).toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('extra props', () => {
		it('sets `aria-labelledby` from a sibling label associated with the hidden input [sw-9]', async () => {
			await render(`<div><label for="switch-input">Label</label><brn-switch id="switch-input" /></div>`, { imports });
			const label = screen.getByText('Label');
			expect(label.id).not.toBe('');
			expect(screen.getByRole('switch')).toHaveAttribute('aria-labelledby', label.id);
		});

		it('updates fallback `aria-labelledby` when the hidden input id changes [sw-10]', async () => {
			const view = await render(
				`<label for="switch-input-a">Label A</label>
				<label for="switch-input-b">Label B</label>
				<brn-switch [id]="id" />`,
				{ imports, componentProperties: { id: 'switch-input-a' } },
			);
			const switchElement = screen.getByRole('switch');
			const labelA = screen.getByText('Label A');
			expect(labelA.id).not.toBe('');
			expect(switchElement).toHaveAttribute('aria-labelledby', labelA.id);

			await view.rerender({ componentProperties: { id: 'switch-input-b' } });
			const labelB = screen.getByText('Label B');
			await vi.waitFor(() => expect(labelB.id).not.toBe(''));
			await expect.element(switchElement).toHaveAttribute('aria-labelledby', labelB.id);
			expect(labelB.id).not.toBe('');
			expect(labelB.id).not.toBe(labelA.id);
		});

		it('prefers `aria-label` over an associated label [sw-11]', async () => {
			await render(`<label><brn-switch aria-label="Wi-Fi" />Wi-Fi</label>`, { imports });
			const switchElement = screen.getByRole('switch');
			expect(switchElement).not.toHaveAttribute('aria-labelledby');
			expect(switchElement).toHaveAccessibleName('Wi-Fi');
		});
	});

	describe('hidden input', () => {
		it('moves focus to the switch button when the hidden input is focused [ng-sw-9]', async () => {
			await render(`<brn-switch />`, { imports });
			hiddenInput().focus();
			await expect.element(screen.getByRole('switch')).toHaveFocus();
			await expect.element(screen.getByRole('switch')).toHaveAttribute('data-focused', '');
			expect(screen.getByRole('switch')).not.toHaveAttribute('data-touched');
		});
	});

	describe('prop: onCheckedChange', () => {
		it('should call onCheckedChange when clicked [sw-13]', async () => {
			const handleChange = vi.fn();
			await render(`<brn-switch (checkedChange)="handleChange($event)" />`, {
				imports,
				componentProperties: { handleChange },
			});
			fireEvent.click(screen.getByRole('switch'));
			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]?.[0]).toBe(true);
		});

		it('should report keyboard modifier event properties when calling onCheckedChange [sw-14]', async () => {
			const user = userEvent.setup();
			const handleChange = vi.fn<(details: BrnFormControlChangeDetails<boolean>) => void>();
			await render(`<brn-switch (checkedChangeDetails)="handleChange($event)" />`, {
				imports,
				componentProperties: { handleChange },
			});
			await user.keyboard('{Shift>}');
			await user.click(screen.getByRole('switch'));
			await user.keyboard('{/Shift}');
			expect(handleChange.mock.calls.length).toBe(1);
			const details = handleChange.mock.calls[0]?.[0];
			expect(details?.value).toBe(true);
			expect(details?.reason).toBe('none');
			expect((details?.event as MouseEvent).shiftKey).toBe(true);
		});

		it('does not change state when canceled via a root click [sw-15]', async () => {
			const user = userEvent.setup();
			const handleChange = vi.fn();
			await render(
				`<brn-switch data-testid="host" (checkedChangeDetails)="$event.cancel()" (checkedChange)="handleChange($event)" />`,
				{ imports, componentProperties: { handleChange } },
			);
			const switchElement = screen.getByRole('switch');
			await user.click(switchElement);
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			expect(hiddenInput().checked).toBe(false);
			expect(switchElement).not.toHaveAttribute('data-dirty');
			expect(switchElement).not.toHaveAttribute('data-filled');
			expect(handleChange).not.toHaveBeenCalled();
		});

		it('does not change state when canceled via a hidden input click [sw-16]', async () => {
			const view = await render(`<brn-switch (checkedChangeDetails)="$event.cancel()" />`, { imports });
			const switchElement = screen.getByRole('switch');
			const input = hiddenInput();
			input.click();
			view.detectChanges();
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			expect(input.checked).toBe(false);
			expect(switchElement).not.toHaveAttribute('data-dirty');
			expect(switchElement).not.toHaveAttribute('data-filled');
		});
	});

	describe('toggle() from a handler', () => {
		const ASK_LIMIT = 20;

		it('a toggle() from inside the question asks nothing more: the change is still being decided', async () => {
			const asked: boolean[] = [];
			const changed = vi.fn();
			const ask = (details: BrnFormControlChangeDetails<boolean>, instance: BrnSwitch): void => {
				asked.push(details.value);
				if (asked.length < ASK_LIMIT) instance.toggle();
			};
			await render(
				`<brn-switch #instance="brnSwitch" (checkedChangeDetails)="ask($event, instance)" (checkedChange)="changed($event)" />`,
				{ imports, componentProperties: { ask, changed } },
			);
			fireEvent.click(screen.getByRole('switch'));
			expect(asked).toEqual([true]);
			expect(changed.mock.calls).toEqual([[true]]);
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
		});

		it.each([
			['the button', () => screen.getByRole('switch')],
			['the hidden input', hiddenInput],
		])('a click on %s from inside the question asks nothing more', async (_name, target) => {
			const asked: boolean[] = [];
			const changed = vi.fn();
			const ask = (details: BrnFormControlChangeDetails<boolean>): void => {
				asked.push(details.value);
				if (asked.length < ASK_LIMIT) target().click();
			};
			const { fixture } = await render(
				`<brn-switch (checkedChangeDetails)="ask($event)" (checkedChange)="changed($event)" />`,
				{
					imports,
					componentProperties: { ask, changed },
				},
			);
			target().click();
			fixture.detectChanges();
			expect(asked).toEqual([true]);
			expect(changed.mock.calls).toEqual([[true]]);
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
		});

		it('a toggle() from inside a checkedChange handler runs after the change it reacts to', async () => {
			const seen: boolean[] = [];
			const changed = (checked: boolean, instance: BrnSwitch): void => {
				seen.push(checked);
				if (checked && seen.length < ASK_LIMIT) instance.toggle();
			};
			await render(`<brn-switch #instance="brnSwitch" (checkedChange)="changed($event, instance)" />`, {
				imports,
				componentProperties: { changed },
			});
			fireEvent.click(screen.getByRole('switch'));
			expect(seen).toEqual([true, false]);
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('prop: onClick', () => {
		it('should call onClick when clicked [sw-17]', async () => {
			const handleClick = vi.fn();
			await render(`<brn-switch (click)="handleClick()" />`, { imports, componentProperties: { handleClick } });
			fireEvent.click(screen.getByRole('switch'));
			expect(handleClick.mock.calls.length).toBe(1);
		});

		it('propagates a single click event to ancestors per user click [sw-18]', async () => {
			const handleParentClick = vi.fn();
			await render(`<div (click)="handleParentClick()"><brn-switch /></div>`, {
				imports,
				componentProperties: { handleParentClick },
			});
			fireEvent.click(screen.getByRole('switch'));
			expect(handleParentClick).toHaveBeenCalledTimes(1);
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
		});

		it('does not propagate to ancestors when stopPropagation() is called [sw-19]', async () => {
			const handleParentClick = vi.fn();
			await render(`<div (click)="handleParentClick()"><brn-switch (click)="$event.stopPropagation()" /></div>`, {
				imports,
				componentProperties: { handleParentClick },
			});
			fireEvent.click(screen.getByRole('switch'));
			expect(handleParentClick).toHaveBeenCalledTimes(0);
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('prop: disabled', () => {
		it('has the native disabled attribute and aria-disabled when disabled, and leaves the tab order [ng-sw-8]', async () => {
			const user = userEvent.setup();
			await render(`<brn-switch disabled /><button type="button">after</button>`, { imports });
			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('disabled');
			expect(switchElement).toHaveAttribute('aria-disabled', 'true');
			await user.keyboard('[Tab]');
			expect(screen.getByText('after')).toHaveFocus();
		});

		it('should not have the `disabled` attribute when `disabled` is not set [sw-21]', async () => {
			await render(`<brn-switch />`, { imports });
			expect(screen.getByRole('switch')).not.toHaveAttribute('disabled');
		});

		it('should not change its state when clicked [sw-22]', async () => {
			await render(`<brn-switch disabled />`, { imports });
			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			expect(switchElement).toHaveAttribute('aria-disabled', 'true');
			fireEvent.click(switchElement);
			switchElement.click();
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('prop: readOnly', () => {
		it('should have the `aria-readonly` attribute [sw-23]', async () => {
			await render(`<brn-switch readonly />`, { imports });
			expect(screen.getByRole('switch')).toHaveAttribute('aria-readonly', 'true');
		});

		it('should not have the aria attribute when `readOnly` is not set [sw-24]', async () => {
			await render(`<brn-switch />`, { imports });
			expect(screen.getByRole('switch')).not.toHaveAttribute('aria-readonly');
		});

		it('should not change its state when clicked [sw-25]', async () => {
			await render(`<brn-switch readonly />`, { imports });
			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(switchElement);
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
		});

		it('should not change its state when its label is clicked [sw-26]', async () => {
			await render(`<label data-testid="label"><brn-switch readonly /></label>`, { imports });
			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			screen.getByTestId('label').click();
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('prop: required', () => {
		it('should have the `aria-required` attribute [sw-27]', async () => {
			await render(`<brn-switch required />`, { imports });
			expect(screen.getByRole('switch')).toHaveAttribute('aria-required', 'true');
		});

		it('should not have the aria attribute when `required` is not set [sw-28]', async () => {
			await render(`<brn-switch />`, { imports });
			expect(screen.getByRole('switch')).not.toHaveAttribute('aria-required');
		});
	});

	describe('prop: inputRef', () => {
		it('should be able to access the native input [sw-29]', async () => {
			const view = await render(`<brn-switch />`, { imports });
			const brnSwitch = view.fixture.debugElement.query(By.directive(BrnSwitch)).componentInstance as BrnSwitch;
			expect(brnSwitch.input().nativeElement).toBe(hiddenInput());
		});
	});

	it('should place the style hooks on the root and the thumb [sw-30]', async () => {
		const view = await render(
			`<brn-switch defaultChecked required [disabled]="locked" [readonly]="locked">
				<brn-switch-thumb data-testid="thumb" />
			</brn-switch>`,
			{ imports, componentProperties: { locked: true } },
		);
		const switchElement = screen.getByRole('switch');
		const thumb = screen.getByTestId('thumb');
		for (const element of [switchElement, thumb]) {
			expect(element).toHaveAttribute('data-checked', '');
			expect(element).toHaveAttribute('data-disabled', '');
			expect(element).toHaveAttribute('data-readonly', '');
			expect(element).toHaveAttribute('data-required', '');
		}

		await view.rerender({ componentProperties: { locked: false } });
		fireEvent.click(switchElement);
		for (const element of [switchElement, thumb]) {
			expect(element).toHaveAttribute('data-unchecked', '');
			expect(element).not.toHaveAttribute('data-checked');
		}
	});

	it('should set the name attribute only on the input [sw-31]', async () => {
		await render(`<brn-switch name="switch-name" />`, { imports });
		expect(hiddenInput()).toHaveAttribute('name', 'switch-name');
		expect(screen.getByRole('switch')).not.toHaveAttribute('name');
		expect(screen.getByRole('switch').closest('brn-switch')).not.toHaveAttribute('name');
	});

	it('should not set the value attribute by default [sw-32]', async () => {
		await render(`<brn-switch />`, { imports });
		expect(hiddenInput()).not.toHaveAttribute('value');
	});

	it('should set the value attribute only on the input [sw-33]', async () => {
		await render(`<brn-switch value="1" />`, { imports });
		expect(hiddenInput()).toHaveAttribute('value', '1');
		expect(screen.getByRole('switch')).not.toHaveAttribute('value');
	});

	describe('with native <label>', () => {
		it('should toggle the switch when a wrapping <label> is clicked [sw-34]', async () => {
			const user = userEvent.setup();
			await render(`<label data-testid="label"><brn-switch />Toggle</label>`, { imports });
			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			await user.click(screen.getByTestId('label'));
			expect(switchElement).toHaveAttribute('aria-checked', 'true');
		});

		it('should toggle the switch when a explicitly linked <label> is clicked [sw-35]', async () => {
			const user = userEvent.setup();
			await render(`<div><label data-testid="label" for="mySwitch">Toggle</label><brn-switch id="mySwitch" /></div>`, {
				imports,
			});
			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			await user.click(screen.getByTestId('label'));
			expect(switchElement).toHaveAttribute('aria-checked', 'true');
		});

		it('should associate `id` with the native button when `nativeButton=true` [sw-36]', async () => {
			const user = userEvent.setup();
			await render(`<div><label data-testid="label" for="mySwitch">Toggle</label><brn-switch id="mySwitch" /></div>`, {
				imports,
			});
			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('id', 'mySwitch');
			expect(hiddenInput()).not.toHaveAttribute('id', 'mySwitch');
			expect(switchElement).toHaveAttribute('aria-checked', 'false');
			await user.click(screen.getByTestId('label'));
			expect(switchElement).toHaveAttribute('aria-checked', 'true');
		});
	});

	it('can render a native button [sw-69]', async () => {
		const user = userEvent.setup();
		const view = await render(`<brn-switch />`, { imports });
		const switchElement = screen.getByRole('switch');
		expect(switchElement).toHaveAttribute('aria-checked', 'false');
		expect(view.container.querySelector('button')).toBe(switchElement);
		await user.keyboard('[Tab]');
		expect(switchElement).toHaveFocus();
		await user.keyboard('[Enter]');
		expect(switchElement).toHaveAttribute('aria-checked', 'true');
		await user.keyboard('[Space]');
		expect(switchElement).toHaveAttribute('aria-checked', 'false');
		await user.click(switchElement);
		expect(switchElement).toHaveAttribute('aria-checked', 'true');
	});
});

describe('BrnSwitchThumb, Base UI SwitchThumb', () => {
	it('throws a descriptive error when rendered outside <Switch.Root> [sw-71]', async () => {
		await expect(render(`<brn-switch-thumb />`, { imports: [BrnSwitchThumb] })).rejects.toThrow(
			'BrnSwitchPart: BrnSwitch is missing. Switch parts must be placed within <brn-switch>.',
		);
	});
});

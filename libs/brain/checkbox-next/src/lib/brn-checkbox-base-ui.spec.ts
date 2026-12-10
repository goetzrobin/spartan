import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { type BrnCheckbox, BrnCheckboxImports } from '../index';

const imports = [...BrnCheckboxImports];

function hiddenInput(): HTMLInputElement {
	const input = document.querySelector<HTMLInputElement>('input[type="checkbox"]');
	if (input === null) throw new Error('no hidden input');
	return input;
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="checked.set(!checked())">Toggle</button>
		<brn-checkbox [checked]="checked()" />
	`,
})
class ControlledFromOutside {
	public readonly checked = signal(false);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-checkbox data-testid="host" indeterminate [checked]="checked()" (checkedChange)="checked.set($event)" />
	`,
})
class IndeterminateControlled {
	public readonly checked = signal(false);
}

describe('BrnCheckbox, Base UI CheckboxRoot', () => {
	describe('ARIA attributes', () => {
		it('sets the correct aria attributes [cb-2]', async () => {
			const view = await render(`<brn-checkbox [required]="required" />`, {
				imports,
				componentProperties: { required: false },
			});
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('role', 'checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			expect(checkbox).not.toHaveAttribute('aria-required');
			await view.rerender({ componentProperties: { required: true } });
			expect(checkbox).toHaveAttribute('aria-required', 'true');
		});
	});

	describe('id', () => {
		it('drops an explicit id when the prop is removed [cb-4]', async () => {
			const view = await render(`<brn-checkbox [id]="id" />`, {
				imports,
				componentProperties: { id: 'explicit' as string | null },
			});
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('id', 'explicit');
			await view.rerender({ componentProperties: { id: null } });
			expect(checkbox.id).not.toBe('');
			expect(checkbox).not.toHaveAttribute('id', 'explicit');
		});
	});

	describe('prop: onClick', () => {
		it('propagates a single click event to ancestors per user click [cb-7]', async () => {
			const parentClick = vi.fn();
			await render(`<div (click)="parentClick($event)"><brn-checkbox /></div>`, {
				imports,
				componentProperties: { parentClick },
			});
			fireEvent.click(screen.getByRole('checkbox'));
			expect(parentClick).toHaveBeenCalledTimes(1);
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		});

		it('does not propagate to ancestors when stopPropagation() is called [cb-8]', async () => {
			const parentClick = vi.fn();
			await render(`<div (click)="parentClick($event)"><brn-checkbox (click)="$event.stopPropagation()" /></div>`, {
				imports,
				componentProperties: { parentClick },
			});
			fireEvent.click(screen.getByRole('checkbox'));
			expect(parentClick).toHaveBeenCalledTimes(0);
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		});

		it('keeps a click on the hidden input away from ancestors [cb-7]', async () => {
			const parentClick = vi.fn();
			const view = await render(`<div (click)="parentClick($event)"><brn-checkbox /></div>`, {
				imports,
				componentProperties: { parentClick },
			});
			hiddenInput().click();
			view.detectChanges();
			expect(parentClick).toHaveBeenCalledTimes(0);
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('interactions', () => {
		it('should change its state when clicked [cb-10]', async () => {
			const view = await render(`<brn-checkbox />`, { imports });
			const checkbox = screen.getByRole('checkbox');
			const input = hiddenInput();
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			expect(input.checked).toBe(false);
			checkbox.click();
			view.detectChanges();
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			expect(input.checked).toBe(true);
			checkbox.click();
			view.detectChanges();
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			expect(input.checked).toBe(false);
		});

		it('should update its state when changed from outside [cb-11]', async () => {
			await render(ControlledFromOutside);
			const checkbox = screen.getByRole('checkbox');
			const button = screen.getByText('Toggle');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(button);
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(button);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('should call onCheckedChange when clicked [cb-12]', async () => {
			const change = vi.fn();
			await render(`<brn-checkbox (checkedChange)="change($event)" />`, {
				imports,
				componentProperties: { change },
			});
			fireEvent.click(screen.getByRole('checkbox'));
			expect(change.mock.calls.length).toBe(1);
			expect(change.mock.calls[0]?.[0]).toBe(true);
		});

		it('does not update its state when onCheckedChange cancels the event [cb-13]', async () => {
			const change = vi.fn((details: BrnFormControlChangeDetails<boolean>) => {
				details.cancel();
			});
			const emitted = vi.fn();
			await render(`<brn-checkbox (checkedChangeDetails)="change($event)" (checkedChange)="emitted($event)" />`, {
				imports,
				componentProperties: { change, emitted },
			});
			const checkbox = screen.getByRole('checkbox');
			fireEvent.click(checkbox);
			expect(change.mock.calls.length).toBe(1);
			expect(change.mock.calls[0]?.[0].value).toBe(true);
			expect(emitted).not.toHaveBeenCalled();
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			expect(hiddenInput().checked).toBe(false);
		});

		it('should report keyboard modifier event properties when calling onCheckedChange [cb-14]', async () => {
			const user = userEvent.setup();
			const change = vi.fn((details: BrnFormControlChangeDetails<boolean>) => details);
			await render(`<brn-checkbox (checkedChangeDetails)="change($event)" />`, {
				imports,
				componentProperties: { change },
			});
			await user.keyboard('{Shift>}');
			await user.click(screen.getByRole('checkbox'));
			await user.keyboard('{/Shift}');
			expect(change.mock.calls.length).toBe(1);
			expect((change.mock.calls[0]?.[0].event as MouseEvent).shiftKey).toBe(true);
		});

		it('should update its state if the underlying input is toggled [cb-15, cb-34]', async () => {
			const view = await render(`<brn-checkbox />`, { imports });
			const input = hiddenInput();
			input.click();
			view.detectChanges();
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
			expect(input.checked).toBe(true);
		});

		it('can be activated with Space key [cb-17]', async () => {
			const user = userEvent.setup();
			await render(`<brn-checkbox />`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Space]');
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
		});

		it('does not activate with Enter key [cb-18]', async () => {
			const user = userEvent.setup();
			await render(`<brn-checkbox />`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Enter]');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			await user.keyboard('[Space]');
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('toggle() from a handler', () => {
		const ASK_LIMIT = 20;

		it('a toggle() from inside the question asks nothing more: the change is still being decided', async () => {
			const asked: boolean[] = [];
			const changed = vi.fn();
			const ask = (details: BrnFormControlChangeDetails<boolean>, instance: BrnCheckbox): void => {
				asked.push(details.value);
				if (asked.length < ASK_LIMIT) instance.toggle();
			};
			await render(
				`<brn-checkbox #instance="brnCheckbox" (checkedChangeDetails)="ask($event, instance)" (checkedChange)="changed($event)" />`,
				{ imports, componentProperties: { ask, changed } },
			);
			fireEvent.click(screen.getByRole('checkbox'));
			expect(asked).toEqual([true]);
			expect(changed.mock.calls).toEqual([[true]]);
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		});

		it.each([
			['the button', () => screen.getByRole('checkbox')],
			['the hidden input', hiddenInput],
		])('a click on %s from inside the question asks nothing more', async (_name, target) => {
			const asked: boolean[] = [];
			const changed = vi.fn();
			const ask = (details: BrnFormControlChangeDetails<boolean>): void => {
				asked.push(details.value);
				if (asked.length < ASK_LIMIT) target().click();
			};
			const { fixture } = await render(
				`<brn-checkbox (checkedChangeDetails)="ask($event)" (checkedChange)="changed($event)" />`,
				{
					imports,
					componentProperties: { ask, changed },
				},
			);
			target().click();
			fixture.detectChanges();
			expect(asked).toEqual([true]);
			expect(changed.mock.calls).toEqual([[true]]);
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('prop: disabled', () => {
		it('sets aria-disabled and, on its native button, the HTML disabled attribute [ng-cb-8]', async () => {
			await render(`<brn-checkbox disabled />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('disabled');
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-disabled', 'true');
		});

		it('should not change its state when clicked [cb-20]', async () => {
			const view = await render(`<brn-checkbox disabled />`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			checkbox.click();
			hiddenInput().click();
			view.detectChanges();
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('prop: readOnly', () => {
		it('should have the `aria-readonly` attribute [cb-21]', async () => {
			await render(`<brn-checkbox readonly />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-readonly', 'true');
		});

		it('should not have the aria attribute when `readOnly` is not set [cb-22]', async () => {
			await render(`<brn-checkbox />`, { imports });
			expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-readonly');
		});

		it('should not change its state when clicked [cb-23]', async () => {
			const view = await render(`<brn-checkbox readonly />`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			checkbox.click();
			view.detectChanges();
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('should not change its state when its label is clicked [cb-24]', async () => {
			const view = await render(`<label data-testid="label"><brn-checkbox readonly /></label>`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			screen.getByTestId('label').click();
			view.detectChanges();
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('prop: indeterminate', () => {
		it('should set the `aria-checked` attribute as "mixed" [cb-25]', async () => {
			await render(`<brn-checkbox indeterminate />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed');
		});

		it('should not change its state when clicked [cb-26]', async () => {
			const change = vi.fn();
			const view = await render(`<brn-checkbox indeterminate (checkedChange)="change($event)" />`, {
				imports,
				componentProperties: { change },
			});
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'mixed');
			checkbox.click();
			view.detectChanges();
			expect(checkbox).toHaveAttribute('aria-checked', 'mixed');
			expect(change).toHaveBeenCalledWith(true);
		});

		it('should not have the aria attribute when `indeterminate` is not set [cb-27]', async () => {
			await render(`<brn-checkbox />`, { imports });
			expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-checked', 'mixed');
		});

		it('should not be overridden by `checked` prop [cb-28]', async () => {
			await render(`<brn-checkbox indeterminate [checked]="true" />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed');
		});

		it('sets the native input state when indeterminate [cb-29]', async () => {
			await render(`<brn-checkbox indeterminate />`, { imports });
			expect(hiddenInput().indeterminate).toBe(true);
		});

		it('keeps the native input state when checked changes while indeterminate remains [cb-30]', async () => {
			const view = await render(IndeterminateControlled);
			fireEvent.click(screen.getByRole('checkbox'));
			view.detectChanges();
			expect(hiddenInput().checked).toBe(true);
			expect(hiddenInput().indeterminate).toBe(true);
		});

		it('sets indeterminate style hooks on the root and indicator [cb-31]', async () => {
			await render(
				`<brn-checkbox indeterminate><span brnCheckboxIndicator data-testid="indicator"></span></brn-checkbox>`,
				{
					imports,
				},
			);
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('data-indeterminate', '');
			expect(checkbox).not.toHaveAttribute('data-checked');
			expect(checkbox).not.toHaveAttribute('data-unchecked');
			expect(checkbox).toHaveAttribute('data-state', 'indeterminate');
			expect(screen.getByTestId('indicator')).toHaveAttribute('data-indeterminate', '');
		});

		it('sets grouped parent aria when manually indeterminate [cb-32]', async () => {
			await render(
				`<div brnCheckboxGroup [value]="[]" [allValues]="['one']">
					<brn-checkbox parent indeterminate data-testid="parent" />
					<brn-checkbox value="one" />
				</div>`,
				{ imports },
			);
			expect(screen.getAllByRole('checkbox')[0]).toHaveAttribute('aria-checked', 'mixed');
		});

		it('sets grouped parent native input state when manually indeterminate [cb-33]', async () => {
			await render(
				`<div brnCheckboxGroup [value]="[]" [allValues]="['one']">
					<brn-checkbox parent indeterminate data-testid="parent" />
					<brn-checkbox value="one" />
				</div>`,
				{ imports },
			);
			expect(hiddenInput().indeterminate).toBe(true);
		});
	});

	describe('root tests', () => {
		it('should place the style hooks on the root and the indicator [cb-35]', async () => {
			const view = await render(
				`<brn-checkbox defaultChecked disabled readonly required>
					<span brnCheckboxIndicator data-testid="indicator"></span>
				</brn-checkbox>`,
				{ imports },
			);
			const checkbox = screen.getByRole('checkbox');
			const indicator = screen.getByTestId('indicator');
			for (const element of [checkbox, indicator]) {
				expect(element).toHaveAttribute('data-checked', '');
				expect(element).toHaveAttribute('data-disabled', '');
				expect(element).toHaveAttribute('data-readonly', '');
				expect(element).toHaveAttribute('data-required', '');
			}
			await view.rerender({});
		});

		it('swaps data-checked for data-unchecked when the state changes [cb-35]', async () => {
			const view = await render(
				`<brn-checkbox defaultChecked><span brnCheckboxIndicator data-testid="indicator"></span></brn-checkbox>`,
				{
					imports,
				},
			);
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('data-checked', '');
			checkbox.click();
			view.detectChanges();
			expect(checkbox).toHaveAttribute('data-unchecked', '');
			expect(checkbox).not.toHaveAttribute('data-checked');
			expect(screen.getByTestId('indicator')).toHaveAttribute('data-unchecked', '');
		});

		it('should set the name attribute only on the input [cb-36]', async () => {
			await render(`<brn-checkbox name="checkbox-name" />`, { imports });
			expect(hiddenInput()).toHaveAttribute('name', 'checkbox-name');
			expect(screen.getByRole('checkbox')).not.toHaveAttribute('name');
			expect(screen.getByRole('checkbox').closest('brn-checkbox')).not.toHaveAttribute('name');
		});
	});
});

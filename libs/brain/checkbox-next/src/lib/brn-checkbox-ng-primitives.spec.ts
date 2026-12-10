import { By } from '@angular/platform-browser';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCheckbox, BrnCheckboxImports } from '../index';

const imports = [...BrnCheckboxImports];

function checkboxOf(view: Awaited<ReturnType<typeof render>>): BrnCheckbox {
	return view.fixture.debugElement.query(By.directive(BrnCheckbox)).componentInstance as BrnCheckbox;
}

describe('BrnCheckbox, ng-primitives checkbox-component', () => {
	it('renders with correct initial ARIA attributes [ngcb-1]', async () => {
		await render(`<brn-checkbox />`, { imports });
		const el = screen.getByRole('checkbox');
		expect(el).toHaveAttribute('aria-checked', 'false');
		expect(el).toHaveAttribute('aria-disabled', 'false');
		expect(el).toHaveAttribute('tabindex', '0');
	});

	it('is focusable via Tab [ngcb-2]', async () => {
		const user = userEvent.setup();
		await render(`<brn-checkbox />`, { imports });
		await user.tab();
		expect(screen.getByRole('checkbox')).toHaveFocus();
	});

	it('toggles aria-checked on click [ngcb-3]', async () => {
		await render(`<brn-checkbox />`, { imports });
		const el = screen.getByRole('checkbox');
		fireEvent.click(el);
		expect(el).toHaveAttribute('aria-checked', 'true');
		fireEvent.click(el);
		expect(el).toHaveAttribute('aria-checked', 'false');
	});

	it('toggles aria-checked on Space keypress [ngcb-4]', async () => {
		const user = userEvent.setup();
		await render(`<brn-checkbox />`, { imports });
		const el = screen.getByRole('checkbox');
		el.focus();
		await user.keyboard(' ');
		expect(el).toHaveAttribute('aria-checked', 'true');
		await user.keyboard(' ');
		expect(el).toHaveAttribute('aria-checked', 'false');
	});

	it('does not toggle when disabled [ngcb-5]', async () => {
		await render(`<brn-checkbox disabled="true" />`, { imports });
		const el = screen.getByRole('checkbox');
		fireEvent.click(el);
		expect(el).toHaveAttribute('aria-checked', 'false');
	});
});

describe('BrnCheckbox, ng-primitives checkbox-primitive', () => {
	describe('roles & attributes', () => {
		it('should have a role of checkbox [ngcb-15]', async () => {
			await render(`<brn-checkbox />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('role', 'checkbox');
		});

		it('should have a tabindex of 0 [ngcb-16]', async () => {
			await render(`<brn-checkbox />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('tabindex', '0');
		});

		it('should set the tabindex to -1 when disabled [ngcb-17]', async () => {
			await render(`<brn-checkbox [disabled]="disabled" />`, { imports, componentProperties: { disabled: true } });
			expect(screen.getByRole('checkbox')).toHaveAttribute('tabindex', '-1');
		});

		it('should set aria-checked to "false" when unchecked [ngcb-18]', async () => {
			await render(`<brn-checkbox />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
		});

		it('should set aria-checked to "true" when checked [ngcb-19]', async () => {
			await render(`<brn-checkbox checked />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		});

		it('should set aria-checked to "mixed" when indeterminate [ngcb-20]', async () => {
			await render(`<brn-checkbox checked indeterminate />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed');
		});

		it('should set data-checked only when checked [ngcb-21]', async () => {
			const view = await render(`<brn-checkbox [checked]="checked" />`, {
				imports,
				componentProperties: { checked: false },
			});
			expect(screen.getByRole('checkbox')).not.toHaveAttribute('data-checked');
			await view.rerender({ componentProperties: { checked: true } });
			expect(screen.getByRole('checkbox')).toHaveAttribute('data-checked', '');
			expect(screen.getByRole('checkbox')).toHaveAttribute('data-state', 'checked');
		});

		it('should set data-indeterminate when indeterminate [ngcb-22]', async () => {
			await render(`<brn-checkbox indeterminate />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('data-indeterminate');
		});

		it('should set data-disabled when disabled [ngcb-23]', async () => {
			await render(`<brn-checkbox disabled />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('data-disabled');
		});

		it('should not expose aria-required by default [ngcb-24]', async () => {
			await render(`<brn-checkbox />`, { imports });
			expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-required');
		});

		it('should expose aria-required="true" when required [ngcb-25]', async () => {
			await render(`<brn-checkbox required />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-required', 'true');
		});
	});

	describe('toggle interaction', () => {
		it('should emit checkedChange when clicked [ngcb-26]', async () => {
			const checkedChange = vi.fn();
			await render(`<brn-checkbox (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			fireEvent.click(screen.getByRole('checkbox'));
			expect(checkedChange).toHaveBeenCalledWith(true);
		});

		it('should not emit checkedChange when clicked and disabled [ngcb-27]', async () => {
			const checkedChange = vi.fn();
			await render(`<brn-checkbox disabled (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			fireEvent.click(screen.getByRole('checkbox'));
			expect(checkedChange).not.toHaveBeenCalled();
		});

		it('should toggle on the Space key [ngcb-28]', async () => {
			const user = userEvent.setup();
			const checkedChange = vi.fn();
			await render(`<brn-checkbox (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			screen.getByRole('checkbox').focus();
			await user.keyboard(' ');
			expect(checkedChange).toHaveBeenCalledWith(true);
			expect(checkedChange).toHaveBeenCalledTimes(1);
		});

		it('should not toggle on the Space key when disabled [ngcb-29]', async () => {
			const user = userEvent.setup();
			const checkedChange = vi.fn();
			await render(`<brn-checkbox disabled (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			screen.getByRole('checkbox').focus();
			await user.keyboard(' ');
			expect(checkedChange).not.toHaveBeenCalled();
		});

		it('should not toggle on the Enter key (WAI-ARIA) [ngcb-30]', async () => {
			const user = userEvent.setup();
			const checkedChange = vi.fn();
			await render(`<brn-checkbox (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			const checkbox = screen.getByRole('checkbox');
			checkbox.focus();
			await user.keyboard('{Enter}');
			expect(checkedChange).not.toHaveBeenCalled();
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('controlled mode', () => {
		it('should reflect an external checked binding on click via two-way binding [ngcb-32]', async () => {
			const view = await render(`<brn-checkbox [(checked)]="checked" />`, {
				imports,
				componentProperties: { checked: false },
			});
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(checkbox);
			view.detectChanges();
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			expect(checkbox).toHaveAttribute('data-checked', '');
			expect(view.fixture.componentInstance.checked).toBe(true);
			fireEvent.click(checkbox);
			view.detectChanges();
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			expect(checkbox).not.toHaveAttribute('data-checked');
		});

		it('should emit checkedChange but not update the DOM when the binding is not updated [ngcb-33]', async () => {
			const spy = vi.fn();
			await render(`<brn-checkbox [checked]="false" (checkedChange)="onChange($event)" />`, {
				imports,
				componentProperties: { onChange: spy },
			});
			const checkbox = screen.getByRole('checkbox');
			fireEvent.click(checkbox);
			expect(spy).toHaveBeenCalledWith(true);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			expect(checkbox).not.toHaveAttribute('data-checked');
		});

		it('should prefer controlled checked over defaultChecked when both are provided [ngcb-34]', async () => {
			await render(`<brn-checkbox [checked]="false" defaultChecked />`, { imports });
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('defaultChecked (uncontrolled)', () => {
		it('should initialise unchecked with no defaultChecked [ngcb-35]', async () => {
			await render(`<brn-checkbox />`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			expect(checkbox).not.toHaveAttribute('data-checked');
		});

		it('should initialise checked when defaultChecked is true [ngcb-36]', async () => {
			await render(`<brn-checkbox defaultChecked />`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			expect(checkbox).toHaveAttribute('data-checked', '');
		});

		it('should stay uncontrolled when the checked binding is explicitly undefined [ngcb-37]', async () => {
			await render(`<brn-checkbox [checked]="checked" defaultChecked />`, {
				imports,
				componentProperties: { checked: undefined },
			});
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(checkbox);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('should toggle freely from a defaultChecked start [ngcb-38]', async () => {
			const spy = vi.fn();
			await render(`<brn-checkbox defaultChecked (checkedChange)="onChange($event)" />`, {
				imports,
				componentProperties: { onChange: spy },
			});
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(checkbox);
			expect(spy).toHaveBeenCalledWith(false);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(checkbox);
			expect(spy).toHaveBeenCalledWith(true);
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
		});

		it('should not reset internal state when the parent re-renders with the same defaultChecked [ngcb-39]', async () => {
			const view = await render(`<brn-checkbox [defaultChecked]="defaultChecked" />`, {
				imports,
				componentProperties: { defaultChecked: true },
			});
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(checkbox);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			await view.rerender({ componentProperties: { defaultChecked: true } });
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('should not reset internal state when defaultChecked changes after interaction [ngcb-40]', async () => {
			const view = await render(`<brn-checkbox [defaultChecked]="defaultChecked" />`, {
				imports,
				componentProperties: { defaultChecked: true },
			});
			const checkbox = screen.getByRole('checkbox');
			fireEvent.click(checkbox);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			await view.rerender({ componentProperties: { defaultChecked: false } });
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			await view.rerender({ componentProperties: { defaultChecked: true } });
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('should not toggle when disabled in uncontrolled mode [ngcb-41]', async () => {
			const spy = vi.fn();
			await render(`<brn-checkbox defaultChecked disabled (checkedChange)="onChange($event)" />`, {
				imports,
				componentProperties: { onChange: spy },
			});
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(checkbox);
			expect(spy).not.toHaveBeenCalled();
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('directive API', () => {
		it('should update state silently when setChecked is called with emit: false [ngcb-42]', async () => {
			const spy = vi.fn();
			const view = await render(`<brn-checkbox (checkedChange)="onChange($event)" />`, {
				imports,
				componentProperties: { onChange: spy },
			});
			checkboxOf(view).setChecked(true);
			await view.fixture.whenStable();
			view.detectChanges();
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
			expect(checkboxOf(view).isChecked()).toBe(true);
			expect(spy).not.toHaveBeenCalled();
		});

		it('should toggle via the toggle() method [ngcb-43]', async () => {
			const spy = vi.fn();
			const view = await render(`<brn-checkbox (checkedChange)="onChange($event)" />`, {
				imports,
				componentProperties: { onChange: spy },
			});
			checkboxOf(view).toggle();
			view.detectChanges();
			expect(spy).toHaveBeenCalledWith(true);
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		});
	});
});

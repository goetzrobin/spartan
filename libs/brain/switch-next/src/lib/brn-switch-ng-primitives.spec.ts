import { By } from '@angular/platform-browser';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { userEvent as browserUserEvent } from 'vitest/browser';
import { BrnSwitch, BrnSwitchImports, provideBrnSwitchConfig } from '../index';

const imports = [...BrnSwitchImports];

function switchOf(view: Awaited<ReturnType<typeof render>>): BrnSwitch {
	return view.fixture.debugElement.query(By.directive(BrnSwitch)).componentInstance as BrnSwitch;
}

describe('BrnSwitch, ng-primitives switch-component', () => {
	it('renders with correct initial ARIA attributes [ngsw-1]', async () => {
		await render(`<brn-switch />`, { imports });
		const el = screen.getByRole('switch');
		expect(el).toHaveAttribute('aria-checked', 'false');
		expect(el).toHaveAttribute('aria-disabled', 'false');
		expect(el).toHaveAttribute('tabindex', '0');
	});

	it('toggles aria-checked on click [ngsw-2]', async () => {
		await render(`<brn-switch />`, { imports });
		const el = screen.getByRole('switch');
		fireEvent.click(el);
		expect(el).toHaveAttribute('aria-checked', 'true');
		fireEvent.click(el);
		expect(el).toHaveAttribute('aria-checked', 'false');
	});

	it('mirrors the checked state onto the thumb [ngsw-3]', async () => {
		await render(`<brn-switch><brn-switch-thumb data-testid="thumb" /></brn-switch>`, { imports });
		const thumb = screen.getByTestId('thumb');
		expect(thumb).not.toHaveAttribute('data-checked');
		fireEvent.click(screen.getByRole('switch'));
		expect(thumb).toHaveAttribute('data-checked', '');
	});

	it('does not toggle when disabled [ngsw-4]', async () => {
		await render(`<brn-switch disabled="true" />`, { imports });
		const el = screen.getByRole('switch');
		fireEvent.click(el);
		expect(el).toHaveAttribute('aria-checked', 'false');
	});
});

describe('BrnSwitch, ng-primitives switch-primitive', () => {
	describe('roles & attributes', () => {
		it('should render with a generated id and default unchecked state [ngsw-13, old-sw-8]', async () => {
			await render(`<brn-switch [id]="null" />`, { imports });
			const button = screen.getByRole('switch');
			expect(button.id).toMatch(/^brn-switch/);
			expect(button.closest('brn-switch')).toHaveAttribute('id', `${button.id}-switch`);
			expect(button).toHaveAttribute('aria-checked', 'false');
			expect(button).not.toHaveAttribute('data-checked');
			expect(button).toHaveAttribute('type', 'button');
			expect(button).toHaveAttribute('tabindex', '0');
		});

		it('should reflect a provided id and initial checked state [ngsw-14]', async () => {
			await render(`<brn-switch id="custom-id" checked="true" />`, { imports });
			const button = screen.getByRole('switch');
			expect(button.id).toBe('custom-id');
			expect(button).toHaveAttribute('aria-checked', 'true');
			expect(button).toHaveAttribute('data-checked', '');
		});

		it('should expose disabled state via aria and data attributes on a button [ngsw-16]', async () => {
			await render(`<brn-switch disabled />`, { imports });
			const button = screen.getByRole('switch');
			expect(button).toHaveAttribute('aria-disabled', 'true');
			expect(button).toHaveAttribute('data-disabled', '');
			expect(button).toHaveAttribute('disabled', '');
			expect(button).toHaveAttribute('tabindex', '-1');
		});

		it('should not expose aria-required by default [ngsw-18]', async () => {
			await render(`<brn-switch />`, { imports });
			expect(screen.getByRole('switch')).not.toHaveAttribute('aria-required');
		});

		it('should expose aria-required="true" when required [ngsw-19]', async () => {
			await render(`<brn-switch required />`, { imports });
			expect(screen.getByRole('switch')).toHaveAttribute('aria-required', 'true');
		});
	});

	describe('toggle interaction', () => {
		it('should toggle on click when enabled and emit changes [ngsw-20]', async () => {
			const checkedChange = vi.fn();
			await render(`<brn-switch (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			const button = screen.getByRole('switch');
			fireEvent.click(button);
			expect(checkedChange).toHaveBeenCalledWith(true);
			expect(button).toHaveAttribute('aria-checked', 'true');
			expect(button).toHaveAttribute('data-checked', '');
			fireEvent.click(button);
			expect(checkedChange).toHaveBeenLastCalledWith(false);
			expect(button).toHaveAttribute('aria-checked', 'false');
		});

		it('should not toggle or emit when disabled, and resume once enabled [ngsw-21]', async () => {
			const checkedChange = vi.fn();
			const view = await render(`<brn-switch [disabled]="disabled" (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { disabled: true, checkedChange },
			});
			fireEvent.click(screen.getByRole('switch'));
			switchOf(view).toggle();
			expect(checkedChange).not.toHaveBeenCalled();
			await view.rerender({ componentProperties: { disabled: false, checkedChange } });
			fireEvent.click(screen.getByRole('switch'));
			expect(checkedChange).toHaveBeenCalledWith(true);
		});

		it('should toggle once on the Space key when the element is a button [ngsw-24]', async () => {
			const user = userEvent.setup();
			const checkedChange = vi.fn();
			await render(`<brn-switch (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			const button = screen.getByRole('switch');
			button.focus();
			await user.keyboard(' ');
			expect(checkedChange).toHaveBeenCalledTimes(1);
			expect(checkedChange).toHaveBeenCalledWith(true);
			expect(button).toHaveAttribute('aria-checked', 'true');
		});

		it('should toggle once on the Enter key when the element is a button [ngsw-25]', async () => {
			const user = userEvent.setup();
			const checkedChange = vi.fn();
			await render(`<brn-switch (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			const button = screen.getByRole('switch');
			button.focus();
			await user.keyboard('{Enter}');
			expect(checkedChange).toHaveBeenCalledTimes(1);
			expect(button).toHaveAttribute('aria-checked', 'true');
		});

		it('should not toggle on unrelated keys [ngsw-29]', async () => {
			const checkedChange = vi.fn();
			await render(`<brn-switch (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			const button = screen.getByRole('switch');
			button.focus();
			fireEvent.keyDown(button, { key: 'Tab' });
			await browserUserEvent.keyboard('a');
			expect(checkedChange).not.toHaveBeenCalled();
		});
	});

	describe('toggleOnEnter', () => {
		it('should block the native Enter activation but keep Space on a button when toggleOnEnter is false [ngsw-31]', async () => {
			const checkedChange = vi.fn();
			await render(`<brn-switch [toggleOnEnter]="false" (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			const button = screen.getByRole('switch');
			button.focus();
			await browserUserEvent.keyboard('{Enter}');
			expect(checkedChange).not.toHaveBeenCalled();
			expect(button).toHaveAttribute('aria-checked', 'false');
			await browserUserEvent.keyboard(' ');
			expect(checkedChange).toHaveBeenCalledTimes(1);
			await expect.element(button).toHaveAttribute('aria-checked', 'true');
		});

		it('should not toggle on Enter when toggleOnEnter is false in the global config [ngsw-32]', async () => {
			const checkedChange = vi.fn();
			await render(`<brn-switch (checkedChange)="checkedChange($event)" />`, {
				imports,
				providers: [provideBrnSwitchConfig({ toggleOnEnter: false })],
				componentProperties: { checkedChange },
			});
			screen.getByRole('switch').focus();
			await browserUserEvent.keyboard('{Enter}');
			expect(checkedChange).not.toHaveBeenCalled();
		});

		it('should let the input override the global config [ngsw-33]', async () => {
			const checkedChange = vi.fn();
			await render(`<brn-switch toggleOnEnter (checkedChange)="checkedChange($event)" />`, {
				imports,
				providers: [provideBrnSwitchConfig({ toggleOnEnter: false })],
				componentProperties: { checkedChange },
			});
			screen.getByRole('switch').focus();
			await browserUserEvent.keyboard('{Enter}');
			expect(checkedChange).toHaveBeenCalledWith(true);
		});
	});

	describe('controlled mode', () => {
		it('should reflect an external two-way binding on click [ngsw-34]', async () => {
			const view = await render(`<brn-switch [(checked)]="checked" />`, {
				imports,
				componentProperties: { checked: false },
			});
			const button = screen.getByRole('switch');
			expect(button).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(button);
			view.detectChanges();
			expect(button).toHaveAttribute('aria-checked', 'true');
			expect(button).toHaveAttribute('data-checked', '');
			expect(view.fixture.componentInstance.checked).toBe(true);
		});
	});

	describe('directive API', () => {
		it('should toggle via the toggle() method [ngsw-35]', async () => {
			const checkedChange = vi.fn();
			const view = await render(`<brn-switch (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			switchOf(view).toggle();
			view.detectChanges();
			expect(checkedChange).toHaveBeenCalledWith(true);
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
		});

		it('should update state silently when setChecked is called with emit: false [ngsw-36]', async () => {
			const checkedChange = vi.fn();
			const view = await render(`<brn-switch (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checkedChange },
			});
			switchOf(view).setChecked(true);
			await view.fixture.whenStable();
			view.detectChanges();
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
			expect(checkedChange).not.toHaveBeenCalled();
		});
	});

	describe('controlled mode (no round-trip)', () => {
		it('should emit checkedChange on click but not update the DOM when the parent does not update the binding [ngsw-37]', async () => {
			const checkedChange = vi.fn();
			await render(`<brn-switch [checked]="checked" (checkedChange)="checkedChange($event)" />`, {
				imports,
				componentProperties: { checked: false, checkedChange },
			});
			const button = screen.getByRole('switch');
			fireEvent.click(button);
			expect(checkedChange).toHaveBeenCalledWith(true);
			expect(button).toHaveAttribute('aria-checked', 'false');
			expect(button).not.toHaveAttribute('data-checked');
			expect(screen.getByRole<HTMLInputElement>('checkbox', { hidden: true }).checked).toBe(false);
		});
	});

	describe('defaultChecked (uncontrolled)', () => {
		it('should start checked from the default value [ngsw-38]', async () => {
			await render(`<brn-switch [defaultChecked]="true" />`, { imports });
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
		});

		it('should let a click override the default value (uncontrolled) [ngsw-39]', async () => {
			await render(`<brn-switch [defaultChecked]="true" />`, { imports });
			const button = screen.getByRole('switch');
			fireEvent.click(button);
			expect(button).toHaveAttribute('aria-checked', 'false');
		});

		it('should prefer a controlled value over the default value when both are provided [ngsw-40]', async () => {
			await render(`<brn-switch [checked]="false" [defaultChecked]="true" />`, { imports });
			expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
		});

		it('should stay uncontrolled when the checked binding is explicitly undefined [ngsw-41]', async () => {
			await render(`<brn-switch [checked]="checked" [defaultChecked]="true" />`, {
				imports,
				componentProperties: { checked: undefined },
			});
			const button = screen.getByRole('switch');
			expect(button).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(button);
			expect(button).toHaveAttribute('aria-checked', 'false');
		});
	});
});

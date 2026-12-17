import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { group, imports, inputOf, radios } from './brn-radio-group-testing.test';

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnRadioGroup (valueChangeDetails)="details.push($event); cancels() && $event.cancel()">
			<brn-radio value="a" data-testid="a" />
			<brn-radio value="b" data-testid="b" />
		</div>
	`,
})
class Cancelling {
	public readonly cancels = signal(true);
	public readonly details: BrnFormControlChangeDetails<unknown>[] = [];
}

function expectUntouched(): void {
	expect(group()).not.toHaveAttribute('data-touched');
	expect(group()).not.toHaveAttribute('data-dirty');
	expect(group()).not.toHaveAttribute('data-filled');
}

describe('BrnRadioGroup, Base UI RadioGroup', () => {
	describe('prop: onValueChange', () => {
		it('should call onValueChange when an item is clicked [rg-4]', async () => {
			const changes: unknown[] = [];
			await render(`<div brnRadioGroup (valueChange)="changes.push($event)"><brn-radio value="a" /></div>`, {
				imports,
				componentProperties: { changes },
			});
			fireEvent.click(screen.getByRole('radio'));
			expect(changes).toEqual(['a']);
		});

		it('should report keyboard modifier event properties when calling onCheckedChange [rg-5]', async () => {
			const user = userEvent.setup();
			const view = await render(Cancelling);
			view.fixture.componentInstance.cancels.set(false);
			await user.keyboard('{Shift>}');
			await user.click(radios()[0] as HTMLElement);
			await user.keyboard('{/Shift}');
			const details = view.fixture.componentInstance.details;
			expect(details).toHaveLength(1);
			expect(details[0]?.value).toBe('a');
			expect((details[0]?.event as MouseEvent).shiftKey).toBe(true);
		});

		it('should select an item with Space on keyup [rg-6]', async () => {
			const user = userEvent.setup();
			const changes: unknown[] = [];
			await render(`<div brnRadioGroup (valueChange)="changes.push($event)"><brn-radio value="a" /></div>`, {
				imports,
				componentProperties: { changes },
			});
			screen.getByRole('radio').focus();
			await user.keyboard('[Space>]');
			expect(changes).toEqual([]);
			await user.keyboard('[/Space]');
			expect(changes).toEqual(['a']);
		});

		it('should not select an item with Enter [rg-7]', async () => {
			const user = userEvent.setup();
			const changes: unknown[] = [];
			await render(`<div brnRadioGroup (valueChange)="changes.push($event)"><brn-radio value="a" /></div>`, {
				imports,
				componentProperties: { changes },
			});
			const item = screen.getByRole('radio');
			item.focus();
			await user.keyboard('[Enter]');
			expect(changes).toEqual([]);
			expect(item).toHaveAttribute('aria-checked', 'false');
		});

		it('does not change state when canceled via a root click [rg-8]', async () => {
			const user = userEvent.setup();
			await render(Cancelling);
			const item = radios()[0] as HTMLElement;
			await user.click(item);
			expect(item).toHaveAttribute('aria-checked', 'false');
			expect(inputOf(item).checked).toBe(false);
			expectUntouched();
		});

		it('does not change state when canceled via a hidden input click [rg-9]', async () => {
			const view = await render(Cancelling);
			const item = radios()[0] as HTMLElement;
			const input = inputOf(item);
			input.click();
			view.detectChanges();
			expect(view.fixture.componentInstance.details).toHaveLength(1);
			expect(item).toHaveAttribute('aria-checked', 'false');
			expect(input.checked).toBe(false);
			expectUntouched();
		});

		it('does not change state when canceled via arrow key navigation [rg-10]', async () => {
			const user = userEvent.setup();
			const view = await render(Cancelling);
			const [a, b] = radios() as [HTMLElement, HTMLElement];
			a.focus();
			await user.keyboard('{ArrowDown}');
			expect(b).toHaveFocus();
			expect(view.fixture.componentInstance.details.map((details) => details.value)).toEqual(['b']);
			expect(a).toHaveAttribute('aria-checked', 'false');
			expect(b).toHaveAttribute('aria-checked', 'false');
			expect(inputOf(a).checked).toBe(false);
			expect(inputOf(b).checked).toBe(false);
			expectUntouched();
		});
	});

	describe('prop: disabled', () => {
		it('should have the `aria-disabled` attribute [rg-11]', async () => {
			await render(`<div brnRadioGroup disabled><brn-radio value="a" /></div>`, { imports });
			const radio = screen.getByRole('radio');
			expect(group()).toHaveAttribute('aria-disabled', 'true');
			expect(radio).toHaveAttribute('aria-disabled', 'true');
			expect(radio).toHaveAttribute('data-disabled');
			expect(inputOf(radio)).toHaveAttribute('disabled');
		});

		it('should not have the aria attribute when `disabled` is not set [rg-12]', async () => {
			await render(`<div brnRadioGroup></div>`, { imports });
			expect(group()).not.toHaveAttribute('aria-disabled');
		});

		it('should not change its state when clicked [rg-13]', async () => {
			await render(`<div brnRadioGroup disabled><brn-radio value="" /></div>`, { imports });
			const item = screen.getByRole('radio');
			expect(item).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(item);
			inputOf(item).click();
			expect(item).toHaveAttribute('aria-checked', 'false');
		});

		it('is not a tab stop when the whole group is disabled [rg-14]', async () => {
			const user = userEvent.setup();
			await render(
				`<button type="button">Before</button>
				<div brnRadioGroup disabled><brn-radio value="a" /><brn-radio value="b" /></div>
				<button type="button">After</button>`,
				{ imports },
			);
			const [a, b] = radios();
			expect(a).toHaveAttribute('tabindex', '-1');
			expect(b).toHaveAttribute('tabindex', '-1');
			await user.tab();
			expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
			await user.tab();
			expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('lets a tabIndex prop override the disabled group tab index [rg-15]', async () => {
			await render(`<div brnRadioGroup disabled><brn-radio value="a" [tabIndex]="0" /></div>`, { imports });
			expect(screen.getByRole('radio')).toHaveAttribute('tabindex', '0');
		});
	});

	describe('prop: readOnly', () => {
		it('should have the `aria-readonly` attribute [rg-16]', async () => {
			await render(`<div brnRadioGroup readonly></div>`, { imports });
			expect(group()).toHaveAttribute('aria-readonly', 'true');
		});

		it('should not have the aria attribute when `readOnly` is not set [rg-17]', async () => {
			await render(`<div brnRadioGroup></div>`, { imports });
			expect(group()).not.toHaveAttribute('aria-readonly');
		});

		it('should not change its state when clicked [rg-18]', async () => {
			await render(`<div brnRadioGroup readonly><brn-radio value="" /></div>`, { imports });
			const item = screen.getByRole('radio');
			expect(item).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(item);
			inputOf(item).click();
			expect(item).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('root tests', () => {
		it('should update its state if the underlying input is toggled [rg-19]', async () => {
			const view = await render(`<div brnRadioGroup><brn-radio value="" /></div>`, { imports });
			const item = screen.getByRole('radio');
			const input = inputOf(item);
			fireEvent.click(input);
			view.detectChanges();
			expect(item).toHaveAttribute('aria-checked', 'true');
			expect(input.checked).toBe(true);
		});

		it('should place the style hooks on the root and subcomponents [rg-20]', async () => {
			await render(
				`<div brnRadioGroup defaultValue="1" disabled readonly required>
					<brn-radio value="1"><span brnRadioIndicator data-testid="indicator"></span></brn-radio>
				</div>`,
				{ imports },
			);
			const item = screen.getByRole('radio');
			const indicator = screen.getByTestId('indicator');
			for (const hook of ['data-disabled', 'data-readonly', 'data-required']) {
				expect(group()).toHaveAttribute(hook, '');
				expect(item).toHaveAttribute(hook, '');
				expect(indicator).toHaveAttribute(hook, '');
			}
			expect(item).toHaveAttribute('data-checked', '');
			expect(indicator).toHaveAttribute('data-checked', '');
		});

		it('should set the name attribute on each radio input [rg-21]', async () => {
			await render(`<div brnRadioGroup name="radio-group"><brn-radio value="a" /></div>`, { imports });
			const input = inputOf(screen.getByRole('radio'));
			expect(input).toHaveAttribute('name', 'radio-group');
			expect(input).toHaveAttribute('value', 'a');
			expect(group()).not.toHaveAttribute('name');
		});
	});
});

import { BrnCheckboxImports } from '@spartan-ng/brain/checkbox-next';
import { BrnRadioGroupImports } from '@spartan-ng/brain/radio-group-next';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';

function checkboxIn(testId: string): HTMLElement {
	const button = screen.getByTestId(testId).querySelector<HTMLElement>('[role="checkbox"]');
	if (button === null) throw new Error(`no checkbox in ${testId}`);
	return button;
}

describe('BrnFieldItem, Base UI FieldItem', () => {
	describe('prop: disabled', () => {
		it('reflects disabled state on the item [fld-63]', async () => {
			await render(
				`<div brnField>
					<div brnFieldItem disabled data-testid="item" #item="brnFieldItem">{{ item.disabled() }}</div>
				</div>`,
				{ imports: [...BrnFieldImports] },
			);
			expect(screen.getByTestId('item')).toHaveAttribute('data-disabled');
			expect(screen.getByTestId('item')).toHaveTextContent('true');
		});

		it('disables a wrapped checkbox [fld-64]', async () => {
			const user = userEvent.setup();
			const onValueChange = vi.fn();
			await render(
				`<div brnField name="apple">
					<div brnCheckboxGroup [defaultValue]="[]" (valueChange)="onValueChange($event)">
						<div brnFieldItem disabled>
							<brn-checkbox value="fuji-apple" />
						</div>
						<div brnFieldItem>
							<brn-checkbox value="gala-apple" />
						</div>
					</div>
				</div>`,
				{ imports: [...BrnFieldImports, ...BrnCheckboxImports], componentProperties: { onValueChange } },
			);
			const [checkbox1, checkbox2] = screen.getAllByRole('checkbox') as [HTMLElement, HTMLElement];
			await user.click(checkbox1);
			expect(onValueChange.mock.calls.length).toBe(0);
			await user.click(checkbox2);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		it('disables a wrapped radio [fld-65]', async () => {
			const user = userEvent.setup();
			const onValueChange = vi.fn();
			await render(
				`<div brnField name="apple">
					<div brnRadioGroup defaultValue="" (valueChange)="onValueChange($event)">
						<div brnFieldItem disabled>
							<brn-radio value="fuji-apple" />
						</div>
						<div brnFieldItem>
							<brn-radio value="gala-apple" />
						</div>
					</div>
				</div>`,
				{ imports: [...BrnFieldImports, ...BrnRadioGroupImports], componentProperties: { onValueChange } },
			);
			const [radio1, radio2] = screen.getAllByRole('radio') as [HTMLElement, HTMLElement];
			await user.click(radio1);
			expect(onValueChange.mock.calls.length).toBe(0);
			await user.click(radio2);
			expect(onValueChange.mock.calls.length).toBe(1);
		});
	});

	it('associates a Field.Item label with a parent checkbox [fld-66]', async () => {
		const user = userEvent.setup();
		await render(
			`<div brnField>
				<div brnCheckboxGroup [allValues]="['a', 'b']">
					<div brnFieldItem>
						<label brnFieldLabel>
							<brn-checkbox parent data-testid="parent" />
							Toggle all
						</label>
					</div>
					<brn-checkbox value="a" data-testid="a" />
					<brn-checkbox value="b" data-testid="b" />
				</div>
			</div>`,
			{ imports: [...BrnFieldImports, ...BrnCheckboxImports] },
		);
		const label = screen.getByText('Toggle all').closest('label') as HTMLLabelElement;
		const parent = checkboxIn('parent');
		expect(label).toHaveAttribute('for');
		expect(label.control).toBe(parent);
		expect(label.control).toHaveAttribute('role', 'checkbox');
		await user.click(screen.getByText('Toggle all'));
		expect(parent).toHaveAttribute('aria-checked', 'true');
		expect(checkboxIn('a')).toHaveAttribute('aria-checked', 'true');
		expect(checkboxIn('b')).toHaveAttribute('aria-checked', 'true');
	});
});

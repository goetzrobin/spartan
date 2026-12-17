import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render } from '@testing-library/angular';
import { HlmToggleGroup } from './hlm-toggle-group';
import { HlmToggleGroupItem } from './hlm-toggle-group-item';

const ITEMS = `
	<button hlmToggleGroupItem data-testid="item-1" value="option-1">1</button>
	<button hlmToggleGroupItem data-testid="item-2" value="option-2">2</button>
`;

describe('HlmToggleGroup in template-driven forms', () => {
	it('binds with [(ngModel)] two-way [ngtgg-7]', async () => {
		const ngModelChange = vi.fn();
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			const { getByTestId, fixture, rerender } = await render(
				`<hlm-toggle-group [(ngModel)]="value" (ngModelChange)="ngModelChange($event)">${ITEMS}</hlm-toggle-group>`,
				{
					imports: [HlmToggleGroup, HlmToggleGroupItem, FormsModule],
					componentProperties: { value: [] as string[], ngModelChange },
				},
			);
			await fixture.whenStable();
			const item1 = getByTestId('item-1');
			expect(item1).not.toHaveAttribute('data-pressed');

			fireEvent.click(item1);
			await fixture.whenStable();
			expect(item1).toHaveAttribute('data-pressed');
			expect(ngModelChange).toHaveBeenCalledTimes(1);
			expect(ngModelChange).toHaveBeenLastCalledWith(['option-1']);

			await rerender({ componentProperties: { value: [], ngModelChange } });
			await fixture.whenStable();
			expect(item1).not.toHaveAttribute('data-pressed');
			expect(ngModelChange).toHaveBeenCalledTimes(1);
			expect(consoleError).not.toHaveBeenCalled();
		} finally {
			consoleError.mockRestore();
		}
	});
});

describe('HlmToggleGroup in reactive forms', () => {
	const imports = [HlmToggleGroup, HlmToggleGroupItem, ReactiveFormsModule];
	const template = `<hlm-toggle-group [formControl]="formControl">${ITEMS}</hlm-toggle-group>`;

	it('reflects initial form control value [ngtgg-8]', async () => {
		const formControl = new FormControl(['option-1']);
		const { getByTestId } = await render(template, { imports, componentProperties: { formControl } });
		expect(getByTestId('item-1')).toHaveAttribute('data-pressed');
		expect(getByTestId('item-2')).not.toHaveAttribute('data-pressed');
		expect(formControl.value).toEqual(['option-1']);
	});

	it('updates form control on click and DOM on setValue [ngtgg-9]', async () => {
		const formControl = new FormControl<string[]>([]);
		const { getByTestId, fixture } = await render(template, { imports, componentProperties: { formControl } });
		const item1 = getByTestId('item-1');

		fireEvent.click(item1);
		await fixture.whenStable();
		expect(formControl.value).toEqual(['option-1']);
		expect(item1).toHaveAttribute('data-pressed');

		formControl.setValue([]);
		await fixture.whenStable();
		expect(item1).not.toHaveAttribute('data-pressed');
	});

	it('handles a null value from form control reset [ngtgg-10]', async () => {
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const formControl = new FormControl<string[]>(['option-1']);
		try {
			const { getByTestId, fixture } = await render(template, { imports, componentProperties: { formControl } });
			const item1 = getByTestId('item-1');
			expect(item1).toHaveAttribute('data-pressed');

			formControl.reset();
			await fixture.whenStable();
			expect(item1).not.toHaveAttribute('data-pressed');
			expect(consoleError).not.toHaveBeenCalled();
		} finally {
			consoleError.mockRestore();
		}
	});

	it('reflects disabled state from form control [ngtgg-11]', async () => {
		const formControl = new FormControl<string[]>([]);
		const { getByRole, getByTestId, fixture } = await render(template, {
			imports,
			componentProperties: { formControl },
		});
		formControl.disable();
		await fixture.whenStable();
		expect(getByRole('group')).toHaveAttribute('data-disabled');
		expect(getByTestId('item-1')).toBeDisabled();
	});

	it('does not loop writeValue back through onChange (regression) [ngtgg-12]', async () => {
		const formControl = new FormControl<string[]>([]);
		const { fixture } = await render(template, { imports, componentProperties: { formControl } });
		const spy = vi.fn();
		formControl.valueChanges.subscribe(spy);

		formControl.setValue(['option-1']);
		await fixture.whenStable();
		expect(spy).toHaveBeenCalledTimes(1);
		expect(spy).toHaveBeenCalledWith(['option-1']);
	});

	it('marks the form control as touched when focus leaves the group, not when it moves between items', async () => {
		const formControl = new FormControl<string[]>([]);
		const { getByTestId, fixture } = await render(`${template}<button data-testid="outside">outside</button>`, {
			imports,
			componentProperties: { formControl },
		});
		getByTestId('item-1').focus();
		getByTestId('item-2').focus();
		await fixture.whenStable();
		expect(formControl.touched).toBe(false);

		getByTestId('outside').focus();
		await fixture.whenStable();
		expect(formControl.touched).toBe(true);
	});

	it('a cancelled change is not reported to the form', async () => {
		const formControl = new FormControl<string[]>([]);
		const { getByTestId, fixture } = await render(
			`<hlm-toggle-group [formControl]="formControl" (valueChangeDetails)="$event.cancel()">${ITEMS}</hlm-toggle-group>`,
			{ imports, componentProperties: { formControl } },
		);
		fireEvent.click(getByTestId('item-1'));
		await fixture.whenStable();
		expect(formControl.value).toEqual([]);
		expect(formControl.dirty).toBe(false);
		expect(getByTestId('item-1')).not.toHaveAttribute('data-pressed');
	});
});

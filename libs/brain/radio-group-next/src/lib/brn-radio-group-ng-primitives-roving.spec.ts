import { By } from '@angular/platform-browser';
import { BrnFormControl } from '@spartan-ng/brain/form-control-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnRadioGroup } from './brn-radio-group';
import { checked, group, imports, radios, tabIndexes } from './brn-radio-group-testing.test';

const TWO = `<brn-radio value="1">One</brn-radio><brn-radio value="2">Two</brn-radio>`;
const THREE = `${TWO}<brn-radio value="3">Three</brn-radio>`;

function named(name: string): HTMLElement {
	return screen.getByRole('radio', { name });
}

describe('BrnRadioGroup, ng-primitives radio-primitive: roving focus', () => {
	it('should set tabindex="0" on the selected item and "-1" on others [ngrg-50]', async () => {
		await render(`<div brnRadioGroup value="2">${THREE}</div>`, { imports });
		expect(tabIndexes()).toEqual([-1, 0, -1]);
	});

	it('should not change the value when tabbing into a group with a checked item [ngrg-51]', async () => {
		const user = userEvent.setup();
		const valueChange = vi.fn();
		await render(`<div brnRadioGroup defaultValue="2" (valueChange)="valueChange($event)">${THREE}</div>`, {
			imports,
			componentProperties: { valueChange },
		});
		await user.tab();
		expect(named('Two')).toHaveFocus();
		expect(valueChange).not.toHaveBeenCalled();
		expect(checked()).toEqual(['false', 'true', 'false']);
	});

	it('should move the tab stop when the value changes programmatically [ngrg-52]', async () => {
		const view = await render(`<div brnRadioGroup [value]="value">${THREE}</div>`, {
			imports,
			componentProperties: { value: '1' },
		});
		expect(tabIndexes()).toEqual([0, -1, -1]);
		await view.rerender({ componentProperties: { value: '3' } });
		expect(tabIndexes()).toEqual([-1, -1, 0]);
	});

	it('should keep the tab stop off a checked item that is disabled [ngrg-53]', async () => {
		await render(
			`<div brnRadioGroup value="2">
				<brn-radio value="1">One</brn-radio>
				<brn-radio value="2" disabled>Two</brn-radio>
				<brn-radio value="3">Three</brn-radio>
			</div>`,
			{ imports },
		);
		expect(tabIndexes()).toEqual([0, -1, -1]);
		expect(checked()).toEqual(['false', 'true', 'false']);
	});

	it('should leave the tab stop on the first item when nothing is checked [ngrg-54]', async () => {
		await render(`<div brnRadioGroup>${THREE}</div>`, { imports });
		expect(tabIndexes()).toEqual([0, -1, -1]);
	});

	it('should keep the tab stop on the focused item while roving away from the checked item [ngrg-55]', async () => {
		const view = await render(`<div brnRadioGroup [value]="value">${THREE}</div>`, {
			imports,
			componentProperties: { value: '2' },
		});
		const two = named('Two');
		two.focus();
		fireEvent.keyDown(two, { key: 'ArrowRight' });
		view.detectChanges();
		expect(named('Three')).toHaveFocus();
		expect(tabIndexes()).toEqual([-1, -1, 0]);
		expect(checked()).toEqual(['false', 'true', 'false']);
	});

	it('should give the tab stop to a checked item that renders after the group [ngrg-56]', async () => {
		const view = await render(
			`<div brnRadioGroup [value]="value">
				@for (option of options; track option) {
					<brn-radio [value]="option">{{ option }}</brn-radio>
				}
			</div>`,
			{ imports, componentProperties: { value: '2', options: [] as string[] } },
		);
		await view.rerender({ componentProperties: { value: '2', options: ['1', '2', '3'] } });
		await view.fixture.whenStable();
		expect(tabIndexes()).toEqual([-1, 0, -1]);
	});

	it('should keep the tab stop where it was when the value is cleared [ngrg-57]', async () => {
		const view = await render(`<div brnRadioGroup [value]="value">${TWO}</div>`, {
			imports,
			componentProperties: { value: '2' as string | null },
		});
		expect(tabIndexes()).toEqual([-1, 0]);
		await view.rerender({ componentProperties: { value: null } });
		await view.fixture.whenStable();
		expect(checked()).toEqual(['false', 'false']);
		expect(tabIndexes()).toEqual([-1, 0]);
	});

	it('should give each sibling group its own tab stop [ngrg-58]', async () => {
		await render(
			`<div brnRadioGroup value="a2"><brn-radio value="a1">A One</brn-radio><brn-radio value="a2">A Two</brn-radio></div>
			<div brnRadioGroup value="b2"><brn-radio value="b1">B One</brn-radio><brn-radio value="b2">B Two</brn-radio></div>`,
			{ imports },
		);
		expect(tabIndexes()).toEqual([-1, 0, -1, 0]);
	});

	it('should update orientation and sync roving focus when setOrientation is called [ngrg-59]', async () => {
		const valueChange = vi.fn();
		const view = await render(
			`<div brnRadioGroup [orientation]="orientation" (valueChange)="valueChange($event)">${THREE}</div>`,
			{ imports, componentProperties: { valueChange, orientation: 'horizontal' } },
		);
		const one = named('One');
		one.focus();
		fireEvent.keyDown(one, { key: 'ArrowDown' });
		view.detectChanges();
		expect(valueChange).not.toHaveBeenCalled();
		await view.rerender({ componentProperties: { valueChange, orientation: 'vertical' } });
		expect(group()).toHaveAttribute('aria-orientation', 'vertical');
		expect(group()).toHaveAttribute('data-orientation', 'vertical');
		fireEvent.keyDown(one, { key: 'ArrowDown' });
		view.detectChanges();
		expect(valueChange).toHaveBeenCalledWith('2');
	});

	it('should stop roving focus navigation when setDisabled is called [ngrg-60]', async () => {
		const valueChange = vi.fn();
		const view = await render(`<div brnRadioGroup (valueChange)="valueChange($event)">${TWO}</div>`, {
			imports,
			componentProperties: { valueChange },
		});
		const one = named('One');
		fireEvent.click(one);
		valueChange.mockClear();
		view.fixture.debugElement.query(By.directive(BrnRadioGroup)).injector.get(BrnFormControl).setDisabledState(true);
		view.detectChanges();
		fireEvent.keyDown(one, { key: 'ArrowRight' });
		view.detectChanges();
		expect(named('Two')).not.toHaveFocus();
		expect(valueChange).not.toHaveBeenCalled();
		expect(tabIndexes()).toEqual([-1, -1]);
	});
});

describe('BrnRadioGroup, ng-primitives radio-primitive: disabled items', () => {
	it('should expose data-disabled and block selection on a disabled item [ngrg-61]', async () => {
		const valueChange = vi.fn();
		await render(
			`<div brnRadioGroup (valueChange)="valueChange($event)">
				<brn-radio value="1">One</brn-radio>
				<brn-radio value="2" disabled>Two</brn-radio>
				<brn-radio value="3">Three</brn-radio>
			</div>`,
			{ imports, componentProperties: { valueChange } },
		);
		expect(named('Two')).toHaveAttribute('data-disabled', '');
		fireEvent.click(named('Two'));
		expect(valueChange).not.toHaveBeenCalled();
	});

	it('should expose aria-disabled reflecting the item disabled state [ngrg-62]', async () => {
		await render(
			`<div brnRadioGroup><brn-radio value="1">One</brn-radio><brn-radio value="2" disabled>Two</brn-radio></div>`,
			{ imports },
		);
		expect(named('One')).not.toHaveAttribute('aria-disabled');
		expect(named('Two')).toHaveAttribute('aria-disabled', 'true');
	});

	it('should mark every item disabled when the group is disabled [ngrg-63]', async () => {
		await render(`<div brnRadioGroup disabled>${TWO}</div>`, { imports });
		for (const radio of radios()) {
			expect(radio).toHaveAttribute('data-disabled', '');
			expect(radio).toHaveAttribute('aria-disabled', 'true');
			expect(radio).toBeDisabled();
		}
	});

	it('should follow the group disabled state as it changes [ngrg-64]', async () => {
		const view = await render(`<div brnRadioGroup [disabled]="disabled"><brn-radio value="1">One</brn-radio></div>`, {
			imports,
			componentProperties: { disabled: false },
		});
		expect(named('One')).not.toHaveAttribute('data-disabled');
		await view.rerender({ componentProperties: { disabled: true } });
		expect(named('One')).toHaveAttribute('data-disabled', '');
		expect(named('One')).toHaveAttribute('aria-disabled', 'true');
		await view.rerender({ componentProperties: { disabled: false } });
		expect(named('One')).not.toHaveAttribute('data-disabled');
		expect(named('One')).toBeEnabled();
	});

	it('should keep an item disabled when only the item is disabled [ngrg-65]', async () => {
		await render(
			`<div brnRadioGroup><brn-radio value="1">One</brn-radio><brn-radio value="2" disabled>Two</brn-radio></div>`,
			{ imports },
		);
		expect(named('One')).not.toHaveAttribute('data-disabled');
		expect(named('Two')).toHaveAttribute('data-disabled', '');
		expect(group()).not.toHaveAttribute('data-disabled');
	});

	it('should throw when a radio item has no value [ngrg-66]', async () => {
		await expect(render(`<div brnRadioGroup><brn-radio>One</brn-radio></div>`, { imports })).rejects.toThrow(/NG0950/);
	});
});

describe('BrnRadioGroup, ng-primitives radio-primitive: indicator', () => {
	it('should mirror the checked and disabled state of its item [ngrg-67]', async () => {
		await render(
			`<div brnRadioGroup value="1">
				<brn-radio value="1"><span brnRadioIndicator data-testid="indicator-1"></span>One</brn-radio>
				<brn-radio value="2" disabled><span brnRadioIndicator data-testid="indicator-2"></span>Two</brn-radio>
			</div>`,
			{ imports },
		);
		expect(screen.getByTestId('indicator-1')).toHaveAttribute('data-checked', '');
		expect(screen.getByTestId('indicator-2')).not.toHaveAttribute('data-checked');
		expect(screen.getByTestId('indicator-2')).toHaveAttribute('data-disabled', '');
	});

	it('should mirror the group disabled state [ngrg-68]', async () => {
		await render(
			`<div brnRadioGroup disabled>
				<brn-radio value="1"><span brnRadioIndicator data-testid="indicator-1"></span>One</brn-radio>
			</div>`,
			{ imports },
		);
		expect(screen.getByTestId('indicator-1')).toHaveAttribute('data-disabled', '');
	});

	it('should honour a custom compareWith when computing checked [ngrg-69]', async () => {
		const options = [
			{ id: 1, name: 'One' },
			{ id: 2, name: 'Two' },
		];
		await render(
			`<div brnRadioGroup [value]="value" [compareWith]="compareWith">
				<brn-radio [value]="options[0]"><span brnRadioIndicator data-testid="indicator-1"></span>One</brn-radio>
				<brn-radio [value]="options[1]"><span *brnRadioIndicatorPresence brnRadioIndicator data-testid="indicator-2"></span>Two</brn-radio>
			</div>`,
			{
				imports,
				componentProperties: {
					options,
					value: { id: 2, name: 'Two' },
					compareWith: (a: { id: number } | null, b: { id: number } | null) => a?.id === b?.id,
				},
			},
		);
		expect(screen.getByTestId('indicator-2')).toHaveAttribute('data-checked', '');
		expect(screen.getByTestId('indicator-1')).not.toHaveAttribute('data-checked');
	});
});

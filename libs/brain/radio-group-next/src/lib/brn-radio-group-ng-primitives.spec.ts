import { By } from '@angular/platform-browser';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnRadioGroup } from './brn-radio-group';
import { checked, group, imports, radios } from './brn-radio-group-testing.test';

const TWO = `<brn-radio value="1">One</brn-radio><brn-radio value="2">Two</brn-radio>`;
const THREE = `${TWO}<brn-radio value="3">Three</brn-radio>`;

function named(name: string): HTMLElement {
	return screen.getByRole('radio', { name });
}

async function arrow(key: string, from: HTMLElement, detectChanges: () => void): Promise<void> {
	from.focus();
	fireEvent.keyDown(from, { key });
	detectChanges();
}

describe('BrnRadioGroup, ng-primitives radio-component', () => {
	it('renders with initial unselected state [ngrg-1]', async () => {
		await render(`<div brnRadioGroup>${THREE}</div>`, { imports });
		expect(checked()).toEqual(['false', 'false', 'false']);
		for (const radio of radios()) expect(radio).not.toHaveAttribute('data-checked');
	});

	it('selects an item on click [ngrg-2]', async () => {
		await render(`<div brnRadioGroup>${THREE}</div>`, { imports });
		fireEvent.click(named('Two'));
		expect(named('Two')).toHaveAttribute('data-checked', '');
		expect(checked()).toEqual(['false', 'true', 'false']);
	});

	it('moves selection when a different item is clicked [ngrg-3]', async () => {
		await render(`<div brnRadioGroup>${THREE}</div>`, { imports });
		fireEvent.click(named('One'));
		fireEvent.click(named('Three'));
		expect(checked()).toEqual(['false', 'false', 'true']);
	});

	it('does not select a disabled item on click [ngrg-4]', async () => {
		await render(`<div brnRadioGroup><brn-radio value="1" disabled>One</brn-radio>${TWO}</div>`, { imports });
		fireEvent.click(radios()[0] as HTMLElement);
		expect(checked()).toEqual(['false', 'false', 'false']);
	});
});

describe('BrnRadioGroup, ng-primitives radio-primitive', () => {
	describe('roles & attributes', () => {
		it('should set role="radiogroup" on the container [ngrg-16]', async () => {
			await render(`<div brnRadioGroup data-testid="group">${TWO}</div>`, { imports });
			expect(screen.getByTestId('group')).toHaveAttribute('role', 'radiogroup');
		});

		it('should set role="radio" on each item [ngrg-17]', async () => {
			await render(`<div brnRadioGroup>${TWO}</div>`, { imports });
			expect(radios()).toHaveLength(2);
			for (const radio of radios()) expect(radio.tagName).toBe('BUTTON');
		});

		it('has no orientation by default, so every arrow key moves [ng-rg-12]', async () => {
			const view = await render(`<div brnRadioGroup>${THREE}</div>`, { imports });
			expect(group()).not.toHaveAttribute('aria-orientation');
			expect(group()).not.toHaveAttribute('data-orientation');
			await arrow('ArrowRight', named('One'), view.detectChanges);
			expect(named('Two')).toHaveFocus();
			await arrow('ArrowDown', named('Two'), view.detectChanges);
			expect(named('Three')).toHaveFocus();
		});

		it('should set to vertical orientation [ngrg-19]', async () => {
			await render(`<div brnRadioGroup orientation="vertical">${TWO}</div>`, { imports });
			expect(group()).toHaveAttribute('aria-orientation', 'vertical');
			expect(group()).toHaveAttribute('data-orientation', 'vertical');
		});

		it('should set data-disabled when the group is disabled [ngrg-20]', async () => {
			await render(`<div brnRadioGroup disabled>${TWO}</div>`, { imports });
			expect(group()).toHaveAttribute('data-disabled', '');
		});

		it('should apply a generated id by default [ngrg-21]', async () => {
			await render(`<div brnRadioGroup>${TWO}</div>`, { imports });
			expect(group().id).toMatch(/^brn-radio-group-/);
			for (const radio of radios()) expect(radio.id).toMatch(/^brn-radio-/);
			expect(new Set(radios().map((radio) => radio.id)).size).toBe(2);
		});

		it('should reflect a custom id [ngrg-22]', async () => {
			await render(`<div brnRadioGroup id="my-radios">${TWO}</div>`, { imports });
			expect(group()).toHaveAttribute('id', 'my-radios');
		});
	});

	describe('selection', () => {
		it('should not select any item by default [ngrg-23]', async () => {
			await render(`<div brnRadioGroup>${TWO}</div>`, { imports });
			expect(checked()).toEqual(['false', 'false']);
		});

		it('should select an item when clicked [ngrg-24]', async () => {
			const valueChange = vi.fn();
			await render(`<div brnRadioGroup (valueChange)="valueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			fireEvent.click(named('One'));
			expect(valueChange).toHaveBeenCalledWith('1');
			expect(named('One')).toHaveAttribute('data-checked', '');
			expect(named('Two')).not.toHaveAttribute('data-checked');
		});

		it('should move selection to another item when clicked [ngrg-25]', async () => {
			await render(`<div brnRadioGroup>${TWO}</div>`, { imports });
			fireEvent.click(named('One'));
			fireEvent.click(named('Two'));
			expect(checked()).toEqual(['false', 'true']);
		});

		it('should not re-emit when the already-selected item is clicked [ngrg-26]', async () => {
			const valueChange = vi.fn();
			await render(`<div brnRadioGroup (valueChange)="valueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			fireEvent.click(named('One'));
			fireEvent.click(named('One'));
			expect(valueChange).toHaveBeenCalledTimes(1);
		});

		it('should reflect the selected item when the value input is set [ngrg-27]', async () => {
			const view = await render(`<div brnRadioGroup [value]="value">${TWO}</div>`, {
				imports,
				componentProperties: { value: '2' },
			});
			expect(checked()).toEqual(['false', 'true']);
			await view.rerender({ componentProperties: { value: '1' } });
			expect(checked()).toEqual(['true', 'false']);
		});

		it('should start selected from defaultValue in uncontrolled mode [ngrg-28]', async () => {
			const valueChange = vi.fn();
			await render(`<div brnRadioGroup defaultValue="2" (valueChange)="valueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			expect(checked()).toEqual(['false', 'true']);
			fireEvent.click(named('One'));
			expect(checked()).toEqual(['true', 'false']);
			expect(valueChange).toHaveBeenCalledWith('1');
		});

		it('should not drift a controlled value on interaction [ngrg-29]', async () => {
			const valueChange = vi.fn();
			await render(`<div brnRadioGroup [value]="value" (valueChange)="valueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { value: '1', valueChange },
			});
			fireEvent.click(named('Two'));
			expect(valueChange).toHaveBeenCalledWith('2');
			expect(checked()).toEqual(['true', 'false']);
		});

		it('should compare object values with a custom compareWith [ngrg-30]', async () => {
			const options = [
				{ id: 1, name: 'One' },
				{ id: 2, name: 'Two' },
			];
			const valueChange = vi.fn();
			await render(
				`<div brnRadioGroup [value]="value" [compareWith]="compareWith" (valueChange)="valueChange($event)">
					<brn-radio [value]="options[0]">One</brn-radio>
					<brn-radio [value]="options[1]">Two</brn-radio>
				</div>`,
				{
					imports,
					componentProperties: {
						options,
						valueChange,
						value: { id: 2, name: 'Two' },
						compareWith: (a: { id: number } | null, b: { id: number } | null) => a?.id === b?.id,
					},
				},
			);
			expect(checked()).toEqual(['false', 'true']);
			fireEvent.click(named('Two'));
			expect(valueChange).not.toHaveBeenCalled();
		});
	});

	describe('focus behaviour', () => {
		it('does not select an item that only receives focus [ng-rg-13]', async () => {
			const valueChange = vi.fn();
			await render(`<div brnRadioGroup (valueChange)="valueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			named('Two').focus();
			expect(named('Two')).toHaveFocus();
			expect(valueChange).not.toHaveBeenCalled();
			expect(checked()).toEqual(['false', 'false']);
		});

		it('should not select a disabled item when it receives focus [ngrg-32]', async () => {
			const valueChange = vi.fn();
			await render(
				`<div brnRadioGroup (valueChange)="valueChange($event)">
					<brn-radio value="1">One</brn-radio><brn-radio value="2" disabled>Two</brn-radio>
				</div>`,
				{ imports, componentProperties: { valueChange } },
			);
			named('Two').focus();
			expect(valueChange).not.toHaveBeenCalled();
			expect(named('Two')).not.toHaveAttribute('data-checked');
		});
	});

	describe('multiple groups', () => {
		it('should keep selection isolated between independent groups [ngrg-47]', async () => {
			await render(
				`<div brnRadioGroup><brn-radio value="1">A One</brn-radio><brn-radio value="2">A Two</brn-radio></div>
				<div brnRadioGroup><brn-radio value="1">B One</brn-radio><brn-radio value="2">B Two</brn-radio></div>`,
				{ imports },
			);
			fireEvent.click(named('A One'));
			fireEvent.click(named('B Two'));
			expect(checked()).toEqual(['true', 'false', 'false', 'true']);
		});
	});

	describe('directive API', () => {
		it('should select and emit via the select() method [ngrg-48]', async () => {
			const valueChange = vi.fn();
			const view = await render(`<div brnRadioGroup (valueChange)="valueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			view.fixture.debugElement.query(By.directive(BrnRadioGroup)).injector.get(BrnRadioGroup).select('2');
			view.detectChanges();
			expect(valueChange).toHaveBeenCalledWith('2');
			expect(named('Two')).toHaveAttribute('data-checked', '');
		});

		it('should dedupe repeated setValue calls but emit on change [ngrg-49]', async () => {
			const valueChange = vi.fn();
			const view = await render(`<div brnRadioGroup (valueChange)="valueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { valueChange },
			});
			const radioGroup = view.fixture.debugElement.query(By.directive(BrnRadioGroup)).injector.get(BrnRadioGroup);
			radioGroup.select('1');
			radioGroup.select('1');
			expect(valueChange).toHaveBeenCalledTimes(1);
			expect(valueChange).toHaveBeenCalledWith('1');
			radioGroup.select('2');
			expect(valueChange).toHaveBeenCalledTimes(2);
			expect(valueChange).toHaveBeenLastCalledWith('2');
			radioGroup.setValue('1');
			view.detectChanges();
			expect(valueChange).toHaveBeenCalledTimes(2);
			expect(checked()).toEqual(['true', 'false']);
			expect(radioGroup.value()).toBe('1');
		});
	});
});

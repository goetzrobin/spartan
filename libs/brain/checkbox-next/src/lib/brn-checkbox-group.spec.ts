import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';
import { type BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { type BrnCheckbox, BrnCheckboxImports } from '../index';

const imports = [BrnCheckboxImports];

type Details = BrnFormControlChangeDetails<readonly string[]>;

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCheckboxGroup [value]="value()" (valueChange)="changed($event)">
			<brn-checkbox name="red" data-testid="red" />
			<brn-checkbox name="green" data-testid="green" />
			<brn-checkbox name="blue" data-testid="blue" />
		</div>
		<button type="button" (click)="value.set(null)">Clear</button>
	`,
})
class Colors {
	public readonly value = signal<readonly string[] | null>(['red']);
	public readonly seen = vi.fn();

	protected changed(next: readonly string[]): void {
		this.value.set(next);
		this.seen(next);
	}
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCheckboxGroup [value]="value()" (valueChange)="value.set($event)">
			<brn-checkbox value="" data-testid="empty" />
			<brn-checkbox value="other" data-testid="other" />
		</div>
	`,
})
class EmptyValue {
	public readonly value = signal<readonly string[]>(['']);
}

function box(testId: string): HTMLElement {
	const button = screen.getByTestId(testId).querySelector<HTMLElement>('button[role="checkbox"]');
	if (button === null) throw new Error(`no checkbox in ${testId}`);
	return button;
}

describe('BrnCheckboxGroup, Base UI CheckboxGroup', () => {
	describe('prop: id', () => {
		it('is forwarded to the root element [cbg-2]', async () => {
			await render(`<div brnCheckboxGroup id="group-id"></div>`, { imports });
			expect(screen.getByRole('group')).toHaveAttribute('id', 'group-id');
		});

		it('has no id attribute without the input [cbg-2]', async () => {
			await render(`<div brnCheckboxGroup></div>`, { imports });
			expect(screen.getByRole('group')).not.toHaveAttribute('id');
		});
	});

	describe('prop: value', () => {
		it('should control the value [cbg-3]', async () => {
			await render(Colors);
			const [red, green, blue] = [box('red'), box('green'), box('blue')];
			expect(red).toHaveAttribute('aria-checked', 'true');
			expect(green).toHaveAttribute('aria-checked', 'false');
			expect(blue).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(green);
			expect(red).toHaveAttribute('aria-checked', 'true');
			expect(green).toHaveAttribute('aria-checked', 'true');
			expect(blue).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(blue);
			expect(blue).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(green);
			expect(red).toHaveAttribute('aria-checked', 'true');
			expect(green).toHaveAttribute('aria-checked', 'false');
			expect(blue).toHaveAttribute('aria-checked', 'true');
		});

		it('supports an empty string item value [cbg-4]', async () => {
			await render(EmptyValue);
			expect(box('empty')).toHaveAttribute('aria-checked', 'true');
			expect(box('other')).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(box('empty'));
			expect(box('empty')).toHaveAttribute('aria-checked', 'false');
		});

		it('treats a controlled value that becomes null as an empty array [cbg-5]', async () => {
			await render(Colors);
			expect(box('red')).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(screen.getByText('Clear'));
			expect(box('red')).toHaveAttribute('aria-checked', 'false');
		});

		it('keeps the value it had when the binding becomes undefined, and owns it from then on [cbg-5]', async () => {
			const view = await render(
				`<div brnCheckboxGroup [value]="value"><brn-checkbox value="red" /><brn-checkbox value="green" /></div>`,
				{ imports, componentProperties: { value: ['red'] as string[] | undefined } },
			);
			const [red, green] = screen.getAllByRole('checkbox');
			fireEvent.click(green as HTMLElement);
			expect(green).toHaveAttribute('aria-checked', 'false');
			await view.rerender({ componentProperties: { value: undefined } });
			expect(red).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(green as HTMLElement);
			expect(green).toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('prop: onValueChange', () => {
		it('should be called when the value changes [cbg-6]', async () => {
			const view = await render(Colors);
			view.fixture.componentInstance.value.set([]);
			view.detectChanges();
			const seen = view.fixture.componentInstance.seen;
			fireEvent.click(box('red'));
			expect(seen.mock.calls.length).toBe(1);
			expect(seen.mock.calls[0]?.[0]).toEqual(['red']);
			fireEvent.click(box('green'));
			expect(seen.mock.calls[1]?.[0]).toEqual(['red', 'green']);
			fireEvent.click(box('blue'));
			expect(seen.mock.calls.length).toBe(3);
			expect(seen.mock.calls[2]?.[0]).toEqual(['red', 'green', 'blue']);
		});

		it('should treat an omitted defaultValue as an empty array [cbg-7]', async () => {
			const change = vi.fn();
			await render(
				`<div brnCheckboxGroup (valueChange)="change($event)">
					<brn-checkbox name="red" data-testid="red" />
					<brn-checkbox name="green" data-testid="green" />
				</div>`,
				{ imports, componentProperties: { change } },
			);
			fireEvent.click(box('red'));
			expect(change.mock.calls[0]?.[0]).toEqual(['red']);
			fireEvent.click(box('green'));
			expect(change.mock.calls[1]?.[0]).toEqual(['red', 'green']);
			fireEvent.click(box('red'));
			expect(change.mock.calls[2]?.[0]).toEqual(['green']);
		});

		it('does not update the group when onValueChange cancels the event [cbg-8]', async () => {
			const change = vi.fn((details: Details) => {
				details.cancel();
			});
			const emitted = vi.fn();
			await render(
				`<div brnCheckboxGroup (valueChangeDetails)="change($event)" (valueChange)="emitted($event)">
					<brn-checkbox value="red" data-testid="red" />
					<brn-checkbox value="green" data-testid="green" />
				</div>`,
				{ imports, componentProperties: { change, emitted } },
			);
			fireEvent.click(box('red'));
			expect(change.mock.calls.length).toBe(1);
			expect(change.mock.calls[0]?.[0].value).toEqual(['red']);
			expect(change.mock.calls[0]?.[0].event).toBeInstanceOf(MouseEvent);
			expect(emitted).not.toHaveBeenCalled();
			expect(box('red')).toHaveAttribute('aria-checked', 'false');
			expect(box('green')).toHaveAttribute('aria-checked', 'false');
		});

		it('a press from inside the question of a value already asked for is refused, not added twice', async () => {
			const asked: (readonly string[])[] = [];
			const emitted = vi.fn();
			const ask = (details: Details): void => {
				asked.push(details.value);
				if (asked.length === 1) fireEvent.click(box('second'));
			};
			await render(
				`<div brnCheckboxGroup (valueChangeDetails)="ask($event)" (valueChange)="emitted($event)">
					<brn-checkbox value="red" data-testid="first" />
					<brn-checkbox value="red" data-testid="second" />
				</div>`,
				{ imports, componentProperties: { ask, emitted } },
			);
			fireEvent.click(box('first'));
			expect(asked).toEqual([['red']]);
			expect(emitted.mock.calls).toEqual([[['red']]]);
			expect(box('first')).toHaveAttribute('aria-checked', 'true');
			expect(box('second')).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(box('second'));
			expect(emitted.mock.calls).toEqual([[['red']], [[]]]);
		});

		it('asks the checkbox first, then the group, and the checkbox emits once the group took the change [ng-cb-10]', async () => {
			const order: string[] = [];
			await render(
				`<div brnCheckboxGroup (valueChangeDetails)="order.push('group details')" (valueChange)="order.push('group')">
					<brn-checkbox value="red" (checkedChangeDetails)="order.push('checkbox details')" (checkedChange)="order.push('checkbox')" />
				</div>`,
				{ imports, componentProperties: { order } },
			);
			fireEvent.click(screen.getByRole('checkbox'));
			expect(order).toEqual(['checkbox details', 'group details', 'group', 'checkbox']);
		});

		it('keeps that order for a toggle() from inside the group handler [ng-cb-10]', async () => {
			const order: string[] = [];
			const again = (value: readonly string[], second: BrnCheckbox): void => {
				if (value.length === 1) second.toggle();
			};
			await render(
				`<div
					brnCheckboxGroup
					(valueChangeDetails)="order.push('group details ' + $event.value)"
					(valueChange)="order.push('group ' + $event); again($event, second)"
				>
					<brn-checkbox
						value="red"
						data-testid="red"
						(checkedChangeDetails)="order.push('red details')"
						(checkedChange)="order.push('red ' + $event)"
					/>
					<brn-checkbox
						#second="brnCheckbox"
						value="green"
						(checkedChangeDetails)="order.push('green details')"
						(checkedChange)="order.push('green ' + $event)"
					/>
				</div>`,
				{ imports, componentProperties: { order, again } },
			);
			fireEvent.click(box('red'));
			expect(order).toEqual([
				'red details',
				'group details red',
				'group red',
				'green details',
				'group details red,green',
				'group red,green',
				'green true',
				'red true',
			]);
		});
	});

	describe('prop: defaultValue', () => {
		it('treats null as an empty array [cbg-9]', async () => {
			await render(`<div brnCheckboxGroup [defaultValue]="null"><brn-checkbox value="red" /></div>`, { imports });
			expect(screen.getByRole('group')).toBeInTheDocument();
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
		});

		it('should set the initial value [cbg-10]', async () => {
			await render(
				`<div brnCheckboxGroup [defaultValue]="['red']">
					<brn-checkbox name="red" data-testid="red" />
					<brn-checkbox name="green" data-testid="green" />
					<brn-checkbox name="blue" data-testid="blue" />
				</div>`,
				{ imports },
			);
			expect(box('red')).toHaveAttribute('aria-checked', 'true');
			expect(box('green')).toHaveAttribute('aria-checked', 'false');
			expect(box('blue')).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(box('green'));
			expect(box('red')).toHaveAttribute('aria-checked', 'true');
			expect(box('green')).toHaveAttribute('aria-checked', 'true');
			expect(box('blue')).toHaveAttribute('aria-checked', 'false');
		});

		it('keeps two groups apart [ng-cb-11]', async () => {
			await render(
				`<div brnCheckboxGroup [allValues]="['a-1', 'a-2']">
					<brn-checkbox parent data-testid="a-parent" /><brn-checkbox value="a-1" data-testid="a-1" /><brn-checkbox value="a-2" data-testid="a-2" />
				</div>
				<div brnCheckboxGroup [allValues]="['b-1', 'b-2']">
					<brn-checkbox parent data-testid="b-parent" /><brn-checkbox value="b-1" data-testid="b-1" /><brn-checkbox value="b-2" data-testid="b-2" />
				</div>`,
				{ imports },
			);
			fireEvent.click(box('a-1'));
			expect(box('a-parent')).toHaveAttribute('aria-checked', 'mixed');
			expect(box('b-parent')).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(box('b-parent'));
			expect(box('b-1')).toHaveAttribute('aria-checked', 'true');
			expect(box('b-2')).toHaveAttribute('aria-checked', 'true');
			expect(box('a-2')).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('prop: disabled', () => {
		it('disables all checkboxes when `true` [cbg-12]', async () => {
			const change = vi.fn();
			await render(
				`<div brnCheckboxGroup disabled (valueChange)="change($event)">
					<brn-checkbox name="red" /><brn-checkbox name="green" /><brn-checkbox name="blue" />
				</div>`,
				{ imports, componentProperties: { change } },
			);
			expect(screen.getByRole('group')).toHaveAttribute('data-disabled', '');
			for (const checkbox of screen.getAllByRole('checkbox')) {
				expect(checkbox).toHaveAttribute('aria-disabled', 'true');
				expect(checkbox).toHaveAttribute('data-disabled', '');
				expect(checkbox).toBeDisabled();
				checkbox.click();
			}
			for (const input of Array.from(document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))) {
				expect(input.disabled).toBe(true);
				input.click();
			}
			expect(change).not.toHaveBeenCalled();
		});

		it('disables a checkbox that joins a group that is already disabled', async () => {
			const view = await render(
				`<div brnCheckboxGroup disabled>
					<brn-checkbox value="red" />
					@if (late) { <brn-checkbox value="green" data-testid="late" /> }
				</div>`,
				{ imports, componentProperties: { late: false } },
			);
			await view.rerender({ componentProperties: { late: true } });
			expect(box('late')).toHaveAttribute('aria-disabled', 'true');
			expect(box('late')).toBeDisabled();
		});

		it('takes focus away from a focused checkbox when the group becomes disabled [ng-cb-28]', async () => {
			const view = await render(
				`<label for="red">Red</label><div brnCheckboxGroup [disabled]="disabled"><brn-checkbox id="red" value="red" /></div>`,
				{ imports, componentProperties: { disabled: false } },
			);
			const checkbox = screen.getByRole('checkbox');
			checkbox.focus();
			await expect.element(checkbox).toHaveAttribute('data-focused', '');
			await expect.element(screen.getByText('Red')).toHaveAttribute('data-disabled', 'false');
			await view.rerender({ componentProperties: { disabled: true } });
			expect(checkbox).toBeDisabled();
			expect(checkbox).not.toHaveAttribute('data-focused');
			expect(checkbox).not.toHaveAttribute('data-dirty');
			expect(screen.getByText('Red')).toHaveAttribute('data-disabled', 'true');
			await view.rerender({ componentProperties: { disabled: false } });
			expect(checkbox).not.toBeDisabled();
			expect(screen.getByText('Red')).toHaveAttribute('data-disabled', 'false');
		});

		it('does not disable all checkboxes when `false` [cbg-13]', async () => {
			await render(
				`<div brnCheckboxGroup [disabled]="false">
					<brn-checkbox name="red" /><brn-checkbox name="green" /><brn-checkbox name="blue" />
				</div>`,
				{ imports },
			);
			expect(screen.getByRole('group')).not.toHaveAttribute('data-disabled');
			for (const checkbox of screen.getAllByRole('checkbox')) {
				expect(checkbox).not.toHaveAttribute('aria-disabled', 'true');
			}
		});

		it('takes precedence over individual checkboxes [cbg-14]', async () => {
			await render(
				`<div brnCheckboxGroup disabled>
					<brn-checkbox name="red" [disabled]="false" /><brn-checkbox name="green" /><brn-checkbox name="blue" />
				</div>`,
				{ imports },
			);
			for (const checkbox of screen.getAllByRole('checkbox')) {
				expect(checkbox).toHaveAttribute('aria-disabled', 'true');
			}
		});
	});

	describe('Field', () => {
		it('[data-dirty] [cbg-15]', async () => {
			await render(
				`<div brnCheckboxGroup [defaultValue]="['apple']">
					<brn-checkbox value="apple" data-testid="apple" /><brn-checkbox value="banana" data-testid="banana" />
				</div>`,
				{ imports },
			);
			const group = screen.getByRole('group');
			expect(group).not.toHaveAttribute('data-dirty');
			fireEvent.click(box('banana'));
			expect(group).toHaveAttribute('data-dirty', '');
			fireEvent.click(box('banana'));
			expect(group).not.toHaveAttribute('data-dirty');
		});

		it('[data-filled] follows the group value even without a matching rendered checkbox [cbg-16]', async () => {
			await render(
				`<div brnCheckboxGroup [defaultValue]="['cherry']"><brn-checkbox value="apple" data-testid="apple" /></div>`,
				{ imports },
			);
			const group = screen.getByRole('group');
			expect(group).toHaveAttribute('data-filled', '');
			fireEvent.click(box('apple'));
			fireEvent.click(box('apple'));
			expect(group).toHaveAttribute('data-filled', '');
		});

		it('marks the group focused and touched from the focus of its checkboxes [ng-cb-12]', async () => {
			const user = userEvent.setup();
			const touched = vi.fn();
			await render(
				`<div brnCheckboxGroup (touched)="touched()"><brn-checkbox value="a" /><brn-checkbox value="b" /></div><button>after</button>`,
				{ imports, componentProperties: { touched } },
			);
			const group = screen.getByRole('group');
			await user.keyboard('[Tab]');
			expect(group).toHaveAttribute('data-focused', '');
			await user.keyboard('[Tab]');
			expect(group).toHaveAttribute('data-focused', '');
			expect(touched).not.toHaveBeenCalled();
			await user.keyboard('[Tab]');
			expect(group).not.toHaveAttribute('data-focused');
			expect(group).toHaveAttribute('data-touched', '');
			expect(touched).toHaveBeenCalledTimes(1);
		});
	});

	describe('Field.Label', () => {
		it('keeps checkbox ids unique when the group shares one field [cbg-29, cbg-35]', async () => {
			await render(
				`<div brnField><div brnCheckboxGroup [allValues]="['fuji', 'gala']">
					<brn-checkbox parent data-testid="parent" />
					<brn-checkbox value="fuji" data-testid="fuji" />
					<brn-checkbox value="gala" data-testid="gala" />
				</div></div>`,
				{ imports: [BrnField, BrnCheckboxImports] },
			);
			const ids = Array.from(screen.getByRole('group').querySelectorAll('[id]'), (element) => element.id);
			expect(ids).toHaveLength(6);
			expect(new Set(ids).size).toBe(ids.length);
			expect(box('parent').getAttribute('aria-controls')?.split(' ')).toEqual([box('fuji').id, box('gala').id]);
		});

		it('keeps ids unique without allValues in a shared field [cbg-31]', async () => {
			await render(
				`<div brnField><div brnCheckboxGroup><brn-checkbox value="fuji" /><brn-checkbox value="gala" /></div></div>`,
				{ imports: [BrnField, BrnCheckboxImports] },
			);
			const ids = Array.from(screen.getByRole('group').querySelectorAll('[id]'), (element) => element.id);
			expect(ids).toHaveLength(4);
			expect(new Set(ids).size).toBe(ids.length);
		});

		it('gives each checkbox in a shared field its own accessible name [cbg-33]', async () => {
			await render(
				`<div brnField><div brnCheckboxGroup [allValues]="['fuji', 'gala']">
					<label><brn-checkbox parent data-testid="parent" />All</label>
					<label><brn-checkbox value="fuji" data-testid="fuji" />Fuji</label>
					<label><brn-checkbox value="gala" data-testid="gala" />Gala</label>
				</div></div>`,
				{ imports: [BrnField, BrnCheckboxImports] },
			);
			['All', 'Fuji', 'Gala'].forEach((name, index) => {
				const labelId = box(['parent', 'fuji', 'gala'][index] ?? '').getAttribute('aria-labelledby') ?? '';
				expect(document.getElementById(labelId)).toHaveTextContent(name);
			});
		});

		it('implicit association [cbg-36]', async () => {
			const change = vi.fn();
			await render(
				`<div brnCheckboxGroup [defaultValue]="['fuji-apple', 'gala-apple']">
					<label data-testid="label"><brn-checkbox value="fuji-apple" />Fuji</label>
					<label data-testid="label"><brn-checkbox value="gala-apple" />Gala</label>
					<label data-testid="label"><brn-checkbox value="granny-smith-apple" (checkedChange)="change($event)" />Granny Smith</label>
				</div>`,
				{ imports, componentProperties: { change } },
			);
			const checkboxes = screen.getAllByRole('checkbox');
			const labels = screen.getAllByTestId('label');
			checkboxes.forEach((checkbox, index) => {
				expect(labels[index]?.getAttribute('id')).not.toBe(null);
				expect(labels[index]?.getAttribute('id')).toBe(checkbox.getAttribute('aria-labelledby'));
			});
			fireEvent.click(labels[2] as HTMLElement);
			expect(change.mock.calls.length).toBe(1);
		});

		it('names the group by aria-labelledby or by its label [ng-cb-13]', async () => {
			await render(
				`<label for="fruits">Fruits</label>
				<div brnCheckboxGroup id="fruits" data-testid="labelled"><brn-checkbox value="a" /></div>
				<span id="given">Given</span>
				<div brnCheckboxGroup aria-labelledby="given" data-testid="given-name"><brn-checkbox value="a" /></div>`,
				{ imports },
			);
			await expect
				.element(screen.getByTestId('labelled'))
				.toHaveAttribute('aria-labelledby', screen.getByText('Fruits').id);
			expect(screen.getByTestId('labelled')).toHaveAccessibleName('Fruits');
			expect(screen.getByTestId('given-name')).toHaveAccessibleName('Given');
		});
	});

	describe('Field.Description', () => {
		it('links the group and individual checkboxes [cbg-38]', async () => {
			const view = await render(
				`<div brnField>
					<div brnCheckboxGroup [defaultValue]="[]" aria-describedby="external-description">
						<p id="group-description">Group description</p>
						<label><brn-checkbox value="fuji-apple" aria-describedby="checkbox-description" />Fuji</label>
					</div>
				</div>`,
				{ imports: [BrnField, BrnCheckboxImports] },
			);
			const a11y = view.fixture.debugElement.query(By.directive(BrnField)).injector.get(BrnFieldA11yService);
			a11y.registerDescription('group-description');
			view.detectChanges();
			expect(screen.getByRole('checkbox')).toHaveAttribute(
				'aria-describedby',
				'checkbox-description group-description',
			);
			expect(screen.getByRole('group')).toHaveAttribute('aria-describedby', 'external-description group-description');
		});
	});

	describe('Form', () => {
		it('includes the checkbox group value in form submission [cbg-48]', async () => {
			const submit = vi.fn((event: SubmitEvent) => {
				event.preventDefault();
				return new FormData(event.currentTarget as HTMLFormElement).getAll('apple');
			});
			await render(
				`<form (submit)="submit($event)">
					<div brnCheckboxGroup [defaultValue]="['fuji-apple', 'gala-apple']">
						<brn-checkbox name="apple" value="fuji-apple" />
						<brn-checkbox name="apple" value="gala-apple" />
						<brn-checkbox name="apple" value="granny-smith-apple" />
					</div>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { submit } },
			);
			fireEvent.click(screen.getByRole('button'));
			expect(submit.mock.results.at(-1)?.value).toEqual(['fuji-apple', 'gala-apple']);
			fireEvent.click(screen.getAllByRole('checkbox')[0] as HTMLElement);
			fireEvent.click(screen.getByRole('button'));
			expect(submit.mock.results.at(-1)?.value).toEqual(['gala-apple']);
		});

		it('excludes parent checkboxes from form submission [cbg-69]', async () => {
			const user = userEvent.setup();
			const submit = vi.fn((event: SubmitEvent) => {
				event.preventDefault();
				const data = new FormData(event.currentTarget as HTMLFormElement);
				return { apple: data.getAll('apple'), keys: [...new Set(data.keys())] };
			});
			await render(
				`<form (submit)="submit($event)">
					<div brnCheckboxGroup [defaultValue]="['fuji-apple', 'gala-apple']" [allValues]="['fuji-apple', 'gala-apple', 'granny-smith-apple']">
						<brn-checkbox parent name="all" />
						<brn-checkbox name="apple" value="fuji-apple" />
						<brn-checkbox name="apple" value="gala-apple" />
						<brn-checkbox name="apple" value="granny-smith-apple" />
					</div>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { submit } },
			);
			const [parent, , , third] = screen.getAllByRole('checkbox');
			expect(parent).toHaveAttribute('aria-checked', 'mixed');
			await user.click(third as HTMLElement);
			expect(parent).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(screen.getByText('Submit'));
			expect(submit.mock.results.at(-1)?.value).toEqual({
				apple: ['fuji-apple', 'gala-apple', 'granny-smith-apple'],
				keys: ['apple'],
			});
		});
	});
});

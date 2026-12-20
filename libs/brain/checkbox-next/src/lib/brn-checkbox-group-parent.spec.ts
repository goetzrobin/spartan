import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { type BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { type BrnCheckbox, BrnCheckboxImports } from '../index';

const imports = [...BrnCheckboxImports];
const allValues = ['a', 'b', 'c'];
const PRESSES = 3;

@Component({
	selector: 'brn-test-parent-group',
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCheckboxGroup [value]="value()" (valueChange)="value.set($event)" [allValues]="allValues">
			<brn-checkbox parent data-testid="parent" (checkedChange)="parentChanged($event)" />
			<brn-checkbox value="a" data-testid="a" [disabled]="aDisabled()" (checkedChange)="childChanged($event)" />
			<brn-checkbox value="b" data-testid="b" (checkedChange)="childChanged($event)" />
			<brn-checkbox value="c" data-testid="c" />
		</div>
	`,
})
class ParentGroup {
	public readonly start = input<readonly string[]>([]);
	public readonly aDisabled = input(false);
	public readonly value = signal<readonly string[]>([]);
	public readonly allValues = allValues;
	public readonly parentChanged = vi.fn();
	public readonly childChanged = vi.fn();
}

function box(testId: string): HTMLElement {
	const button = screen.getByTestId(testId).querySelector<HTMLElement>('button[role="checkbox"]');
	if (button === null) throw new Error(`no checkbox in ${testId}`);
	return button;
}

function children(): HTMLElement[] {
	return screen.getAllByRole('checkbox').filter((checkbox) => checkbox.getAttribute('data-parent') === null);
}

async function renderGroup(start: readonly string[] = [], aDisabled = false) {
	const view = await render(ParentGroup, { inputs: { aDisabled } });
	view.fixture.componentInstance.value.set(start);
	view.detectChanges();
	return view;
}

type Details<Value> = BrnFormControlChangeDetails<Value>;

describe('BrnCheckboxGroup parent checkbox, Base UI useCheckboxGroupParent', () => {
	it('should control child checkboxes [cbg-71]', async () => {
		const view = await renderGroup();
		const { parentChanged, childChanged } = view.fixture.componentInstance;
		const parent = box('parent');
		expect(parent).toHaveAttribute('data-parent', '');
		for (const checkbox of children()) expect(checkbox).toHaveAttribute('aria-checked', 'false');
		fireEvent.click(parent);
		expect(parent).toHaveAttribute('aria-checked', 'true');
		for (const checkbox of children()) expect(checkbox).toHaveAttribute('aria-checked', 'true');
		expect(parentChanged.mock.calls.length).toBe(1);
		expect(childChanged.mock.calls.length).toBe(0);
		fireEvent.click(parent);
		expect(parent).toHaveAttribute('aria-checked', 'false');
		for (const checkbox of children()) expect(checkbox).toHaveAttribute('aria-checked', 'false');
		expect(parentChanged.mock.calls.length).toBe(2);
		expect(childChanged.mock.calls.length).toBe(0);
	});

	it('parent should be marked as mixed if some children are checked [cbg-72]', async () => {
		const view = await renderGroup();
		fireEvent.click(box('a'));
		expect(view.fixture.componentInstance.childChanged.mock.calls.length).toBe(1);
		expect(box('parent')).toHaveAttribute('aria-checked', 'mixed');
		expect(box('parent')).toHaveAttribute('data-indeterminate', '');
	});

	it('updates uncontrolled parent-enabled groups from child clicks without duplicate callbacks [cbg-73]', async () => {
		const change = vi.fn();
		await render(
			`<div brnCheckboxGroup [allValues]="allValues" (valueChange)="change($event)">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox value="a" data-testid="a" />
				<brn-checkbox value="b" data-testid="b" />
				<brn-checkbox value="c" data-testid="c" />
			</div>`,
			{ imports, componentProperties: { change, allValues } },
		);
		fireEvent.click(box('a'));
		expect(change.mock.calls.length).toBe(1);
		expect(change.mock.calls[0]?.[0]).toEqual(['a']);
		expect(box('parent')).toHaveAttribute('aria-checked', 'mixed');
		expect(box('a')).toHaveAttribute('aria-checked', 'true');
		expect(box('b')).toHaveAttribute('aria-checked', 'false');
		fireEvent.click(box('parent'));
		expect(change.mock.calls.length).toBe(2);
		expect(change.mock.calls[1]?.[0]).toEqual(['a', 'b', 'c']);
		expect(box('parent')).toHaveAttribute('aria-checked', 'true');
		for (const checkbox of children()) expect(checkbox).toHaveAttribute('aria-checked', 'true');
		fireEvent.click(box('parent'));
		expect(change.mock.calls.length).toBe(3);
		expect(change.mock.calls[2]?.[0]).toEqual([]);
		expect(box('parent')).toHaveAttribute('aria-checked', 'false');
		for (const checkbox of children()) expect(checkbox).toHaveAttribute('aria-checked', 'false');
	});

	it('should correctly initialize the values array [cbg-74]', async () => {
		await renderGroup(['a']);
		expect(box('parent')).toHaveAttribute('aria-checked', 'mixed');
		expect(box('a')).toHaveAttribute('aria-checked', 'true');
	});

	it('should update the values array when a child checkbox is clicked [cbg-75]', async () => {
		await renderGroup(['a']);
		expect(box('parent')).toHaveAttribute('aria-checked', 'mixed');
		for (const checkbox of children()) {
			if (checkbox !== box('a')) fireEvent.click(checkbox);
		}
		expect(box('parent')).toHaveAttribute('aria-checked', 'true');
	});

	it('should apply space-separated aria-controls attribute with child names [cbg-76]', async () => {
		await renderGroup();
		expect(box('parent')).toHaveAttribute('aria-controls', allValues.map((value) => box(value).id).join(' '));
		for (const checkbox of children()) expect(checkbox).not.toHaveAttribute('aria-controls');
	});

	it('keeps a custom child id in aria-controls [cbg-77, cbg-78]', async () => {
		await render(
			`<div brnCheckboxGroup [allValues]="['a']">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox id="custom" value="a" data-testid="a" />
			</div>`,
			{ imports },
		);
		expect(box('a')).toHaveAttribute('id', 'custom');
		expect(box('parent')).toHaveAttribute('aria-controls', 'custom');
	});

	it('does not read aria-controls ids off Object.prototype [cbg-80]', async () => {
		await render(
			`<div brnCheckboxGroup [allValues]="['a', 'constructor']">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox value="a" data-testid="a" />
			</div>`,
			{ imports },
		);
		expect(box('parent')).toHaveAttribute('aria-controls', box('a').id);
	});

	it('drops an unmounted child from aria-controls [cbg-81]', async () => {
		const view = await render(
			`<div brnCheckboxGroup [allValues]="allValues">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox value="a" data-testid="a" />
				@if (showB) { <brn-checkbox value="b" data-testid="b" /> }
			</div>`,
			{ imports, componentProperties: { allValues, showB: true } },
		);
		expect(box('parent')).toHaveAttribute('aria-controls', `${box('a').id} ${box('b').id}`);
		await view.rerender({ componentProperties: { allValues, showB: false } });
		expect(box('parent')).toHaveAttribute('aria-controls', box('a').id);
	});

	it('keeps both ids for checkboxes sharing a value and retains the survivor [cbg-82]', async () => {
		const view = await render(
			`<div brnCheckboxGroup [allValues]="allValues">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox value="a" data-testid="a" />
				<brn-checkbox value="b" data-testid="b" />
				@if (showSecondB) { <brn-checkbox value="b" data-testid="second-b" /> }
			</div>`,
			{ imports, componentProperties: { allValues, showSecondB: true } },
		);
		expect(box('parent')).toHaveAttribute('aria-controls', `${box('a').id} ${box('b').id} ${box('second-b').id}`);
		await view.rerender({ componentProperties: { allValues, showSecondB: false } });
		expect(box('parent')).toHaveAttribute('aria-controls', `${box('a').id} ${box('b').id}`);
	});

	it('does not select a child without an identifying value [cbg-83]', async () => {
		await render(
			`<div brnCheckboxGroup [allValues]="['a']">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox id="standalone" data-testid="no-value" />
				<brn-checkbox value="a" data-testid="a" />
			</div>`,
			{ imports },
		);
		fireEvent.click(box('parent'));
		expect(box('parent')).toHaveAttribute('aria-checked', 'true');
		expect(box('a')).toHaveAttribute('aria-checked', 'true');
		expect(box('no-value')).toHaveAttribute('aria-checked', 'false');
		expect(box('no-value')).toHaveAttribute('id', 'standalone');
		expect(box('parent')).toHaveAttribute('aria-controls', box('a').id);
	});

	it('preserves initial state if mixed when parent is clicked [cbg-84]', async () => {
		await renderGroup();
		const parent = box('parent');
		fireEvent.click(box('a'));
		expect(parent).toHaveAttribute('aria-checked', 'mixed');
		fireEvent.click(parent);
		for (const checkbox of children()) expect(checkbox).toHaveAttribute('aria-checked', 'true');
		fireEvent.click(parent);
		for (const checkbox of children()) expect(checkbox).toHaveAttribute('aria-checked', 'false');
		fireEvent.click(parent);
		expect(parent).toHaveAttribute('aria-checked', 'mixed');
		for (const checkbox of children()) {
			expect(checkbox).toHaveAttribute('aria-checked', checkbox === box('a') ? 'true' : 'false');
		}
	});

	it('lets a parent checkbox cancel a parent-enabled group change [cbg-85]', async () => {
		const change = vi.fn();
		const parentChange = vi.fn((details: Details<boolean>) => {
			details.cancel();
		});
		await render(
			`<div brnCheckboxGroup [allValues]="allValues" (valueChange)="change($event)">
				<brn-checkbox parent data-testid="parent" (checkedChangeDetails)="parentChange($event)" />
				<brn-checkbox value="a" data-testid="a" /><brn-checkbox value="b" data-testid="b" /><brn-checkbox value="c" data-testid="c" />
			</div>`,
			{ imports, componentProperties: { change, parentChange, allValues } },
		);
		fireEvent.click(box('parent'));
		expect(parentChange.mock.calls.length).toBe(1);
		expect(change.mock.calls.length).toBe(0);
		expect(box('parent')).toHaveAttribute('aria-checked', 'false');
		for (const checkbox of children()) expect(checkbox).toHaveAttribute('aria-checked', 'false');
	});

	it('lets a child checkbox cancel a parent-enabled group change [cbg-86]', async () => {
		const change = vi.fn();
		const childChange = vi.fn((details: Details<boolean>) => {
			details.cancel();
		});
		await render(
			`<div brnCheckboxGroup [allValues]="allValues" (valueChange)="change($event)">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox value="a" data-testid="a" (checkedChangeDetails)="childChange($event)" />
				<brn-checkbox value="b" /><brn-checkbox value="c" />
			</div>`,
			{ imports, componentProperties: { change, childChange, allValues } },
		);
		fireEvent.click(box('a'));
		expect(childChange.mock.calls.length).toBe(1);
		expect(change.mock.calls.length).toBe(0);
		expect(box('parent')).toHaveAttribute('aria-checked', 'false');
		expect(box('a')).toHaveAttribute('aria-checked', 'false');
	});

	it('does not advance the parent toggle cycle when the group cancels a parent change [cbg-87]', async () => {
		const change = vi.fn((details: Details<readonly string[]>) => {
			details.cancel();
		});
		await render(
			`<div brnCheckboxGroup [value]="['a']" [allValues]="allValues" (valueChangeDetails)="change($event)">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox value="a" /><brn-checkbox value="b" /><brn-checkbox value="c" />
			</div>`,
			{ imports, componentProperties: { change, allValues } },
		);
		fireEvent.click(box('parent'));
		fireEvent.click(box('parent'));
		expect(change).toHaveBeenCalledTimes(2);
		expect(change.mock.calls[0]?.[0].value).toEqual(allValues);
		expect(change.mock.calls[1]?.[0].value).toEqual(allValues);
	});

	it('does not pollute the parent snapshot when the group cancels a child change [cbg-88]', async () => {
		const change = vi.fn((details: Details<readonly string[]>) => {
			details.cancel();
		});
		await render(
			`<div brnCheckboxGroup [value]="allValues" [allValues]="allValues" (valueChangeDetails)="change($event)">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox value="a" data-testid="a" /><brn-checkbox value="b" /><brn-checkbox value="c" />
			</div>`,
			{ imports, componentProperties: { change, allValues } },
		);
		fireEvent.click(box('a'));
		fireEvent.click(box('parent'));
		expect(change).toHaveBeenCalledTimes(2);
		expect(change.mock.calls[0]?.[0].value).toEqual(['b', 'c']);
		expect(change.mock.calls[1]?.[0].value).toEqual([]);
	});

	it('cancel, then a different press: the canceled change leaves nothing behind', async () => {
		const asked: (readonly string[])[] = [];
		const change = (details: Details<readonly string[]>): void => {
			asked.push(details.value);
			if (asked.length === 1) details.cancel();
		};
		await render(
			`<div brnCheckboxGroup [defaultValue]="['a']" [allValues]="allValues" (valueChangeDetails)="change($event)">
				<brn-checkbox parent data-testid="parent" />
				<brn-checkbox value="a" /><brn-checkbox value="b" data-testid="b" /><brn-checkbox value="c" />
			</div>`,
			{ imports, componentProperties: { change, allValues } },
		);
		fireEvent.click(box('parent'));
		expect(box('parent')).toHaveAttribute('aria-checked', 'mixed');
		fireEvent.click(box('b'));
		fireEvent.click(box('parent'));
		fireEvent.click(box('parent'));
		fireEvent.click(box('parent'));
		expect(asked).toEqual([allValues, ['a', 'b'], allValues, [], ['a', 'b']]);
		expect(box('parent')).toHaveAttribute('aria-checked', 'mixed');
		expect(box('b')).toHaveAttribute('aria-checked', 'true');
	});

	it('handles unchecked disabled checkboxes [cbg-89]', async () => {
		await renderGroup([], true);
		fireEvent.click(box('parent'));
		expect(box('parent')).toHaveAttribute('aria-checked', 'mixed');
		expect(box('a')).toHaveAttribute('aria-checked', 'false');
		expect(box('b')).toHaveAttribute('aria-checked', 'true');
	});

	it('handles checked disabled checkboxes [cbg-90]', async () => {
		await renderGroup(['a'], true);
		fireEvent.click(box('parent'));
		expect(box('a')).toHaveAttribute('aria-checked', 'true');
		expect(box('b')).toHaveAttribute('aria-checked', 'true');
		fireEvent.click(box('parent'));
		expect(box('a')).toHaveAttribute('aria-checked', 'true');
		expect(box('b')).toHaveAttribute('aria-checked', 'false');
		fireEvent.click(box('parent'));
		expect(box('a')).toHaveAttribute('aria-checked', 'true');
		expect(box('b')).toHaveAttribute('aria-checked', 'true');
	});

	it('the parent emits the checked state its input took, as Base UI, also when it ends up mixed', async () => {
		const view = await renderGroup();
		const { parentChanged } = view.fixture.componentInstance;
		const parent = box('parent');
		fireEvent.click(box('a'));
		fireEvent.click(parent);
		expect(parent).toHaveAttribute('aria-checked', 'true');
		fireEvent.click(parent);
		expect(parent).toHaveAttribute('aria-checked', 'false');
		fireEvent.click(parent);
		expect(parent).toHaveAttribute('aria-checked', 'mixed');
		expect(parentChanged.mock.calls).toEqual([[true], [false], [true]]);
	});

	it('the parent emits checked when a disabled unchecked child keeps it mixed, as Base UI', async () => {
		const view = await renderGroup([], true);
		const { parentChanged } = view.fixture.componentInstance;
		fireEvent.click(box('parent'));
		expect(box('parent')).toHaveAttribute('aria-checked', 'mixed');
		expect(parentChanged.mock.calls).toEqual([[true]]);
	});

	it('the parent is asked, then the group, then the group emits, then the parent, also from inside the group handler', async () => {
		const order: string[] = [];
		const again = (value: readonly string[], parent: BrnCheckbox): void => {
			if (value.length === 1) parent.toggle();
		};
		await render(
			`<div
				brnCheckboxGroup
				[allValues]="['a', 'b']"
				(valueChangeDetails)="order.push('group details ' + $event.value)"
				(valueChange)="order.push('group ' + $event); again($event, parent)"
			>
				<brn-checkbox
					parent
					#parent="brnCheckbox"
					(checkedChangeDetails)="order.push('parent details')"
					(checkedChange)="order.push('parent ' + $event)"
				/>
				<brn-checkbox
					value="a"
					data-testid="a"
					(checkedChangeDetails)="order.push('a details')"
					(checkedChange)="order.push('a ' + $event)"
				/>
				<brn-checkbox value="b" />
			</div>`,
			{ imports, componentProperties: { order, again } },
		);
		fireEvent.click(box('a'));
		expect(order).toEqual([
			'a details',
			'group details a',
			'group a',
			'parent details',
			'group details a,b',
			'group a,b',
			'parent true',
			'a true',
		]);
	});

	it('a parent pressed from inside the group handler goes on from the change the handler heard', async () => {
		const seen: (readonly string[])[] = [];
		const again = (value: readonly string[], parent: BrnCheckbox): void => {
			seen.push(value);
			if (seen.length === PRESSES) parent.toggle();
		};
		await render(
			`<div brnCheckboxGroup [allValues]="['a', 'b', 'c']" (valueChange)="again($event, parent)">
				<brn-checkbox parent #parent="brnCheckbox" data-testid="parent" />
				<brn-checkbox value="a" data-testid="a" />
				<brn-checkbox value="b" data-testid="b" />
				<brn-checkbox value="c" />
			</div>`,
			{ imports, componentProperties: { again } },
		);
		fireEvent.click(box('a'));
		fireEvent.click(box('parent'));
		fireEvent.click(box('b'));
		expect(seen).toEqual([['a'], ['a', 'b', 'c'], ['a', 'c'], ['a', 'b', 'c']]);
		expect(box('parent')).toHaveAttribute('aria-checked', 'true');
	});

	it('a parent outside a group with allValues is an ordinary checkbox [ng-cb-14]', async () => {
		await render(
			`<div brnCheckboxGroup><brn-checkbox parent data-testid="parent" /><brn-checkbox value="a" data-testid="a" /></div>`,
			{
				imports,
			},
		);
		fireEvent.click(box('parent'));
		expect(box('parent')).toHaveAttribute('aria-checked', 'true');
		expect(box('a')).toHaveAttribute('aria-checked', 'false');
		expect(box('parent')).not.toHaveAttribute('aria-controls');
	});
});

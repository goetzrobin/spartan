import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrnToggle } from '@spartan-ng/brain/toggle-next';
import { fireEvent, render } from '@testing-library/angular';
import { BrnToggleGroup } from './brn-toggle-group';

@Component({
	imports: [BrnToggle, BrnToggleGroup],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-toggle-group [(value)]="value" [disabled]="disabled()" [multiple]="multiple()">
			<button brnToggle value="option-1">Option 1</button>
			<button brnToggle value="option-2">Option 2</button>
			<button brnToggle value="option-3">Option 3</button>
		</brn-toggle-group>
	`,
})
class BrnToggleGroupDirectiveSpec {
	public readonly value = signal<readonly string[] | undefined>(undefined);
	public readonly disabled = input(false);
	public readonly multiple = input(false);
}

@Component({
	imports: [BrnToggle, BrnToggleGroup],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-toggle-group [(value)]="value" [disabled]="disabled()" [multiple]="multiple()" [nullable]="false">
			<button brnToggle value="option-1">Option 1</button>
			<button brnToggle value="option-2">Option 2</button>
			<button brnToggle value="option-3">Option 3</button>
		</brn-toggle-group>
	`,
})
class BrnToggleGroupNonNullableSpec {
	public readonly value = signal<readonly string[] | undefined>(undefined);
	public readonly disabled = input(false);
	public readonly multiple = input(false);
}

@Component({
	imports: [BrnToggle, BrnToggleGroup, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-toggle-group [ngModel]="value()" [multiple]="multiple()">
			<button brnToggle value="option-1">Option 1</button>
			<button brnToggle value="option-2">Option 2</button>
			<button brnToggle value="option-3">Option 3</button>
		</brn-toggle-group>
	`,
})
class BrnToggleGroupDirectiveFormSpec {
	public readonly value = input<string | string[]>();
	public readonly multiple = input(false);
}

@Component({
	imports: [BrnToggle, BrnToggleGroup, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-toggle-group [formControl]="control">
			<button brnToggle value="option-1">Option 1</button>
			<button brnToggle value="option-2">Option 2</button>
		</brn-toggle-group>
	`,
})
class BrnToggleGroupReactiveFormSpec {
	public readonly control = new FormControl<string[] | null>(null);
}

describe('BrnToggleGroup: 1.x', () => {
	it('should allow only a single selected toggle button when type is single [old-tgg-1]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupDirectiveSpec);
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		const secondButton = buttons[1];
		if (!firstButton || !secondButton) throw new Error('missing button');

		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');

		fireEvent.click(secondButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'on');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should allow multiple selected toggle buttons when type is multiple [old-tgg-2]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupDirectiveSpec, { inputs: { multiple: true } });
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		const secondButton = buttons[1];
		if (!firstButton || !secondButton) throw new Error('missing button');

		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');

		fireEvent.click(secondButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'on');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should disable all toggle buttons when disabled is true [old-tgg-3]', async () => {
		const { getAllByRole } = await render(BrnToggleGroupDirectiveSpec, { inputs: { disabled: true } });
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('disabled');
		expect(buttons[1]).toHaveAttribute('disabled');
		expect(buttons[2]).toHaveAttribute('disabled');
	});

	it('should disable all toggle buttons when the form control is disabled [old-tgg-4]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupReactiveFormSpec);
		const buttons = getAllByRole('button');

		expect(buttons[0]).not.toHaveAttribute('disabled');

		fixture.componentInstance.control.disable();
		await fixture.whenStable();

		expect(buttons[0]).toHaveAttribute('disabled');
		expect(buttons[1]).toHaveAttribute('disabled');

		fixture.componentInstance.control.enable();
		await fixture.whenStable();

		expect(buttons[0]).not.toHaveAttribute('disabled');
		expect(buttons[1]).not.toHaveAttribute('disabled');
	});

	it('should initially select the button with the provided value (type = single) [old-tgg-5]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupDirectiveFormSpec, {
			inputs: { value: 'option-2' },
		});
		await fixture.whenStable();
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'on');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should initially select the buttons with the provided values (type = multiple) [old-tgg-6]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupDirectiveFormSpec, {
			inputs: { value: ['option-1', 'option-3'], multiple: true },
		});
		await fixture.whenStable();
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'on');
	});

	it('should initially select the button with the provided value (type = single) using ngModel [old-tgg-7]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupDirectiveFormSpec, {
			inputs: { value: ['option-2'] },
		});
		await fixture.whenStable();
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'on');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should initially select the buttons with the provided values (type = multiple) using ngModel [old-tgg-8]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupDirectiveFormSpec, {
			inputs: { value: ['option-1', 'option-3'], multiple: true },
		});
		await fixture.whenStable();
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'on');
	});

	it('should deselect a selected toggle when clicked again (type = single, nullable by default) [old-tgg-9]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupDirectiveSpec);
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		if (!firstButton) throw new Error('missing button');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should deselect the last selected toggle when clicked again (type = multiple, nullable by default) [old-tgg-10]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupDirectiveSpec, { inputs: { multiple: true } });
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		if (!firstButton) throw new Error('missing button');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should not deselect a selected toggle when nullable is false (type = single) [old-tgg-11]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupNonNullableSpec);
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		if (!firstButton) throw new Error('missing button');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should not deselect the last selected toggle when nullable is false (type = multiple) [old-tgg-12]', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupNonNullableSpec, { inputs: { multiple: true } });
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		if (!firstButton) throw new Error('missing button');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');

		fireEvent.click(firstButton);
		await fixture.whenStable();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('a click writes the group value to the model as an array, also when it is not multiple', async () => {
		const { getAllByRole, fixture } = await render(BrnToggleGroupDirectiveSpec);
		const [first] = getAllByRole('button');
		if (!first) throw new Error('missing button');

		fireEvent.click(first);
		await fixture.whenStable();
		expect(fixture.componentInstance.value()).toEqual(['option-1']);
		fireEvent.click(first);
		await fixture.whenStable();
		expect(fixture.componentInstance.value()).toEqual([]);
	});
});

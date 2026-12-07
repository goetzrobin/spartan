import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render } from '@testing-library/angular';
import { BrnToggleGroup } from './brn-toggle-group';
import { BrnToggleGroupItem } from './brn-toggle-item';

@Component({
	imports: [BrnToggleGroupItem, BrnToggleGroup],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-toggle-group [(value)]="value" [disabled]="disabled()" [type]="type()">
			<button brnToggleGroupItem value="option-1">Option 1</button>
			<button brnToggleGroupItem value="option-2">Option 2</button>
			<button brnToggleGroupItem value="option-3">Option 3</button>
		</brn-toggle-group>
	`,
})
class BrnToggleGroupDirectiveSpec {
	public readonly value? = model<string | string[]>();
	public readonly disabled = input(false);
	public readonly type = input('single');
}

@Component({
	imports: [BrnToggleGroupItem, BrnToggleGroup],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-toggle-group [(value)]="value" [disabled]="disabled()" [type]="type()" [nullable]="false">
			<button brnToggleGroupItem value="option-1">Option 1</button>
			<button brnToggleGroupItem value="option-2">Option 2</button>
			<button brnToggleGroupItem value="option-3">Option 3</button>
		</brn-toggle-group>
	`,
})
class BrnToggleGroupNonNullableSpec {
	public readonly value? = model<string | string[]>();
	public readonly disabled = input(false);
	public readonly type = input('single');
}

@Component({
	imports: [BrnToggleGroupItem, BrnToggleGroup, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-toggle-group [(ngModel)]="value" [type]="type()">
			<button brnToggleGroupItem value="option-1">Option 1</button>
			<button brnToggleGroupItem value="option-2">Option 2</button>
			<button brnToggleGroupItem value="option-3">Option 3</button>
		</brn-toggle-group>
	`,
})
class BrnToggleGroupDirectiveFormSpec {
	public readonly value = model<string | string[]>();
	public readonly type = input('single');
}

@Component({
	imports: [BrnToggleGroupItem, BrnToggleGroup, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-toggle-group [formControl]="control">
			<button brnToggleGroupItem value="option-1">Option 1</button>
			<button brnToggleGroupItem value="option-2">Option 2</button>
		</brn-toggle-group>
	`,
})
class BrnToggleGroupReactiveFormSpec {
	public readonly control = new FormControl<string | null>(null);
}

describe('BrnToggleGroupDirective', () => {
	it('should allow only a single selected toggle button when type is single [tgg-3]', async () => {
		const { getAllByRole } = await render(BrnToggleGroupDirectiveSpec);
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		const secondButton = buttons[1];
		if (!firstButton || !secondButton) throw new Error('missing button');

		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');

		await fireEvent.click(firstButton);
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');

		await fireEvent.click(secondButton);
		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'on');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should allow multiple selected toggle buttons when type is multiple [tgg-14]', async () => {
		const { getAllByRole, detectChanges } = await render(BrnToggleGroupDirectiveSpec, {
			inputs: {
				type: 'multiple',
			},
		});
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		const secondButton = buttons[1];
		if (!firstButton || !secondButton) throw new Error('missing button');

		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');

		await fireEvent.click(firstButton);
		detectChanges();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');

		await fireEvent.click(secondButton);
		detectChanges();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'on');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should disable all toggle buttons when disabled is true [tgg-9, ngtgg-44]', async () => {
		const { getAllByRole } = await render(BrnToggleGroupDirectiveSpec, {
			inputs: {
				disabled: true,
			},
		});
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('disabled');
		expect(buttons[1]).toHaveAttribute('disabled');
		expect(buttons[2]).toHaveAttribute('disabled');
	});

	it('should disable all toggle buttons when the form control is disabled [ngtgg-11, ngtgg-45]', async () => {
		const { getAllByRole, fixture, detectChanges } = await render(BrnToggleGroupReactiveFormSpec);
		const buttons = getAllByRole('button');

		expect(buttons[0]).not.toHaveAttribute('disabled');

		fixture.componentInstance.control.disable();
		detectChanges();

		expect(buttons[0]).toHaveAttribute('disabled');
		expect(buttons[1]).toHaveAttribute('disabled');

		fixture.componentInstance.control.enable();
		detectChanges();

		expect(buttons[0]).not.toHaveAttribute('disabled');
		expect(buttons[1]).not.toHaveAttribute('disabled');
	});

	it('should initially select the button with the provided value (type = single) [tgg-4]', async () => {
		const { getAllByRole, detectChanges } = await render(BrnToggleGroupDirectiveFormSpec, {
			inputs: {
				value: 'option-2',
			},
		});
		detectChanges();
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'on');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should initially select the buttons with the provided values (type = multiple) [tgg-8]', async () => {
		const { getAllByRole, detectChanges } = await render(BrnToggleGroupDirectiveFormSpec, {
			inputs: {
				value: ['option-1', 'option-3'],
				type: 'multiple',
			},
		});
		detectChanges();
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'on');
	});

	it('should initially select the button with the provided value (type = single) using ngModel [ngtgg-28]', async () => {
		const { getAllByRole, detectChanges } = await render(BrnToggleGroupDirectiveFormSpec, {
			inputs: {
				value: 'option-2',
			},
		});
		detectChanges();
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'on');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should initially select the buttons with the provided values (type = multiple) using ngModel [ngtgg-33]', async () => {
		const { getAllByRole, detectChanges } = await render(BrnToggleGroupDirectiveFormSpec, {
			inputs: {
				value: ['option-1', 'option-3'],
				type: 'multiple',
			},
		});
		detectChanges();
		const buttons = getAllByRole('button');

		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'on');
	});

	it('should deselect a selected toggle when clicked again (type = single, nullable by default) [ngtgg-17]', async () => {
		const { getAllByRole } = await render(BrnToggleGroupDirectiveSpec);
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		if (!firstButton) throw new Error('missing button');

		await fireEvent.click(firstButton);
		expect(buttons[0]).toHaveAttribute('data-state', 'on');

		await fireEvent.click(firstButton);
		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should deselect the last selected toggle when clicked again (type = multiple, nullable by default) [ngtgg-24]', async () => {
		const { getAllByRole, detectChanges } = await render(BrnToggleGroupDirectiveSpec, {
			inputs: {
				type: 'multiple',
			},
		});
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		if (!firstButton) throw new Error('missing button');

		await fireEvent.click(firstButton);
		detectChanges();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');

		await fireEvent.click(firstButton);
		detectChanges();
		expect(buttons[0]).toHaveAttribute('data-state', 'off');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should not deselect a selected toggle when nullable is false (type = single) [ng-tgg-1]', async () => {
		const { getAllByRole } = await render(BrnToggleGroupNonNullableSpec);
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		if (!firstButton) throw new Error('missing button');

		await fireEvent.click(firstButton);
		expect(buttons[0]).toHaveAttribute('data-state', 'on');

		await fireEvent.click(firstButton);
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});

	it('should not deselect the last selected toggle when nullable is false (type = multiple) [ngtgg-34, ng-tgg-2]', async () => {
		const { getAllByRole, detectChanges } = await render(BrnToggleGroupNonNullableSpec, {
			inputs: {
				type: 'multiple',
			},
		});
		const buttons = getAllByRole('button');
		const firstButton = buttons[0];
		if (!firstButton) throw new Error('missing button');

		await fireEvent.click(firstButton);
		detectChanges();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');

		await fireEvent.click(firstButton);
		detectChanges();
		expect(buttons[0]).toHaveAttribute('data-state', 'on');
		expect(buttons[1]).toHaveAttribute('data-state', 'off');
		expect(buttons[2]).toHaveAttribute('data-state', 'off');
	});
});

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { type BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnCheckboxImports } from '../index';

const imports = [...BrnCheckboxImports];
const allValues = ['a', 'b', 'c'];

function box(testId: string): HTMLElement {
	const button = screen.getByTestId(testId).querySelector<HTMLElement>('button[role="checkbox"]');
	if (button === null) throw new Error(`no checkbox in ${testId}`);
	return button;
}

function checkedValues(values: readonly string[] = allValues): readonly string[] {
	return values.filter((value) => box(value).getAttribute('aria-checked') === 'true');
}

function press(name: string): void {
	fireEvent.click(screen.getByRole('button', { name }));
}

@Component({
	selector: 'brn-test-parent-disabled-later',
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCheckboxGroup [value]="value()" (valueChange)="value.set($event)" [allValues]="allValues">
			<brn-checkbox parent data-testid="parent" />
			@for (v of allValues; track v) {
				<brn-checkbox [value]="v" [disabled]="v === disabledValue()" [attr.data-testid]="v" />
			}
		</div>
	`,
})
class DisabledLater {
	public readonly value = signal<readonly string[]>([]);
	public readonly disabledValue = signal<string | null>(null);
	public readonly allValues = allValues;
}

async function renderDisabledLater(initialValue: readonly string[]) {
	const view = await render(DisabledLater);
	view.fixture.componentInstance.value.set(initialValue);
	view.detectChanges();
	return view;
}

@Component({
	selector: 'brn-test-parent-enable-later',
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="enabled.set(true)">enable</button>
		<div brnCheckboxGroup [value]="value()" (valueChange)="value.set($event)" [allValues]="allValues">
			<brn-checkbox parent data-testid="parent" />
			<brn-checkbox value="a" data-testid="a" />
			<brn-checkbox value="b" data-testid="b" />
			<brn-checkbox value="c" data-testid="c" [disabled]="!enabled()" />
		</div>
	`,
})
class EnableLater {
	public readonly value = signal<readonly string[]>([]);
	public readonly enabled = signal(false);
	public readonly allValues = allValues;
}

@Component({
	selector: 'brn-test-parent-resized',
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="values.set(['a', 'b'])">shrink</button>
		<button type="button" (click)="values.set(allValues)">grow</button>
		<div brnCheckboxGroup [value]="value()" (valueChange)="value.set($event)" [allValues]="values()">
			<brn-checkbox parent data-testid="parent" />
			@for (v of values(); track v) {
				<brn-checkbox [value]="v" [attr.data-testid]="v" />
			}
		</div>
	`,
})
class Resized {
	public readonly value = signal<readonly string[]>([]);
	public readonly values = signal<readonly string[]>([]);
	public readonly allValues = allValues;
}

async function renderResized(values: readonly string[]) {
	const view = await render(Resized);
	view.fixture.componentInstance.values.set(values);
	view.fixture.componentInstance.value.set(values);
	view.detectChanges();
	return view;
}

@Component({
	selector: 'brn-test-parent-canceling',
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="canceling.set(!canceling())">toggle canceling</button>
		<div
			brnCheckboxGroup
			[value]="value()"
			(valueChangeDetails)="details($event)"
			(valueChange)="value.set($event)"
			[allValues]="allValues"
		>
			<brn-checkbox parent data-testid="parent" />
			<brn-checkbox value="a" data-testid="a" />
			<brn-checkbox value="b" data-testid="b" />
			<brn-checkbox value="c" data-testid="c" />
		</div>
	`,
})
class Canceling {
	public readonly value = signal<readonly string[]>(['a']);
	public readonly canceling = signal(false);
	public readonly allValues = allValues;

	public details(details: BrnFormControlChangeDetails<readonly string[]>): void {
		if (this.canceling()) details.cancel();
	}
}

function uncontrolled(defaultValue: string, extra = '') {
	return `<div brnCheckboxGroup [defaultValue]="${defaultValue}" [allValues]="allValues" (valueChange)="change($event)">
		<brn-checkbox parent data-testid="parent" />
		<brn-checkbox value="a" data-testid="a" />
		<brn-checkbox value="b" data-testid="b" />
		<brn-checkbox value="c" data-testid="c" ${extra} />
	</div>`;
}

describe('BrnCheckboxGroup parent cycle, Base UI useCheckboxGroupParent', () => {
	it('returns to the mixed value in its original order [cbg-92]', async () => {
		const change = vi.fn();
		await render(uncontrolled(`['c', 'a']`), { imports, componentProperties: { change, allValues } });
		fireEvent.click(box('parent'));
		expect(change.mock.lastCall?.[0]).toEqual(allValues);
		fireEvent.click(box('parent'));
		expect(change.mock.lastCall?.[0]).toEqual([]);
		fireEvent.click(box('parent'));
		expect(change.mock.lastCall?.[0]).toEqual(['c', 'a']);
	});

	it('[data-dirty] is removed when the parent checkbox returns to the initial value [cbg-91]', async () => {
		await render(
			`<div brnField name="fruits">
				<div brnCheckboxGroup [defaultValue]="['banana', 'apple']" [allValues]="['apple', 'banana', 'cherry']">
					<brn-checkbox parent data-testid="parent" />
					<div brnFieldItem><brn-checkbox value="apple" /></div>
					<div brnFieldItem><brn-checkbox value="banana" /></div>
					<div brnFieldItem><brn-checkbox value="cherry" /></div>
				</div>
			</div>`,
			{ imports: [...imports, ...BrnFieldImports] },
		);
		const group = screen.getByRole('group');
		fireEvent.click(box('parent'));
		fireEvent.click(box('parent'));
		expect(group).toHaveAttribute('data-dirty', '');
		fireEvent.click(box('parent'));
		expect(group).not.toHaveAttribute('data-dirty');
	});

	describe('child disabled after the parent was clicked', () => {
		it('keeps it checked when it was disabled after checking all [cbg-93]', async () => {
			const view = await renderDisabledLater([]);
			fireEvent.click(box('parent'));
			expect(checkedValues()).toEqual(allValues);
			view.fixture.componentInstance.disabledValue.set('a');
			view.detectChanges();
			fireEvent.click(box('parent'));
			expect(checkedValues()).toEqual(['a']);
		});

		it('keeps it unchecked when it was disabled after unchecking all [cbg-94]', async () => {
			const view = await renderDisabledLater(['a']);
			fireEvent.click(box('parent'));
			fireEvent.click(box('parent'));
			expect(checkedValues()).toEqual([]);
			view.fixture.componentInstance.disabledValue.set('a');
			view.detectChanges();
			fireEvent.click(box('parent'));
			expect(checkedValues()).toEqual(['b', 'c']);
		});

		it('returns to the mixed value around it [cbg-95]', async () => {
			const view = await renderDisabledLater(['a']);
			fireEvent.click(box('parent'));
			expect(checkedValues()).toEqual(allValues);
			view.fixture.componentInstance.disabledValue.set('b');
			view.detectChanges();
			fireEvent.click(box('parent'));
			expect(checkedValues()).toEqual(['b']);
			fireEvent.click(box('parent'));
			expect(checkedValues()).toEqual(['a', 'b']);
		});
	});

	it('checks every child once a child is enabled after checking all from an empty group [cbg-96]', async () => {
		await render(EnableLater);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(['a', 'b']);
		press('enable');
		expect(box('c')).not.toHaveAttribute('data-disabled');
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(allValues);
	});

	it('checks every remaining child after unchecking all and the list shrinks [cbg-97]', async () => {
		await renderResized(allValues);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual([]);
		press('shrink');
		expect(screen.queryByTestId('c')).toBeNull();
		fireEvent.click(box('parent'));
		expect(box('parent')).toHaveAttribute('aria-checked', 'true');
		expect(checkedValues(['a', 'b'])).toEqual(['a', 'b']);
	});

	it('checks every child after unchecking all and the list grows [cbg-98]', async () => {
		await renderResized(['a', 'b']);
		fireEvent.click(box('parent'));
		expect(checkedValues(['a', 'b'])).toEqual([]);
		press('grow');
		expect(checkedValues()).toEqual([]);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(allValues);
	});

	it('unchecks every child once a disabled checked child is enabled after checking all [cbg-99]', async () => {
		const enabled = signal(false);
		await render(
			`<button type="button" (click)="enabled.set(true)">enable</button>${uncontrolled(`['c']`, '[disabled]="!enabled()"')}`,
			{ imports, componentProperties: { enabled, change: vi.fn(), allValues } },
		);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(allValues);
		press('enable');
		expect(box('c')).not.toHaveAttribute('data-disabled');
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual([]);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(['c']);
	});

	it('cycles an uncontrolled group through all, none and the mixed value [cbg-100]', async () => {
		await render(uncontrolled(`['a']`), { imports, componentProperties: { change: vi.fn(), allValues } });
		expect(box('parent')).toHaveAttribute('aria-checked', 'mixed');
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(allValues);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual([]);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(['a']);
	});

	it('checks every child after a child is checked and unchecked following a full cycle [cbg-101]', async () => {
		await render(uncontrolled(`['a']`), { imports, componentProperties: { change: vi.fn(), allValues } });
		fireEvent.click(box('parent'));
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual([]);
		fireEvent.click(box('b'));
		fireEvent.click(box('b'));
		expect(checkedValues()).toEqual([]);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(allValues);
	});

	it('returns to the mixed value after a child change is canceled [cbg-102]', async () => {
		await render(Canceling);
		fireEvent.click(box('parent'));
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual([]);
		press('toggle canceling');
		fireEvent.click(box('b'));
		expect(checkedValues()).toEqual([]);
		press('toggle canceling');
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(['a']);
	});
});

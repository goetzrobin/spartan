import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnCheckboxImports } from '../index';

const imports = [...BrnCheckboxImports];
const allValues = ['a', 'b', 'c'];
const nestedValues = ['n1', 'n2'];
const leaves = ['x', 'y', 'n1', 'n2'];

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
	selector: 'brn-test-parent-forced',
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="indeterminate.set(true)">force</button>
		<button type="button" (click)="indeterminate.set(false)">unforce</button>
		<div brnCheckboxGroup [value]="value()" (valueChange)="value.set($event)" [allValues]="allValues">
			<brn-checkbox parent [indeterminate]="indeterminate()" data-testid="parent" />
			@for (v of allValues; track v) {
				<brn-checkbox [value]="v" [disabled]="v === disabledValue()" [attr.data-testid]="v" />
			}
		</div>
	`,
})
class Forced {
	public readonly value = signal<readonly string[]>([]);
	public readonly indeterminate = signal(false);
	public readonly disabledValue = signal<string | null>(null);
	public readonly allValues = allValues;
}

async function renderForced(disabledValue: string | null = null) {
	const view = await render(Forced);
	view.fixture.componentInstance.disabledValue.set(disabledValue);
	view.detectChanges();
	return view;
}

function cycleToNone(): HTMLElement {
	const parent = box('parent');
	fireEvent.click(box('a'));
	fireEvent.click(parent);
	expect(checkedValues()).toEqual(allValues);
	fireEvent.click(parent);
	expect(checkedValues()).toEqual([]);
	press('force');
	expect(parent).toHaveAttribute('aria-checked', 'mixed');
	return parent;
}

@Component({
	selector: 'brn-test-parent-nested',
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCheckboxGroup [value]="outer()" (valueChange)="outerChanged($event)" [allValues]="['x', 'nested', 'y']">
			<brn-checkbox parent [indeterminate]="partial()" data-testid="outer-parent" />
			<brn-checkbox value="x" data-testid="x" />
			<brn-checkbox value="y" data-testid="y" />
			<div brnCheckboxGroup [value]="nested()" (valueChange)="nestedChanged($event)" [allValues]="nestedValues">
				<brn-checkbox parent data-testid="nested-parent" />
				<brn-checkbox value="n1" data-testid="n1" />
				<brn-checkbox value="n2" data-testid="n2" />
			</div>
		</div>
	`,
})
class Nested {
	public readonly outer = signal<readonly string[]>([]);
	public readonly nested = signal<readonly string[]>([]);
	public readonly nestedValues = nestedValues;
	public readonly partial = computed(() => this.nested().length > 0 && this.nested().length !== nestedValues.length);

	public outerChanged(value: readonly string[]): void {
		if (value.includes('nested')) this.nested.set(nestedValues);
		else if (this.nested().length === nestedValues.length) this.nested.set([]);
		this.outer.set(value);
	}

	public nestedChanged(value: readonly string[]): void {
		const outer = this.outer();
		this.outer.set(
			value.length === nestedValues.length ? [...new Set([...outer, 'nested'])] : outer.filter((v) => v !== 'nested'),
		);
		this.nested.set(value);
	}
}

describe('BrnCheckboxGroup parent forced indeterminate, Base UI CheckboxRoot grouped parent', () => {
	it('returns to the mixed value once no longer forced after a full cycle [cb-109]', async () => {
		await renderForced();
		const parent = cycleToNone();
		press('unforce');
		expect(parent).toHaveAttribute('aria-checked', 'false');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['a']);
	});

	it('checks every child while forced indeterminate after a full cycle [cb-110]', async () => {
		await renderForced();
		const parent = cycleToNone();
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
	});

	it('keeps the cycle when forced indeterminate while already mixed [cb-111]', async () => {
		await renderForced('a');
		const parent = box('parent');
		fireEvent.click(box('b'));
		fireEvent.click(parent);
		expect(parent).toHaveAttribute('aria-checked', 'mixed');
		expect(checkedValues()).toEqual(['b', 'c']);
		press('force');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
	});
});

const nestedCases = [
	{
		name: 'outer parent returns to the value set by the nested parent',
		clicked: ['nested-parent'],
		before: ['n1', 'n2'],
		expected: [leaves, [], ['n1', 'n2']],
	},
	{
		name: 'outer parent checks all after a nested child is unchecked twice',
		clicked: ['outer-parent', 'n1', 'outer-parent', 'n1'],
		before: ['x', 'y', 'n2'],
		expected: [leaves],
	},
	{
		name: 'outer parent returns to its mixed value after a nested child is unchecked and checked',
		clicked: ['x', 'outer-parent', 'n1', 'n1'],
		before: leaves,
		expected: [[], ['x']],
	},
	{
		name: 'outer parent checks all after a nested child is checked following a full cycle',
		clicked: ['x', 'outer-parent', 'outer-parent', 'n1'],
		before: ['n1'],
		expected: [leaves, [], leaves],
	},
];

describe('BrnCheckboxGroup nested group, Base UI useCheckboxGroupParent', () => {
	for (const { name, clicked, before, expected } of nestedCases) {
		it(`${name} [cbg-119]`, async () => {
			await render(Nested);
			for (const id of clicked) fireEvent.click(box(id));
			expect(checkedValues(leaves)).toEqual(before);
			for (const checked of expected) {
				fireEvent.click(box('outer-parent'));
				expect(checkedValues(leaves)).toEqual(checked);
			}
		});
	}
});

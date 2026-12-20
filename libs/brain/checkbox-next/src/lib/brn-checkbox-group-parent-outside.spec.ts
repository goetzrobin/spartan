import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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

function checkedValues(): readonly string[] {
	return allValues.filter((value) => box(value).getAttribute('aria-checked') === 'true');
}

function press(name: string): void {
	fireEvent.click(screen.getByRole('button', { name }));
}

@Component({
	selector: 'brn-test-parent-outside',
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="ignoring.set(!ignoring())">toggle ignoring</button>
		<button type="button" (click)="value.set(outsideValue())">set outside</button>
		<button type="button" (click)="indeterminate.set(!indeterminate())">toggle indeterminate</button>
		<button type="button" (click)="value.set(otherOutsideValue())">set other outside</button>
		<button type="button" (click)="value.set([])">clear outside</button>
		<button type="button" (click)="canceling.set(!canceling())">toggle canceling</button>
		<button type="button" (click)="enabled.set(true)">enable all</button>
		<div
			brnCheckboxGroup
			[value]="value()"
			(valueChangeDetails)="details($event)"
			(valueChange)="changed($event)"
			[allValues]="allValues"
		>
			<brn-checkbox parent [indeterminate]="indeterminate()" data-testid="parent" />
			@for (v of allValues; track v) {
				<brn-checkbox [value]="v" [disabled]="disabled(v)" [attr.data-testid]="v" />
			}
		</div>
	`,
})
class Outside {
	public readonly outsideValue = signal<readonly string[]>([]);
	public readonly otherOutsideValue = signal<readonly string[]>([]);
	public readonly disabledValues = signal<readonly string[]>([]);
	public readonly keepDisabled = signal<string | null>(null);
	public readonly value = signal<readonly string[]>([]);
	public readonly canceling = signal(false);
	public readonly ignoring = signal(false);
	public readonly enabled = signal(false);
	public readonly indeterminate = signal(false);
	public readonly allValues = allValues;

	public disabled(v: string): boolean {
		return this.disabledValues().includes(v) && (!this.enabled() || v === this.keepDisabled());
	}

	public details(details: BrnFormControlChangeDetails<readonly string[]>): void {
		if (this.canceling()) details.cancel();
	}

	public changed(value: readonly string[]): void {
		if (!this.ignoring()) this.value.set(value);
	}
}

interface Props {
	readonly outsideValue?: readonly string[];
	readonly otherOutsideValue?: readonly string[];
	readonly disabledValues?: readonly string[];
	readonly keepDisabled?: string;
}

async function renderOutside(props: Props = {}) {
	const view = await render(Outside);
	const app = view.fixture.componentInstance;
	app.outsideValue.set(props.outsideValue ?? []);
	app.otherOutsideValue.set(props.otherOutsideValue ?? []);
	app.disabledValues.set(props.disabledValues ?? []);
	app.keepDisabled.set(props.keepDisabled ?? null);
	view.detectChanges();
	return view;
}

describe('BrnCheckboxGroup parent, value changed from outside, Base UI useCheckboxGroupParent', () => {
	it.each([
		{ name: 'with nothing clicked', clicked: [], before: [], outsideValue: ['a'] },
		{ name: 'after another child was clicked', clicked: ['a'], before: ['a'], outsideValue: ['b'] },
		{ name: 'after the parent checked all', clicked: ['a', 'parent'], before: allValues, outsideValue: ['b'] },
		{ name: 'after the parent unchecked all', clicked: ['a', 'parent', 'parent'], before: [], outsideValue: ['b'] },
	])('returns to a mixed value set $name [cbg-103]', async ({ clicked, before, outsideValue }) => {
		await renderOutside({ outsideValue });
		const parent = box('parent');
		for (const id of clicked) fireEvent.click(box(id));
		expect(checkedValues()).toEqual(before);
		press('set outside');
		expect(parent).toHaveAttribute('aria-checked', 'mixed');
		expect(checkedValues()).toEqual(outsideValue);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
		fireEvent.click(parent);
		expect(parent).toHaveAttribute('aria-checked', 'mixed');
		expect(checkedValues()).toEqual(outsideValue);
	});

	it('unchecks every child after all of them were checked from outside [cbg-104]', async () => {
		await renderOutside({ outsideValue: allValues });
		const parent = box('parent');
		fireEvent.click(box('a'));
		expect(parent).toHaveAttribute('aria-checked', 'mixed');
		press('set outside');
		expect(parent).toHaveAttribute('aria-checked', 'true');
		expect(checkedValues()).toEqual(allValues);
		fireEvent.click(parent);
		expect(parent).toHaveAttribute('aria-checked', 'false');
		expect(checkedValues()).toEqual([]);
	});

	it('keeps the cycle when the same values are set from outside in another order [cbg-105]', async () => {
		await renderOutside({ outsideValue: ['c', 'b', 'a'] });
		const parent = box('parent');
		fireEvent.click(box('a'));
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
		press('set outside');
		expect(parent).toHaveAttribute('aria-checked', 'true');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['a']);
	});

	it('returns to the second of two mixed values set from outside [cbg-106]', async () => {
		await renderOutside({ outsideValue: ['b'], otherOutsideValue: ['c'] });
		const parent = box('parent');
		fireEvent.click(box('a'));
		fireEvent.click(parent);
		press('set outside');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
		press('set other outside');
		expect(checkedValues()).toEqual(['c']);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['c']);
	});

	it('keeps a disabled child checked from outside while toggling the others [cbg-107]', async () => {
		await renderOutside({ outsideValue: ['c'], disabledValues: ['b', 'c'] });
		const parent = box('parent');
		press('set outside');
		expect(checkedValues()).toEqual(['c']);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['a', 'c']);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['c']);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['a', 'c']);
	});

	it('checks every child once a child is enabled after checking all around a disabled checked one [cbg-108]', async () => {
		await renderOutside({ outsideValue: ['a'], disabledValues: ['a', 'c'], keepDisabled: 'a' });
		const parent = box('parent');
		press('set outside');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['a', 'b']);
		press('enable all');
		expect(box('c')).not.toHaveAttribute('data-disabled');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
	});

	it('does not return to a mixed value that was cleared from outside [cbg-109]', async () => {
		await renderOutside();
		const parent = box('parent');
		fireEvent.click(box('a'));
		expect(checkedValues()).toEqual(['a']);
		press('clear outside');
		expect(checkedValues()).toEqual([]);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
	});

	it('treats an outside value after a canceled change as a new mixed value [cbg-110]', async () => {
		await renderOutside({ outsideValue: ['b'] });
		const parent = box('parent');
		fireEvent.click(box('a'));
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
		press('toggle canceling');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
		press('toggle canceling');
		press('set outside');
		expect(checkedValues()).toEqual(['b']);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['b']);
	});

	it('treats an outside value after an ignored change as a new mixed value [cbg-111]', async () => {
		await renderOutside({ outsideValue: ['b'] });
		const parent = box('parent');
		press('toggle ignoring');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
		press('toggle ignoring');
		press('set outside');
		expect(checkedValues()).toEqual(['b']);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(allValues);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['b']);
	});

	it('keeps the mixed value when a forced indeterminate change is canceled [cbg-112]', async () => {
		await renderOutside();
		const parent = box('parent');
		fireEvent.click(box('a'));
		fireEvent.click(parent);
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
		press('toggle indeterminate');
		expect(parent).toHaveAttribute('aria-checked', 'mixed');
		press('toggle canceling');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual([]);
		press('toggle canceling');
		press('toggle indeterminate');
		expect(parent).toHaveAttribute('aria-checked', 'false');
		fireEvent.click(parent);
		expect(checkedValues()).toEqual(['a']);
	});
});

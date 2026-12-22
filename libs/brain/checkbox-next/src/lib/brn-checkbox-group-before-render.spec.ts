import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BRN_FORM_CONTROL, type BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BrnCheckboxImports } from '../index';

type Values = readonly string[];

@Component({
	selector: 'brn-test-parent-before-render',
	imports: [BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCheckboxGroup [defaultValue]="['a']" [allValues]="allValues" (valueChange)="emitted.push($event)">
			<brn-checkbox parent data-testid="parent" />
			@for (v of allValues; track v) {
				<brn-checkbox [value]="v" [attr.data-testid]="v" />
			}
		</div>
	`,
})
class ParentBeforeRender {
	public readonly allValues = ['a', 'b', 'c'];
	public readonly emitted: Values[] = [];
}

@Component({
	selector: 'brn-test-controlled-before-render',
	imports: [BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #group brnCheckboxGroup [value]="[]" (valueChange)="emitted.push($event)">
			<brn-checkbox value="x" data-testid="x" (checkedChange)="checked.push($event)" />
			<brn-checkbox value="y" data-testid="y" />
		</div>
	`,
})
class ControlledBeforeRender {
	public readonly checked: boolean[] = [];
	public readonly emitted: Values[] = [];
	private readonly _group = viewChild.required<unknown, BrnFormControlRef<Values>>('group', {
		read: BRN_FORM_CONTROL,
	});

	public setValue(value: Values): void {
		this._group().setValue(value);
	}
}

async function rendered<T>(component: new () => T) {
	const fixture = TestBed.createComponent(component);
	await fixture.whenStable();
	const host = fixture.nativeElement as HTMLElement;
	const click = (testId: string) => {
		const box = host.querySelector<HTMLElement>(`[data-testid="${testId}"] button[role="checkbox"]`);
		if (box === null) throw new Error(`no checkbox in ${testId}`);
		box.click();
	};
	return { fixture, click, test: fixture.componentInstance };
}

describe('BrnCheckboxGroup changed more than once before a render', () => {
	it('emits every step of the parent cycle, also one that leaves the parent unchecked', async () => {
		const { fixture, click, test } = await rendered(ParentBeforeRender);
		click('parent');
		await fixture.whenStable();
		click('parent');
		await fixture.whenStable();
		click('parent');
		click('parent');
		expect(test.emitted).toEqual([['a', 'b', 'c'], [], ['a'], ['a', 'b', 'c']]);
	});

	it('known gap: a member changed before the render builds on the rendered value, so the member before it is lost', async () => {
		const { click, test } = await rendered(ControlledBeforeRender);
		click('x');
		click('y');
		click('x');
		expect(test.emitted).toEqual([['x'], ['y'], ['x']]);
	});

	it('emits a member again after the group was given its value', async () => {
		const { click, test } = await rendered(ControlledBeforeRender);
		click('x');
		test.setValue([]);
		click('x');
		expect(test.emitted).toEqual([['x'], ['x']]);
	});

	it('emits the same change once, on the member and on the group', async () => {
		const { click, test } = await rendered(ControlledBeforeRender);
		click('x');
		click('x');
		expect(test.emitted).toEqual([['x']]);
		expect(test.checked).toEqual([true]);
	});
});

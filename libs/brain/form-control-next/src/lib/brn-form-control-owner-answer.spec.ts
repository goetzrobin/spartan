import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFormControl } from './brn-form-control';
import { BRN_FORM_CONTROL, type BrnFormControlRef, provideBrnFormControl } from './brn-form-control-token';
import type { BrnEqualProposal } from './model/brn-form-control-model';

const equalProposal = signal<BrnEqualProposal>('reported');

@Component({
	selector: 'brn-test-controlled',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-controlled-',
			equalProposal,
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, inputs: ['value'], outputs: ['valueChange'] }],
	template: '',
})
class TestControlled {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
}

@Component({
	selector: 'brn-test-parent',
	imports: [TestControlled],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-controlled [value]="value()" (valueChange)="changed($event)" />
	`,
})
class TestParent {
	public readonly value = signal('a');
	public readonly emitted: string[] = [];
	public readonly apply = signal(true);

	protected changed(value: string): void {
		this.emitted.push(value);
		if (this.apply()) this.value.set(value);
	}
}

async function renderParent(answer: BrnEqualProposal, apply: boolean) {
	equalProposal.set(answer);
	const fixture = TestBed.createComponent(TestParent);
	const parent = fixture.componentInstance;
	parent.apply.set(apply);
	await fixture.whenStable();
	const { control } = fixture.debugElement.children[0]?.componentInstance as TestControlled;
	const settled: boolean[] = [];
	const propose = (value: string) => {
		control.propose(value, 'none', null, (taken) => settled.push(taken));
	};
	return { parent, control, propose, settled, rendered: () => fixture.whenStable() };
}

describe('BrnFormControl with a controlled value', () => {
	it('emits the way back when it is proposed before the parent has applied the change', async () => {
		const { parent, control, propose, settled, rendered } = await renderParent('reported', true);
		propose('b');
		propose('a');
		expect(parent.emitted).toEqual(['b', 'a']);
		await rendered();
		expect(control.value()).toBe('a');
		expect(settled).toEqual([true, true]);
	});

	it('does not emit the same change twice before the parent has applied it', async () => {
		const { parent, control, propose, rendered } = await renderParent('reported', true);
		propose('b');
		propose('b');
		expect(parent.emitted).toEqual(['b']);
		await rendered();
		expect(control.value()).toBe('b');
	});

	it('emits a change again after a parent refused it by keeping its value', async () => {
		const { parent, control, propose, rendered } = await renderParent('reported', false);
		propose('b');
		await rendered();
		expect(control.value()).toBe('a');
		propose('b');
		expect(parent.emitted).toEqual(['b', 'b']);
	});

	it('compares with the old value when the parent applies the change later than the next render', async () => {
		const { parent, control, propose, settled, rendered } = await renderParent('reported', false);
		propose('b');
		await rendered();
		propose('a');
		expect(parent.emitted).toEqual(['b']);
		expect(settled).toEqual([true, true]);
		parent.value.set('b');
		await rendered();
		expect(control.value()).toBe('b');
	});
});

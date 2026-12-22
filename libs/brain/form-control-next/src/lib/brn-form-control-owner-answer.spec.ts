import { ChangeDetectionStrategy, Component, type ComponentRef, inject, signal, ViewContainerRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFormControl } from './brn-form-control';
import { BRN_FORM_CONTROL, type BrnFormControlRef, provideBrnFormControl } from './brn-form-control-token';
import type { BrnEqualProposal, BrnFormControlOutcome } from './model/brn-form-control-model';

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
	public readonly changes = inject<BrnFormControl<string>>(BrnFormControl).valueChange;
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

@Component({ selector: 'brn-test-container', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class TestContainer {
	public readonly container = inject(ViewContainerRef);
}

async function renderParent(answer: BrnEqualProposal, apply: boolean) {
	equalProposal.set(answer);
	const fixture = TestBed.createComponent(TestParent);
	const parent = fixture.componentInstance;
	parent.apply.set(apply);
	await fixture.whenStable();
	const { control } = fixture.debugElement.children[0]?.componentInstance as TestControlled;
	const settled: BrnFormControlOutcome[] = [];
	const propose = (value: string) => {
		control.propose(value, 'none', null, (outcome) => settled.push(outcome));
	};
	return { parent, control, propose, settled, rendered: () => fixture.whenStable() };
}

describe('BrnFormControl with a controlled value', () => {
	const answers = ['reported', 'refused'] as const;

	it.each(answers)('emits the way back before the parent has applied the change (%s)', async (answer) => {
		const { parent, control, propose, settled, rendered } = await renderParent(answer, true);
		propose('b');
		propose('a');
		expect(parent.emitted).toEqual(['b', 'a']);
		await rendered();
		expect(control.value()).toBe('a');
		expect(settled).toEqual(['emitted', 'emitted']);
	});

	it.each(answers)('does not emit a change twice before the parent has applied it (%s)', async (answer) => {
		const { parent, control, propose, settled, rendered } = await renderParent(answer, true);
		propose('b');
		propose('b');
		expect(parent.emitted).toEqual(['b']);
		expect(settled).toEqual(['emitted', 'repeated']);
		await rendered();
		expect(control.value()).toBe('b');
	});

	it.each(answers)('emits a change again after a parent kept its value (%s)', async (answer) => {
		const { parent, control, propose, rendered } = await renderParent(answer, false);
		propose('b');
		await rendered();
		expect(control.value()).toBe('a');
		propose('b');
		expect(parent.emitted).toEqual(['b', 'b']);
	});

	it.each(answers)('waits for one render only, also when the asker throws (%s)', async (answer) => {
		const { parent, control, propose, rendered } = await renderParent(answer, false);
		expect(() => {
			control.propose('b', 'none', null, () => {
				throw new Error('asker failed');
			});
		}).toThrow('asker failed');
		await rendered();
		propose('b');
		expect(parent.emitted).toEqual(['b', 'b']);
	});

	it.each(answers)(
		'compares with the old value when the parent applies a change after the render (%s)',
		async (answer) => {
			const { parent, control, propose, settled, rendered } = await renderParent(answer, false);
			propose('b');
			await rendered();
			propose('a');
			expect(parent.emitted).toEqual(['b']);
			expect(settled).toEqual(['emitted', 'equal']);
			parent.value.set('b');
			await rendered();
			expect(control.value()).toBe('b');
		},
	);

	it.each([true, false])(
		'is destroyed by the listener of its change without an error (controlled: %s)',
		(controlled) => {
			equalProposal.set('refused');
			const fixture = TestBed.createComponent(TestContainer);
			fixture.detectChanges();
			const ref: ComponentRef<TestControlled> = fixture.componentInstance.container.createComponent(TestControlled);
			if (controlled) ref.setInput('value', 'a');
			fixture.detectChanges();
			const { control, changes } = ref.instance;
			const settled = vi.fn();
			changes.subscribe(() => {
				ref.destroy();
			});
			expect(() => {
				control.propose('b', 'none', null, settled);
			}).not.toThrow();
			expect(settled.mock.calls).toEqual([['emitted']]);
			control.propose('c', 'none', null, settled);
			expect(settled.mock.calls).toEqual([['emitted'], ['refused']]);
		},
	);
});

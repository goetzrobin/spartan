import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render } from '@testing-library/angular';
import { BrnFormControl } from './brn-form-control';
import { BRN_FORM_CONTROL, type BrnFormControlRef, provideBrnFormControl } from './brn-form-control-token';
import type { BrnEqualProposal } from './model/brn-form-control-model';

const answers = { equal: vi.fn<() => BrnEqualProposal>() };

@Component({
	selector: 'brn-test-equal',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-equal-',
			equalProposal: () => answers.equal(),
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, outputs: ['valueChange', 'valueChangeDetails'] }],
	template: '',
})
class TestEqual {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
}

async function renderEqual(answer: BrnEqualProposal) {
	answers.equal.mockReturnValue(answer);
	const form = new FormControl('a');
	const reported: (string | null)[] = [];
	form.valueChanges.subscribe((value) => reported.push(value));
	const changed = vi.fn();
	const detailed = vi.fn();
	const settled = vi.fn();
	const view = await render(
		`<brn-test-equal [formControl]="form" (valueChange)="changed($event)" (valueChangeDetails)="detailed($event.value)" />`,
		{ imports: [TestEqual, ReactiveFormsModule], componentProperties: { form, changed, detailed } },
	);
	const { control } = view.fixture.debugElement.query((node) => node.name === 'brn-test-equal')
		.componentInstance as TestEqual;
	return { control, reported, changed, detailed, settled };
}

describe('BrnFormControl equal proposals', () => {
	it('reports an equal value to the form without announcing or emitting it', async () => {
		const { control, reported, changed, detailed, settled } = await renderEqual('reported');
		control.propose('a', 'item-press', null, settled);
		expect(reported).toEqual(['a']);
		expect(settled.mock.calls).toEqual([[true]]);
		expect(changed).not.toHaveBeenCalled();
		expect(detailed).not.toHaveBeenCalled();
	});

	it('announces a value that is not equal, whatever the answer to an equal one is', async () => {
		const { control, reported, changed, detailed } = await renderEqual('reported');
		control.propose('b', 'item-press', null);
		expect(reported).toEqual(['b']);
		expect(changed.mock.calls).toEqual([['b']]);
		expect(detailed.mock.calls).toEqual([['b']]);
	});

	it('asks the function again for every change', async () => {
		const { control, reported, detailed, settled } = await renderEqual('refused');
		control.propose('a', 'item-press', null, settled);
		expect(reported).toEqual([]);
		answers.equal.mockReturnValue('reported');
		control.propose('a', 'item-press', null, settled);
		expect(reported).toEqual(['a']);
		answers.equal.mockReturnValue('announced');
		control.propose('a', 'item-press', null, settled);
		expect(reported).toEqual(['a', 'a']);
		expect(detailed.mock.calls).toEqual([['a']]);
		expect(settled.mock.calls).toEqual([[false], [true], [true]]);
	});
});

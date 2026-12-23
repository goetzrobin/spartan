import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFormControl } from './brn-form-control';
import { BRN_FORM_CONTROL, type BrnFormControlRef, provideBrnFormControl } from './brn-form-control-token';

@Component({
	selector: 'brn-test-throwing',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-throwing-',
			equalProposal: 'refused',
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFormControl],
	template: '',
})
class TestThrowing {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
	public readonly changes = inject<BrnFormControl<string>>(BrnFormControl);
}

async function renderThrowing() {
	const fixture = TestBed.createComponent(TestThrowing);
	await fixture.whenStable();
	const { control, changes } = fixture.componentInstance;
	const emitted: string[] = [];
	changes.valueChange.subscribe((value) => emitted.push(value));
	changes.valueChangeDetails.subscribe(({ value }) => {
		if (value === 'b') control.propose('c', 'none', null);
	});
	const proposeThrowing = () => {
		control.propose('b', 'none', null, () => {
			throw new Error('asker failed');
		});
	};
	return { control, emitted, proposeThrowing };
}

describe('BrnFormControl when the asker of a change throws while another change is queued', () => {
	it('throws the error to the caller and still announces the queued change', async () => {
		const { control, emitted, proposeThrowing } = await renderThrowing();
		expect(proposeThrowing).toThrow('asker failed');
		expect(emitted).toEqual(['b', 'c']);
		expect(control.value()).toBe('c');
	});

	it('takes a change that is proposed later', async () => {
		const { control, emitted, proposeThrowing } = await renderThrowing();
		expect(proposeThrowing).toThrow('asker failed');
		control.propose('d', 'none', null);
		expect(emitted).toContain('d');
		expect(control.value()).toBe('d');
	});
});

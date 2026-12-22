import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { BrnSelectImports } from '../index';
import { get, settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [forceInvalid]="forced()">
			<button brnSelectTrigger data-testid="alone">Fruit</button>
		</div>
		<div brnField data-testid="field">
			<div brnSelect [forceInvalid]="forced()">
				<button brnSelectTrigger data-testid="in-field">Fruit</button>
			</div>
		</div>
	`,
})
class ForcedHost {
	public readonly forced = signal(false);
}

const MARKS = ['aria-invalid', 'data-invalid', 'data-matches-spartan-invalid'];

function marks(id: string): readonly (string | null)[] {
	return MARKS.map((name) => get(id).getAttribute(name));
}

describe('a select the application marks invalid', () => {
	it('marks the trigger and the field around it invalid, and clears both when unmarked', async () => {
		const fixture = TestBed.createComponent(ForcedHost);
		await settle(fixture);
		expect(marks('alone')).toEqual([null, null, null]);
		expect(marks('in-field')).toEqual([null, null, null]);

		fixture.componentInstance.forced.set(true);
		await settle(fixture);
		expect(marks('alone')).toEqual(['true', '', 'true']);
		expect(marks('in-field')).toEqual(['true', '', 'true']);
		expect(get('field').hasAttribute('data-invalid')).toBe(true);

		fixture.componentInstance.forced.set(false);
		await settle(fixture);
		expect(marks('alone')).toEqual([null, null, null]);
		expect(marks('in-field')).toEqual([null, null, null]);
		expect(get('field').hasAttribute('data-invalid')).toBe(false);
	});

	it('is marked from the start when forceInvalid is set from the start', async () => {
		const fixture = TestBed.createComponent(ForcedHost);
		fixture.componentInstance.forced.set(true);
		await settle(fixture);

		expect(marks('alone')).toEqual(['true', '', 'true']);
		expect(marks('in-field')).toEqual(['true', '', 'true']);
		expect(get('field').hasAttribute('data-invalid')).toBe(true);
	});
});

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { BrnSelectImports } from '../index';
import { get, settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnSelect>
				<button brnSelectTrigger data-testid="trigger" aria-describedby="external-description"></button>
				<div brnSelectPopup *brnSelectPortal></div>
			</div>
			<span brnFieldLabel data-testid="label"></span>
			<p brnFieldDescription data-testid="description"></p>
		</div>
	`,
})
class FieldHost {}

describe('SelectRoot.test.tsx › Field on the rewrite', () => {
	it('Field.Label [sel-283]', async () => {
		const fixture = TestBed.createComponent(FieldHost);
		await settle(fixture);

		expect(get('label').id).not.toBe('');
		expect(get('trigger').getAttribute('aria-labelledby')).toBe(get('label').id);
	});

	it('Field.Description [sel-290]', async () => {
		const fixture = TestBed.createComponent(FieldHost);
		await settle(fixture);

		expect(get('description').id).not.toBe('');
		expect(get('trigger').getAttribute('aria-describedby')).toBe(`external-description ${get('description').id}`);
	});
});

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, input, settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnCombobox>
				<input brnComboboxInput data-testid="input" aria-describedby="external-description" />
			</div>
			<span brnFieldLabel data-testid="label" [nativeLabel]="false"></span>
			<p brnFieldDescription data-testid="description"></p>
		</div>
	`,
})
class FieldHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" aria-label="Search" />
		</div>
	`,
})
class NoLabelHost {}

describe('ComboboxRoot.test.tsx › Field labels on the rewrite', () => {
	it('Field.Label [cbx-615]', async () => {
		const fixture = TestBed.createComponent(FieldHost);
		await settle(fixture);
		expect(input().getAttribute('aria-labelledby')).toBe(get('label').id);
		fixture.destroy();
	});

	it('does not set fallback aria-labelledby when no label is rendered [cbx-617]', async () => {
		const fixture = TestBed.createComponent(NoLabelHost);
		await settle(fixture);
		expect(input().hasAttribute('aria-labelledby')).toBe(false);
		fixture.destroy();
	});

	it('Field.Description [cbx-619]', async () => {
		const fixture = TestBed.createComponent(FieldHost);
		await settle(fixture);
		expect(input().getAttribute('aria-describedby')).toBe(`external-description ${get('description').id}`);
		fixture.destroy();
	});
});

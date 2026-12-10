import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { itemsOf } from '@spartan-ng/brain/testing';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { render } from '@testing-library/angular';
import { HlmField } from '../hlm-field';
import { HlmFieldLabel } from '../hlm-field-label';

@Component({
	selector: 'hlm-mixed-controls-host',
	imports: [HlmField, HlmFieldLabel, HlmCheckbox, HlmSwitch],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmField>
			<!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
			<label hlmFieldLabel>Checkbox</label>
			<hlm-checkbox />
		</div>
		<div hlmField>
			<!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
			<label hlmFieldLabel>Switch</label>
			<hlm-switch />
		</div>
	`,
})
class HlmMixedControlsHost {}

describe('HlmField label association', () => {
	it('gives auto-generated checkbox and switch ids distinct prefixes [ngfld-45, ngfld-63, ng-fld-4]', async () => {
		const view = await render(HlmMixedControlsHost, { providers: [provideZonelessChangeDetection()] });

		const checkbox = view.container.querySelector<HTMLButtonElement>('button[role="checkbox"]');
		const switchButton = view.container.querySelector<HTMLButtonElement>('button[role="switch"]');
		const [checkboxLabel, switchLabel] = itemsOf(
			view.container.querySelectorAll<HTMLLabelElement>('label[data-slot="field-label"]'),
			2,
			`querySelectorAll('label[data-slot="field-label"]')`,
		);

		expect(checkbox?.id).toBeTruthy();
		expect(switchButton?.id).toBeTruthy();
		expect(checkbox?.id).not.toBe(switchButton?.id);

		// Label association resolves by id, so duplicate ids would point the second label at the checkbox.
		expect(checkboxLabel.control).toBe(checkbox);
		expect(switchLabel.control).toBe(switchButton);
	});
});

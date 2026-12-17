import { Directive } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { render } from '@testing-library/angular';
import { BrnInput } from './brn-input';

@Directive({
	selector: 'input[brnTestInput]',
	hostDirectives: [BrnInput],
})
class ComposedInput {}

describe('BrnInput, ng-primitives input-composition', () => {
	it('should apply a forwarded id and disabled state and use the id as the label target [nginp-7]', async () => {
		const { container, fixture, rerender } = await render(
			`<div brnField>
				<label id="label" brnFieldLabel>Name</label>
				<input brnTestInput id="name" [disabled]="disabled" />
			</div>`,
			{
				imports: [...BrnFieldImports, ComposedInput],
				componentProperties: { disabled: false },
			},
		);
		const label = container.querySelector('label') as HTMLLabelElement;
		const field = container.querySelector('input') as HTMLInputElement;

		expect(field).toHaveAttribute('id', 'name');
		expect(label).toHaveAttribute('for', 'name');
		expect(field).toHaveAttribute('aria-labelledby', 'label');
		expect(field).not.toHaveAttribute('disabled');

		await rerender({ componentProperties: { disabled: true } });
		await fixture.whenStable();

		expect(field).toHaveAttribute('disabled');
		expect(field).toHaveAttribute('data-disabled');
	});
});

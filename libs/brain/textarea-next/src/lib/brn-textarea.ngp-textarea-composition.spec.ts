import { Directive } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { render, screen } from '@testing-library/angular';
import { BrnTextarea } from './brn-textarea';

@Directive({
	selector: 'textarea[brnTestTextarea]',
	hostDirectives: [BrnTextarea],
})
class ComposedTextarea {}

describe('BrnTextarea, ng-primitives textarea-composition', () => {
	it('should disable and re-enable the textarea through setDisabled while the input stays false [ngta-7]', async () => {
		const control = new FormControl('');
		const { fixture } = await render(`<textarea brnTestTextarea [formControl]="control"></textarea>`, {
			imports: [ComposedTextarea, ReactiveFormsModule],
			componentProperties: { control },
		});
		const textarea = screen.getByRole('textbox');
		const disabledInput = fixture.debugElement.query(By.directive(BrnTextarea)).injector.get(BrnTextarea)
			.control.disabledInput;
		expect(textarea).not.toHaveAttribute('disabled');

		control.disable();
		await fixture.whenStable();

		expect(disabledInput()).toBe(false);
		expect(textarea).toHaveAttribute('disabled');
		expect(textarea).toHaveAttribute('data-disabled');

		control.enable();
		await fixture.whenStable();

		expect(disabledInput()).toBe(false);
		expect(textarea).not.toHaveAttribute('disabled');
		expect(textarea).not.toHaveAttribute('data-disabled');
	});
});

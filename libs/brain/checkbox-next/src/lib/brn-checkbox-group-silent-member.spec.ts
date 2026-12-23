import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnCheckboxImports } from '../index';

describe('BrnCheckboxGroup when its form throws and a member has a form of its own', () => {
	it('shows the member as checked, while the form of the member and its checkedChange stay silent', async () => {
		const group = new FormControl<readonly string[]>([], { nonNullable: true });
		group.setValidators(({ value }) => {
			if (value.length > 0) throw new Error('validator failed');
			return null;
		});
		const member = new FormControl(false, { nonNullable: true });
		const heard: unknown[] = [];
		member.valueChanges.subscribe((value) => heard.push(value));
		const view = await render(
			`<div brnCheckboxGroup [formControl]="group">
				<brn-checkbox value="a" [formControl]="member" (checkedChange)="changed($event)" />
			</div>`,
			{
				imports: [...BrnCheckboxImports, ReactiveFormsModule],
				componentProperties: { group, member, changed: (value: unknown) => heard.push(value) },
			},
		);
		const errors: string[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.message);
		};
		window.addEventListener('error', failed, { capture: true });
		try {
			fireEvent.click(screen.getByRole('checkbox'));
		} finally {
			window.removeEventListener('error', failed, { capture: true });
		}
		view.detectChanges();

		expect([...new Set(errors)]).toEqual([expect.stringContaining('validator failed')]);
		expect(group.value).toEqual(['a']);
		expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		expect(member.value).toBe(false);
		expect(heard).toEqual([]);
	});
});

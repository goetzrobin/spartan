import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnRadioGroupImports } from '../index';

function capture() {
	const errors: string[] = [];
	const failed = (event: ErrorEvent): void => {
		event.preventDefault();
		event.stopImmediatePropagation();
		errors.push(event.message);
	};
	window.addEventListener('error', failed, { capture: true });
	return {
		errors: () => [...new Set(errors)],
		stop: () => {
			window.removeEventListener('error', failed, { capture: true });
		},
	};
}

describe('BrnRadioGroup when its form throws', () => {
	let listened: ReturnType<typeof capture>;

	beforeEach(() => {
		listened = capture();
	});

	afterEach(() => {
		listened.stop();
	});

	it('shows the value the form has, and takes the next change', async () => {
		const control = new FormControl<string | null>(null, { nonNullable: true });
		control.setValidators(({ value }) => {
			if (value === 'a') throw new Error('validator failed');
			return null;
		});
		const changes: unknown[] = [];
		const view = await render(
			`<div brnRadioGroup [formControl]="control" (valueChange)="changed($event)">
				<brn-radio value="a" aria-label="A" />
				<brn-radio value="b" aria-label="B" />
			</div>`,
			{
				imports: [...BrnRadioGroupImports, ReactiveFormsModule],
				componentProperties: { control, changed: (value: unknown) => changes.push(value) },
			},
		);
		const shown = (): (string | null)[] =>
			screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-checked'));

		fireEvent.click(screen.getByRole('radio', { name: 'A' }));
		view.detectChanges();
		expect(listened.errors()).toEqual([expect.stringContaining('validator failed')]);
		expect(shown()).toEqual(['true', 'false']);
		expect(changes).toEqual([]);

		fireEvent.click(screen.getByRole('radio', { name: 'B' }));
		view.detectChanges();
		expect(shown()).toEqual(['false', 'true']);
		expect(changes).toEqual(['b']);
	});
});

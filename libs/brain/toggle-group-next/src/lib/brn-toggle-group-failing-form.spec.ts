import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnToggleGroupImports } from '../index';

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

describe('BrnToggleGroup when its form throws', () => {
	let listened: ReturnType<typeof capture>;

	beforeEach(() => {
		listened = capture();
	});

	afterEach(() => {
		listened.stop();
	});

	it('shows the value the form has, and takes the next change', async () => {
		const control = new FormControl<readonly string[]>([], { nonNullable: true });
		control.setValidators(({ value }) => {
			if (value.length === 1) throw new Error('validator failed');
			return null;
		});
		const changes: unknown[] = [];
		const view = await render(
			`<div brnToggleGroup multiple [formControl]="control" (valueChange)="changed($event)">
				<button brnToggle value="a">A</button>
				<button brnToggle value="b">B</button>
			</div>`,
			{
				imports: [...BrnToggleGroupImports, ReactiveFormsModule],
				componentProperties: { control, changed: (value: unknown) => changes.push(value) },
			},
		);
		const shown = (): (string | null)[] =>
			screen.getAllByRole('button').map((button) => button.getAttribute('aria-pressed'));

		fireEvent.click(screen.getByText('A'));
		view.detectChanges();
		expect(listened.errors()).toEqual([expect.stringContaining('validator failed')]);
		expect(shown()).toEqual(['true', 'false']);
		expect(changes).toEqual([]);

		fireEvent.click(screen.getByText('A'));
		view.detectChanges();
		expect(shown()).toEqual(['false', 'false']);
		expect(changes).toEqual([[]]);
	});
});

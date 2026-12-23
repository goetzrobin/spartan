import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnCheckboxImports } from '../index';

function box(index: number): HTMLElement {
	return screen.getAllByRole('checkbox')[index] ?? document.body;
}

describe('BrnCheckboxGroup when the form of one member throws', () => {
	it('still takes the next change', async () => {
		const control = new FormControl(false, { nonNullable: true });
		control.setValidators(({ value }) => {
			if (value === true) throw new Error('validator failed');
			return null;
		});
		const changes: (readonly string[])[] = [];
		const changed = (value: readonly string[]): void => {
			changes.push(value);
			if (changes.length === 1) fireEvent.click(box(1));
		};
		await render(
			`<div brnCheckboxGroup (valueChange)="changed($event)">
				<brn-checkbox value="a" />
				<brn-checkbox value="b" [formControl]="control" />
				<brn-checkbox value="c" />
			</div>`,
			{ imports: [...BrnCheckboxImports, ReactiveFormsModule], componentProperties: { control, changed } },
		);
		const errors: string[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.message);
		};
		window.addEventListener('error', failed, { capture: true });
		try {
			fireEvent.click(box(0));
			fireEvent.click(box(2));
		} finally {
			window.removeEventListener('error', failed, { capture: true });
		}
		expect([...new Set(errors)]).toEqual([expect.stringContaining('validator failed')]);
		expect(changes).toEqual([['a'], ['a', 'b'], ['a', 'b', 'c']]);
	});
});

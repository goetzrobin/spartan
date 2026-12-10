import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { itemAt } from '@spartan-ng/brain/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnFieldImports, type BrnFormSubmitDetails } from '../index';

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (formSubmit)="submitted.push($event)">
			<div brnField data-testid="field">
				<input brnFieldControl required name="a" data-testid="a" />
				@if (extra()) {
					<input brnFieldControl name="b" data-testid="b" />
				}
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class TwoControlsHost {
	public readonly extra = signal(false);
	public readonly submitted: BrnFormSubmitDetails[] = [];
}

describe('a field whose second native control comes and goes', () => {
	it('falls back to the first control, which blocks the submit and takes the focus', async () => {
		const view = await render(TwoControlsHost);
		const host = view.fixture.componentInstance;
		host.extra.set(true);
		await view.fixture.whenStable();
		host.extra.set(false);
		await view.fixture.whenStable();

		fireEvent.click(screen.getByText('Submit'));
		await view.fixture.whenStable();
		expect(host.submitted).toEqual([]);
		expect(screen.getByTestId('a')).toHaveFocus();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
	});
});

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnFieldControl disabled name="from" data-testid="from" />
			<input brnFieldControl name="to" data-testid="to" />
		</div>
	`,
})
class RangeHost {}

describe('a field with two native controls', () => {
	it('keeps the disabled state and the name of each control its own', async () => {
		const view = await render(RangeHost);
		await view.fixture.whenStable();
		const from = screen.getByTestId<HTMLInputElement>('from');
		const to = screen.getByTestId<HTMLInputElement>('to');
		expect(from.disabled).toBe(true);
		expect(to.disabled).toBe(false);
		expect(from).toHaveAttribute('name', 'from');
		expect(to).toHaveAttribute('name', 'to');
	});
});

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="{ range: 'Taken' }">
			<div brnField name="range">
				<input brnFieldControl value="1" />
				@if (second()) {
					<input brnFieldControl value="2" />
				}
				<div brnFieldError data-testid="error"></div>
			</div>
		</form>
	`,
})
class ErrorsHost {
	public readonly second = signal(false);
}

describe('a field whose replacing control leaves while the form gives it an error', () => {
	it('keeps the error, because the remaining control did not change', async () => {
		const view = await render(ErrorsHost, { autoDetectChanges: true });
		view.fixture.componentInstance.second.set(true);
		await view.fixture.whenStable();
		expect(screen.getByTestId('error')).toHaveTextContent('Taken');

		view.fixture.componentInstance.second.set(false);
		await view.fixture.whenStable();
		fireEvent.focus(itemAt(screen.getAllByRole('textbox'), 0, 'screen.getAllByRole("textbox")'));
		await view.fixture.whenStable();
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('Taken');
	});
});

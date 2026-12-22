import { ErrorHandler } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { type BrnFieldFormValues, BrnFieldImports, type BrnFormSubmitDetails } from '../index';

const CRASH = new Error('the validator crashed');

type Validator = (value: unknown, values: BrnFieldFormValues) => string | null | Promise<string | null>;

async function renderForm(first: Validator) {
	const reported: unknown[] = [];
	const submitted: BrnFieldFormValues[] = [];
	const attempts: Event[] = [];
	const prevented: Event[] = [];
	const second = vi.fn<Validator>((value) => (value === 'bad' ? 'Second is bad' : null));
	const { fixture } = await render(
		`<form brnForm #form="brnForm" (formSubmit)="submit($event)">
			<div brnField name="first" [validate]="first">
				<input brnFieldControl data-testid="first" />
				<div brnFieldError data-testid="first-error"></div>
			</div>
			<div brnField name="second" [validate]="second">
				<input brnFieldControl data-testid="second" />
				<div brnFieldError data-testid="second-error"></div>
			</div>
			<button type="button" (click)="form.validate()">Validate</button>
			<button type="submit">Submit</button>
		</form>`,
		{
			imports: [BrnFieldImports],
			providers: [{ provide: ErrorHandler, useValue: { handleError: (error: unknown) => reported.push(error) } }],
			componentProperties: {
				first,
				second,
				submit: ({ values }: BrnFormSubmitDetails) => submitted.push(values),
			},
		},
	);
	const listening = new AbortController();
	window.addEventListener(
		'submit',
		(event) => {
			attempts.push(event);
			if (event.defaultPrevented) prevented.push(event);
			event.preventDefault();
		},
		{ signal: listening.signal },
	);
	fixture.componentRef.onDestroy(() => {
		listening.abort();
	});
	const press = async (name: string): Promise<void> => {
		fireEvent.click(screen.getByRole('button', { name }));
		await fixture.whenStable();
	};
	return { fixture, reported, submitted, attempts, prevented, second, press };
}

function type(id: string, value: string): void {
	fireEvent.input(screen.getByTestId(id), { target: { value } });
}

describe('a validator that throws', () => {
	it('lets every other field validate, reports the error and submits, as Base UI', async () => {
		const page = await renderForm(() => {
			throw CRASH;
		});
		type('first', 'a');
		type('second', 'b');
		await page.press('Submit');
		expect(page.second).toHaveBeenCalledTimes(1);
		expect(page.reported).toEqual([CRASH]);
		expect(page.submitted).toEqual([{ first: 'a', second: 'b' }]);
		expect(page.prevented).toEqual(page.attempts);
		expect(page.attempts).toHaveLength(1);
	});

	it('does not hide the error of a field after it, which still blocks the submit', async () => {
		const page = await renderForm(() => {
			throw CRASH;
		});
		type('second', 'bad');
		await page.press('Submit');
		expect(screen.getByTestId('second-error')).toHaveTextContent('Second is bad');
		expect(page.submitted).toEqual([]);
		expect(document.activeElement).toBe(screen.getByTestId('second'));
	});

	it('keeps the earlier error of its field, which blocks the submit', async () => {
		const names = { crashes: false };
		const page = await renderForm((value) => {
			if (names.crashes) throw CRASH;
			return value === 'taken' ? 'Taken' : null;
		});
		type('first', 'taken');
		await page.press('Submit');
		expect(screen.getByTestId('first-error')).toHaveTextContent('Taken');
		names.crashes = true;
		await page.press('Submit');
		expect(page.reported).toEqual([CRASH]);
		expect(screen.getByTestId('first-error')).toHaveTextContent('Taken');
		expect(page.submitted).toEqual([]);
		expect(document.activeElement).toBe(screen.getByTestId('first'));
	});

	it('can validate the field again afterwards', async () => {
		const page = await renderForm((value) => {
			if (value === 'crash') throw CRASH;
			return value === 'taken' ? 'Taken' : null;
		});
		type('first', 'crash');
		await page.press('Submit');
		type('first', 'taken');
		await page.press('Submit');
		expect(screen.getByTestId('first-error')).toHaveTextContent('Taken');
		expect(page.submitted).toHaveLength(1);
	});

	it('lets every other field validate when the form is asked to validate', async () => {
		const page = await renderForm(() => {
			throw CRASH;
		});
		type('second', 'bad');
		await page.press('Validate');
		expect(page.reported).toEqual([CRASH]);
		expect(screen.getByTestId('second-error')).toHaveTextContent('Second is bad');
	});
});

describe('an async validator that rejects', () => {
	it('reports the error once', async () => {
		const page = await renderForm(() => Promise.reject(CRASH));
		await page.press('Validate');
		await vi.waitFor(() => {
			expect(page.reported).toEqual([CRASH]);
		});
	});

	it('reports the error of a validation that a later one replaced', async () => {
		const rejects: ((error: Error) => void)[] = [];
		const page = await renderForm(
			() =>
				new Promise<null>((_, reject) => {
					rejects.push(reject);
				}),
		);
		await page.press('Validate');
		await page.press('Validate');
		rejects[0]?.(CRASH);
		await vi.waitFor(() => {
			expect(page.reported).toEqual([CRASH]);
		});
	});

	it('reports the error after the form is gone', async () => {
		const rejects: ((error: Error) => void)[] = [];
		const page = await renderForm(
			() =>
				new Promise<null>((_, reject) => {
					rejects.push(reject);
				}),
		);
		await page.press('Validate');
		page.fixture.destroy();
		rejects[0]?.(CRASH);
		await vi.waitFor(() => {
			expect(page.reported).toEqual([CRASH]);
		});
	});
});

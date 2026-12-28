import { ErrorHandler } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Mock, vi } from 'vitest';
import { field, type FilterMenuHost, press, renderFilterMenu } from './brn-menu-filter-testing.test';
import { focused, get, settle } from './brn-menu-testing.test';

describe('an app that throws while it hears about the query, and whose error handler throws again', () => {
	const failure = new Error('the app failed');
	let fixture: ComponentFixture<FilterMenuHost>;
	let host: FilterMenuHost;
	let handleError: Mock<(error: unknown) => void>;

	async function render(value: string): Promise<void> {
		const throwAgain = (error: unknown): never => {
			throw error;
		};
		handleError = vi
			.fn<(error: unknown) => void>()
			.mockImplementationOnce(throwAgain)
			.mockImplementationOnce(throwAgain);
		TestBed.configureTestingModule({ providers: [{ provide: ErrorHandler, useValue: { handleError } }] });
		fixture = await renderFilterMenu((created) => {
			created.value.set(value);
			created.changed.mockImplementationOnce(() => {
				throw failure;
			});
		});
		host = fixture.componentInstance;
	}

	async function failing(act: () => Promise<void> | void): Promise<void> {
		const thrown: unknown[] = [];
		const caught = (event: ErrorEvent) => {
			event.preventDefault();
			event.stopImmediatePropagation();
			thrown.push(event.error);
		};
		window.addEventListener('error', caught, { capture: true });
		await act();
		await settle(fixture);
		window.removeEventListener('error', caught, { capture: true });
		expect(thrown).toEqual([failure]);
		expect(handleError.mock.calls).toEqual([[failure], [failure], [failure]]);
	}

	it('still shows the value the app keeps after an edit', async () => {
		await render('');
		await failing(() => press(fixture, 'd'));
		expect(field().value).toBe('');
		await press(fixture, 'e');
		expect(host.changed).toHaveBeenCalledTimes(2);
		expect(field().value).toBe('');
	});

	it('still shows the value the app keeps after a composition', async () => {
		await render('');
		await failing(() => {
			field().value = 'd';
			field().dispatchEvent(new CompositionEvent('compositionend', { data: 'd', bubbles: true }));
		});
		expect(field().value).toBe('');
	});

	it('still brings the focus back to the input after the clear button', async () => {
		await render('d');
		get('clear').focus();
		expect(focused()).toBe('clear');
		await failing(() => {
			get('clear').click();
		});
		expect(host.changed).toHaveBeenCalledExactlyOnceWith('', 'clear-press');
		expect(focused()).toBe('input');
		expect(field().value).toBe('d');
	});
});

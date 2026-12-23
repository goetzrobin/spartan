import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { field, press, renderFilterMenu } from './brn-menu-filter-testing.test';

describe('an app that throws while it hears about the query', () => {
	it('still shows the value the app keeps after an error handler threw the error again', async () => {
		const failure = new Error('the app failed');
		const throwAgain = (error: unknown): never => {
			throw error;
		};
		const handleError = vi
			.fn<(error: unknown) => void>()
			.mockImplementationOnce(throwAgain)
			.mockImplementationOnce(throwAgain);
		TestBed.configureTestingModule({ providers: [{ provide: ErrorHandler, useValue: { handleError } }] });
		const fixture = await renderFilterMenu((host) => {
			host.value.set('');
			host.changed.mockImplementationOnce(() => {
				throw failure;
			});
		});
		const thrown: unknown[] = [];
		const caught = (event: ErrorEvent) => {
			event.preventDefault();
			event.stopImmediatePropagation();
			thrown.push(event.error);
		};
		window.addEventListener('error', caught, { capture: true });
		await press(fixture, 'd');
		window.removeEventListener('error', caught, { capture: true });
		expect(thrown).toEqual([failure]);
		expect(handleError.mock.calls).toEqual([[failure], [failure], [failure]]);
		await press(fixture, 'e');
		expect(fixture.componentInstance.changed).toHaveBeenCalledTimes(2);
		expect(field().value).toBe('');
	});
});

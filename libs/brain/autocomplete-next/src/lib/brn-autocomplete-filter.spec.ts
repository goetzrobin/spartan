import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	AutocompleteHost,
	input,
	listbox,
	option,
	settle,
	until,
	visibleOptions,
} from './brn-autocomplete-testing.test';
import type { BrnAutocompleteMode } from './model/brn-autocomplete-model';

interface Movie {
	readonly id: string;
	readonly title: string;
	readonly year: number;
}

describe('BrnAutocomplete prop: filter and prop: value', () => {
	let fixture: ComponentFixture<AutocompleteHost>;

	async function create(setup: (host: AutocompleteHost) => void = () => undefined): Promise<AutocompleteHost> {
		fixture = TestBed.createComponent(AutocompleteHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('mode="both": keeps filtering against the typed query during inline completion [ac-59]', async () => {
		const items = ['apple', 'banana'];
		const filter = vi.fn((item: string, query: string) => item.includes(query));
		const host = await create((component) => {
			component.mode.set('both');
			component.items.set(items);
			component.filter.set(filter);
		});
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(input().value).toBe('apple');
		filter.mockClear();

		host.items.set([...items, 'apricot']);
		await settle(fixture);

		expect(filter).toHaveBeenCalled();
		expect(filter.mock.calls.every(([, query]) => query === 'a')).toBe(true);
	});

	it('mode="inline": does not call a custom filter [ac-60]', async () => {
		const filter = vi.fn(() => false);
		await create((component) => {
			component.mode.set('inline');
			component.items.set(['apple', 'banana']);
			component.filter.set(filter);
		});

		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(visibleOptions().length).toBe(2);
		});

		expect(filter).not.toHaveBeenCalled();
	});

	it.each(['list', 'both'] as const)(
		'mode="%s": uses a custom filter instead of the locale-aware default [ac-61]',
		async (mode) => {
			await create((component) => {
				component.mode.set(mode);
				component.items.set(['Isparta', 'İzmir']);
				component.locale.set('tr');
				component.filter.set((item: string, query: string) => item[0] === query.toUpperCase());
			});

			await userEvent.type(input(), 'i');
			await until(fixture, () => {
				expect(listbox()).not.toBeNull();
			});

			expect(visibleOptions().map((item) => item.textContent.trim())).toEqual(['Isparta']);
		},
	);

	it.each(['list', 'both'] as const)(
		'mode="%s": does not apply default filtering when filter is null [ac-62]',
		async (mode) => {
			const results: readonly Movie[] = [
				{ id: '1', title: 'Pulp Fiction', year: 1994 },
				{ id: '2', title: 'The Godfather', year: 1972 },
				{ id: '3', title: 'The Dark Knight', year: 2008 },
			];
			await create((component) => {
				component.mode.set(mode);
				component.items.set(results);
				component.filter.set(null);
				component.itemToStringValue.set((movie: Movie) => movie.title);
			});

			await userEvent.type(input(), '1994');

			await until(fixture, () => {
				expect(visibleOptions().length).toBe(3);
			});
			expect(option('Pulp Fiction')).not.toBeNull();
			expect(option('The Godfather')).not.toBeNull();
			expect(option('The Dark Knight')).not.toBeNull();
		},
	);

	describe('prop: value', () => {
		it('treats a controlled null value as an empty query [ac-63]', async () => {
			await create((component) => {
				component.mode.set('both');
				component.value.set(null);
				component.items.set(['apple']);
				component.defaultOpen.set(true);
			});

			await until(fixture, () => {
				expect(listbox()).not.toBeNull();
			});
			expect(input().value).toBe('');
			expect(option('apple')).not.toBeNull();
		});

		it.each<{ mode: BrnAutocompleteMode }>([{ mode: 'none' }, { mode: 'list' }, { mode: 'inline' }, { mode: 'both' }])(
			'delivers a burst of controlled input without exceeding the update depth (mode="$mode") [ac-64]',
			async ({ mode }) => {
				const host = await create((component) => {
					component.mode.set(mode);
					component.value.set('');
					component.controlled.set(true);
				});
				const errors: string[] = [];
				const handleError = (event: ErrorEvent): void => {
					errors.push(event.message);
					event.preventDefault();
				};
				const expected = Array.from({ length: 120 }, (_, index) => 'x'.repeat(index + 1));
				window.addEventListener('error', handleError);
				try {
					for (const next of expected) {
						input().value = next;
						input().dispatchEvent(new Event('input', { bubbles: true }));
					}
					await until(fixture, () => {
						expect(input().value).toBe(expected.at(-1));
					});
				} finally {
					window.removeEventListener('error', handleError);
				}

				expect(errors).toEqual([]);
				expect(host.values).toEqual(expected);
			},
		);
	});
});

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { AutocompleteHost, input, option, settle } from './brn-autocomplete-testing.test';

describe('BrnAutocomplete highlight when items change', () => {
	let fixture: ComponentFixture<AutocompleteHost>;

	async function create(setup: (host: AutocompleteHost) => void): Promise<AutocompleteHost> {
		fixture = TestBed.createComponent(AutocompleteHost);
		fixture.componentInstance.open.set(true);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	function highlighted(name: string): boolean {
		return option(name).hasAttribute('data-highlighted');
	}

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ mode: 'inline', keepHighlight: false },
		{ mode: 'both', keepHighlight: false },
		{ mode: 'inline', keepHighlight: true },
		{ mode: 'both', keepHighlight: true },
	] as const)(
		'preserves the typed input when a hovered item moves in $mode mode (keepHighlight=$keepHighlight) [ac-112]',
		async ({ mode, keepHighlight }) => {
			const host = await create((component) => {
				component.items.set(['Apple', 'Apricot', 'Avocado']);
				component.mode.set(mode);
				component.keepHighlight.set(keepHighlight);
			});
			await userEvent.type(input(), 'a');
			const avocado = option('Avocado');
			await userEvent.hover(avocado);
			await settle(fixture);
			expect(highlighted('Avocado')).toBe(true);
			expect(input().value).toBe('a');
			host.highlights.length = 0;

			host.items.set(keepHighlight ? ['Avocado'] : ['Avocado', 'Apple', 'Apricot']);
			await settle(fixture);
			if (keepHighlight) await userEvent.unhover(avocado);
			await settle(fixture);

			expect(highlighted('Avocado')).toBe(true);
			expect(input().value).toBe('a');
			expect(host.highlights).toEqual([{ value: 'Avocado', index: 0, reason: 'none', event: null }]);

			await userEvent.keyboard('{Enter}');
			await settle(fixture);
			expect(input().value).toBe('Avocado');
		},
	);

	it.each([{ mode: 'inline' as const }, { mode: 'both' as const }])(
		'updates the $mode keyboard completion when a moved item changes its label [ac-113]',
		async ({ mode }) => {
			const host = await create((component) => {
				component.items.set(['Apple', 'Apricot']);
				component.mode.set(mode);
			});
			await userEvent.type(input(), 'a');
			await userEvent.keyboard('{ArrowDown}{ArrowDown}');
			await settle(fixture);
			expect(highlighted('Apricot')).toBe(true);
			expect(input().value).toBe('Apricot');

			host.items.set(['Apricot', 'Apple']);
			host.itemToStringValue.set((item: string) => (item === 'Apricot' ? 'Ripe apricot' : item));
			await settle(fixture);

			expect(highlighted('Ripe apricot')).toBe(true);
			expect(input().value).toBe('Ripe apricot');
		},
	);

	it.each([
		{ name: 'autoHighlight after typing', autoHighlight: true, defaultValue: 'a' },
		{ name: 'autoHighlight="always" on open', autoHighlight: 'always' as const, defaultValue: 'ap' },
	])('accepts the first async result with $name [ac-114]', async ({ autoHighlight, defaultValue }) => {
		const host = await create((component) => {
			component.items.set(['Apple', 'Avocado', 'Apricot']);
			component.defaultValue.set(defaultValue);
			component.autoHighlight.set(autoHighlight);
			component.filter.set(null);
		});
		await userEvent.click(input());
		if (defaultValue === 'a') await userEvent.keyboard('p');
		await settle(fixture);
		expect(input().value).toBe('ap');
		expect(highlighted('Apple')).toBe(true);

		host.items.set(['Apricot', 'Apple']);
		await settle(fixture);

		expect(highlighted('Apricot')).toBe(true);
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(input().value).toBe('Apricot');
	});

	it('resets a keyboard highlight when typing restarts autoHighlight under the same trimmed query [ac-115]', async () => {
		const host = await create((component) => {
			component.items.set(['Apple', 'Apricot']);
			component.autoHighlight.set(true);
			component.filter.set(null);
		});
		await userEvent.type(input(), 'ap');
		await userEvent.keyboard('{ArrowDown}{ArrowUp}');
		await settle(fixture);
		expect(highlighted('Apple')).toBe(true);

		await userEvent.keyboard(' ');
		await settle(fixture);
		expect(input().value).toBe('ap ');
		expect(highlighted('Apple')).toBe(true);
		host.items.set(['Apricot', 'Apple']);
		await settle(fixture);

		expect(highlighted('Apricot')).toBe(true);
	});

	it.each([
		{ name: 'keeps the item under the same query', query: 'ap', expected: 'Apple' },
		{ name: 'keeps the index under a new query', query: 'a', expected: 'Apricot' },
	])('$name when refreshed results reorder the matches [ac-116]', async ({ query, expected }) => {
		const host = await create((component) => {
			component.items.set(['Apple', 'Apricot']);
			component.mode.set('inline');
			component.autoHighlight.set(true);
			component.value.set('ap');
		});
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(highlighted('Apple')).toBe(true);

		host.value.set(query);
		host.items.set(['Apricot', 'Apple']);
		await settle(fixture);

		expect(highlighted(expected)).toBe(true);
	});

	it('reports once that an outside query moved the highlighted item, when the list has filtered', async () => {
		const host = await create((component) => {
			component.items.set(['Apple', 'Apricot']);
		});
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await settle(fixture);
		expect(highlighted('Apricot')).toBe(true);
		host.highlights.length = 0;

		host.value.set('apr');
		await settle(fixture);

		expect(highlighted('Apricot')).toBe(true);
		expect(host.highlights).toEqual([{ value: 'Apricot', index: 0, reason: 'none', event: null }]);
	});

	it('keeps a keyboard highlight on its item when the list reorders under autoHighlight="always"', async () => {
		const host = await create((component) => {
			component.items.set(['Apple', 'Apricot', 'Avocado']);
			component.autoHighlight.set('always');
		});
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(highlighted('Apricot')).toBe(true);

		host.items.set(['Avocado', 'Apricot', 'Apple']);
		await settle(fixture);

		expect(highlighted('Apricot')).toBe(true);
	});
});

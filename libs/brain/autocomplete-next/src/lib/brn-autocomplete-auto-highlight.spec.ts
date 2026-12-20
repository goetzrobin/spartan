import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { AutocompleteHost, get, input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

function highlighted(name: string): boolean {
	return option(name).hasAttribute('data-highlighted');
}

describe('BrnAutocomplete prop: autoHighlight', () => {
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

	it('calls onItemHighlighted when the popup auto highlights on open [ac-31]', async () => {
		const host = await create((component) => {
			component.items.set(['alpha', 'alpine', 'beta']);
			component.autoHighlight.set(true);
		});

		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
			expect(host.highlights.length).toBeGreaterThan(0);
		});

		expect(host.highlights.at(-1)?.value).toBe('alpha');
		expect(host.highlights.at(-1)?.reason).toBe('none');
		await until(fixture, () => {
			expect(highlighted('alpha')).toBe(true);
		});
	});

	it('highlights the first item when typing and keeps it during filtering [ac-32]', async () => {
		await create((component) => {
			component.items.set(['new york', 'new york city', 'newcastle']);
			component.autoHighlight.set(true);
		});
		await userEvent.click(input());

		await userEvent.type(input(), 'new');
		await until(fixture, () => {
			expect(highlighted('new york')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(option('new york').id);

		await userEvent.type(input(), ' ');
		await settle(fixture);
		expect(highlighted('new york')).toBe(true);
		expect(input().getAttribute('aria-activedescendant')).toBe(option('new york').id);
	});

	it('does not highlight on open via click or when pressing arrow keys initially [ac-33]', async () => {
		await create((component) => {
			component.items.set(['apple', 'banana']);
			component.autoHighlight.set(true);
			component.openOnInputClick.set(true);
		});

		input().dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);

		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);

		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);

		await userEvent.keyboard('{Escape}');
		await userEvent.click(input());
		await settle(fixture);
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);

		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => {
			expect(input().hasAttribute('aria-activedescendant')).toBe(true);
		});
	});

	it('highlights the first item when opening via ArrowDown [ac-34]', async () => {
		await create((component) => {
			component.items.set(['alpha', 'beta', 'gamma']);
			component.autoHighlight.set(true);
		});
		await userEvent.click(input());

		await userEvent.keyboard('{ArrowDown}');

		await until(fixture, () => {
			expect(highlighted('alpha')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(option('alpha').id);
	});

	it('links aria-activedescendant to the highlighted item after filtering [ac-35]', async () => {
		await create((component) => {
			component.items.set(['feature', 'fix']);
			component.autoHighlight.set(true);
		});
		await userEvent.click(input());

		await userEvent.type(input(), 'f');
		await until(fixture, () => {
			expect(highlighted('feature')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(option('feature').id);

		await userEvent.type(input(), 'i');
		await until(fixture, () => {
			expect(highlighted('fix')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(option('fix').id);
	});

	it('does not highlight first/last item when pressing ArrowDown/ArrowUp initially [ac-36]', async () => {
		await create((component) => {
			component.items.set(['alpha', 'beta', 'gamma']);
		});
		await userEvent.click(input());
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await settle(fixture);
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(input().hasAttribute('aria-activedescendant')).toBe(true);
		});
	});

	it('retains highlight when clearing the query with autoHighlight enabled [ac-37]', async () => {
		await create((component) => {
			component.items.set(['apple', 'banana', 'cherry']);
			component.autoHighlight.set(true);
			component.openOnInputClick.set(true);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'ban');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
			expect(input().hasAttribute('aria-activedescendant')).toBe(true);
		});
		const before = input().getAttribute('aria-activedescendant');
		expect(before).not.toBeNull();

		await userEvent.clear(input());
		await settle(fixture);

		expect(listbox()).not.toBeNull();
		expect(input().getAttribute('aria-activedescendant')).toBe(before);
	});

	it('highlights the first item immediately when behavior is "always" [ac-38]', async () => {
		await create((component) => {
			component.items.set(['alpha', 'beta', 'gamma']);
			component.autoHighlight.set('always');
			component.defaultOpen.set(true);
		});

		await until(fixture, () => {
			expect(highlighted('alpha')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(option('alpha').id);
	});

	describe('asynchronous items', () => {
		async function createAsync(setup: (host: AutocompleteHost) => void = () => undefined): Promise<AutocompleteHost> {
			return create((component) => {
				component.items.set([]);
				component.autoHighlight.set(true);
				component.filter.set(null);
				setup(component);
			});
		}

		it('highlights a candidate arriving after typing [ac-40]', async () => {
			const host = await createAsync();
			await userEvent.type(input(), '32');
			await settle(fixture);

			host.items.set(['32', '320']);
			await settle(fixture);

			expect(highlighted('32')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(option('32').id);
			await userEvent.keyboard('{Enter}');
			await settle(fixture);
			expect(input().value).toBe('32');
		});

		it('discards the request when the clear button clears the query [ac-43]', async () => {
			const host = await createAsync();
			await userEvent.type(input(), '32');
			await settle(fixture);
			await userEvent.click(get('clear'));
			await settle(fixture);

			host.items.set(['32']);
			await settle(fixture);

			expect(input().value).toBe('');
			expect(document.querySelector('[role="option"]')?.hasAttribute('data-highlighted')).toBe(false);
			expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		});

		it.each([false, true])('discards the request when closing with keepMounted=%s [ac-44]', async (keepMounted) => {
			const host = await createAsync((component) => {
				component.keepMounted.set(keepMounted);
			});
			await userEvent.type(input(), '32');
			await settle(fixture);
			await userEvent.keyboard('{Escape}');
			await until(fixture, () => {
				expect(input().getAttribute('aria-expanded')).toBe('false');
			});
			await userEvent.click(get('trigger'));
			await until(fixture, () => {
				expect(input().getAttribute('aria-expanded')).toBe('true');
			});

			host.items.set(['32']);
			await settle(fixture);

			expect(input().value).toBe('32');
			expect(option('32').hasAttribute('data-highlighted')).toBe(false);
			expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		});

		it('discards the request when a controlled popup closes [ac-45]', async () => {
			const host = await createAsync((component) => {
				component.open.set(true);
			});
			await userEvent.type(input(), '32');
			await settle(fixture);

			host.open.set(false);
			await settle(fixture);
			host.open.set(true);
			await settle(fixture);
			host.items.set(['32']);
			await settle(fixture);

			expect(input().value).toBe('32');
			expect(option('32').hasAttribute('data-highlighted')).toBe(false);
			expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		});
	});
});

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	AutocompleteHost,
	get,
	input,
	listbox,
	option,
	settle,
	until,
	visibleOptions,
} from './brn-autocomplete-testing.test';

describe('BrnAutocomplete prop: mode', () => {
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

	it.each(['list', 'both'] as const)(
		'mode="%s": uses the locale when applying the default filter [ac-49]',
		async (mode) => {
			await create((component) => {
				component.mode.set(mode);
				component.items.set(['Isparta', 'İzmir']);
				component.locale.set('tr');
			});

			await userEvent.type(input(), 'i');
			await until(fixture, () => {
				expect(listbox()).not.toBeNull();
			});

			expect(visibleOptions().map((item) => item.textContent.trim())).toEqual(['İzmir']);
		},
	);

	it('mode="list" (default): no inline overlay, consumer handles filtering [ac-50]', async () => {
		await create((component) => {
			component.mode.set('list');
			component.items.set(['apple', 'banana', 'cherry']);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(visibleOptions().length).toBe(2);
		});

		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);

		expect(input().value).toBe('a');
		expect(visibleOptions().length).toBe(2);
	});

	it('mode="both": inline overlay + autocomplete handles filtering [ac-51]', async () => {
		await create((component) => {
			component.mode.set('both');
			component.items.set(['apple', 'banana', 'cherry']);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(visibleOptions().length).toBe(2);
		});

		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);

		expect(input().value).toBe('apple');
		expect(visibleOptions().length).toBe(2);
	});

	it('mode="both": hovering items should not change the inline overlay (preserve temporary value) [ac-52]', async () => {
		await create((component) => {
			component.mode.set('both');
			component.items.set(['alpha', 'alpine', 'beta']);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'al');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(input().value).toBe('alpha');

		await userEvent.hover(option('alpine'));
		await settle(fixture);

		expect(option('alpine').hasAttribute('data-highlighted')).toBe(true);
		expect(input().value).toBe('alpha');
	});

	it('mode="both": external controlled updates replace the temporary inline value [ac-53]', async () => {
		const host = await create((component) => {
			component.mode.set('both');
			component.items.set(['apple', 'banana']);
			component.value.set('');
			component.controlled.set(true);
		});
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(input().value).toBe('apple');

		host.value.set('ba');
		await settle(fixture);

		expect(input().value).toBe('ba');
	});

	it('mode="both": a completion queued after a pointer highlight does not replace an external controlled update [ac-54]', async () => {
		const host = await create((component) => {
			component.mode.set('both');
			component.items.set(['apple', 'banana']);
			component.value.set('');
			component.controlled.set(true);
		});
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.hover(option('apple'));
		await settle(fixture);
		expect(option('apple').hasAttribute('data-highlighted')).toBe(true);
		expect(input().value).toBe('a');

		host.value.set('ba');
		await settle(fixture);

		expect(input().value).toBe('ba');
	});

	it('mode="inline": static items with inline overlay [ac-55]', async () => {
		await create((component) => {
			component.mode.set('inline');
			component.openOnInputClick.set(true);
			component.items.set(['apple', 'banana', 'cherry']);
		});
		await userEvent.click(input());
		await until(fixture, () => {
			expect(visibleOptions().length).toBe(3);
		});

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(input().value).toBe('apple');
		});

		await userEvent.type(input(), 'b');
		await settle(fixture);
		expect(input().value).toBe('appleb');
		expect(visibleOptions().length).toBe(3);
	});

	it('mode="none": static items without inline overlay [ac-56]', async () => {
		await create((component) => {
			component.mode.set('none');
			component.openOnInputClick.set(true);
			component.items.set(['apple', 'banana', 'cherry']);
		});
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(input().value).toBe('');
		expect(visibleOptions().length).toBe(3);

		await userEvent.type(input(), 'x');
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(input().value).toBe('x');
		expect(visibleOptions().length).toBe(3);
	});

	describe('scroll reset on input value change', () => {
		it('resets the list scroll position to the top when typing [ac-57]', async () => {
			await create((component) => {
				component.items.set(
					Array.from({ length: 50 }, (_, index) => (index < 25 ? `alpha-${index}` : `beta-${index - 25}`)),
				);
				component.openOnInputClick.set(true);
				component.listHeight.set(100);
			});
			await userEvent.click(input());
			await until(fixture, () => {
				expect(listbox()).not.toBeNull();
			});
			const list = get('list');
			list.scrollTop = 40;
			expect(list.scrollTop).toBeGreaterThan(0);

			await userEvent.type(input(), 'b');

			await until(fixture, () => {
				expect(list.scrollTop).toBe(0);
			});
		});

		it('mode="both": inline navigation does not reset the scroll to the top [ac-58]', async () => {
			await create((component) => {
				component.mode.set('both');
				component.items.set(Array.from({ length: 50 }, (_, index) => `item-${index}`));
				component.listHeight.set(100);
			});
			await userEvent.click(input());
			await userEvent.type(input(), 'item');
			await until(fixture, () => {
				expect(listbox()).not.toBeNull();
			});

			for (let step = 0; step < 20; step += 1) await userEvent.keyboard('{ArrowDown}');

			await until(fixture, () => {
				expect(get('list').scrollTop).toBeGreaterThan(0);
			});
		});
	});
});

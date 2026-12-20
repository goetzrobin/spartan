import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { AutocompleteHost, input, option, settle, until } from './brn-autocomplete-testing.test';

function leaveToOutside(item: HTMLElement): HTMLElement {
	const outside = document.createElement('div');
	document.body.appendChild(outside);
	item.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: outside }));
	return outside;
}

describe('BrnAutocomplete prop: keepHighlight', () => {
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

	it('keeps the current highlight when the pointer leaves the list [ac-46]', async () => {
		await create((component) => {
			component.items.set(['apple', 'banana']);
			component.autoHighlight.set(true);
			component.keepHighlight.set(true);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(option('apple').hasAttribute('data-highlighted')).toBe(true);
		});
		const apple = option('apple');
		await userEvent.hover(apple);

		const outside = leaveToOutside(apple);
		await settle(fixture);

		expect(apple.hasAttribute('data-highlighted')).toBe(true);
		outside.remove();
	});

	it('clears the highlight when the pointer leaves the list without keepHighlight [ac-47]', async () => {
		await create((component) => {
			component.items.set(['apple', 'banana']);
			component.autoHighlight.set(true);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(option('apple').hasAttribute('data-highlighted')).toBe(true);
		});
		const apple = option('apple');
		await userEvent.hover(apple);

		const outside = leaveToOutside(apple);

		await until(fixture, () => {
			expect(apple.hasAttribute('data-highlighted')).toBe(false);
		});
		outside.remove();
	});

	it('continues keyboard navigation from the kept highlight after pointer leave [ac-48]', async () => {
		await create((component) => {
			component.items.set(['apple', 'banana', 'carrot']);
			component.autoHighlight.set(true);
			component.keepHighlight.set(true);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(option('apple').hasAttribute('data-highlighted')).toBe(true);
		});
		const apple = option('apple');
		await userEvent.hover(apple);
		const outside = leaveToOutside(apple);

		await userEvent.keyboard('{ArrowDown}');

		await until(fixture, () => {
			expect(option('banana').hasAttribute('data-highlighted')).toBe(true);
		});
		outside.remove();
	});
});

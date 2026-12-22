import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { REOPEN_CLOSE_STYLE, closing, opened, own, reopened } from './brn-combobox-reopen-testing.test';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

describe('ComboboxRoot.test.tsx reopening a closing popup that holds the input', () => {
	const style = document.createElement('style');
	style.textContent = REOPEN_CLOSE_STYLE;

	beforeEach(() => {
		document.head.append(style);
	});

	afterEach(() => {
		TestBed.resetTestingModule();
		style.remove();
	});

	it('clears a single-select query and restores the selection when reopening during the close animation [cbx-296]', async () => {
		const fixture = await own((host) => {
			host.items.set(['Apple', 'Banana']);
			host.initial.set('Banana');
		});
		await opened(fixture);
		await userEvent.clear(input());
		await userEvent.type(input(), 'banana');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('');
		expect(visibleOptions()).toHaveLength(2);
		expect(get('Banana').getAttribute('aria-selected')).toBe('true');
		await until(fixture, () => {
			expect(get('Banana').hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(get('Banana').id);
		});
	});

	it('preserves a typed query when input reopens single-select during the close animation [cbx-297]', async () => {
		const fixture = await own((host) => {
			host.items.set(['Apple', 'Banana']);
		});
		await opened(fixture);
		await userEvent.type(input(), 'ap');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		input().focus();
		await userEvent.keyboard('b');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
		});
		await settle(fixture);
		expect(input().value).toBe('apb');
		expect(get('empty').textContent).toContain('No matches');
		expect(visibleOptions()).toHaveLength(0);
	});

	it('keeps text typed while closing even when it spells the selected label', async () => {
		const fixture = await own((host) => {
			host.initial.set('apple');
		});
		await opened(fixture);
		await userEvent.type(input(), 'appl');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		input().focus();
		await userEvent.keyboard('e');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
		});
		await settle(fixture);
		expect(input().value).toBe('apple');
	});

	it('clears the pending filter with the "input-clear" reason when reopening interrupts the close animation [cbx-480]', async () => {
		const fixture = await own((host) => {
			host.multiple.set(true);
			host.initial.set([]);
		});
		const changes = fixture.componentInstance.inputChanges;
		await opened(fixture);
		await userEvent.type(input(), 'app');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		changes.length = 0;
		await reopened(fixture);
		expect(input().value).toBe('');
		expect(changes).toEqual([{ value: '', reason: 'input-clear', event: null }]);
	});

	it('clears the deferred popup input when reopening during close animation [cbx-486]', async () => {
		const fixture = await own((host) => {
			host.multiple.set(true);
			host.initial.set([]);
		});
		await opened(fixture);
		await userEvent.type(input(), 'zz');
		await until(fixture, () => {
			expect(get('empty').textContent).toContain('No matches');
		});
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('');
		expect(visibleOptions()).toHaveLength(3);
	});

	it('keeps an initial text the user never changed', async () => {
		const fixture = await own((host) => {
			host.multiple.set(true);
			host.initial.set([]);
			host.text.set('ap');
		});
		await opened(fixture);
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		const before = fixture.componentInstance.inputChanges.length;
		await reopened(fixture);
		expect(input().value).toBe('ap');
		expect(fixture.componentInstance.inputChanges).toHaveLength(before);
	});

	it('keeps an initial text the user never changed when it starts open', async () => {
		const fixture = await own((host) => {
			host.text.set('ap');
			host.startsOpen.set(true);
		});
		await until(fixture, () => {
			expect(get('popup').checkVisibility()).toBe(true);
		});
		input().focus();
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('ap');
	});
});

import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { REOPEN_CLOSE_STYLE, closing, opened, own, parent, reopened } from './brn-combobox-reopen-testing.test';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

describe('ComboboxRoot.test.tsx reopening a closing popup whose text or open state the parent owns', () => {
	const style = document.createElement('style');
	style.textContent = REOPEN_CLOSE_STYLE;

	beforeEach(() => {
		document.head.append(style);
	});

	afterEach(() => {
		TestBed.resetTestingModule();
		style.remove();
	});

	it('does not emit another clear when controlled input is already empty on interrupted close [cbx-487]', async () => {
		const fixture = await parent((host) => {
			host.multiple.set(true);
			host.emptiesOnClose.set(true);
		});
		await opened(fixture);
		await userEvent.type(input(), 'zz');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		expect(input().value).toBe('');
		const before = fixture.componentInstance.inputChanges.length;
		await reopened(fixture);
		expect(fixture.componentInstance.inputChanges).toHaveLength(before);
	});

	it('shows every item when a controlled reopen interrupts a canceled mirrored-selection clear [cbx-446]', async () => {
		const fixture = await parent((host) => {
			host.open.set(false);
			host.mirrorsValue.set(true);
			host.refusesClears.set(true);
		});
		await opened(fixture, 'open');
		await userEvent.type(input(), 'ap');
		await userEvent.click(get('apple'));
		await closing(fixture);
		await reopened(fixture, 'open');
		expect(input().value).toBe('apple');
		expect(visibleOptions()).toHaveLength(3);
	});

	it('opens blank when the input only mirrors the selection (single, input inside popup) [cbx-453]', async () => {
		const fixture = await parent((host) => {
			host.mirrorsValue.set(true);
		});
		await opened(fixture);
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(2);
		});
		await userEvent.click(get('apple'));
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('');
		expect(visibleOptions()).toHaveLength(3);
	});

	it('keeps an input value set in the same batch as a controlled reopen (input inside popup) [cbx-454]', async () => {
		const fixture = await parent((host) => {
			host.open.set(false);
		});
		await opened(fixture);
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(2);
		});
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		const changes = fixture.componentInstance.inputChanges;
		changes.length = 0;
		await reopened(fixture, 'preset');
		expect(input().value).toBe('banana');
		expect(changes.map((change) => change.reason)).not.toContain('input-clear');
	});

	it('clears a parent-owned query that spells the selected label in another case', async () => {
		const fixture = await parent((host) => {
			host.initial.set('banana');
		});
		await opened(fixture);
		await userEvent.type(input(), 'BANANA');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('');
	});

	it('highlights the first item when an arrow key opens it and the parent owns the input value', async () => {
		const fixture = await parent(() => undefined);
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
		});
	});

	for (const owner of ['combobox', 'parent'] as const) {
		it(`highlights the first item when an arrow key reopens it and the ${owner} owns the input value`, async () => {
			const fixture = owner === 'combobox' ? await own() : await parent(() => undefined);
			await opened(fixture);
			await userEvent.type(input(), 'an');
			await userEvent.keyboard('{Escape}');
			await closing(fixture);
			get('trigger').focus();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(input().value).toBe('');
				expect(visibleOptions()).toHaveLength(3);
				expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
			});
		});
	}

	it('keeps text typed while closing when the parent owns the input value', async () => {
		const fixture = await parent(() => undefined);
		await opened(fixture);
		await userEvent.type(input(), 'an');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		input().focus();
		await userEvent.keyboard('a');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
		});
		await settle(fixture);
		expect(input().value).toBe('ana');
		expect(fixture.componentInstance.inputValue()).toBe('ana');
	});

	it('keeps the left text after a typed open the parent did not follow, whoever opens the popup later', async () => {
		const fixture = await parent((host) => {
			host.open.set(false);
		});
		const host = fixture.componentInstance;
		await opened(fixture);
		await userEvent.type(input(), 'an');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		host.ignoresOpens.set(true);
		host.keepsText.set(true);
		input().focus();
		await userEvent.keyboard('a');
		await settle(fixture);
		expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		host.ignoresOpens.set(false);
		host.keepsText.set(false);
		host.inputChanges.length = 0;
		await reopened(fixture);
		expect(host.inputChanges).toEqual([]);
		expect(host.inputValue()).toBe('an');
	});

	it('clears the left text on a later open when a listener canceled the open that typing asked for', async () => {
		const fixture = await parent(() => undefined);
		const host = fixture.componentInstance;
		await opened(fixture);
		await userEvent.type(input(), 'an');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		host.cancelsOpens.set(true);
		host.keepsText.set(true);
		input().focus();
		await userEvent.keyboard('a');
		await settle(fixture);
		expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		host.cancelsOpens.set(false);
		host.keepsText.set(false);
		host.inputChanges.length = 0;
		await reopened(fixture);
		expect(host.inputChanges.map((change) => [change.value, change.reason])).toEqual([['', 'input-clear']]);
	});

	it('lists by the live text while closing when the parent does not follow the open that typing asked for', async () => {
		const fixture = await parent((host) => {
			host.open.set(false);
		});
		await opened(fixture);
		await userEvent.type(input(), 'ban');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		fixture.componentInstance.ignoresOpens.set(true);
		input().focus();
		await userEvent.keyboard('{Backspace}{Backspace}');
		await userEvent.keyboard('{Backspace}ap');
		await settle(fixture);
		expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		expect(visibleOptions().map((option) => option.textContent.trim())).toEqual(['apple', 'apricot']);
	});

	it('forgets an arrow key on the trigger whose open a listener canceled', async () => {
		const fixture = await parent((host) => {
			host.open.set(false);
			host.cancelsOpens.set(true);
		});
		const host = fixture.componentInstance;
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		host.cancelsOpens.set(false);
		host.open.set(true);
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(3);
		});
		await settle(fixture);
		expect(document.querySelector('[data-highlighted]')).toBeNull();
	});
});

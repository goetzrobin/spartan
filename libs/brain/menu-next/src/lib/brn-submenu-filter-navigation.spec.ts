import type { ComponentFixture } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';
import {
	type PlainParentHost,
	pointedAt,
	renderFilterParent,
	renderPlainParent,
} from './brn-submenu-filter-testing.test';

async function focusOn(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	await until(fixture, () => expect(focused()).toBe(id));
}

const box = (id: string) => get(id) as HTMLInputElement;

/** A plain menu with the focus on the trigger of its filterable submenu. */
async function renderOnTrigger(
	setUp: (host: PlainParentHost) => void = () => undefined,
): Promise<ComponentFixture<PlainParentHost>> {
	const fixture = await renderPlainParent(setUp);
	get('folder-trigger').focus();
	await settle(fixture);
	return fixture;
}

describe('a filterable submenu in a plain menu', () => {
	it('is a dialog named by its trigger [menu-229, menu-168]', async () => {
		const fixture = await renderOnTrigger();
		expect(get('trigger').getAttribute('aria-haspopup')).toBe('menu');
		expect(get('folder-trigger').getAttribute('aria-haspopup')).toBe('dialog');
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		expect(get('folder-popup').getAttribute('role')).toBe('dialog');
		expect(get('folder-trigger').getAttribute('aria-controls')).toBe(get('folder-popup').id);
		expect(get('folder-popup').getAttribute('aria-labelledby')).toBe(get('folder-trigger').id);
		expect(get('folder-popup').contains(get('folder-input'))).toBe(true);
	});

	it('leaves the arrow keys along the list to the menu [menu-230, menu-376]', async () => {
		const fixture = await renderOnTrigger();
		await press(fixture, '{ArrowUp}');
		expect(focused()).toBe('rename');
		expect(find('folder-popup')).toBeNull();
		await press(fixture, '{ArrowDown}{ArrowDown}');
		expect(focused()).toBe('delete');
	});

	it('takes the native scrolling from those keys [menu-380]', async () => {
		await renderOnTrigger();
		const key = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
		get('folder-trigger').dispatchEvent(key);
		expect(key.defaultPrevented).toBe(true);
		expect(focused()).toBe('delete');
	});

	it('leaves Home to the menu [menu-379]', async () => {
		const fixture = await renderOnTrigger();
		await press(fixture, '{Home}');
		expect(focused()).toBe('rename');
		expect(find('folder-popup')).toBeNull();
	});

	it('is followed by a disabled item the arrow keys reach [menu-231]', async () => {
		const fixture = await renderOnTrigger((host) => {
			host.deleteDisabled.set(true);
		});
		await press(fixture, '{ArrowDown}');
		expect(focused()).toBe('delete');
	});

	it.each([
		[true, 'rename', 'menu-232'],
		[false, 'folder-trigger', 'menu-233'],
	])('as the last item, with loopFocus %s, gives the focus on to %s [%s]', async (loopFocus, to) => {
		const fixture = await renderOnTrigger((host) => {
			host.loopFocus.set(loopFocus);
			host.withDelete.set(false);
		});
		await press(fixture, '{ArrowDown}');
		expect(focused()).toBe(to);
	});

	it('takes the focus back when the open key repeats [menu-374]', async () => {
		const fixture = await renderOnTrigger();
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		get('folder-trigger').focus();
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		expect(find('folder-popup')).not.toBeNull();
	});

	it('closes with the close key on its trigger [menu-377]', async () => {
		const fixture = await renderOnTrigger();
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		get('folder-trigger').focus();
		await press(fixture, '{ArrowLeft}');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
	});

	it('keeps its automatic highlight when a key enters it after the pointer opened it [menu-375]', async () => {
		const fixture = await renderPlainParent((host) => {
			host.autoHighlight.set('always');
		});
		await userEvent.hover(get('folder-trigger'));
		await until(fixture, () => expect(find('folder-popup')).not.toBeNull());
		await until(fixture, () => expect(pointedAt('folder-input')).toBe('documents'));
		await focusOn(fixture, 'folder-trigger');
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		expect(pointedAt('folder-input')).toBe('documents');
		await userEvent.unhover(get('folder-trigger'));
	});

	it('always highlights an item with autoHighlight always [menu-214]', async () => {
		const fixture = await renderOnTrigger((host) => {
			host.autoHighlight.set('always');
		});
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		await until(fixture, () => expect(pointedAt('folder-input')).toBe('documents'));
		await press(fixture, '{ArrowUp}');
		expect(pointedAt('folder-input')).toBe('downloads');
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('folder-input')).toBe('documents');
	});

	it('stays open for a close key that composes text [menu-381]', async () => {
		const fixture = await renderOnTrigger();
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		get('folder-input').dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowLeft', keyCode: 229, bubbles: true, cancelable: true }),
		);
		await settle(fixture);
		expect(get('folder-trigger').getAttribute('aria-expanded')).toBe('true');
		expect(focused()).toBe('folder-input');
	});
});

describe('the keys of a filterable menu with submenus', () => {
	it('open a submenu only from the end of the query [menu-222]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, 'mo{ArrowDown}');
		expect(pointedAt('input')).toBe('folder-trigger');
		box('input').setSelectionRange(1, 1);
		await press(fixture, '{ArrowRight}');
		expect(box('input').selectionStart).toBe(2);
		expect(get('folder-trigger').getAttribute('aria-expanded')).toBe('false');
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'folder-input');
	});

	it('close a submenu only from the start of its query [menu-223]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		await press(fixture, 'do{ArrowLeft}{ArrowLeft}');
		expect(box('folder-input').selectionStart).toBe(0);
		expect(focused()).toBe('folder-input');
		await press(fixture, '{ArrowLeft}');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(focused()).toBe('input');
	});

	it('open nothing while they compose text or with a modifier [menu-255, menu-284]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}');
		const init = { key: 'ArrowRight', bubbles: true, cancelable: true };
		get('input').dispatchEvent(new KeyboardEvent('keydown', { ...init, keyCode: 229 }));
		get('input').dispatchEvent(new KeyboardEvent('keydown', { ...init, metaKey: true }));
		await settle(fixture);
		expect(find('folder-popup')).toBeNull();
		expect(pointedAt('input')).toBe('folder-trigger');
	});

	it('leave the whole menu with Tab from a submenu [menu-226]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		await press(fixture, '{Tab}');
		await focusOn(fixture, 'outside');
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(find('folder-popup')).toBeNull();
	});

	describe.each([
		['a filterable', '{ArrowDown}', 'folder', 'folder-input'],
		['a plain', '{ArrowDown}{ArrowDown}', 'share', 'email'],
	])('for %s submenu', (_kind, reach, name, child) => {
		it.each([
			['{ArrowRight}', '{ArrowLeft}'],
			['{ArrowRight}', '{Shift>}{Tab}{/Shift}'],
			['{Enter}', '{Escape}'],
		])('open it with %s and give the focus back to the input with %s [menu-337]', async (open, close) => {
			const fixture = await renderFilterParent((host) => {
				host.openOnHover.set(false);
			});
			await press(fixture, reach + open);
			await focusOn(fixture, child);
			await press(fixture, close);
			await until(fixture, () => expect(find(`${name}-popup`)).toBeNull());
			await focusOn(fixture, 'input');
			await press(fixture, 'ren');
			expect(box('input').value).toBe('ren');
			expect(get('rename').hidden).toBe(false);
		});
	});

	it('are reported as the reason the highlight left and came back [menu-335]', async () => {
		const fixture = await renderFilterParent();
		const { highlighted } = fixture.componentInstance;
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		expect(highlighted.mock.lastCall?.[0]).toMatchObject({ item: null, reason: 'keyboard' });
		expect(highlighted.mock.lastCall?.[0].event).toMatchObject({ key: 'ArrowRight' });
		await press(fixture, '{ArrowLeft}');
		await focusOn(fixture, 'input');
		expect(highlighted.mock.lastCall?.[0]).toMatchObject({ item: get('folder-trigger'), reason: 'keyboard' });
	});

	it('are not reported as the reason when Enter opens a submenu [menu-336]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{Enter}');
		await focusOn(fixture, 'folder-input');
		const { highlighted } = fixture.componentInstance;
		expect(highlighted.mock.lastCall?.[0]).toMatchObject({ item: null, reason: 'none' });
	});
});

describe('a submenu whose closing the app prevents', () => {
	it('keeps its trigger when the query filters it out [menu-265]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.keepsFolder.set(true);
		});
		await userEvent.hover(get('folder-trigger'));
		await until(fixture, () => expect(find('folder-popup')).not.toBeNull());
		await press(fixture, 'zzz');
		expect(box('input').value).toBe('zzz');
		expect(get('rename').hidden).toBe(true);
		expect(get('folder-trigger').hidden).toBe(false);
		expect(find('folder-popup')).not.toBeNull();
		await userEvent.unhover(get('folder-trigger'));
	});
});

describe('the label of a submenu trigger', () => {
	it('is what the query matches [menu-260]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.label.set('Move to directory');
		});
		await press(fixture, 'directory');
		expect(get('rename').hidden).toBe(true);
		expect(get('folder-trigger').hidden).toBe(false);
	});
});

describe('an item of a plain submenu in a filterable menu', () => {
	it('closes the whole menu without giving the focus to the input [menu-172]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.exiting.set('exiting');
		});
		await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'email');
		const focusedInput = vi.fn();
		get('input').addEventListener('focus', focusedInput);
		await press(fixture, '{Enter}');
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
		await settle(fixture, 50);
		expect(focusedInput).not.toHaveBeenCalled();
		expect(focused()).not.toBe('input');
	});
});

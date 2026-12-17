import type { ComponentFixture } from '@angular/core/testing';
import type { BrnTextDirection } from '@spartan-ng/brain/core';
import { userEvent } from 'vitest/browser';
import {
	type CompositeHost,
	focus,
	focused,
	get,
	list,
	mount,
	press,
	settle,
	tabIndexes,
	type TestItem,
	walk,
} from './brn-composite-testing.test';
import type { BrnCompositeOrientation } from './model/brn-composite-model';

interface Keys {
	readonly name: string;
	readonly orientation: BrnCompositeOrientation;
	readonly direction: BrnTextDirection | null;
	readonly previous: string;
	readonly next: string;
}

const HORIZONTAL_LTR: Keys = {
	name: 'horizontal ltr',
	orientation: 'horizontal',
	direction: 'ltr',
	previous: 'ArrowLeft',
	next: 'ArrowRight',
};
const HORIZONTAL_RTL: Keys = {
	name: 'horizontal rtl',
	orientation: 'horizontal',
	direction: 'rtl',
	previous: 'ArrowRight',
	next: 'ArrowLeft',
};
const VERTICAL: Keys = {
	name: 'vertical',
	orientation: 'vertical',
	direction: null,
	previous: 'ArrowUp',
	next: 'ArrowDown',
};
const TABLISTS: readonly Keys[] = [HORIZONTAL_LTR, HORIZONTAL_RTL, VERTICAL];

const FOCUSABLE_DISABLED = { disabled: true, focusableWhenDisabled: true } as const;

function tablist(
	keys: Keys,
	items: readonly TestItem[] = list('1', '2', '3'),
): Promise<ComponentFixture<CompositeHost>> {
	return mount((host) => {
		host.orientation.set(keys.orientation);
		host.dir.set(keys.direction);
		host.enableHomeAndEndKeys.set(true);
		host.items.set(items);
	});
}

function lastKeydownPrevented(fixture: ComponentFixture<CompositeHost>): boolean {
	return fixture.componentInstance.keydowns.at(-1)?.defaultPrevented ?? false;
}

async function tab(fixture: ComponentFixture<unknown>, shift = false): Promise<void> {
	await userEvent.keyboard(shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}');
	fixture.detectChanges();
}

describe('navigation of a tab list', () => {
	it('does not wrap focus past the first tab when `loopFocus` is false [cmp-96]', async () => {
		const fixture = await mount((host) => {
			host.orientation.set('horizontal');
			host.loopFocus.set(false);
		});
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowLeft');
		expect(get('1')).toHaveFocus();
	});

	it('does not wrap focus past the last tab when `loopFocus` is false [cmp-97]', async () => {
		const fixture = await mount((host) => {
			host.orientation.set('horizontal');
			host.loopFocus.set(false);
		});
		focus(fixture, get('3'));
		press(fixture, get('3'), 'ArrowRight');
		expect(get('3')).toHaveFocus();
	});

	it('moves focus to a tab disabled with the `disabled` prop [cmp-98]', async () => {
		const fixture = await tablist(HORIZONTAL_LTR, [{ id: '1' }, { id: '2', ...FOCUSABLE_DISABLED }, { id: '3' }]);
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowRight');
		expect(get('2')).toHaveFocus();
	});

	it('skips a natively disabled tab in a single keypress [cmp-99]', async () => {
		const fixture = await tablist(HORIZONTAL_LTR, [
			{ id: '1', tag: 'button' },
			{ id: '2', tag: 'button', nativeDisabled: true },
			{ id: '3', tag: 'button' },
		]);
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowRight');
		expect(get('3')).toHaveFocus();
		press(fixture, get('3'), 'ArrowLeft');
		expect(get('1')).toHaveFocus();
	});

	describe.each(TABLISTS)('when focus is on a tab element in a $name tablist', (keys) => {
		it('moves focus to the last tab without activating it if focus is on the first tab [cmp-105]', async () => {
			const fixture = await tablist(keys);
			focus(fixture, get('1'));
			press(fixture, get('1'), keys.previous);
			expect(get('3')).toHaveFocus();
			expect(fixture.componentInstance.keydowns).toHaveLength(1);
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});

		it('moves focus to the previous tab without activating it [cmp-106]', async () => {
			const fixture = await tablist(keys);
			focus(fixture, get('2'));
			press(fixture, get('2'), keys.previous);
			expect(get('1')).toHaveFocus();
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});

		it('moves focus to a disabled tab without activating it, going backward [cmp-107]', async () => {
			const fixture = await tablist(keys, [{ id: '1' }, { id: '2', ...FOCUSABLE_DISABLED }, { id: '3' }]);
			focus(fixture, get('3'));
			press(fixture, get('3'), keys.previous);
			expect(get('2')).toHaveFocus();
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});

		it('moves focus to the first tab without activating it if focus is on the last tab [cmp-108]', async () => {
			const fixture = await tablist(keys);
			focus(fixture, get('3'));
			press(fixture, get('3'), keys.next);
			expect(get('1')).toHaveFocus();
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});

		it('moves focus to the next tab without activating it [cmp-109]', async () => {
			const fixture = await tablist(keys);
			focus(fixture, get('2'));
			press(fixture, get('2'), keys.next);
			expect(get('3')).toHaveFocus();
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});

		it('moves focus to a disabled tab without activating it, going forward [cmp-110]', async () => {
			const fixture = await tablist(keys, [{ id: '1' }, { id: '2', ...FOCUSABLE_DISABLED }, { id: '3' }]);
			focus(fixture, get('1'));
			press(fixture, get('1'), keys.next);
			expect(get('2')).toHaveFocus();
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});

		it.each([
			{ modifierKey: 'Shift', init: { shiftKey: true } },
			{ modifierKey: 'Control', init: { ctrlKey: true } },
			{ modifierKey: 'Alt', init: { altKey: true } },
			{ modifierKey: 'Meta', init: { metaKey: true } },
		])('does not move focus when modifier key: $modifierKey is pressed [cmp-111]', async ({ init }) => {
			const fixture = await tablist(keys);
			focus(fixture, get('1'));
			expect(press(fixture, get('1'), keys.next, init)).toBe(true);
			expect(get('1')).toHaveFocus();
			expect(press(fixture, get('1'), keys.previous, init)).toBe(true);
			expect(get('1')).toHaveFocus();
			expect(fixture.componentInstance.changes).toEqual([]);
		});
	});

	describe('regardless of orientation', () => {
		it('Home moves focus to the first tab without activating it [cmp-112]', async () => {
			const fixture = await tablist(HORIZONTAL_LTR);
			focus(fixture, get('3'));
			press(fixture, get('3'), 'Home');
			expect(get('1')).toHaveFocus();
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});

		it('Home moves focus to a disabled tab without activating it [cmp-113]', async () => {
			const fixture = await tablist(HORIZONTAL_LTR, [{ id: '1', ...FOCUSABLE_DISABLED }, { id: '2' }, { id: '3' }]);
			focus(fixture, get('3'));
			press(fixture, get('3'), 'Home');
			expect(get('1')).toHaveFocus();
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});

		it('End moves focus to the last tab without activating it [cmp-114]', async () => {
			const fixture = await tablist(VERTICAL);
			focus(fixture, get('1'));
			press(fixture, get('1'), 'End');
			expect(get('3')).toHaveFocus();
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});

		it('End moves focus to a disabled tab without activating it [cmp-115]', async () => {
			const fixture = await tablist(HORIZONTAL_LTR, [{ id: '1' }, { id: '2' }, { id: '3', ...FOCUSABLE_DISABLED }]);
			focus(fixture, get('1'));
			press(fixture, get('1'), 'End');
			expect(get('3')).toHaveFocus();
			expect(lastKeydownPrevented(fixture)).toBe(true);
		});
	});

	describe('roving focus after tab removal', () => {
		it('moves the tab stop off a hidden successor when the highlighted tab is removed [cmp-100]', async () => {
			const tabs: TestItem[] = [{ id: '0', active: true }, { id: '1' }, { id: '2', hidden: true }, { id: '3' }];
			const fixture = await tablist(HORIZONTAL_LTR, tabs);
			focus(fixture, get('0'));
			press(fixture, get('0'), 'ArrowRight');
			expect(get('1')).toHaveFocus();

			fixture.componentInstance.items.set([{ id: '0' }, { id: '2', hidden: true }, { id: '3' }]);
			await settle(fixture);
			expect(tabIndexes('0', '2', '3')).toEqual(['0', '-1', '-1']);
		});

		it('can fall back to a tab that is focusable when disabled [cmp-101]', async () => {
			const tabs: TestItem[] = [{ id: '0', ...FOCUSABLE_DISABLED }, { id: '1' }, { id: '2', active: true }];
			const fixture = await tablist(HORIZONTAL_LTR, tabs);
			expect(get('2')).toHaveAttribute('tabindex', '0');

			fixture.componentInstance.items.set(tabs.slice(0, 2));
			await settle(fixture);
			expect(tabIndexes('0', '1')).toEqual(['0', '-1']);
		});

		it('keeps the tab stop on the selected tab when focus is inside the list [cmp-102]', async () => {
			const tabs: TestItem[] = [{ id: '0' }, { id: '1' }, { id: '2', active: true }];
			const fixture = await tablist(HORIZONTAL_LTR, tabs);
			focus(fixture, get('2'));

			fixture.componentInstance.items.set(tabs.slice(1));
			await settle(fixture);
			expect(tabIndexes('1', '2')).toEqual(['-1', '0']);
		});

		it('keeps tracking a successor through subsequent removals [cmp-103]', async () => {
			const tabs: TestItem[] = [{ id: '0' }, { id: '1', active: true }, { id: '2' }, { id: '3' }];
			const fixture = await tablist(HORIZONTAL_LTR, tabs);
			expect(get('1')).toHaveAttribute('tabindex', '0');

			fixture.componentInstance.items.set(list('0', '2', '3'));
			await settle(fixture);
			expect(get('2')).toHaveAttribute('tabindex', '0');

			fixture.componentInstance.items.set(list('2', '3'));
			await settle(fixture);
			expect(tabIndexes('2', '3')).toEqual(['0', '-1']);
		});

		it('keeps a roving focus entry point when a controlled selected tab is removed [cmp-104]', async () => {
			const tabs: TestItem[] = [{ id: '0' }, { id: '1' }, { id: '2', active: true }];
			const fixture = await tablist(HORIZONTAL_LTR, tabs);

			fixture.componentInstance.items.set(tabs.slice(0, 2));
			await settle(fixture);
			expect(tabIndexes('0', '1')).toEqual(['0', '-1']);

			focus(fixture, get('before'));
			await tab(fixture);
			expect(get('0')).toHaveFocus();
			press(fixture, get('0'), 'ArrowRight');
			expect(get('1')).toHaveFocus();
		});
	});

	describe('highlight synchronization on external value change relative to focus', () => {
		const selected = (id: string): TestItem[] => ['1', '2', '3'].map((tabId) => ({ id: tabId, active: tabId === id }));

		it('when focus is outside the tablist, highlight follows the new active tab (tabIndex=0 moves) [cmp-117]', async () => {
			const fixture = await tablist(HORIZONTAL_LTR, selected('1'));
			expect(tabIndexes('1', '2', '3')).toEqual(['0', '-1', '-1']);

			fixture.componentInstance.items.set(selected('3'));
			await settle(fixture);
			expect(tabIndexes('1', '2', '3')).toEqual(['-1', '-1', '0']);

			fixture.componentInstance.items.set(selected('2'));
			await settle(fixture);
			expect(tabIndexes('1', '2', '3')).toEqual(['-1', '0', '-1']);
		});

		it('when focus is inside the tablist, highlight stays put on external change and arrow keys continue from the focused tab [cmp-118]', async () => {
			const fixture = await tablist(HORIZONTAL_LTR, selected('1'));
			focus(fixture, get('1'));
			expect(get('1')).toHaveAttribute('tabindex', '0');

			fixture.componentInstance.items.set(selected('3'));
			await settle(fixture);
			expect(tabIndexes('1', '2', '3')).toEqual(['0', '-1', '-1']);

			press(fixture, get('1'), 'ArrowRight');
			expect(get('2')).toHaveFocus();
		});
	});
});

describe('navigation of a radio group', () => {
	const checked = (ids: readonly string[], id: string): TestItem[] =>
		ids.map((radio) => ({ id: radio, active: radio === id }));

	it('is not a tab stop when the whole group is disabled [cmp-121]', async () => {
		const fixture = await mount((host) => {
			host.items.set(list('a', 'b'));
			host.disabled.set(true);
		});
		expect(tabIndexes('a', 'b')).toEqual(['-1', '-1']);
		focus(fixture, get('before'));
		await tab(fixture);
		expect(get('after')).toHaveFocus();
	});

	describe.each([
		{ direction: 'ltr' as const, next: 'ArrowRight', previous: 'ArrowLeft' },
		{ direction: 'rtl' as const, next: 'ArrowLeft', previous: 'ArrowRight' },
	])('direction: $direction', ({ direction, next, previous }) => {
		it('moves focus with arrow keys and Tab [cmp-122]', async () => {
			const fixture = await mount((host) => {
				host.dir.set(direction);
				host.items.set(list('a', 'b', 'c'));
			});
			focus(fixture, get('a'));
			expect(
				walk(fixture, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp', previous, next]),
			).toEqual(['b', 'c', 'a', 'c', 'b', 'a', 'c', 'a']);

			await tab(fixture);
			expect(get('after')).toHaveFocus();
			await tab(fixture, true);
			expect(get('a')).toHaveFocus();

			press(fixture, get('a'), previous);
			expect(get('c')).toHaveFocus();
			await tab(fixture, true);
			await tab(fixture);
			expect(get('c')).toHaveFocus();
		});

		it('when Shift is pressed arrow keys move focus normally [cmp-123]', async () => {
			const fixture = await mount((host) => {
				host.dir.set(direction);
				host.modifierKeys.set(['Shift']);
				host.items.set(list('a', 'b', 'c'));
			});
			focus(fixture, get('a'));
			press(fixture, get('a'), next, { shiftKey: true });
			expect(get('b')).toHaveFocus();
			press(fixture, get('b'), 'ArrowDown', { shiftKey: true });
			expect(get('c')).toHaveFocus();
		});
	});

	it('moves the tab stop to the checked radio when the highlighted radio is removed [cmp-124]', async () => {
		const fixture = await mount((host) => host.items.set(checked(['a', 'b', 'c'], 'b')));
		focus(fixture, get('b'));
		press(fixture, get('b'), 'ArrowDown');
		expect(get('c')).toHaveAttribute('tabindex', '0');

		fixture.componentInstance.items.set(checked(['a', 'b'], 'b'));
		await settle(fixture);
		expect(tabIndexes('a', 'b')).toEqual(['-1', '0']);
	});

	it('moves the tab stop to the checked radio when the value changes from outside the group [cmp-125]', async () => {
		const fixture = await mount((host) => host.items.set(checked(['a', 'b'], 'a')));
		expect(get('a')).toHaveAttribute('tabindex', '0');

		fixture.componentInstance.items.set(checked(['a', 'b'], 'b'));
		await settle(fixture);
		focus(fixture, get('before'));
		await tab(fixture);
		expect(get('b')).toHaveFocus();
	});

	it.each([
		{ name: 'first', from: ['a', 'c'], to: ['b', 'c'] },
		{ name: 'last', from: ['c', 'a'], to: ['c', 'b'] },
	])(
		'moves the tab stop to a newly mounted checked radio that replaces the $name radio [cmp-126]',
		async ({ from, to }) => {
			const fixture = await mount((host) => host.items.set(checked(from, 'a')));
			expect(get('a')).toHaveAttribute('tabindex', '0');

			fixture.componentInstance.items.set(checked(to, 'b'));
			await settle(fixture);
			focus(fixture, get('before'));
			await tab(fixture);
			expect(get('b')).toHaveFocus();
		},
	);

	it('keeps the tab stop on the focused radio when the value changes [cmp-127]', async () => {
		const fixture = await mount((host) => host.items.set(checked(['a', 'b'], 'b')));
		focus(fixture, get('before'));
		await tab(fixture);
		expect(get('b')).toHaveFocus();

		fixture.componentInstance.items.set(checked(['a', 'b'], 'a'));
		await settle(fixture);
		expect(tabIndexes('a', 'b')).toEqual(['-1', '0']);
	});

	it('sets tabIndex=0 to the correct element initially [cmp-128]', async () => {
		await mount((host) => host.items.set(checked(['a', 'b'], 'b')));
		expect(tabIndexes('a', 'b')).toEqual(['-1', '0']);
	});
});

describe('navigation of a toggle group', () => {
	it.each([
		{
			direction: 'ltr' as const,
			orientation: 'horizontal' as const,
			next: 'ArrowRight',
			previous: 'ArrowLeft',
			ignored: ['ArrowDown', 'ArrowUp'],
		},
		{
			direction: 'ltr' as const,
			orientation: 'vertical' as const,
			next: 'ArrowDown',
			previous: 'ArrowUp',
			ignored: ['ArrowRight', 'ArrowLeft'],
		},
		{
			direction: 'rtl' as const,
			orientation: 'horizontal' as const,
			next: 'ArrowLeft',
			previous: 'ArrowRight',
			ignored: ['ArrowDown', 'ArrowUp'],
		},
		{
			direction: 'rtl' as const,
			orientation: 'vertical' as const,
			next: 'ArrowDown',
			previous: 'ArrowUp',
			ignored: ['ArrowLeft', 'ArrowRight'],
		},
	])(
		'$direction, orientation: $orientation moves focus with arrow keys [cmp-129]',
		async ({ direction, orientation, next, previous, ignored }) => {
			const fixture = await mount((host) => {
				host.dir.set(direction);
				host.orientation.set(orientation);
			});
			focus(fixture, get('before'));
			await tab(fixture);
			expect(get('1')).toHaveFocus();
			expect(get('1')).toHaveAttribute('tabindex', '0');

			expect(walk(fixture, [next, next, next, previous, previous, ...ignored])).toEqual([
				'2',
				'3',
				'1',
				'3',
				'2',
				'2',
				'2',
			]);
			expect(get('2')).toHaveAttribute('tabindex', '0');
		},
	);

	it('Home key moves focus to the first item [cmp-130]', async () => {
		const fixture = await mount((host) => {
			host.orientation.set('horizontal');
			host.enableHomeAndEndKeys.set(true);
		});
		focus(fixture, get('1'));
		expect(walk(fixture, ['ArrowRight', 'ArrowRight', 'Home', 'ArrowRight', 'Home'])).toEqual([
			'2',
			'3',
			'1',
			'2',
			'1',
		]);
		expect(get('1')).toHaveAttribute('tabindex', '0');
	});

	it('End key moves focus to the last item [cmp-131]', async () => {
		const fixture = await mount((host) => {
			host.orientation.set('horizontal');
			host.enableHomeAndEndKeys.set(true);
		});
		focus(fixture, get('1'));
		expect(walk(fixture, ['End', 'ArrowLeft', 'End'])).toEqual(['3', '2', '3']);
		expect(get('3')).toHaveAttribute('tabindex', '0');
		expect(focused()).toBe('3');
	});
});

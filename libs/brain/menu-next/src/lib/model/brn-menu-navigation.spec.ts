import {
	type BrnMenuKeyContext,
	brnMenuEntryIndex,
	brnMenuKeyAction,
	brnMenuNextFocusable,
	brnMenuNextIndex,
	brnMenuReachable,
	brnMenuRevealScrollTop,
	brnMenuTriggerOpenEdge,
	brnPointerMoved,
} from './brn-menu-navigation';

const vertical: BrnMenuKeyContext = { orientation: 'vertical', parentOrientation: null, rtl: false };

describe('brnMenuNextIndex', () => {
	it('moves to the next and the previous item', () => {
		expect(brnMenuNextIndex(3, 0, 'next', true)).toBe(1);
		expect(brnMenuNextIndex(3, 1, 'previous', true)).toBe(0);
	});

	it('wraps around at both ends when looping', () => {
		expect(brnMenuNextIndex(3, 2, 'next', true)).toBe(0);
		expect(brnMenuNextIndex(3, 0, 'previous', true)).toBe(2);
	});

	it('stays at the ends when not looping', () => {
		expect(brnMenuNextIndex(3, 2, 'next', false)).toBe(2);
		expect(brnMenuNextIndex(3, 0, 'previous', false)).toBe(0);
	});

	it('enters the list at the start with next and at the end with previous when nothing is highlighted', () => {
		expect(brnMenuNextIndex(3, -1, 'next', false)).toBe(0);
		expect(brnMenuNextIndex(3, -1, 'previous', false)).toBe(2);
	});

	it('jumps to the first and the last item', () => {
		expect(brnMenuNextIndex(4, 2, 'first', true)).toBe(0);
		expect(brnMenuNextIndex(4, 1, 'last', true)).toBe(3);
	});

	it('has nothing to move to in an empty list', () => {
		expect(brnMenuNextIndex(0, -1, 'next', true)).toBe(-1);
		expect(brnMenuNextIndex(0, -1, 'last', true)).toBe(-1);
	});
});

describe('brnMenuKeyAction', () => {
	it('uses the up and down arrows in a vertical menu, Home and End everywhere', () => {
		expect(brnMenuKeyAction('ArrowDown', false, vertical)).toBe('next');
		expect(brnMenuKeyAction('ArrowUp', false, vertical)).toBe('previous');
		expect(brnMenuKeyAction('Home', false, vertical)).toBe('first');
		expect(brnMenuKeyAction('End', false, vertical)).toBe('last');
		expect(brnMenuKeyAction('ArrowRight', false, vertical)).toBeNull();
	});

	it('uses the left and right arrows in a horizontal menu, swapped in rtl', () => {
		const horizontal: BrnMenuKeyContext = { ...vertical, orientation: 'horizontal' };
		expect(brnMenuKeyAction('ArrowRight', false, horizontal)).toBe('next');
		expect(brnMenuKeyAction('ArrowLeft', false, horizontal)).toBe('previous');
		expect(brnMenuKeyAction('ArrowLeft', false, { ...horizontal, rtl: true })).toBe('next');
		expect(brnMenuKeyAction('ArrowDown', false, horizontal)).toBeNull();
	});

	it.each([
		{ orientation: 'vertical', rtl: false, open: 'ArrowRight', close: 'ArrowLeft' },
		{ orientation: 'vertical', rtl: true, open: 'ArrowLeft', close: 'ArrowRight' },
		{ orientation: 'horizontal', rtl: false, open: 'ArrowDown', close: 'ArrowUp' },
		{ orientation: 'horizontal', rtl: true, open: 'ArrowDown', close: 'ArrowUp' },
	] as const)(
		'opens a submenu of a $orientation menu (rtl: $rtl) with $open and closes it with $close',
		({ orientation, rtl, open, close }) => {
			expect(brnMenuKeyAction(open, true, { orientation, parentOrientation: null, rtl })).toBe('open-submenu');
			expect(brnMenuKeyAction(close, false, { orientation: 'vertical', parentOrientation: orientation, rtl })).toBe(
				orientation === 'horizontal' ? 'previous' : 'close-submenu',
			);
		},
	);

	it('opens a submenu only from a submenu trigger and closes only a submenu', () => {
		expect(brnMenuKeyAction('ArrowRight', false, vertical)).toBeNull();
		expect(brnMenuKeyAction('ArrowLeft', false, vertical)).toBeNull();
		expect(brnMenuKeyAction('ArrowLeft', false, { ...vertical, parentOrientation: 'vertical' })).toBe('close-submenu');
	});
});

describe('brnMenuNextFocusable', () => {
	it('steps over an item that cannot take focus in both directions', () => {
		expect(brnMenuNextFocusable([true, false, true], 0, 'next', true)).toBe(2);
		expect(brnMenuNextFocusable([true, false, true], 2, 'previous', true)).toBe(0);
	});

	it('lands on the first or the last item that can take focus', () => {
		expect(brnMenuNextFocusable([false, true, true, false], -1, 'first', true)).toBe(1);
		expect(brnMenuNextFocusable([false, true, true, false], -1, 'last', true)).toBe(2);
	});

	it('wraps past an unfocusable end when looping, and stays put when not', () => {
		expect(brnMenuNextFocusable([true, true, false], 1, 'next', true)).toBe(0);
		expect(brnMenuNextFocusable([true, true, false], 1, 'next', false)).toBe(1);
	});

	it('stays put when no item can take focus', () => {
		expect(brnMenuNextFocusable([false, false], 0, 'next', true)).toBe(0);
		expect(brnMenuNextFocusable([false, false], -1, 'first', true)).toBe(-1);
	});
});

describe('brnMenuEntryIndex', () => {
	it('enters at the first or the last enabled item', () => {
		expect(brnMenuEntryIndex([false, true, true, false], 'first')).toBe(1);
		expect(brnMenuEntryIndex([false, true, true, false], 'last')).toBe(2);
		expect(brnMenuEntryIndex([true, true], 'first')).toBe(0);
	});

	it('has nowhere to enter when every item is disabled, or there is none', () => {
		expect(brnMenuEntryIndex([false, false], 'first')).toBe(-1);
		expect(brnMenuEntryIndex([], 'last')).toBe(-1);
	});
});

describe('brnMenuRevealScrollTop', () => {
	const view = { top: 100, bottom: 200 };

	it('leaves the scroll alone for an item already in view', () => {
		expect(brnMenuRevealScrollTop({ top: 120, bottom: 150 }, view, 40)).toBe(40);
	});

	it('scrolls up just far enough to show an item above the view', () => {
		expect(brnMenuRevealScrollTop({ top: 80, bottom: 110 }, view, 40)).toBe(20);
	});

	it('scrolls down just far enough to show an item below the view', () => {
		expect(brnMenuRevealScrollTop({ top: 190, bottom: 220 }, view, 40)).toBe(60);
	});

	it('shows the top of an item taller than the view', () => {
		expect(brnMenuRevealScrollTop({ top: 150, bottom: 400 }, view, 0)).toBe(50);
	});
});

describe('brnPointerMoved', () => {
	it('tells a pointer that moved from one that only rests', () => {
		expect(brnPointerMoved({ movementX: 0, movementY: 0 })).toBe(false);
		expect(brnPointerMoved({ movementX: 0, movementY: -2 })).toBe(true);
		expect(brnPointerMoved({ movementX: 3, movementY: 0 })).toBe(true);
	});
});

describe('brnMenuReachable', () => {
	it.each([
		['enabled', 'entry', true],
		['enabled', 'arrow', true],
		['enabled', 'arrow-skipping-disabled', true],
		['enabled', 'typeahead', true],
		['enabled', 'pointer', true],
		['aria-disabled', 'entry', false],
		['aria-disabled', 'arrow', true],
		['aria-disabled', 'arrow-skipping-disabled', false],
		['aria-disabled', 'typeahead', true],
		['aria-disabled', 'pointer', true],
		['native-disabled', 'entry', false],
		['native-disabled', 'arrow', false],
		['native-disabled', 'arrow-skipping-disabled', false],
		['native-disabled', 'typeahead', false],
		['native-disabled', 'pointer', false],
	] as const)('an %s item is reachable by %s: %s', (focusability, via, reachable) => {
		expect(brnMenuReachable(focusability, via)).toBe(reachable);
	});
});

describe('brnMenuTriggerOpenEdge', () => {
	const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'];
	const edges = (
		side: 'top' | 'right' | 'bottom' | 'left',
		rtl = false,
		orientation: 'vertical' | 'horizontal' = 'vertical',
	) => keys.map((key) => brnMenuTriggerOpenEdge(key, { side, rtl, orientation }));

	it('opens a menu above or below on its first item with Down and its last with Up', () => {
		expect(edges('bottom')).toEqual(['last', 'first', null, null, null]);
		expect(edges('top')).toEqual(['last', 'first', null, null, null]);
		expect(edges('bottom', true)).toEqual(['last', 'first', null, null, null]);
	});

	it('uses the inline arrows of a horizontal menu above or below', () => {
		expect(edges('bottom', false, 'horizontal')).toEqual([null, null, 'last', 'first', null]);
		expect(edges('bottom', true, 'horizontal')).toEqual([null, null, 'first', 'last', null]);
	});

	it('opens a menu to the side on its first item with the arrow that points at it', () => {
		expect(edges('right')).toEqual([null, null, null, 'first', null]);
		expect(edges('left')).toEqual([null, null, 'first', null, null]);
	});

	it('swaps the side arrows in a right-to-left page', () => {
		expect(edges('right', true)).toEqual([null, null, 'first', null, null]);
		expect(edges('left', true)).toEqual([null, null, null, 'first', null]);
	});

	it('opens a menu to the side the same way whatever its orientation', () => {
		expect(edges('right', false, 'horizontal')).toEqual(edges('right'));
		expect(edges('left', true, 'horizontal')).toEqual(edges('left', true));
	});
});

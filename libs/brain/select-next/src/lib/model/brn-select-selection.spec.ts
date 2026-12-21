import { describe, expect, it } from 'vitest';
import { brnSelectItemSelected, brnSelectSelectedIndex, brnSelectShowsPlaceholder } from './brn-select-derived';
import {
	brnSelectAutofillMatch,
	brnSelectEqual,
	brnSelectFormValues,
	brnSelectHasValue,
	brnSelectToggled,
} from './brn-select-selection';
import {
	added,
	after,
	changed,
	CONTEXT,
	type Context,
	describeCommands,
	ENTRIES,
	entry,
	listed,
	MEASURE,
	multiple,
	opened,
	px,
	relisting,
	removed,
	settled,
	single,
	SIZED,
	step,
} from './brn-select-table-fixture.test';

const BY_FIRST_LETTER: Context = { ...CONTEXT, isItemEqualToValue: (item, value) => item[0] === value[0] };

describe('internals/itemEquality.ts compareItemEquality', () => {
	it('compares a missing side by identity and never calls the comparer', () => {
		const calls: string[] = [];
		const context: Context = { ...CONTEXT, isItemEqualToValue: (item) => calls.push(item) > 0 };
		expect(brnSelectEqual(null, null, context)).toBe(true);
		expect(brnSelectEqual('apple', null, context)).toBe(false);
		expect(calls).toEqual([]);
	});

	it('asks isItemEqualToValue when both sides are present', () => {
		expect(brnSelectEqual('apple', 'avocado', BY_FIRST_LETTER)).toBe(true);
		expect(brnSelectEqual('apple', 'banana', BY_FIRST_LETTER)).toBe(false);
	});
});

describe('select/store.ts selectors', () => {
	it('hasSelectedValue: a value that serializes to an empty string counts as no value', () => {
		expect(brnSelectHasValue(single(''), CONTEXT)).toBe(false);
		expect(brnSelectHasValue(single(null), CONTEXT)).toBe(false);
		expect(brnSelectHasValue(single('apple'), CONTEXT)).toBe(true);
	});

	it('hasSelectedValue: a multiple select has a value once its list is not empty', () => {
		expect(brnSelectHasValue(multiple(), CONTEXT)).toBe(false);
		expect(brnSelectHasValue(multiple(''), CONTEXT)).toBe(true);
	});

	it('isSelected: the value decides, not the remembered selected index', () => {
		const state = step(settled(single('banana')), { type: 'value-changed', value: single('cherry') }).state;
		expect(brnSelectSelectedIndex(state, CONTEXT)).toBe(1);
		expect(brnSelectItemSelected(state, 'b', CONTEXT)).toBe(false);
		expect(brnSelectItemSelected(state, 'c', CONTEXT)).toBe(true);
	});

	it('SelectTrigger placeholder state: shown while there is no selected value', () => {
		expect(brnSelectShowsPlaceholder(listed(single(null)), CONTEXT)).toBe(true);
		expect(brnSelectShowsPlaceholder(listed(single('apple')), CONTEXT)).toBe(false);
	});
});

describe('select/root/SelectRoot.tsx syncSelectedIndex', () => {
	it('follows the value while the popup is closed', () => {
		const state = step(listed(single('banana')), { type: 'value-changed', value: single('cherry') }).state;
		expect(brnSelectSelectedIndex(state, CONTEXT)).toBe(2);
	});

	it('defers the selected index while the popup is open and syncs it when the popup closes', () => {
		const open = step(settled(single('banana')), { type: 'value-changed', value: single('cherry') }).state;
		expect(brnSelectSelectedIndex(open, CONTEXT)).toBe(1);
		expect(brnSelectSelectedIndex(step(open, { type: 'popup-closed' }).state, CONTEXT)).toBe(2);
	});

	it('findSelectionIndex: a multiple select anchors on the first selected item in rendered order', () => {
		expect(brnSelectSelectedIndex(listed(multiple('cherry', 'apple')), CONTEXT)).toBe(0);
	});
});

describe('internals/itemEquality.ts resolveSelectedIndex', () => {
	it('keeps the anchor of an open multiple select while it stays selected, also when an earlier item joins', () => {
		const open = step(settled(multiple('banana')), { type: 'value-changed', value: multiple('banana', 'apple') }).state;
		const relisted = step(open, changed(entry('a', 'Apple'))).state;
		expect(brnSelectSelectedIndex(relisted, CONTEXT)).toBe(1);
	});

	it('re-elects the first selected item once the anchor stops being selected', () => {
		const open = step(opened(multiple('banana', 'cherry')), { type: 'value-changed', value: multiple('cherry') }).state;
		const relisted = step(open, changed(entry('a', 'Apple'))).state;
		expect(brnSelectSelectedIndex(relisted, CONTEXT)).toBe(2);
	});
});

describe('select/item/SelectItem.tsx commitSelection', () => {
	it('removeItem: toggling a selected value removes every equal value', () => {
		expect(brnSelectToggled(['apple', 'banana'], 'avocado', BY_FIRST_LETTER)).toEqual(['banana']);
		expect(brnSelectToggled(['banana'], 'apple', CONTEXT)).toEqual(['banana', 'apple']);
	});

	it('a single select proposes the item value and asks to close, both with the item-press reason', () => {
		const result = step(opened(single('banana')), {
			type: 'item-clicked',
			key: 'c',
			click: { kind: 'pointer', pointerType: 'touch' },
			cause: 'click',
		});
		expect(describeCommands(result.commands)).toBe('propose cherry item-press by=click');
	});

	it('a multiple select proposes the toggled list, names the toggled item and stays open', () => {
		const result = step(opened(multiple('banana')), {
			type: 'item-clicked',
			key: 'c',
			click: { kind: 'pointer', pointerType: 'touch' },
			cause: 'click',
		});
		expect(describeCommands(result.commands)).toBe('propose [banana cherry] item-press toggled=c by=click');
	});

	it.each([{ disabled: true }, { readOnly: true }])('commits nothing while the root is %o', (context) => {
		const result = step(
			opened(single('banana')),
			{ type: 'item-clicked', key: 'c', click: { kind: 'pointer', pointerType: 'touch' }, cause: 'click' },
			context,
		);
		expect(result.commands).toEqual([]);
	});
});

describe('select/root/SelectRoot.tsx hidden input', () => {
	it('fieldStringValue: one serialized entry for a single value, one per value for a multiple select', () => {
		const context: Context = { ...CONTEXT, itemToStringValue: (value) => value.toUpperCase() };
		expect(brnSelectFormValues(single('apple'), context)).toEqual(['APPLE']);
		expect(brnSelectFormValues(single(null), context)).toEqual(['']);
		expect(brnSelectFormValues(multiple('apple', 'banana'), context)).toEqual(['APPLE', 'BANANA']);
	});

	it('autofill matches the serialized value or label without case, then the rendered item label', () => {
		const entries = [entry('us', 'United States'), { ...entry('de', 'Germany'), value: 'DE' }];
		expect(brnSelectAutofillMatch(entries, 'de', CONTEXT)?.key).toBe('de');
		expect(brnSelectAutofillMatch(entries, 'GERMANY', CONTEXT)?.key).toBe('de');
		expect(brnSelectAutofillMatch(entries, 'France', CONTEXT)).toBeNull();
	});

	it('autofill proposes the matching value with the none reason once the items are mounted', () => {
		const focused = after(listed(single(null)), [{ type: 'trigger-focused' }]);
		const result = step(focused, { type: 'autofilled', text: 'Cherry', cause: 'change' }, { popupMounted: true });
		expect(describeCommands(result.commands)).toBe('propose cherry none by=change');
		expect(result.state).toMatchObject({ items: { kind: 'wanted' } });
	});

	it('autofill before the items were ever wanted mounts them first and proposes the match after that', () => {
		const empty = listed(single(null), []);
		const filled = step(empty, { type: 'autofilled', text: 'Cherry', cause: 'change' });
		expect(describeCommands(filled.commands)).toBe('keep items mounted');
		expect(filled.state).toMatchObject({ items: { kind: 'mounting', autofill: 'Cherry' } });
		const mounted = after(filled.state, relisting(filled.state, ENTRIES));
		const result = step(mounted, { type: 'popup-mounted' });
		expect(describeCommands(result.commands)).toBe('propose cherry none');
		expect(result.state).toMatchObject({ items: { kind: 'wanted' } });
		expect(step(result.state, { type: 'popup-mounted' }).commands).toEqual([]);
	});

	it('autofill that matches no mounted item proposes nothing and is forgotten', () => {
		const filled = step(listed(single(null), []), { type: 'autofilled', text: 'Plum', cause: 'change' });
		const result = step(after(filled.state, relisting(filled.state, ENTRIES)), { type: 'popup-mounted' });
		expect(result.commands).toEqual([]);
		expect(result.state).toMatchObject({ items: { kind: 'wanted' } });
	});

	it('autofill of a select that mounts its items only while open matches the items it has, and asks for none', () => {
		const result = step(
			listed(single(null), []),
			{ type: 'autofilled', text: 'Cherry', cause: 'change' },
			{ itemsMounted: 'on-open' },
		);
		expect(result.commands).toEqual([]);
		expect(result.state).toMatchObject({ items: { kind: 'wanted' } });
	});

	it.each([{ disabled: true }, { readOnly: true }])('autofill is ignored while the root is %o', (context) => {
		expect(
			step(listed(single(null)), { type: 'autofilled', text: 'Cherry', cause: 'change' }, context).commands,
		).toEqual([]);
	});

	it('autofill never writes a multiple select, because the browser fills one scalar value', () => {
		const result = step(listed(multiple()), { type: 'autofilled', text: 'Cherry', cause: 'change' });
		expect(describeCommands(result.commands)).toBe('keep items mounted');
		expect(result.state).toMatchObject({ items: { kind: 'wanted' } });
		expect(step(result.state, { type: 'popup-mounted' }).commands).toEqual([]);
	});

	it('autofill of a select whose popup is already mounted matches at once, without waiting for a mount', () => {
		const result = step(
			listed(single(null)),
			{ type: 'autofilled', text: 'Cherry', cause: 'change' },
			{ popupMounted: true },
		);
		expect(describeCommands(result.commands)).toBe('keep items mounted, propose cherry none by=change');
		expect(result.state).toMatchObject({ items: { kind: 'wanted' } });
	});

	it('a second autofill before the mount replaces the first, and the mount resolves only the last', () => {
		const first = step(listed(single(null)), { type: 'autofilled', text: 'Cherry', cause: 'change' });
		const second = step(first.state, { type: 'autofilled', text: 'Apple', cause: 'change' });
		expect(second.commands).toEqual([]);
		expect(describeCommands(step(second.state, { type: 'popup-mounted' }).commands)).toBe('propose apple none');
	});

	it('an autofill that still waits is forgotten when the itemsMounted input stops keeping the items', () => {
		const waiting = step(listed(single(null)), { type: 'autofilled', text: 'Cherry', cause: 'change' });
		const changed = step(waiting.state, { type: 'items-mounted-input' }, { itemsMounted: 'on-open' });
		expect(describeCommands(changed.commands)).toBe('stop keeping items mounted');
		expect(changed.state).toMatchObject({ items: { kind: 'wanted' } });
		expect(step(changed.state, { type: 'popup-mounted' }).commands).toEqual([]);
	});

	it('an autofill that still waits is dropped when the popup opens before any mount was announced', () => {
		const waiting = step(listed(single(null)), { type: 'autofilled', text: 'Cherry', cause: 'change' });
		const opened = step(waiting.state, { type: 'popup-opened' });
		expect(opened.state.kind).toBe('open');
		expect(step(opened.state, { type: 'popup-mounted' }).result.decision).toBe('ignored');
	});

	it('tells the popover to keep the items mounted only when that changes', () => {
		const closed = listed(single(null));
		const focused = step(closed, { type: 'trigger-focused' });
		expect(describeCommands(focused.commands)).toBe('keep items mounted');
		expect(step(focused.state, { type: 'trigger-focused' }).commands).toEqual([]);
		expect(step(closed, { type: 'trigger-focused' }, { itemsMounted: 'always' }).commands).toEqual([]);
		expect(step(closed, { type: 'trigger-focused' }, { itemsMounted: 'on-open' }).commands).toEqual([]);
	});

	it('tells the popover what to keep whenever the itemsMounted input changes', () => {
		const closed = listed(single(null));
		const focused = after(closed, [{ type: 'trigger-focused' }]);
		const changed = { type: 'items-mounted-input' } as const;
		expect(describeCommands(step(closed, changed).commands)).toBe('stop keeping items mounted');
		expect(describeCommands(step(focused, changed).commands)).toBe('keep items mounted');
		expect(describeCommands(step(focused, changed, { itemsMounted: 'on-open' }).commands)).toBe(
			'stop keeping items mounted',
		);
		expect(describeCommands(step(closed, changed, { itemsMounted: 'always' }).commands)).toBe('keep items mounted');
	});
});

describe('select/positioner/SelectPositioner.tsx onMapChange', () => {
	const left = [removed('b'), removed('d')] as const;

	it('resets a single value whose item left to the initial value when that still has an item', () => {
		const state = step(settled(single('apple')), { type: 'value-changed', value: single('banana') }).state;
		const result = step(state, left[0]);
		expect(describeCommands(result.commands)).toBe('propose apple none, reset aligned height');
	});

	it('resets a single value whose item left to null when the initial value has no item either', () => {
		const result = step(opened(single('banana')), left[0]);
		expect(describeCommands(result.commands)).toBe(
			'propose null none, lit none@-1 none, focus popup, reset aligned height',
		);
	});

	it('drops the values of a multiple select whose items left', () => {
		const result = step(opened(multiple('banana', 'cherry')), left[0]);
		expect(describeCommands(result.commands)).toBe(
			'propose [cherry] none, lit c@1 none, focus c, reset aligned height',
		);
	});

	it('keeps the value when the items of a popup that is not open unmount', () => {
		const closing = step(opened(single('banana')), { type: 'popup-closed' }).state;
		expect(step(closing, left[0]).commands).toEqual([]);
		expect(step(listed(single('banana')), left[0]).commands).toEqual([]);
	});

	it('keeps the value on the first registration of items', () => {
		const empty = after(listed(single('banana'), []), [{ type: 'popup-opened' }]);
		expect(describeCommands(step(empty, added(entry('a', 'Apple'))).commands)).toBe('reset aligned height');
		const off = { alignItemWithTrigger: false };
		const anchored = after(listed(single('banana'), []), [{ type: 'popup-opened' }], off);
		expect(step(anchored, added(entry('a', 'Apple')), off).commands).toEqual([]);
	});

	it('keeps the value of a filterable select, whose filter unmounts options', () => {
		const result = step(opened(single('banana'), { filterable: true }), left[0], { filterable: true });
		expect(describeCommands(result.commands)).toBe('lit none@-1 none');
	});

	it('hides both scroll arrows of an item-aligned popup until it is measured again', () => {
		const scrolled = after(opened(single('banana')), [
			{ type: 'popup-positioned' },
			{ type: 'alignment-measured', measure: MEASURE },
			SIZED,
			{ type: 'aligned-list-settled', source: { kind: 'popup' }, metrics: { scrollTop: px(20), maxScrollTop: px(60) } },
		]);
		expect(scrolled).toMatchObject({ arrows: { up: true, down: true } });
		const result = step(scrolled, removed('a'));
		expect(result.state).toMatchObject({ arrows: { up: false, down: false } });
		expect(describeCommands(result.commands)).toBe('reset aligned height');
	});

	it('keeps the arrows and the height of an item-aligned popup when an item only changes', () => {
		const scrolled = after(opened(single('banana')), [
			{ type: 'popup-positioned' },
			{ type: 'alignment-measured', measure: MEASURE },
			SIZED,
			{ type: 'aligned-list-settled', source: { kind: 'popup' }, metrics: { scrollTop: px(20), maxScrollTop: px(60) } },
		]);
		const result = step(scrolled, changed(entry('a', 'Apple')));
		expect(result.state).toMatchObject({ arrows: { up: true, down: true } });
		expect(result.commands).toEqual([]);
	});
});

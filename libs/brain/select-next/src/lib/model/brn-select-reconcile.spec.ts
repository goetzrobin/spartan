import { describe, expect, it } from 'vitest';
import {
	added,
	after,
	changed,
	describeCommands,
	entry,
	listed,
	listedWithoutInitial,
	MEASURE,
	multiple,
	opened,
	px,
	removed,
	settled,
	single,
	SIZED,
	type State,
	step,
} from './brn-select-table-fixture.test';

describe('select/positioner/SelectPositioner.tsx onMapChange', () => {
	const left = [removed('b'), removed('d')] as const;

	it('resets a single value whose item left to the initial value when that still has an item', () => {
		const state = step(settled(single('apple')), {
			type: 'value-changed',
			value: single('banana'),
			source: 'written',
		}).state;
		const removal = step(state, left[0]);
		expect(describeCommands(removal.commands)).toBe('reconcile items, reset aligned height');
		expect(describeCommands(step(removal.state, { type: 'items-settled' }).commands)).toBe('propose apple none');
	});

	it('resets a single value whose item left to null when the initial value has no item either', () => {
		const result = step(opened(single('banana')), left[0]);
		expect(describeCommands(result.commands)).toBe(
			'reconcile items, lit none@-1 none, focus popup, reset aligned height',
		);
		expect(describeCommands(step(result.state, { type: 'items-settled' }).commands)).toBe('propose null none');
	});

	it('drops the values of a multiple select whose items left', () => {
		const result = step(opened(multiple('banana', 'cherry')), left[0]);
		expect(describeCommands(result.commands)).toBe('reconcile items, lit c@1 none, focus c, reset aligned height');
		expect(describeCommands(step(result.state, { type: 'items-settled' }).commands)).toBe('propose [cherry] none');
	});

	it('keeps the value when the items of a popup that is not open unmount', () => {
		const closing = step(opened(single('banana')), { type: 'popup-closed' }).state;
		const unmounted = (state: State): State => after(state, ['a', 'b', 'c', 'd'].map(removed));
		expect(step(unmounted(closing), { type: 'items-settled' }).commands).toEqual([]);
		expect(step(unmounted(listed(single('banana'))), { type: 'items-settled' }).commands).toEqual([]);
	});

	it('resets the value when only its item leaves a closed select whose items stay mounted', () => {
		const removal = step(listed(single('banana')), left[0]);
		expect(describeCommands(removal.commands)).toBe('reconcile items');
		expect(describeCommands(step(removal.state, { type: 'items-settled' }).commands)).toBe('propose null none');
	});

	it('keeps the value on the first registration of items', () => {
		const empty = after(listed(single('banana'), []), [{ type: 'popup-opened' }]);
		const first = step(empty, added(entry('a', 'Apple')));
		expect(describeCommands(first.commands)).toBe('reconcile items, reset aligned height');
		expect(step(first.state, { type: 'items-settled' }).commands).toEqual([]);
		const off = { alignItemWithTrigger: false };
		const anchored = after(listed(single('banana'), []), [{ type: 'popup-opened' }], off);
		const unaligned = step(anchored, added(entry('a', 'Apple')), off);
		expect(describeCommands(unaligned.commands)).toBe('reconcile items');
		expect(step(unaligned.state, { type: 'items-settled' }, off).commands).toEqual([]);
	});

	it('keeps the value of a filterable select, whose filter unmounts options', () => {
		const result = step(opened(single('banana'), { filterable: true }), left[0], { filterable: true });
		expect(describeCommands(result.commands)).toBe('reconcile items, lit none@-1 none');
		expect(step(result.state, { type: 'items-settled' }, { filterable: true }).commands).toEqual([]);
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
		expect(describeCommands(result.commands)).toBe('reconcile items, reset aligned height');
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

describe('what freezes the initial value of a select', () => {
	const written = after(listedWithoutInitial(single('banana')), [{ type: 'form-written', value: single('banana') }]);

	it('keeps the written value once a proposed change lands, also when the select itself proposed it', () => {
		const repaired = after(written, [removed('b'), { type: 'items-settled' }]);
		expect(repaired).toMatchObject({ initial: { kind: 'written', value: single('banana') } });
		const landed = step(repaired, { type: 'value-changed', value: single(null), source: 'proposed' }).state;
		expect(landed).toMatchObject({ initial: { kind: 'known', value: single('banana') } });
		const later = step(landed, { type: 'value-changed', value: single('cherry'), source: 'written' }).state;
		expect(later).toMatchObject({ initial: { kind: 'known', value: single('banana') } });
	});

	it('lets a form replace the value captured after the first render, and nothing else', () => {
		const captured = after(listedWithoutInitial(single(null)), [{ type: 'initialised' }]);
		expect(captured).toMatchObject({ initial: { kind: 'captured', value: single(null) } });
		const set = step(captured, { type: 'value-changed', value: single('cherry'), source: 'written' }).state;
		expect(set).toMatchObject({ initial: { kind: 'captured', value: single(null) } });
		const byForm = step(captured, { type: 'form-written', value: single('apple') }).state;
		expect(byForm).toMatchObject({ initial: { kind: 'written', value: single('apple') } });
		const picked = step(captured, { type: 'value-changed', value: single('cherry'), source: 'proposed' }).state;
		expect(picked).toMatchObject({ initial: { kind: 'known', value: single(null) } });
	});

	it('freezes the value held before a change that is proposed before the first render', () => {
		const picked = step(listedWithoutInitial(single('banana')), {
			type: 'value-changed',
			value: single('cherry'),
			source: 'proposed',
		}).state;
		expect(picked).toMatchObject({ initial: { kind: 'known', value: single('banana') } });
	});

	it('keeps the value a form wrote when the select changes its mode before a pick', () => {
		const list = after(listedWithoutInitial(multiple()), [{ type: 'form-written', value: multiple() }]);
		const changedMode = step(list, { type: 'mode-changed', value: single('banana') }).state;
		expect(changedMode).toMatchObject({ initial: { kind: 'written', value: single('banana') } });
		const picked = step(changedMode, { type: 'value-changed', value: single('cherry'), source: 'proposed' }).state;
		const removal = after(picked, [removed('c')]);
		expect(describeCommands(step(removal, { type: 'items-settled' }).commands)).toBe('propose banana none');
	});

	it('has no single value to fall back to when the initial value was a list', () => {
		const captured = after(listedWithoutInitial(multiple('banana')), [{ type: 'initialised' }]);
		const changedMode = step(captured, { type: 'mode-changed', value: single('cherry') }).state;
		expect(changedMode).toMatchObject({ initial: { kind: 'captured', value: multiple('banana') } });
		const removal = after(changedMode, [removed('c')]);
		expect(describeCommands(step(removal, { type: 'items-settled' }).commands)).toBe('propose null none');
	});
});

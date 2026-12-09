import { brnInitialToggleGroupState, type BrnToggleGroupState } from './brn-toggle-group-model';
import {
	brnParseToggleGroupValue,
	brnToggleGroupIncludes,
	brnToggleGroupMark,
	brnToggleGroupMultiple,
	brnToggleGroupReleasable,
	brnToggleGroupValueAfter,
	brnToggleGroupValuesEqual,
} from './brn-toggle-group-views';

const same = (a: string, b: string): boolean => a === b;
const single = brnInitialToggleGroupState({ multiple: false, nullable: true });
const multiple = brnInitialToggleGroupState({ multiple: true, nullable: true });
const fixed = brnInitialToggleGroupState({ multiple: false, nullable: false });
const fixedMultiple = brnInitialToggleGroupState({ multiple: true, nullable: false });
const destroyed: BrnToggleGroupState<never> = { kind: 'destroyed' };

describe('the toggle group views', () => {
	it('holds a value when one of its values is equal to it', () => {
		expect(brnToggleGroupIncludes(['one'], 'one', same)).toBe(true);
		expect(brnToggleGroupIncludes(['one'], 'two', same)).toBe(false);
		expect(brnToggleGroupIncludes([], 'one', same)).toBe(false);
	});

	it('keeps one value at most when it is not multiple', () => {
		expect(brnToggleGroupValueAfter(['one'], 'two', true, false, same)).toEqual(['two']);
		expect(brnToggleGroupValueAfter(['one', 'two'], 'two', false, false, same)).toEqual([]);
	});

	it('adds and removes one value when it is multiple, and never holds a value twice', () => {
		expect(brnToggleGroupValueAfter(['one'], 'two', true, true, same)).toEqual(['one', 'two']);
		expect(brnToggleGroupValueAfter(['one', 'two'], 'one', false, true, same)).toEqual(['two']);
		expect(brnToggleGroupValueAfter(['one'], 'one', true, true, same)).toEqual(['one']);
	});

	it('reads multiple from the state', () => {
		expect(brnToggleGroupMultiple(single)).toBe(false);
		expect(brnToggleGroupMultiple(multiple)).toBe(true);
		expect(brnToggleGroupMultiple(destroyed)).toBe(false);
	});

	it('lets every value be released while it is nullable', () => {
		expect(brnToggleGroupReleasable(single, ['one'], 'one', same)).toBe(true);
		expect(brnToggleGroupReleasable(multiple, ['one'], 'one', same)).toBe(true);
	});

	it('keeps the last pressed value when it is not nullable', () => {
		expect(brnToggleGroupReleasable(fixed, ['one'], 'one', same)).toBe(false);
		expect(brnToggleGroupReleasable(fixed, ['one'], 'two', same)).toBe(true);
		expect(brnToggleGroupReleasable(fixedMultiple, ['one'], 'one', same)).toBe(false);
		expect(brnToggleGroupReleasable(fixedMultiple, ['one', 'two'], 'one', same)).toBe(true);
		expect(brnToggleGroupReleasable(destroyed, ['one'], 'one', same)).toBe(false);
	});

	it('reads any written value as an array', () => {
		expect(brnParseToggleGroupValue(undefined)).toEqual([]);
		expect(brnParseToggleGroupValue(null)).toEqual([]);
		expect(brnParseToggleGroupValue('one')).toEqual(['one']);
		expect(brnParseToggleGroupValue(0)).toEqual([0]);
		const held = ['one', 'two'];
		expect(brnParseToggleGroupValue(held)).toBe(held);
	});

	it('compares two group values item by item', () => {
		expect(brnToggleGroupValuesEqual([], [])).toBe(true);
		expect(brnToggleGroupValuesEqual(['one'], ['one'])).toBe(true);
		expect(brnToggleGroupValuesEqual(['one'], ['two'])).toBe(false);
		expect(brnToggleGroupValuesEqual(['one'], ['one', 'two'])).toBe(false);
	});

	it('marks an attribute as present or absent', () => {
		expect(brnToggleGroupMark(true)).toBe('');
		expect(brnToggleGroupMark(false)).toBeNull();
	});
});

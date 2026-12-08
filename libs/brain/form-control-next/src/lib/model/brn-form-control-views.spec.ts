import { describe, expect, it } from 'vitest';
import { context, ready, type TestState } from './brn-form-control-table-fixture.test';
import {
	brnFormControlBound,
	brnFormControlDirty,
	brnFormControlDirtyWith,
	brnFormControlDisabled,
	brnFormControlFocused,
	brnFormControlFocusVisible,
	brnFormControlTouched,
	brnLabelledBy,
	brnMergeDescribedBy,
} from './brn-form-control-views';

describe('form control views', () => {
	it('is disabled when the input or the form disables it', () => {
		expect(brnFormControlDisabled(ready)).toBe(false);
		expect(brnFormControlDisabled({ ...ready, disabledByInput: true })).toBe(true);
		expect(brnFormControlDisabled({ ...ready, disabledByForm: true })).toBe(true);
	});

	it('is dirty while the value differs from the value it started with', () => {
		expect(brnFormControlDirty(ready, context)).toBe(false);
		expect(brnFormControlDirty({ ...ready, value: true }, context)).toBe(true);
		expect(brnFormControlDirty({ ...ready, value: true, initialValue: true }, context)).toBe(false);
	});

	it('takes touched and dirty from the form when one is bound, and from the model otherwise', () => {
		const touched: TestState = { ...ready, touched: true, value: true };
		expect(brnFormControlTouched(touched, null)).toBe(true);
		expect(brnFormControlTouched(touched, false)).toBe(false);
		expect(brnFormControlTouched(ready, true)).toBe(true);
		expect(brnFormControlDirtyWith(touched, context, null)).toBe(true);
		expect(brnFormControlDirtyWith(touched, context, false)).toBe(false);
		expect(brnFormControlDirtyWith(ready, context, true)).toBe(true);
	});

	it('reads focus and visible focus from the focus kind', () => {
		const keyboard: TestState = { ...ready, focus: { kind: 'focused', visible: true } };
		const pointer: TestState = { ...ready, focus: { kind: 'focused', visible: false } };
		expect([brnFormControlFocused(ready), brnFormControlFocusVisible(ready)]).toEqual([false, false]);
		expect([brnFormControlFocused(keyboard), brnFormControlFocusVisible(keyboard)]).toEqual([true, true]);
		expect([brnFormControlFocused(pointer), brnFormControlFocusVisible(pointer)]).toEqual([true, false]);
	});

	it('is bound once a form registered its change listener', () => {
		expect(brnFormControlBound(ready)).toBe(false);
		expect(brnFormControlBound({ ...ready, changeListener: 'onChange' })).toBe(true);
	});

	it('merges the ids of the control and of its field once each, the own ids first', () => {
		expect(brnMergeDescribedBy(null, null)).toBeNull();
		expect(brnMergeDescribedBy('a  b', null)).toBe('a b');
		expect(brnMergeDescribedBy(null, 'c')).toBe('c');
		expect(brnMergeDescribedBy('a b', 'b c')).toBe('a b c');
	});

	it('names the control by aria-labelledby, then by aria-label alone, then by its label element', () => {
		expect(brnLabelledBy(null, 'given', 'label')).toBe('given');
		expect(brnLabelledBy('Wi-Fi', 'given', 'label')).toBe('given');
		expect(brnLabelledBy('Wi-Fi', null, 'label')).toBeNull();
		expect(brnLabelledBy(null, null, 'label')).toBe('label');
		expect(brnLabelledBy(null, null, null)).toBeNull();
	});
});

import { brnMs } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import { brnFieldClaimedControl, brnFieldFormsOwner, brnFieldOuterControl } from './brn-field-claim';
import { brnFieldControlView, brnFieldExcluded } from './brn-field-control-views';
import type { BrnFieldContext } from './brn-field-model';
import { BRN_FIELD_HIDDEN, brnFieldFormsReveal, brnFieldRevealedBy } from './brn-field-reveal';
import { nextBrnFieldState } from './brn-field-steps';
import {
	context,
	idle,
	onlyFocused,
	SOURCE,
	starts,
	type TestEvent,
	type TestState,
} from './brn-field-table-fixture.test';
import {
	brnFieldFacts,
	brnFieldSnapshot,
	brnFieldTriggerOf,
	brnFieldValidatesOnBlur,
	brnFieldValidatesOnChange,
} from './brn-field-views';

const OTHER = 'control-9';

function after(start: TestState, ...events: readonly TestEvent[]): TestState {
	return events.reduce((state, event) => nextBrnFieldState(state, event, context).state, start);
}

describe('the trigger a field validates and shows its errors by', () => {
	const inheritedRule: BrnFieldContext = { ...context, trigger: { kind: 'rule', shows: () => false } };

	it('takes its own rule over its own mode, and its own mode over what it inherits', () => {
		const both = { ...idle, modeInput: 'onBlur', showsInput: onlyFocused } as const;
		expect(brnFieldTriggerOf(both, inheritedRule)).toEqual({ kind: 'rule', shows: onlyFocused });
		expect(brnFieldTriggerOf(starts['idle/onBlur'], inheritedRule)).toEqual({ kind: 'mode', mode: 'onBlur' });
		expect(brnFieldTriggerOf(idle, inheritedRule)).toBe(inheritedRule.trigger);
	});

	it('validates on change under a rule and on blur only under the blur mode', () => {
		expect(brnFieldValidatesOnChange(idle, inheritedRule)).toBe(true);
		expect(brnFieldValidatesOnBlur(idle, inheritedRule)).toBe(false);
		expect(brnFieldValidatesOnBlur(starts['idle/onBlur'], inheritedRule)).toBe(true);
		expect(brnFieldValidatesOnChange(starts['idle/onBlur'], inheritedRule)).toBe(false);
	});
});

describe('the value a blurred control settles on', () => {
	it('is read again once the render passed, and validated when it moved off the blurred value', () => {
		const blurred = nextBrnFieldState(
			starts['idle/onBlur'],
			{ type: 'control-blurred', role: 'own', value: 'a' },
			context,
		);
		expect(blurred.state).toMatchObject({ blur: { kind: 'settling', value: 'a' } });
		expect(blurred.commands.at(-1)).toEqual({ type: 'await-render' });
		const moved = nextBrnFieldState(blurred.state, { type: 'render-passed', value: 'ab' }, context);
		expect(moved.state).toMatchObject({ blur: { kind: 'none' } });
		expect(moved.commands).toMatchObject([{ type: 'read-validity', value: 'ab', phase: 'commit' }]);
		const kept = nextBrnFieldState(blurred.state, { type: 'render-passed', value: 'a' }, context);
		expect(kept.commands).toEqual([]);
	});

	it('waits for no render when the field does not validate on blur', () => {
		const blurred = nextBrnFieldState(idle, { type: 'control-blurred', role: 'own', value: 'a' }, context);
		expect(blurred.commands).toEqual([]);
		expect(blurred.state).toMatchObject({ blur: { kind: 'none' } });
	});
});

describe('the facts of the control a field registered', () => {
	it('take the disabled state the control reported for that control only, and its forced invalid for the field', () => {
		const reported = after(
			idle,
			{ type: 'control-disabled-changed', source: SOURCE, disabled: true },
			{ type: 'control-invalid-changed', source: SOURCE, invalid: true },
		);
		expect(brnFieldControlView(reported, context, SOURCE, false)).toMatchObject({
			facts: { disabled: true },
			invalid: true,
		});
		expect(brnFieldControlView(reported, context, OTHER, false)).toMatchObject({
			facts: { disabled: false, valid: false },
			invalid: true,
		});
		expect(brnFieldControlView(idle, context, SOURCE, true).facts.disabled).toBe(true);
	});

	it('are invalid with the field only while the control is enabled', () => {
		const invalid = starts['idle/invalid'];
		expect(brnFieldControlView(invalid, context, SOURCE, false).invalid).toBe(true);
		expect(brnFieldControlView(invalid, context, SOURCE, true).invalid).toBe(false);
	});

	it('keep a disabled control out of the submitted values, and release its focus', () => {
		const focused = after(idle, { type: 'control-focused', role: 'own' });
		expect(brnFieldExcluded(focused, context)).toBe(false);
		const disabled = after(focused, { type: 'control-disabled-changed', source: SOURCE, disabled: true });
		expect(brnFieldExcluded(disabled, context)).toBe(true);
		expect(disabled).toMatchObject({ focused: false });
		expect(brnFieldExcluded({ ...idle, disabledByInput: true }, context)).toBe(true);
		expect(brnFieldExcluded({ kind: 'destroyed' }, context)).toBe(false);
	});

	it('come from the registration, so a governed control neither registers nor moves the focus', () => {
		const governed = after(
			idle,
			{
				type: 'control-registered',
				source: OTHER,
				formsBy: OTHER,
				role: 'governed',
				name: null,
				value: 'x',
				filled: true,
				disabled: true,
				invalid: false,
				handle: 'other',
			},
			{ type: 'control-focused', role: 'governed' },
		);
		expect(governed).toBe(idle);
		expect(brnFieldExcluded(governed, context)).toBe(false);
	});

	it('take the disabled state the control registered with', () => {
		const registered = after(
			{ ...idle, control: { kind: 'none' } },
			{
				type: 'control-registered',
				source: SOURCE,
				formsBy: SOURCE,
				role: 'own',
				name: null,
				value: '',
				filled: false,
				disabled: true,
				invalid: true,
				handle: 'input',
			},
		);
		expect(brnFieldControlView(registered, context, SOURCE, false)).toMatchObject({
			facts: { disabled: true },
			invalid: true,
		});
	});
});

describe('the NgControl a field binding claims', () => {
	const own = 'own';
	const outer = 'outer';

	it('takes the control of an outer element no outer binding claimed, over its own', () => {
		expect(brnFieldClaimedControl(own, brnFieldOuterControl(outer, null))).toBe(outer);
		expect(brnFieldClaimedControl(null, brnFieldOuterControl(outer, 'another'))).toBe(outer);
	});

	it('takes its own control when an outer binding already claimed the outer one, or there is none', () => {
		expect(brnFieldClaimedControl(own, brnFieldOuterControl(outer, outer))).toBe(own);
		expect(brnFieldClaimedControl(own, brnFieldOuterControl(null, null))).toBe(own);
		expect(brnFieldClaimedControl(null, brnFieldOuterControl(null, null))).toBeNull();
	});

	it('names the case it decided from', () => {
		expect(brnFieldOuterControl(null, outer)).toEqual({ kind: 'none' });
		expect(brnFieldOuterControl(outer, outer)).toEqual({ kind: 'claimed-by-outer-binding', control: outer });
		expect(brnFieldOuterControl(outer, own)).toEqual({ kind: 'unclaimed', control: outer });
	});
});

describe('the binding that owns the forms identity of a field binding', () => {
	const SELF = 'self';
	const PARENT = 'parent';
	const cases = [
		['its own control', 'own', null, null, SELF, 'own'],
		['its own control under an unclaimed outer one', 'own', 'outer', PARENT, SELF, 'outer'],
		['no parent binding', null, 'outer', null, SELF, 'outer'],
		['no outer control', null, null, PARENT, SELF, null],
		['an unclaimed outer control under a parent binding', null, 'outer', PARENT, SELF, 'outer'],
		['an outer control the parent binding claimed', null, 'claimed', PARENT, PARENT, null],
	] as const;

	it.each(cases)(
		'is decided for %s, and agrees with the control it claims',
		(_name, own, inherited, parent, owner, claimed) => {
			const outer = brnFieldOuterControl(inherited, parent === null ? null : 'claimed');
			expect(brnFieldFormsOwner(own, outer, SELF, parent)).toBe(owner);
			expect(brnFieldClaimedControl(own, outer)).toBe(claimed);
			expect(owner !== SELF).toBe(claimed === null && outer.kind === 'claimed-by-outer-binding');
		},
	);

	it('stays with itself when an outer control is claimed but no outer owner is known', () => {
		expect(brnFieldFormsOwner(null, { kind: 'claimed-by-outer-binding', control: 'claimed' }, SELF, null)).toBe(SELF);
	});
});

describe('when a field reveals its errors', () => {
	const facts = {
		status: 'invalid',
		touched: true,
		dirty: true,
		submitted: false,
		filled: false,
		matched: null,
		tracksSubmit: true,
		errors: [],
		control: {},
		form: null,
	} as const;

	it('ranks a request over a submit over the submit of a forms library', () => {
		const forms = brnFieldRevealedBy(BRN_FIELD_HIDDEN, 'forms-submit');
		const submit = brnFieldRevealedBy(forms, 'submit');
		expect(submit).toEqual({ kind: 'revealed', by: 'submit' });
		expect(brnFieldRevealedBy(submit, 'forms-submit')).toBe(submit);
		expect(brnFieldRevealedBy(submit, 'request')).toEqual({ kind: 'revealed', by: 'request' });
	});

	it('keeps through facts alone, reveals on a new submit only, and drops a submit only the forms library reported', () => {
		const submit = { kind: 'revealed', by: 'submit' } as const;
		expect(brnFieldFormsReveal(submit, false, facts)).toBe(submit);
		expect(brnFieldFormsReveal(BRN_FIELD_HIDDEN, false, { ...facts, submitted: true })).toEqual({
			kind: 'revealed',
			by: 'forms-submit',
		});
		expect(brnFieldFormsReveal(BRN_FIELD_HIDDEN, true, { ...facts, submitted: true })).toBe(BRN_FIELD_HIDDEN);
		const forms = { kind: 'revealed', by: 'forms-submit' } as const;
		expect(brnFieldFormsReveal(forms, true, facts)).toEqual(BRN_FIELD_HIDDEN);
	});
});

describe('the focus a field reports', () => {
	it('is cleared by every event that disables the field or unfocuses its control', () => {
		const focused = after(idle, { type: 'control-focused', role: 'own' });
		expect(brnFieldFacts(focused, context).focused).toBe(true);
		for (const disabling of [
			{ type: 'fieldset-disabled-changed', disabled: true },
			{ type: 'disabled-input-changed', disabled: true },
			{ type: 'control-disabled-while-focused', role: 'own' },
		] as const) {
			const cleared = after(focused, disabling);
			expect(brnFieldFacts(cleared, context).focused).toBe(false);
			expect(brnFieldSnapshot(cleared, context).focused).toBe(false);
		}
		expect(
			brnFieldControlView(
				after(focused, { type: 'control-disabled-while-focused', role: 'governed' }),
				context,
				SOURCE,
				true,
			).facts.focused,
		).toBe(true);
	});
});

describe('the debounce of a field', () => {
	it('falls back to the configured one when its own input is unset again', () => {
		const set = after(starts['idle/onChange'], { type: 'debounce-input-changed', debounce: brnMs(50) });
		const typed = nextBrnFieldState(set, { type: 'control-value-changed', value: 'a', filled: true }, context);
		expect(typed.commands).toContainEqual({ type: 'start-timer', duration: 50 });
		const unset = after(set, { type: 'debounce-input-changed', debounce: null });
		const configured = nextBrnFieldState(
			unset,
			{ type: 'control-value-changed', value: 'a', filled: true },
			{ ...context, debounce: brnMs(20) },
		);
		expect(configured.commands).toContainEqual({ type: 'start-timer', duration: 20 });
	});
});

describe('the forms source of a field with no registered control', () => {
	it('is released only by the binding that supplied it', () => {
		const unclaimed = { ...idle, control: { kind: 'none' } } as const;
		const facts = {
			status: 'valid',
			touched: false,
			dirty: false,
			submitted: false,
			filled: false,
			matched: null,
			tracksSubmit: true,
			errors: [],
			control: {},
			form: null,
		} as const;
		const observed = after(unclaimed, { type: 'forms-observed', source: SOURCE, facts });
		expect(after(observed, { type: 'forms-released', source: OTHER })).toMatchObject({ source: { kind: 'forms' } });
		expect(after(observed, { type: 'forms-released', source: SOURCE })).toMatchObject({ source: { kind: 'native' } });
	});
});

describe('a governed control the application marks invalid', () => {
	it('shows invalid on its own until it is cleared or leaves, without making the field invalid', () => {
		const forced = after(idle, { type: 'control-invalid-changed', source: OTHER, invalid: true });
		expect(brnFieldControlView(forced, context, OTHER, false)).toMatchObject({
			invalid: true,
			facts: { valid: false },
		});
		expect(brnFieldControlView(forced, context, SOURCE, false).invalid).toBe(false);
		const cleared = after(forced, { type: 'control-invalid-changed', source: OTHER, invalid: false });
		expect(brnFieldControlView(cleared, context, OTHER, false).invalid).toBe(false);
		const left = after(forced, { type: 'control-unregistered', source: OTHER });
		expect(brnFieldControlView(left, context, OTHER, false).invalid).toBe(false);
	});
});

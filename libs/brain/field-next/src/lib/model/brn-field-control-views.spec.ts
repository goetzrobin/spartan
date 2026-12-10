import { brnMs } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import { brnFieldBindingClaim, brnFieldOuterControl } from './brn-field-claim';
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
			{ type: 'control-blurred', source: SOURCE, role: 'own', value: 'a' },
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
		const blurred = nextBrnFieldState(
			idle,
			{ type: 'control-blurred', source: SOURCE, role: 'own', value: 'a' },
			context,
		);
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
		const focused = after(idle, { type: 'control-focused', source: SOURCE, role: 'own' });
		expect(brnFieldExcluded(focused, context)).toBe(false);
		const disabled = after(focused, { type: 'control-disabled-changed', source: SOURCE, disabled: true });
		expect(brnFieldExcluded(disabled, context)).toBe(true);
		expect(disabled).toMatchObject({ focus: { kind: 'none' } });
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
			{ type: 'control-focused', source: SOURCE, role: 'governed' },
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

describe('the NgControl and forms owner a field binding claims', () => {
	const SELF = 'self';
	const PARENT = 'parent';
	const same = { control: 'outer', owner: PARENT, sameField: true } as const;
	const other = { control: 'outer', owner: PARENT, sameField: false } as const;
	const elsewhere = { control: 'another', owner: PARENT, sameField: true } as const;
	const NO_FIELD = 'no-field';
	type Case = readonly [
		string,
		string | null,
		string | null,
		typeof same | typeof other | typeof elsewhere | null,
		string | null,
		string,
		string | null,
		string,
	];
	const cases: readonly Case[] = [
		['its own control with nothing outside', 'own', null, null, null, 'none', 'own', SELF],
		[
			'its own control under an outer one and no field',
			'own',
			'outer',
			null,
			NO_FIELD,
			'outside-the-field',
			'own',
			SELF,
		],
		['an outer control and no field', null, 'outer', null, NO_FIELD, 'outside-the-field', 'outer', SELF],
		['no control at all', null, null, same, null, 'none', null, SELF],
		['an outer control inside the field and no parent binding', null, 'outer', null, null, 'unclaimed', 'outer', SELF],
		['its own control under an outer one inside the field', 'own', 'outer', null, null, 'unclaimed', 'outer', SELF],
		[
			'its own control under an outer one the parent did not claim',
			'own',
			'outer',
			elsewhere,
			null,
			'unclaimed',
			'outer',
			SELF,
		],
		[
			'its own control under an outer one outside the field',
			'own',
			'outer',
			null,
			'outer',
			'outside-the-field',
			'own',
			SELF,
		],
		['an outer control outside the field', null, 'outer', null, 'outer', 'outside-the-field', 'outer', SELF],
		[
			'its own control under an outer one claimed in another field',
			'own',
			'outer',
			other,
			'outer',
			'claimed-in-another-field',
			'own',
			SELF,
		],
		[
			'an outer control claimed in another field',
			null,
			'outer',
			other,
			'outer',
			'claimed-in-another-field',
			'outer',
			SELF,
		],
		[
			'an outer control the parent binding of the same field claimed',
			null,
			'outer',
			same,
			null,
			'claimed-by-outer-binding',
			null,
			PARENT,
		],
		[
			'its own control under an outer one claimed in the same field',
			'own',
			'outer',
			same,
			null,
			'claimed-by-outer-binding',
			'own',
			SELF,
		],
	];

	it.each(cases)('is decided for %s', (_name, own, inherited, parent, above, kind, control, owner) => {
		const outer = brnFieldOuterControl(
			inherited,
			parent,
			above === NO_FIELD ? { kind: 'no-field' } : { kind: 'field', control: above },
		);
		expect(outer.kind).toBe(kind);
		expect(brnFieldBindingClaim(own, outer, SELF)).toEqual({ control, owner });
	});
});

describe('a field whose forms holder is displaced by a registration', () => {
	it('drops the reveal the holder had, because a new source starts unrevealed', () => {
		const revealed = starts['idle/forms/revealed'];
		expect(revealed).toMatchObject({ reveal: { kind: 'revealed' } });
		const step = nextBrnFieldState(
			revealed,
			{
				type: 'control-registered',
				source: OTHER,
				formsBy: OTHER,
				role: 'own',
				name: null,
				value: '',
				filled: false,
				disabled: false,
				invalid: false,
				handle: 'other',
			},
			context,
		);
		expect(step.state).toMatchObject({ source: { kind: 'native' }, reveal: { kind: 'hidden' } });
		const handedOver = nextBrnFieldState(
			step.state,
			{
				type: 'forms-observed',
				source: OTHER,
				facts: {
					status: 'invalid',
					touched: false,
					dirty: false,
					submitted: false,
					filled: false,
					matched: null,
					tracksSubmit: true,
					errors: [{ key: 'required', message: '' }],
					control: { name: 'next' },
					form: null,
				},
			},
			context,
		);
		expect(handedOver.state).toMatchObject({ source: { kind: 'forms', by: OTHER }, reveal: { kind: 'hidden' } });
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
		const focused = after(idle, { type: 'control-focused', source: SOURCE, role: 'own' });
		expect(brnFieldFacts(focused, context).focused).toBe(true);
		for (const disabling of [
			{ type: 'fieldset-disabled-changed', disabled: true },
			{ type: 'disabled-input-changed', disabled: true },
			{ type: 'control-disabled-while-focused', source: SOURCE, role: 'own' },
		] as const) {
			const cleared = after(focused, disabling);
			expect(brnFieldFacts(cleared, context).focused).toBe(false);
			expect(brnFieldSnapshot(cleared, context).focused).toBe(false);
		}
		expect(
			brnFieldControlView(
				after(focused, { type: 'control-disabled-while-focused', source: SOURCE, role: 'governed' }),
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
		const typed = nextBrnFieldState(
			set,
			{ type: 'control-value-changed', source: SOURCE, value: 'a', filled: true },
			context,
		);
		expect(typed.commands).toContainEqual({ type: 'start-timer', duration: 50 });
		const unset = after(set, { type: 'debounce-input-changed', debounce: null });
		const configured = nextBrnFieldState(
			unset,
			{ type: 'control-value-changed', source: SOURCE, value: 'a', filled: true },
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

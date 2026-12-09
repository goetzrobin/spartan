import { describe, expect, it } from 'vitest';
import { brnFieldClaimedControl, brnFieldOuterControl } from './brn-field-claim';
import { brnFieldControlView, brnFieldExcluded } from './brn-field-control-views';
import type { BrnFieldContext } from './brn-field-model';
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
import { brnFieldTriggerOf, brnFieldValidatesOnBlur, brnFieldValidatesOnChange } from './brn-field-views';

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
	it('take the disabled and invalid state the control reported, and only for that control', () => {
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
			facts: { disabled: false },
			invalid: false,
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

import { describe, expect, test } from 'vitest';
import { brnFormControlLabelRole } from './brn-form-control-label';
import type { BrnFormControlContext } from './brn-form-control-model';
import { nextBrnFormControlState } from './brn-form-control-steps';
import { context, ready } from './brn-form-control-table-fixture.test';

const governed: BrnFormControlContext<boolean> = {
	...context,
	governance: { kind: 'governed', value: false, locked: false },
};

describe('a control that reports to its field', () => {
	test('waits for the render after its own value changed, then reports the value it holds by then', () => {
		const set = nextBrnFormControlState(ready, { type: 'program-value-set', value: true }, context);
		expect(set.commands).toEqual([
			{ type: 'await-field-render' },
			{ type: 'relay-value', value: true, source: 'written' },
		]);
		const again = nextBrnFormControlState(set.state, { type: 'program-value-set', value: false }, context);
		expect(again.commands).toEqual([{ type: 'relay-value', value: false, source: 'written' }]);
		const rendered = nextBrnFormControlState(again.state, { type: 'field-render-passed' }, context);
		expect(rendered.commands).toEqual([{ type: 'report-field-value', value: false }]);
		const late = nextBrnFormControlState(rendered.state, { type: 'field-render-passed' }, context);
		expect(late.result.decision).toBe('ignored');
		expect(late.commands).toEqual([]);
	});

	test('leaves the field to its governor when it is governed', () => {
		const set = nextBrnFormControlState(ready, { type: 'program-value-set', value: true }, governed);
		expect(set.commands).toEqual([{ type: 'relay-value', value: true, source: 'written' }]);
		const rendered = nextBrnFormControlState(set.state, { type: 'field-render-passed' }, governed);
		expect(rendered.result.decision).toBe('ignored');
		expect(rendered.commands).toEqual([]);
	});

	test('reports its own disabled state to the field when it changes, and not when governed', () => {
		const own = nextBrnFormControlState(ready, { type: 'form-disabled-changed', disabled: true }, context);
		expect(own.commands).toEqual([
			{ type: 'relay-disabled', disabled: true },
			{ type: 'report-field-disabled', disabled: true },
		]);
		const held = nextBrnFormControlState(ready, { type: 'form-disabled-changed', disabled: true }, governed);
		expect(held.commands).toEqual([{ type: 'relay-disabled', disabled: true }]);
	});

	test('reports nothing once destroyed', () => {
		const rendered = nextBrnFormControlState({ kind: 'destroyed' }, { type: 'field-render-passed' }, context);
		expect(rendered.commands).toEqual([]);
	});
});

describe('the role a control takes for the label of its field', () => {
	test('is its own unless a group governs it or it groups others', () => {
		expect(brnFormControlLabelRole(true, { kind: 'own' })).toBe('own');
		expect(brnFormControlLabelRole(true, { kind: 'governed', value: false, locked: false })).toBe('governed');
		expect(brnFormControlLabelRole(false, { kind: 'own' })).toBe('group');
		expect(brnFormControlLabelRole(false, { kind: 'governed', value: false, locked: false })).toBe('group');
	});
});

describe('the label a control resolves', () => {
	test('is left to the field when the field label part owns it, and marked otherwise', () => {
		const owned = nextBrnFormControlState(
			ready,
			{
				type: 'label-resolved',
				label: { elementId: 'field-label', fallbackId: 'x-label' },
				fieldLabelId: 'field-label',
			},
			context,
		);
		expect(owned.commands).toEqual([]);
		const plain = nextBrnFormControlState(
			ready,
			{ type: 'label-resolved', label: { elementId: 'plain', fallbackId: 'x-label' }, fieldLabelId: null },
			context,
		);
		expect(plain.commands).toEqual([{ type: 'mark-label', id: 'plain', disabled: false }]);
	});
});

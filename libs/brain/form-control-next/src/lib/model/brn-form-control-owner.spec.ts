import { describe, expect, it } from 'vitest';
import type { BrnFormControlOwner } from './brn-form-control-model';
import {
	brnOwnerListener,
	brnOwnerTakesChange,
	brnOwnerTouchListener,
	brnOwnerWithForm,
	brnOwnerWithInput,
	brnOwnerWithoutInput,
	brnOwnerWithTouch,
} from './brn-form-control-owner';

type Owner = BrnFormControlOwner<string, string, string>;

const SELF: Owner = { kind: 'self' };
const INPUT: Owner = { kind: 'input', answer: { kind: 'settled' } };
const FORM: Owner = { kind: 'form', listener: 'a', touchListener: null };
const BOTH: Owner = { ...FORM, kind: 'input-and-form' };

describe('form control owner', () => {
	it('adds and removes the input as an owner, keeping the form', () => {
		expect([SELF, INPUT, FORM, BOTH].map(brnOwnerWithInput)).toEqual([INPUT, INPUT, BOTH, BOTH]);
		expect([SELF, INPUT, FORM, BOTH].map(brnOwnerWithoutInput)).toEqual([SELF, SELF, FORM, FORM]);
	});

	it('adds the form as an owner with its latest listener, keeping the input', () => {
		expect([SELF, INPUT, FORM, BOTH].map((owner) => brnOwnerWithForm(owner, 'b'))).toEqual([
			{ ...FORM, listener: 'b' },
			{ ...BOTH, listener: 'b' },
			{ ...FORM, listener: 'b' },
			{ ...BOTH, listener: 'b' },
		]);
	});

	it('keeps the touch listener of the form only while a form is bound', () => {
		expect([SELF, INPUT, FORM, BOTH].map((owner) => brnOwnerWithTouch(owner, 't'))).toEqual([
			SELF,
			INPUT,
			{ ...FORM, touchListener: 't' },
			{ ...BOTH, touchListener: 't' },
		]);
		expect([SELF, { ...FORM, touchListener: 't' }].map(brnOwnerTouchListener)).toEqual([null, 't']);
	});

	it('takes an announced change itself unless the input alone owns the value', () => {
		expect([SELF, INPUT, FORM, BOTH].map(brnOwnerTakesChange)).toEqual([true, false, true, true]);
	});

	it('has a listener to report to only with a form', () => {
		expect([SELF, INPUT, FORM, BOTH].map(brnOwnerListener)).toEqual([null, null, 'a', 'a']);
	});
});

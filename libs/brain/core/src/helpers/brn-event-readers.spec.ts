import { brnClosestLinkHref } from './brn-closest-link-href';
import { brnPointerTypeOf } from './brn-pointer-type-of';
import { brnTypedInput } from './brn-typed-input';

describe('brnPointerTypeOf', () => {
	it('reads touch and pen from a pointer event', () => {
		expect(brnPointerTypeOf(new PointerEvent('pointermove', { pointerType: 'touch' }))).toBe('touch');
		expect(brnPointerTypeOf(new PointerEvent('pointermove', { pointerType: 'pen' }))).toBe('pen');
	});

	it('reads mouse from a mouse pointer, an unknown pointer type and a plain mouse event', () => {
		expect(brnPointerTypeOf(new PointerEvent('pointermove', { pointerType: 'mouse' }))).toBe('mouse');
		expect(brnPointerTypeOf(new PointerEvent('pointermove', { pointerType: '' }))).toBe('mouse');
		expect(brnPointerTypeOf(new MouseEvent('click'))).toBe('mouse');
	});
});

describe('brnClosestLinkHref', () => {
	it('returns the href of the closest link around the target', () => {
		const link = document.createElement('a');
		link.setAttribute('href', '#section');
		const label = document.createElement('span');
		link.append(label);
		expect(brnClosestLinkHref(label)).toBe('#section');
	});

	it('returns null without a link, for an empty href and for a target that is not an element', () => {
		const empty = document.createElement('a');
		empty.setAttribute('href', '');
		expect(brnClosestLinkHref(document.createElement('span'))).toBeNull();
		expect(brnClosestLinkHref(empty)).toBeNull();
		expect(brnClosestLinkHref(null)).toBeNull();
		expect(brnClosestLinkHref(document)).toBeNull();
	});
});

describe('brnTypedInput', () => {
	it('is true for an input event the user typed', () => {
		expect(brnTypedInput(new InputEvent('input', { inputType: 'insertText', data: 'a' }))).toBe(true);
		expect(brnTypedInput(new InputEvent('input', { inputType: 'deleteContentBackward' }))).toBe(true);
	});

	it('is false for a replacement, an input event without a type and a plain event', () => {
		expect(brnTypedInput(new InputEvent('input', { inputType: 'insertReplacementText' }))).toBe(false);
		expect(brnTypedInput(new InputEvent('input'))).toBe(false);
		expect(brnTypedInput(new Event('input'))).toBe(false);
	});
});

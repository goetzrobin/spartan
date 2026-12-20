import { brnClosestLinkHref } from './brn-closest-link-href';
import { brnClickFromKey, brnPressCause } from './brn-key-press-click';
import { brnTypedInput } from './brn-typed-input';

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

describe('brnClickFromKey and brnPressCause', () => {
	it('dispatches a bubbling click whose press cause is the key event that asked for it', () => {
		const item = document.createElement('div');
		document.body.append(item);
		const key = new KeyboardEvent('keydown', { key: 'Enter' });
		const seen: Event[] = [];
		document.body.addEventListener('click', (event) => seen.push(event), { once: true });

		brnClickFromKey(item, key);
		item.remove();

		const [click] = seen;
		expect(seen).toHaveLength(1);
		expect(click).toBeInstanceOf(MouseEvent);
		expect(click === undefined ? null : brnPressCause(click)).toBe(key);
	});

	it('takes any other event as its own press cause', () => {
		const click = new MouseEvent('click');
		expect(brnPressCause(click)).toBe(click);
	});
});

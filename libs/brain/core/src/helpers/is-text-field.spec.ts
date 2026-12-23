import { brnIsTextField } from './is-text-field';

function input(type: string): HTMLInputElement {
	const element = document.createElement('input');
	element.type = type;
	return element;
}

describe('brnIsTextField', () => {
	it.each(['text', 'search', 'email', 'number', 'date', 'range'])('an input of type %s needs its keys', (type) => {
		expect(brnIsTextField(input(type))).toBe(true);
	});

	it.each(['button', 'checkbox', 'image', 'radio', 'reset', 'submit'])('an input of type %s does not', (type) => {
		expect(brnIsTextField(input(type))).toBe(false);
	});

	it('a textarea and a native select do', () => {
		expect(brnIsTextField(document.createElement('textarea'))).toBe(true);
		expect(brnIsTextField(document.createElement('select'))).toBe(true);
	});

	it('an element inside an editable one does', () => {
		const editable = document.body.appendChild(document.createElement('div'));
		editable.contentEditable = 'true';
		const inside = editable.appendChild(document.createElement('b'));
		expect(brnIsTextField(inside)).toBe(true);
		editable.remove();
	});

	it('a button, the document and nothing do not', () => {
		expect(brnIsTextField(document.createElement('button'))).toBe(false);
		expect(brnIsTextField(document)).toBe(false);
		expect(brnIsTextField(null)).toBe(false);
	});
});

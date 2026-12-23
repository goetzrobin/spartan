import { brnKeepAttributes } from './keep-attributes';

describe('brnKeepAttributes', () => {
	it('puts back an attribute that is gone or has another value', () => {
		const element = document.createElement('button');
		element.setAttribute('tabindex', '0');
		brnKeepAttributes(element, { disabled: '', tabindex: '-1' });
		expect(element).toHaveAttribute('disabled', '');
		expect(element).toHaveAttribute('tabindex', '-1');
	});

	it('leaves an attribute given as null alone', () => {
		const element = document.createElement('button');
		element.setAttribute('disabled', '');
		brnKeepAttributes(element, { disabled: null, tabindex: null });
		expect(element).toHaveAttribute('disabled', '');
		expect(element).not.toHaveAttribute('tabindex');
	});

	it('writes nothing when the attribute is right', () => {
		const element = document.createElement('button');
		element.setAttribute('disabled', '');
		const write = vi.spyOn(element, 'setAttribute');
		brnKeepAttributes(element, { disabled: '' });
		expect(write).not.toHaveBeenCalled();
	});
});

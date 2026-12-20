import { brnTabbables } from './brn-popover-tabbables';

function radio(name: string, checked: boolean): HTMLInputElement {
	const input = document.createElement('input');
	input.type = 'radio';
	input.name = name;
	input.checked = checked;
	return input;
}

describe('brnTabbables', () => {
	let root: HTMLDivElement;

	beforeEach(() => {
		root = document.createElement('div');
		document.body.append(root);
	});

	afterEach(() => {
		root.remove();
	});

	it('keeps only the checked radio in a named group', () => {
		const firstRadio = radio('group', false);
		const checkedRadio = radio('group', true);
		const button = document.createElement('button');
		root.append(firstRadio, checkedRadio, button);

		const tabbableElements = brnTabbables(root);

		expect(tabbableElements).not.toContain(firstRadio);
		expect(tabbableElements).toContain(checkedRadio);
		expect(tabbableElements).toContain(button);
	});

	it('keeps only the first radio when a named group has no checked item', () => {
		const firstRadio = radio('group', false);
		const secondRadio = radio('group', false);
		root.append(firstRadio, secondRadio);

		const tabbableElements = brnTabbables(root);

		expect(tabbableElements).toContain(firstRadio);
		expect(tabbableElements).not.toContain(secondRadio);
	});

	it('keeps every radio without a name', () => {
		const first = radio('', false);
		const second = radio('', false);
		root.append(first, second);

		expect(brnTabbables(root)).toEqual([first, second]);
	});

	it('treats radios of the same name in different forms as different groups', () => {
		const inForm = radio('group', false);
		const form = document.createElement('form');
		form.append(inForm);
		const outside = radio('group', false);
		root.append(form, outside);

		expect(brnTabbables(root)).toEqual([inForm, outside]);
	});
});

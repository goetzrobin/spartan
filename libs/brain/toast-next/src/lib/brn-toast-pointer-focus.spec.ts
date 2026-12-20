import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

function byTestId(test: ToastTest, id: string): HTMLElement {
	const element = test.byTestId(id);
	if (element === null) throw new Error(`no element with the test id ${id}`);
	return element;
}

const FRAME = 20;

async function press(test: ToastTest, element: HTMLElement): Promise<void> {
	await userEvent.click(element);
	await test.settle();
	await test.tick(FRAME);
}

function outsideTheViewport(test: ToastTest): HTMLElement {
	const button = byTestId(test, 'outside');
	button.style.position = 'fixed';
	button.style.top = '300px';
	button.style.left = '330px';
	return button;
}

async function withAddButton(): Promise<{ readonly test: ToastTest; readonly addButton: HTMLElement }> {
	const test = await renderToastHost((host) => {
		host.timeout.set(0);
	});
	const addButton = outsideTheViewport(test);
	addButton.addEventListener('click', () => {
		test.provider.add({ title: 'title', description: 'description' });
	});
	return { test, addButton };
}

async function withTwoToasts(): Promise<{ readonly test: ToastTest; readonly origin: HTMLElement }> {
	const test = await renderToastHost((host) => {
		host.timeout.set(0);
	});
	test.provider.add({ id: 'a', title: 'a' });
	test.provider.add({ id: 'b', title: 'b' });
	await test.settle();
	return { test, origin: outsideTheViewport(test) };
}

function firstCloseButton(test: ToastTest): HTMLElement {
	const button = (test.fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[aria-label="close-press"]');
	if (button === null) throw new Error('no close button');
	return button;
}

function titleOf(test: ToastTest, title: string): HTMLElement {
	const found = test.allByTestId('title').find((element) => element.textContent?.trim() === title);
	if (found === undefined) throw new Error(`no toast titled ${title}`);
	return found;
}

function rootOf(element: HTMLElement): HTMLElement {
	const root = element.closest<HTMLElement>('[data-testid="root"]');
	if (root === null) throw new Error('the element is not inside a toast root');
	return root;
}

describe('BrnToast closing with the pointer', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(async () => {
		vi.useRealTimers();
		await userEvent.hover(document.body, { position: { x: 1, y: 1 }, force: true });
	});

	it('returns focus to the previously focused element [toast-238]', async () => {
		const { test, addButton } = await withAddButton();
		await press(test, addButton);
		expect(addButton).toHaveFocus();

		await press(test, firstCloseButton(test));

		expect(test.byTestId('root')).toBe(null);
		expect(addButton).toHaveFocus();
	});

	it('returns focus to the previously focused element after every close [toast-239]', async () => {
		const { test, addButton } = await withAddButton();
		await press(test, addButton);
		await press(test, addButton);
		await press(test, addButton);
		expect(test.allByTestId('root')).toHaveLength(3);

		for (let remaining = 3; remaining > 0; remaining -= 1) {
			await press(test, firstCloseButton(test));
			expect(addButton).toHaveFocus();
		}
	});

	it('returns focus to the element focused before the toast was first pressed [toast-240]', async () => {
		const { test, addButton } = await withAddButton();
		await press(test, addButton);

		await press(test, byTestId(test, 'title'));
		expect(byTestId(test, 'root')).toHaveFocus();
		expect(document.querySelectorAll('[data-brn-toast-focus-guard]:not([hidden])')).toHaveLength(0);

		await press(test, firstCloseButton(test));

		expect(addButton).toHaveFocus();
	});

	it('keeps focus in a pressed toast while another toast closes [toast-241]', async () => {
		const { test, origin } = await withTwoToasts();
		await press(test, origin);
		await press(test, titleOf(test, 'a'));
		const a = rootOf(titleOf(test, 'a'));
		expect(a).toHaveFocus();

		test.provider.close('b');
		await test.tick(FRAME);
		expect(a).toHaveFocus();

		test.provider.close('a');
		await test.tick(FRAME);
		expect(origin).toHaveFocus();
	});

	it('returns focus to the previously focused element when all toasts close [toast-242]', async () => {
		const { test, origin } = await withTwoToasts();
		await press(test, origin);
		await press(test, titleOf(test, 'a'));
		expect(rootOf(titleOf(test, 'a'))).toHaveFocus();

		test.provider.close();
		await test.tick(FRAME);
		expect(origin).toHaveFocus();
	});

	it('returns focus to the F6 origin when a toast reached with F6 is closed with the pointer [toast-243]', async () => {
		const { test, addButton } = await withAddButton();
		await press(test, addButton);

		await userEvent.keyboard('{F6}{Tab}');
		await test.settle();
		expect(byTestId(test, 'root')).toHaveFocus();

		await press(test, firstCloseButton(test));

		expect(addButton).toHaveFocus();
	});
});

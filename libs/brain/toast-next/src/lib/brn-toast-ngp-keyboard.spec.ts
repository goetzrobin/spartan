import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { renderToastHost, type ToastTest, useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

function byTestId(test: ToastTest, id: string, index = 0): HTMLElement {
	const found = test.allByTestId(id)[index];
	if (found === undefined) throw new Error(`no element with the test id ${id}`);
	return found;
}

async function press(test: ToastTest, keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await test.settle();
}

async function showToasts(count: number): Promise<{ readonly test: ToastTest; readonly ids: readonly string[] }> {
	const test = await renderToastHost();
	const ids: string[] = [];
	for (let index = 0; index < count; index++) {
		ids.push(test.provider.add({ title: `toast ${index}`, timeout: 0 }));
		await test.settle();
	}
	return { test, ids };
}

function idAt(ids: readonly string[], index: number): string {
	const id = ids[index];
	if (id === undefined) throw new Error(`no toast at index ${index}`);
	return id;
}

async function close(test: ToastTest, ids: readonly string[], ...indexes: readonly number[]): Promise<void> {
	for (const index of indexes) test.provider.close(idAt(ids, index));
	await test.tick(FRAME);
}

describe('BrnToast keyboard access, after the ng-primitives toast tests', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('closes a toast when no element is active [ngtoast-22]', async () => {
		const { test, ids } = await showToasts(1);
		const outside = byTestId(test, 'outside');
		outside.focus();
		const activeElement = vi.spyOn(document, 'activeElement', 'get').mockReturnValue(null);
		try {
			await close(test, ids, 0);
		} finally {
			activeElement.mockRestore();
		}
		expect(test.allByTestId('root')).toHaveLength(0);
		expect(document.activeElement).toBe(outside);
	});

	describe('when a toast reached with Tab closes', () => {
		it('moves focus to the next older toast [ngtoast-23]', async () => {
			const { test, ids } = await showToasts(2);
			const older = byTestId(test, 'root', 1);
			byTestId(test, 'outside').focus();
			await press(test, '{Tab}{Tab}{Tab}');
			expect(document.activeElement).toBe(byTestId(test, 'action', 0));
			await close(test, ids, 1);
			expect(document.activeElement).toBe(older);
		});

		it('moves focus to the newer toast when the oldest closes [ngtoast-24]', async () => {
			const { test, ids } = await showToasts(2);
			const newer = byTestId(test, 'root', 0);
			byTestId(test, 'outside').focus();
			await press(test, '{Tab}{Tab}{Tab}{Tab}{Tab}{Tab}');
			expect(document.activeElement).toBe(byTestId(test, 'action', 1));
			await close(test, ids, 0);
			expect(document.activeElement).toBe(newer);
		});

		it('moves focus from a toast in the middle to the next older one [ngtoast-27]', async () => {
			const { test, ids } = await showToasts(3);
			const oldest = byTestId(test, 'root', 2);
			byTestId(test, 'outside').focus();
			await press(test, '{Tab}{Tab}{Tab}{Tab}{Tab}{Tab}');
			expect(document.activeElement).toBe(byTestId(test, 'action', 1));
			await close(test, ids, 1);
			expect(document.activeElement).toBe(oldest);
		});

		it('skips a neighbour that is closing at the same time [ngtoast-28]', async () => {
			const { test, ids } = await showToasts(3);
			const oldest = byTestId(test, 'root', 2);
			byTestId(test, 'outside').focus();
			await press(test, '{Tab}{Tab}{Tab}');
			expect(document.activeElement).toBe(byTestId(test, 'action', 0));
			await close(test, ids, 1, 2);
			expect(document.activeElement).toBe(oldest);
		});

		it('moves focus on as the toast starts to close, before an animate.leave removes it [ngtoast-32]', async () => {
			const { test, ids } = await showToasts(3);
			const middle = byTestId(test, 'root', 1);
			const action = byTestId(test, 'action', 0);
			byTestId(test, 'outside').focus();
			await press(test, '{Tab}{Tab}{Tab}');
			expect(document.activeElement).toBe(action);
			test.provider.close(idAt(ids, 2));
			await test.settle();
			expect(action.isConnected).toBe(true);
			expect(document.activeElement).toBe(middle);
			await test.tick(FRAME);
			expect(action.isConnected).toBe(false);
			expect(document.activeElement).toBe(middle);
		});

		it('returns focus to the page when the last toast leaves a region that holds focus [ngtoast-33]', async () => {
			const { test, ids } = await showToasts(1);
			const outside = byTestId(test, 'outside');
			outside.focus();
			await press(test, '{F6}');
			expect(document.activeElement).toBe(byTestId(test, 'viewport'));
			await close(test, ids, 0);
			expect(document.activeElement).toBe(outside);
		});
	});
});

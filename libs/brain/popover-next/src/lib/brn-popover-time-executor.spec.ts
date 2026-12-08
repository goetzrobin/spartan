import type { Injector } from '@angular/core';
import { createEnvironmentInjector, DestroyRef, EnvironmentInjector, NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnMs } from '@spartan-ng/brain/core';
import { BrnTimeExecutor } from './brn-popover-time-executor';

type Token = { readonly type: 'done'; readonly id: number };

const DELAY = brnMs(20);
const LONGER = brnMs(60);

function executorIn(
	injector: Injector,
	finished: Token[],
	zones: boolean[],
	zone: NgZone = injector.get(NgZone),
): BrnTimeExecutor<Token> {
	return new BrnTimeExecutor<Token>({
		destroyRef: injector.get(DestroyRef),
		zone,
		finished: (token) => {
			finished.push(token);
			zones.push(NgZone.isInAngularZone());
		},
	});
}

function child(): EnvironmentInjector {
	return createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

describe('BrnTimeExecutor', () => {
	it('sends the token of each wait back, inside the Angular zone', async () => {
		const finished: Token[] = [];
		const zones: boolean[] = [];
		const time = executorIn(child(), finished, zones, new NgZone({ enableLongStackTrace: false }));
		const element = document.createElement('div');
		document.body.append(element);
		time.run({ type: 'after-frame', token: { type: 'done', id: 1 } });
		time.run({ type: 'after-delay', delay: DELAY, token: { type: 'done', id: 2 } });
		time.run({ type: 'after-animations', element: () => element, token: { type: 'done', id: 3 } });
		await vi.waitFor(() => {
			expect(finished).toHaveLength(3);
		});
		expect(finished.map((token) => token.id).sort()).toEqual([1, 2, 3]);
		expect(zones).toEqual([true, true, true]);
		element.remove();
	});

	it('waits for the running animations of the element', async () => {
		const finished: Token[] = [];
		const element = document.createElement('div');
		document.body.append(element);
		element.animate([{ opacity: 0 }, { opacity: 1 }], LONGER);
		const time = executorIn(child(), finished, []);
		time.run({ type: 'after-animations', element: () => element, token: { type: 'done', id: 1 } });
		await wait(DELAY);
		expect(finished).toEqual([]);
		await vi.waitFor(() => {
			expect(finished).toEqual([{ type: 'done', id: 1 }]);
		});
		element.remove();
	});

	it('drops the waits whose token matches a cancel', async () => {
		const finished: Token[] = [];
		const time = executorIn(child(), finished, []);
		time.run({ type: 'after-delay', delay: DELAY, token: { type: 'done', id: 1 } });
		time.run({ type: 'after-delay', delay: DELAY, token: { type: 'done', id: 2 } });
		time.cancel((token) => token.id === 1);
		await wait(LONGER);
		expect(finished).toEqual([{ type: 'done', id: 2 }]);
	});

	it('sends nothing once its injector is destroyed, and starts nothing after', async () => {
		const finished: Token[] = [];
		const injector = child();
		const time = executorIn(injector, finished, []);
		time.run({ type: 'after-frame', token: { type: 'done', id: 1 } });
		time.run({ type: 'after-delay', delay: DELAY, token: { type: 'done', id: 2 } });
		injector.destroy();
		time.run({ type: 'after-delay', delay: DELAY, token: { type: 'done', id: 3 } });
		await wait(LONGER);
		expect(finished).toEqual([]);
	});
});

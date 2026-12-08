import type { Injector } from '@angular/core';
import { createEnvironmentInjector, DestroyRef, EnvironmentInjector, NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnMs } from '@spartan-ng/brain/core';
import { BrnTimeExecutor, type BrnTimeOutcome } from './brn-popover-time-executor';

type Token = { readonly type: 'done'; readonly id: number };

const DELAY = brnMs(20);
const LONGER = brnMs(60);

interface Finished {
	readonly token: Token;
	readonly outcome: BrnTimeOutcome;
	readonly inZone: boolean;
}

function executorIn(
	injector: Injector,
	finished: Finished[],
	zone: NgZone = injector.get(NgZone),
): BrnTimeExecutor<Token> {
	return new BrnTimeExecutor<Token>({
		destroyRef: injector.get(DestroyRef),
		zone,
		finished: (token, outcome) => {
			finished.push({ token, outcome, inZone: NgZone.isInAngularZone() });
		},
	});
}

function child(): EnvironmentInjector {
	return createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const done = (id: number): Token => ({ type: 'done', id });
const ids = (finished: readonly Finished[]) => finished.map((entry) => entry.token.id);

describe('BrnTimeExecutor', () => {
	it('sends the token of each wait back as completed, inside the Angular zone', async () => {
		const finished: Finished[] = [];
		const time = executorIn(child(), finished, new NgZone({ enableLongStackTrace: false }));
		const element = document.createElement('div');
		document.body.append(element);
		time.run({ type: 'after-frame', token: done(1) });
		time.run({ type: 'after-delay', delay: DELAY, token: done(2) });
		time.run({ type: 'after-animations', element, token: done(3) });
		time.run({ type: 'after-animations', element: null, token: done(4) });
		await vi.waitFor(() => {
			expect(finished).toHaveLength(4);
		});
		expect(ids(finished).sort()).toEqual([1, 2, 3, 4]);
		expect(finished.every((entry) => entry.outcome === 'completed' && entry.inZone)).toBe(true);
		element.remove();
	});

	it('waits for the animations the element runs when the wait starts', async () => {
		const finished: Finished[] = [];
		const element = document.createElement('div');
		document.body.append(element);
		element.animate([{ opacity: 0 }, { opacity: 1 }], LONGER);
		const time = executorIn(child(), finished);
		time.run({ type: 'after-animations', element, token: done(1) });
		await wait(DELAY);
		expect(finished).toEqual([]);
		await vi.waitFor(() => {
			expect(finished.map((entry) => [entry.token.id, entry.outcome])).toEqual([[1, 'completed']]);
		});
		element.remove();
	});

	it('ends a wait whose animation is cancelled as interrupted, and does not wait again by itself', async () => {
		const finished: Finished[] = [];
		const element = document.createElement('div');
		document.body.append(element);
		const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], LONGER * 10);
		const time = executorIn(child(), finished);
		time.run({ type: 'after-animations', element, token: done(1) });
		animation.cancel();
		element.animate([{ opacity: 0 }, { opacity: 1 }], LONGER * 10);
		await vi.waitFor(() => {
			expect(finished.map((entry) => [entry.token.id, entry.outcome])).toEqual([[1, 'interrupted']]);
		});
		await wait(LONGER);
		expect(finished).toHaveLength(1);
		element.remove();
	});

	it('drops the waits with the token it is given, and every wait on cancelAll', async () => {
		const finished: Finished[] = [];
		const time = executorIn(child(), finished);
		const first = done(1);
		time.run({ type: 'after-delay', delay: DELAY, token: first });
		time.run({ type: 'after-delay', delay: DELAY, token: done(2) });
		time.cancel(first);
		await wait(LONGER);
		expect(ids(finished)).toEqual([2]);
		time.run({ type: 'after-delay', delay: DELAY, token: done(3) });
		time.run({ type: 'after-frame', token: done(4) });
		time.cancelAll();
		await wait(LONGER);
		expect(ids(finished)).toEqual([2]);
	});

	it('sends nothing once its injector is destroyed, and starts nothing after', async () => {
		const finished: Finished[] = [];
		const injector = child();
		const time = executorIn(injector, finished);
		time.run({ type: 'after-frame', token: done(1) });
		time.run({ type: 'after-delay', delay: DELAY, token: done(2) });
		injector.destroy();
		time.run({ type: 'after-delay', delay: DELAY, token: done(3) });
		await wait(LONGER);
		expect(finished).toEqual([]);
	});
});

import type { Injector } from '@angular/core';
import { createEnvironmentInjector, DestroyRef, EnvironmentInjector, NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnMs } from '@spartan-ng/brain/core/pure';
import type { BrnTimeOutcome } from './brn-time';
import { type BrnTimeCommand, type BrnTimeEnded, BrnTimeExecutor } from './brn-time-executor';

type Token = { readonly type: 'done'; readonly id: number };

const DELAY = brnMs(20);
const LONGER = brnMs(60);

interface Finished {
	readonly command: BrnTimeCommand<Token>['type'];
	readonly token: Token;
	readonly outcome: BrnTimeOutcome;
	readonly inZone: boolean;
}

function executorIn(
	injector: Injector,
	finished: Finished[],
	zone: NgZone = injector.get(NgZone),
): BrnTimeExecutor<BrnTimeCommand<Token>> {
	return new BrnTimeExecutor<BrnTimeCommand<Token>>({
		destroyRef: injector.get(DestroyRef),
		zone,
		finished: (ended) => {
			finished.push({ ...ended, inZone: NgZone.isInAngularZone() });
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
		expect([...finished].sort((a, b) => a.token.id - b.token.id)).toEqual([
			{ command: 'after-frame', token: done(1), outcome: 'completed', inZone: true },
			{ command: 'after-delay', token: done(2), outcome: 'completed', inZone: true },
			{ command: 'after-animations', token: done(3), outcome: 'completed', inZone: true },
			{ command: 'after-animations', token: done(4), outcome: 'completed', inZone: true },
		]);
		element.remove();
	});

	it('waits for the animations of descendants only when the wait asks for the subtree', async () => {
		const finished: Finished[] = [];
		const element = document.createElement('div');
		const descendant = document.createElement('span');
		element.append(descendant);
		document.body.append(element);
		descendant.animate([{ opacity: 0 }, { opacity: 1 }], LONGER);
		const time = executorIn(child(), finished);
		time.run({ type: 'after-animations', element, token: done(1) });
		time.run({ type: 'after-animations', element, subtree: true, token: done(2) });
		await wait(DELAY);
		expect(ids(finished)).toEqual([1]);
		await vi.waitFor(() => {
			expect(ids(finished)).toEqual([1, 2]);
		});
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

	it('waits for the finite animations only, when the element also runs an infinite one', async () => {
		const finished: Finished[] = [];
		const element = document.createElement('div');
		document.body.append(element);
		const spin = element.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: DELAY, iterations: Infinity });
		const fade = element.animate([{ opacity: 0 }, { opacity: 1 }], LONGER);
		const time = executorIn(child(), finished);
		time.run({ type: 'after-animations', element, token: done(1) });
		await wait(DELAY);
		expect(finished).toEqual([]);
		await vi.waitFor(() => {
			expect(finished.map((entry) => [entry.token.id, entry.outcome])).toEqual([[1, 'completed']]);
		});
		expect({ fade: fade.playState, spin: spin.playState }).toEqual({ fade: 'finished', spin: 'running' });
		spin.cancel();
		element.remove();
	});

	it('completes at once when the element runs only animations that never end', async () => {
		const finished: Finished[] = [];
		const element = document.createElement('div');
		document.body.append(element);
		const pulse = element.animate([{ opacity: 1 }, { opacity: 0.5 }], { duration: DELAY, iterations: Infinity });
		const hold = element.animate([{ scale: 1 }, { scale: 1.1 }], { duration: Infinity });
		const time = executorIn(child(), finished);
		time.run({ type: 'after-animations', element, token: done(1) });
		await vi.waitFor(() => {
			expect(finished.map((entry) => [entry.token.id, entry.outcome])).toEqual([[1, 'completed']]);
		});
		expect({ pulse: pulse.playState, hold: hold.playState }).toEqual({ pulse: 'running', hold: 'running' });
		pulse.cancel();
		hold.cancel();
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

	it('types the end of each wait by the commands the executor may run', async () => {
		type Delay = Extract<BrnTimeCommand<number>, { type: 'after-delay' }>;
		const ended: BrnTimeEnded<Delay>[] = [];
		const time = new BrnTimeExecutor<Delay>({
			destroyRef: child().get(DestroyRef),
			zone: TestBed.inject(NgZone),
			finished: (end) => {
				const outcome: 'completed' = end.outcome;
				ended.push({ ...end, outcome });
			},
		});
		time.run({ type: 'after-delay', delay: DELAY, token: 7 });
		// @ts-expect-error an executor of delays does not run animation waits
		const animations = (): void => time.run({ type: 'after-animations', element: null, token: 8 });
		expect(animations).toBeTypeOf('function');
		await vi.waitFor(() => {
			expect(ended).toEqual([{ command: 'after-delay', token: 7, outcome: 'completed' }]);
		});
	});

	it('types the outcomes each kind of wait can end with, and no other', () => {
		type Ended = BrnTimeEnded<BrnTimeCommand<number>>;
		const frame: Extract<Ended, { command: 'after-frame' }>['outcome'][] = ['completed', 'refused'];
		const delay: Extract<Ended, { command: 'after-delay' }>['outcome'][] = ['completed'];
		const animations: Extract<Ended, { command: 'after-animations' }>['outcome'][] = ['completed', 'interrupted'];
		// @ts-expect-error a delay is never refused
		const refusedDelay: Extract<Ended, { command: 'after-delay' }>['outcome'] = 'refused';
		// @ts-expect-error an animation wait is never refused: it ends unanimated as completed
		const refusedAnimations: Extract<Ended, { command: 'after-animations' }>['outcome'] = 'refused';
		// @ts-expect-error a frame is never interrupted
		const interruptedFrame: Extract<Ended, { command: 'after-frame' }>['outcome'] = 'interrupted';
		expect([frame, delay, animations, refusedDelay, refusedAnimations, interruptedFrame]).toHaveLength(6);
	});

	it('delivers a frame wait it cannot start as refused, through finished, at once and inside the zone', () => {
		vi.stubGlobal('requestAnimationFrame', undefined);
		try {
			const finished: Finished[] = [];
			const time = executorIn(child(), finished, new NgZone({ enableLongStackTrace: false }));
			const returned: void = time.run({ type: 'after-frame', token: done(1) });
			expect(returned).toBeUndefined();
			expect(finished).toEqual([{ command: 'after-frame', token: done(1), outcome: 'refused', inZone: true }]);
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it('returns nothing from run: every end of a wait comes through finished', async () => {
		const finished: Finished[] = [];
		const time = executorIn(child(), finished);
		expect(time.run({ type: 'after-frame', token: done(1) })).toBeUndefined();
		expect(time.run({ type: 'after-animations', element: null, token: done(2) })).toBeUndefined();
		await vi.waitFor(() => {
			expect(ids(finished).sort()).toEqual([1, 2]);
		});
	});

	it('delivers no refusal once its injector is destroyed', () => {
		vi.stubGlobal('requestAnimationFrame', undefined);
		try {
			const finished: Finished[] = [];
			const injector = child();
			const time = executorIn(injector, finished);
			injector.destroy();
			time.run({ type: 'after-frame', token: done(1) });
			expect(finished).toEqual([]);
		} finally {
			vi.unstubAllGlobals();
		}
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

import { type DestroyRef, ɵNoopNgZone as NoopNgZone } from '@angular/core';
import { brnMs } from '@spartan-ng/brain/core/pure';
import { type BrnTimeCommand, BrnTimeExecutor } from './brn-time-executor';

type Command = BrnTimeCommand<string>;

const destroyRef: DestroyRef = { destroyed: false, onDestroy: () => () => undefined };

function executor(finished: string[]): BrnTimeExecutor<Command> {
	return new BrnTimeExecutor<Command>({
		destroyRef,
		zone: new NoopNgZone(),
		finished: (ended) => {
			finished.push(`${ended.command}:${ended.token}:${ended.outcome}`);
		},
	});
}

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, brnMs(20)));

describe('BrnTimeExecutor on the server', () => {
	it('runs where requestAnimationFrame does not exist', () => {
		expect(typeof globalThis.requestAnimationFrame).toBe('undefined');
	});

	it('refuses a frame wait: it does not throw, reports the refusal at once and never a painted frame [ng-30]', async () => {
		const finished: string[] = [];
		const time = executor(finished);
		expect(() => {
			time.run({ type: 'after-frame', token: 'frame' });
		}).not.toThrow();
		expect(finished).toEqual(['after-frame:frame:refused']);
		await settle();
		expect(finished).toEqual(['after-frame:frame:refused']);
		expect(() => {
			time.cancel('frame');
			time.cancelAll();
		}).not.toThrow();
	});

	it('ends an animation wait as completed for an element that cannot animate, and still runs delays', async () => {
		const finished: string[] = [];
		const time = executor(finished);
		const element = {} as HTMLElement;
		time.run({ type: 'after-animations', element, token: 'animations' });
		time.run({ type: 'after-animations', element: null, token: 'none' });
		time.run({ type: 'after-delay', delay: brnMs(1), token: 'delay' });
		await settle();
		expect([...finished].sort()).toEqual([
			'after-animations:animations:completed',
			'after-animations:none:completed',
			'after-delay:delay:completed',
		]);
	});
});

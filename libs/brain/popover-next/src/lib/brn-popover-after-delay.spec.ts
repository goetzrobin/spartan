import { DestroyRef, Injector, NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnMs } from '@spartan-ng/brain/core';
import { brnAfterDelay } from './brn-popover-runner';

const DELAY = brnMs(30);

function wait(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('brnAfterDelay', () => {
	it('calls back inside the zone once the delay has passed', async () => {
		const zone = new NgZone({ enableLongStackTrace: false });
		const calls: boolean[] = [];
		zone.runOutsideAngular(() => {
			brnAfterDelay(TestBed.inject(Injector).get(DestroyRef), zone, DELAY, () => calls.push(NgZone.isInAngularZone()));
		});
		await wait(DELAY / 2);
		expect(calls).toEqual([]);
		await wait(DELAY * 2);
		expect(calls).toEqual([true]);
	});

	it('does not call back once its owner is destroyed', async () => {
		const destroyRef = { destroyed: true, onDestroy: () => () => undefined } satisfies DestroyRef;
		const calls: string[] = [];
		brnAfterDelay(destroyRef, TestBed.inject(NgZone), DELAY, () => calls.push('called'));
		await wait(DELAY * 2);
		expect(calls).toEqual([]);
	});
});

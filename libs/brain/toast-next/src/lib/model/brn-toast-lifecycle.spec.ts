import { brnMs } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnToastLifecycle } from './brn-toast-lifecycle';
import { brnToastDetails } from './brn-toast-model';

const context = { timeout: brnMs(5000), limit: 3 };

describe('BrnToast lifecycle', () => {
	it('is loading for the loading type, whatever its timeout', () => {
		expect(brnToastLifecycle(brnToastDetails({ type: 'loading', timeout: brnMs(100) }), context)).toEqual({
			kind: 'loading',
		});
	});

	it('is timed by the toast timeout, else by the provider timeout', () => {
		expect([
			brnToastLifecycle(brnToastDetails({ timeout: brnMs(100) }), context),
			brnToastLifecycle(brnToastDetails({ type: 'success' }), context),
		]).toEqual([
			{ kind: 'timed', duration: 100 },
			{ kind: 'timed', duration: 5000 },
		]);
	});

	it('is persistent when the resolved timeout is 0', () => {
		expect([
			brnToastLifecycle(brnToastDetails({ timeout: brnMs(0) }), context),
			brnToastLifecycle(brnToastDetails({}), { timeout: brnMs(0), limit: 3 }),
		]).toEqual([{ kind: 'persistent' }, { kind: 'persistent' }]);
	});
});

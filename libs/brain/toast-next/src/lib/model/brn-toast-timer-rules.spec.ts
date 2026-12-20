import { brnMs } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { type ToastHarness, toastHarness } from './brn-toast-harness.test';
import { brnToastRemaining } from './brn-toast-timers';

function remaining(harness: ToastHarness, id: string): number {
	const toast = harness.toast(id);
	return toast === undefined ? -1 : brnToastRemaining(toast.timer, brnMs(harness.now()));
}

describe('BrnToast timer, after the ng-primitives toast timer', () => {
	it('should call callback after duration [ngtoast-87]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		harness.advance(3000);
		expect(harness.ending('a')).toBe(true);
	});

	it('should not call callback before duration [ngtoast-88]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		harness.advance(2999);
		expect(harness.ending('a')).toBe(false);
	});

	it('should pause and resume timer [ngtoast-89]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		harness.advance(1000);
		harness.pause();
		harness.advance(5000);
		expect(harness.ending('a')).toBe(false);
		harness.resume();
		harness.advance(1999);
		expect(harness.ending('a')).toBe(false);
		harness.advance(1);
		expect(harness.ending('a')).toBe(true);
	});

	it('should handle multiple pause/resume cycles [ngtoast-93]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		harness.advance(500);
		harness.pause();
		harness.advance(1000);
		harness.resume();
		harness.advance(500);
		harness.pause();
		harness.advance(1000);
		harness.resume();
		harness.advance(1999);
		expect(harness.ending('a')).toBe(false);
		harness.advance(1);
		expect(harness.ending('a')).toBe(true);
	});

	it('should report the time remaining, frozen while paused [ngtoast-94]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		expect(remaining(harness, 'a')).toBe(3000);
		harness.advance(1000);
		expect(remaining(harness, 'a')).toBe(2000);
		harness.pause();
		harness.advance(5000);
		expect(remaining(harness, 'a')).toBe(2000);
		harness.resume();
		harness.advance(1999);
		expect(remaining(harness, 'a')).toBe(1);
	});

	it('should not report negative time when paused after the deadline [ngtoast-95]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		harness.jump(5000);
		harness.pause();
		expect(remaining(harness, 'a')).toBe(0);
	});

	it('should not call callback when persistent [ngtoast-96]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(0) });
		harness.advance(10_000);
		expect(harness.ending('a')).toBe(false);
	});

	it('should remain inert across pause/start cycles when persistent [ngtoast-97]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(0) });
		harness.advance(1000);
		harness.pause();
		harness.advance(1000);
		harness.resume();
		harness.advance(10_000);
		expect(harness.ending('a')).toBe(false);
	});

	it('should run the new duration in full after reset [ngtoast-99]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		harness.advance(2000);
		harness.pause();
		harness.update('a', { timeout: brnMs(1000) });
		harness.advance(5000);
		expect(harness.ending('a')).toBe(false);
		harness.resume();
		expect(remaining(harness, 'a')).toBe(1000);
		harness.advance(1000);
		expect(harness.ending('a')).toBe(true);
	});

	it('should become inert after a reset to persistent, and run again after a reset back [ngtoast-100]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		harness.update('a', { timeout: brnMs(0) });
		harness.advance(10_000);
		expect(harness.ending('a')).toBe(false);
		harness.update('a', { timeout: brnMs(500) });
		harness.advance(500);
		expect(harness.ending('a')).toBe(true);
	});

	it('should stop and reset timer [ngtoast-90]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		harness.advance(2000);
		harness.pause();
		harness.advance(5000);
		expect(harness.ending('a')).toBe(false);
		harness.update('a', { timeout: brnMs(3000) });
		harness.resume();
		harness.advance(2999);
		expect(harness.ending('a')).toBe(false);
		harness.advance(1);
		expect(harness.ending('a')).toBe(true);
	});

	it('should not start if already running [ngtoast-91]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000), onClose: () => undefined });
		harness.advance(1000);
		harness.resume();
		harness.advance(2000);
		expect(harness.ending('a')).toBe(true);
		expect(harness.notified()).toEqual(['a']);
	});

	it('should not call callback after stop when persistent [ngtoast-98]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(0), onClose: () => undefined });
		harness.pause();
		harness.advance(10_000);
		expect(harness.ending('a')).toBe(false);
		expect(harness.notified()).toEqual([]);
	});

	it('should not pause if not running [ngtoast-92]', () => {
		const harness = toastHarness();
		harness.pause();
		harness.add('a', { timeout: brnMs(3000), onClose: () => undefined });
		harness.advance(1000);
		expect(harness.ending('a')).toBe(false);
		harness.resume();
		harness.advance(2999);
		expect(harness.ending('a')).toBe(false);
		harness.advance(1);
		expect(harness.ending('a')).toBe(true);
		expect(harness.notified()).toEqual(['a']);
	});

	it('reports the time remaining [ngtoast-85]', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(3000) });
		const before = remaining(harness, 'a');
		harness.advance(50);
		expect(remaining(harness, 'a')).toBeLessThan(before);
		expect(remaining(harness, 'a')).toBe(2950);
	});
});

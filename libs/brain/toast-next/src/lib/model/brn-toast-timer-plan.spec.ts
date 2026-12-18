import { brnMs } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import type { BrnToastTimer } from './brn-toast-model';
import { type BrnToastTimerCause, brnToastTimerPlan } from './brn-toast-timer-plan';

const none: BrnToastTimer = { kind: 'none' };
const running: BrnToastTimer = {
	kind: 'running',
	token: 1,
	delay: brnMs(100),
	remaining: brnMs(100),
	startedAt: brnMs(0),
};
const stopped: BrnToastTimer = { kind: 'stopped', delay: brnMs(100), remaining: brnMs(40) };
const expired: BrnToastTimer = { kind: 'expired-while-stopped', delay: brnMs(100) };

const kept: BrnToastTimerCause = { kind: 'updated', timeout: 'kept' };
const set: BrnToastTimerCause = { kind: 'updated', timeout: 'set' };

describe('BrnToast timer plan', () => {
	it('schedules a timer for a timed toast that has none, whatever caused the change', () => {
		const causes: readonly BrnToastTimerCause[] = [kept, set, { kind: 're-added' }, { kind: 'settled' }];
		expect(causes.map((cause) => brnToastTimerPlan({ timer: none, origin: 'shown', need: 'timed', cause }))).toEqual([
			'schedule',
			'schedule',
			'schedule',
			'schedule',
		]);
	});

	it('keeps a running, stopped or expired timer when an update leaves the timeout alone', () => {
		expect(
			[running, stopped, expired].map((timer) =>
				brnToastTimerPlan({ timer, origin: 'shown', need: 'timed', cause: kept }),
			),
		).toEqual(['keep', 'keep', 'keep']);
	});

	it('restarts the timer when an update sets the timeout, a toast is re-added or a promise settles', () => {
		const causes: readonly BrnToastTimerCause[] = [set, { kind: 're-added' }, { kind: 'settled' }];
		expect(causes.map((cause) => brnToastTimerPlan({ timer: running, origin: 'shown', need: 'timed', cause }))).toEqual(
			['schedule', 'schedule', 'schedule'],
		);
	});

	it('restarts the timer of a toast that was loading, even when the update leaves the timeout alone', () => {
		expect(brnToastTimerPlan({ timer: stopped, origin: 'loading', need: 'timed', cause: kept })).toBe('schedule');
	});

	it('clears the timer of a toast that no longer needs one, and does nothing when it had none', () => {
		expect(
			[none, running, stopped, expired].map((timer) =>
				brnToastTimerPlan({ timer, origin: 'shown', need: 'untimed', cause: set }),
			),
		).toEqual(['keep', 'clear', 'clear', 'clear']);
	});
});

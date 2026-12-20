import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnToastDuration, brnToastPaused } from './brn-toast-countdown';
import type { BrnToastEntry, BrnToastPhase, BrnToastTimer } from './brn-toast-model';
import { BRN_TOAST_SWIPE_IDLE } from './brn-toast-swipe';

function entry(timer: BrnToastTimer, phase: BrnToastPhase = 'open'): BrnToastEntry<null> {
	return {
		id: 'a',
		content: {
			title: null,
			description: null,
			type: null,
			timeout: null,
			priority: 'low',
			data: null,
			onClose: null,
			onRemove: null,
			actionProps: null,
			positionerProps: null,
		},
		phase,
		height: brnPx(0),
		updateKey: 0,
		timer,
		swipe: BRN_TOAST_SWIPE_IDLE,
		closeFocus: 'unfocused',
	};
}

const running: BrnToastTimer = {
	kind: 'running',
	token: 1,
	delay: brnMs(4000),
	remaining: brnMs(3000),
	startedAt: brnMs(0),
};
const stopped: BrnToastTimer = { kind: 'stopped', delay: brnMs(4000), remaining: brnMs(2500) };
const expired: BrnToastTimer = { kind: 'expired-while-stopped', delay: brnMs(4000) };

describe('toast countdown', () => {
	it('gives the timer delay as the duration of every timed toast [ngtoast-71]', () => {
		expect(brnToastDuration(entry(running))).toBe(4000);
		expect(brnToastDuration(entry(stopped))).toBe(4000);
		expect(brnToastDuration(entry(expired))).toBe(4000);
		expect(brnToastDuration(entry({ kind: 'none' }))).toBeNull();
	});

	it('is paused while its timer is stopped [ngtoast-72]', () => {
		expect(brnToastPaused(entry(running))).toBe(false);
		expect(brnToastPaused(entry(stopped))).toBe(true);
		expect(brnToastPaused(entry(expired))).toBe(true);
	});

	it('is paused without a timer unless it is ending [ngtoast-73]', () => {
		expect(brnToastPaused(entry({ kind: 'none' }))).toBe(true);
		expect(brnToastPaused(entry({ kind: 'none' }, 'starting'))).toBe(true);
		expect(brnToastPaused(entry({ kind: 'none' }, 'ending'))).toBe(false);
	});
});

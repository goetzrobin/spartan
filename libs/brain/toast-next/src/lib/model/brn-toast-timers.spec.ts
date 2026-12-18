import { brnMs } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { toastHarness } from './brn-toast-harness.test';

describe('BrnToast timer pausing', () => {
	it('re-pauses timers after the last toast is closed and a new one is added [toast-104]', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'a', timeout: brnMs(100) });
		harness.pause();
		harness.close('a');
		harness.add('b', { title: 'b', timeout: brnMs(100) });
		harness.pause();
		harness.advance(200);
		expect(harness.ending('b')).toBe(false);
	});

	it('re-pauses timers after all toasts are closed and a new one is added [toast-105]', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'a', timeout: brnMs(100) });
		harness.add('b', { title: 'b', timeout: brnMs(100) });
		harness.pause();
		harness.close();
		harness.add('c', { title: 'c', timeout: brnMs(100) });
		harness.pause();
		harness.advance(200);
		expect(harness.ending('c')).toBe(false);
	});

	it('re-pauses timers after the last active toast closes while ending toasts remain [toast-106]', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'a', timeout: brnMs(100) });
		harness.add('b', { title: 'b', timeout: brnMs(100) });
		harness.pause();
		harness.close('b');
		harness.close('a');
		harness.add('c', { title: 'c', timeout: brnMs(100) });
		harness.pause();
		harness.advance(200);
		expect(harness.ending('c')).toBe(false);
	});

	it('re-pauses timers after the last timed toast closes while untimed toasts remain [toast-107]', () => {
		const harness = toastHarness();
		harness.add('loading', { title: 'loading', type: 'loading' });
		harness.add('timed', { title: 'timed', timeout: brnMs(100) });
		harness.pause();
		harness.close('timed');
		harness.add('c', { title: 'c', timeout: brnMs(100) });
		harness.pause();
		harness.advance(200);
		expect(harness.ending('c')).toBe(false);
	});

	it('keeps a rescheduled timer paused while expanded, and runs it once collapsed [toast-108]', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'a', timeout: brnMs(100) });
		harness.pause();
		harness.update('a', { timeout: brnMs(100) });
		harness.advance(200);
		expect(harness.ending('a')).toBe(false);
		harness.resume();
		harness.advance(100);
		expect(harness.ending('a')).toBe(true);
	});

	it('does not extend the remaining time across repeated pause/resume cycles [toast-109]', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'a', timeout: brnMs(5000) });
		[0, 1].forEach(() => {
			harness.advance(1000);
			harness.pause();
			harness.advance(1000);
			harness.resume();
		});
		harness.advance(2999);
		expect(harness.ending('a')).toBe(false);
		harness.advance(2);
		expect(harness.ending('a')).toBe(true);
	});

	it('restarts the full delay when the clock jumped past the timeout before pausing [toast-110]', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'a', timeout: brnMs(5000) });
		harness.jump(60_000);
		harness.pause();
		harness.resume();
		harness.advance(4999);
		expect(harness.ending('a')).toBe(false);
		harness.advance(1);
		expect(harness.ending('a')).toBe(true);
	});

	it('re-pauses timers after the last timed toast becomes untimed [toast-111]', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'a', timeout: brnMs(100) });
		harness.pause();
		harness.update('a', { timeout: brnMs(0) });
		harness.add('b', { title: 'b', timeout: brnMs(100) });
		harness.pause();
		harness.advance(200);
		expect(harness.ending('b')).toBe(false);
	});

	it('accumulates active time across hover cycles so the toast still dismisses [toast-113]', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'a', timeout: brnMs(100) });
		harness.advance(40);
		harness.pause();
		expect(harness.ending('a')).toBe(false);
		harness.resume();
		harness.advance(40);
		harness.pause();
		expect(harness.ending('a')).toBe(false);
		harness.resume();
		harness.advance(40);
		expect(harness.ending('a')).toBe(true);
	});

	it('pauses on window blur and on focus inside the viewport, and resumes when both end', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(100) });
		harness.send({ type: 'window-blurred', at: brnMs(harness.now()) });
		harness.advance(200);
		expect(harness.ending('a')).toBe(false);
		harness.send({ type: 'viewport-focus-entered', at: brnMs(harness.now()) });
		harness.send({ type: 'window-focused', at: brnMs(harness.now()) });
		harness.advance(200);
		expect(harness.ending('a')).toBe(false);
		harness.send({ type: 'viewport-focus-left', at: brnMs(harness.now()) });
		harness.advance(99);
		expect(harness.ending('a')).toBe(false);
		harness.advance(1);
		expect(harness.ending('a')).toBe(true);
	});

	it('keeps the pointer inside after the stack empties, releases its hold, and pauses again only on a new enter', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(100) });
		harness.pause();
		harness.close('a');
		harness.remove('a');
		const emptied = harness.state();
		expect(emptied.kind === 'live' ? emptied.pointer : null).toBe('inside-released');
		harness.add('b', { timeout: brnMs(100) });
		harness.advance(50);
		harness.pause();
		harness.advance(200);
		expect(harness.ending('b')).toBe(false);
		harness.resume();
		const left = harness.state();
		expect(left.kind === 'live' ? left.pointer : null).toBe('outside');
		harness.advance(50);
		expect(harness.ending('b')).toBe(true);
	});

	it('releases the hold of a pointer still inside when a touch lands outside, without claiming it left', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(100) });
		harness.pause();
		harness.send({ type: 'outside-touched', at: brnMs(harness.now()) });
		const touched = harness.state();
		expect(touched.kind === 'live' ? touched.pointer : null).toBe('inside-released');
		harness.advance(100);
		expect(harness.ending('a')).toBe(true);
	});

	it('defers a pointer leave while a closed toast animates out, and collapses once it is removed', () => {
		const harness = toastHarness();
		harness.add('a', { timeout: brnMs(100) });
		harness.add('z', { timeout: brnMs(1000) });
		harness.pause();
		harness.close('z');
		harness.resume();
		const deferred = harness.state();
		expect(deferred.kind === 'live' ? deferred.pointer : null).toBe('leaving');
		harness.advance(500);
		expect(harness.ending('a')).toBe(false);
		harness.remove('z');
		const settled = harness.state();
		expect(settled.kind === 'live' ? settled.pointer : null).toBe('outside');
		harness.advance(100);
		expect(harness.ending('a')).toBe(true);
	});

	it('removes a toast only once it ends, so a late exit does not remove a re-added toast', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'first' });
		harness.remove('a');
		expect(harness.ids()).toEqual(['a']);
		harness.close('a');
		harness.add('a', { title: 'again' });
		harness.remove('a');
		expect(harness.toast('a')?.content.title).toBe('again');
	});

	it('does not start a timer for a loading toast, and starts one when it settles', () => {
		const harness = toastHarness({ timeout: 5000 });
		harness.add('p', { type: 'loading' });
		harness.advance(10_000);
		expect(harness.ending('p')).toBe(false);
		harness.send({
			type: 'promise-settled',
			id: 'p',
			outcome: 'error',
			changes: {},
			timeout: null,
			at: brnMs(harness.now()),
		});
		harness.advance(4999);
		expect(harness.ending('p')).toBe(false);
		harness.advance(1);
		expect(harness.ending('p')).toBe(true);
	});
});

describe('BrnToast promise settlement', () => {
	it('does not inherit a loading timeout when the settled options do not specify one', () => {
		const harness = toastHarness({ timeout: 1000 });
		harness.add('p', { type: 'loading', timeout: brnMs(20_000) });
		harness.send({
			type: 'promise-settled',
			id: 'p',
			outcome: 'success',
			changes: {},
			timeout: null,
			at: brnMs(harness.now()),
		});
		expect(harness.toast('p')?.content.timeout).toBe(null);
		harness.advance(999);
		expect(harness.ending('p')).toBe(false);
		harness.advance(1);
		expect(harness.ending('p')).toBe(true);
	});
});

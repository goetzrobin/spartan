import { brnMs } from '@spartan-ng/brain/core/pure';
import { describe, expect, it, vi } from 'vitest';
import { type ToastHarness, toastHarness } from './brn-toast-harness.test';
import type { BrnToastDerive, BrnToastDerivedUpdate, BrnToastEntry } from './brn-toast-model';

function requestUpdate(harness: ToastHarness, id: string, derive: BrnToastDerive<unknown>): void {
	harness.send({ type: 'toast-update-requested', id, derive });
}

const kept = { kind: 'kept' } as const;

describe('BrnToast update from the current toast', () => {
	it('derives the update from the current toast when given a function [toast-92]', () => {
		const harness = toastHarness();
		harness.add('a', { title: 'Draft', data: { name: 'Draft', count: 1 } });
		requestUpdate(harness, 'a', (previous) => ({
			changes: {
				title: `${previous.content.title} (saved)`,
				data: { ...(previous.content.data as { name: string; count: number }), count: 2 },
			},
			timeout: kept,
		}));
		const toast = harness.toast('a');
		expect(toast?.content.title).toBe('Draft (saved)');
		expect(toast?.content.data).toEqual({ name: 'Draft', count: 2 });
		expect(toast?.updateKey).toBe(1);
	});

	it('passes a toast without custom data to the updater [toast-93]', () => {
		const harness = toastHarness();
		harness.add('a');
		const updater = vi.fn((_previous: BrnToastEntry<unknown>): BrnToastDerivedUpdate<unknown> => ({
			changes: { data: { name: 'Draft' } },
			timeout: kept,
		}));
		requestUpdate(harness, 'a', updater);
		expect(updater).toHaveBeenCalledTimes(1);
		const previous = updater.mock.calls[0]?.[0];
		expect(previous?.id).toBe('a');
		expect(previous?.content.data).toBe(null);
		expect(harness.toast('a')?.content.data).toEqual({ name: 'Draft' });
	});

	it('does not call the updater for a missing or ending toast [toast-95]', () => {
		const harness = toastHarness();
		harness.add('a', { data: { name: 'Draft' } });
		harness.close('a');
		expect(harness.toast('a')?.phase).toBe('ending');
		const updater = vi.fn((): BrnToastDerivedUpdate<unknown> => ({ changes: {}, timeout: kept }));
		requestUpdate(harness, 'a', updater);
		requestUpdate(harness, 'missing', updater);
		expect(updater).not.toHaveBeenCalled();
		expect(harness.toast('a')?.content.data).toEqual({ name: 'Draft' });
	});

	it('keeps a toast added from inside an updater [toast-96]', () => {
		const harness = toastHarness();
		harness.add('a', { data: { count: 1 } });
		requestUpdate(harness, 'a', () => {
			harness.add('b');
			return { changes: { data: { count: 2 } }, timeout: kept };
		});
		expect(harness.ids()).toEqual(['b', 'a']);
		expect(harness.toast('a')?.content.data).toEqual({ count: 2 });
	});

	it('keeps a toast closed from inside its updater closed [toast-97]', () => {
		const harness = toastHarness();
		harness.add('a', { data: { count: 1 } });
		requestUpdate(harness, 'a', () => {
			harness.close('a');
			return { changes: { data: { count: 2 } }, timeout: kept };
		});
		expect(harness.toast('a')?.phase).toBe('ending');
		expect(harness.toast('a')?.content.data).toEqual({ count: 1 });
	});
});

describe('BrnToast focus candidates', () => {
	function closedCandidates(harness: ToastHarness): readonly string[] {
		const command = [...harness.commands()].reverse().find((entry) => entry.type === 'manage-focus');
		return command?.type === 'manage-focus' ? command.candidates : ['none'];
	}

	it('offers the next toasts, then the previous ones, skipping ending and limited toasts', () => {
		const harness = toastHarness({ limit: 3 });
		['e', 'd', 'c', 'b', 'a'].forEach((id) => harness.add(id, { timeout: brnMs(0) }));
		harness.close('d');
		expect(closedCandidates(harness)).toEqual(['c', 'b', 'a']);
		harness.close('b');
		expect(closedCandidates(harness)).toEqual(['c', 'a']);
	});

	it('offers none when every toast closes', () => {
		const harness = toastHarness();
		harness.add('a');
		harness.close();
		expect(closedCandidates(harness)).toEqual([]);
	});
});

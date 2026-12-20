import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnToastEntry } from './brn-toast-model';

export function brnToastDuration<Data>(entry: BrnToastEntry<Data>): BrnMs | null {
	switch (entry.timer.kind) {
		case 'none': {
			return null;
		}
		case 'running':
		case 'stopped':
		case 'expired-while-stopped': {
			return entry.timer.delay;
		}
	}
}

export function brnToastPaused<Data>(entry: BrnToastEntry<Data>): boolean {
	switch (entry.timer.kind) {
		case 'running': {
			return false;
		}
		case 'stopped':
		case 'expired-while-stopped': {
			return true;
		}
		case 'none': {
			return entry.phase !== 'ending';
		}
	}
}

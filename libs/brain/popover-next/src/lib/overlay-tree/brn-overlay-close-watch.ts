import type { BrnOverlayRegistration } from './brn-overlay-registration';

interface BrnCloseWatcher extends EventTarget {
	destroy(): void;
}

type BrnCloseWatcherConstructor = new () => BrnCloseWatcher;

export type BrnCloseWatch = { readonly kind: 'none' } | { readonly kind: 'watching'; readonly stop: () => void };

const BRN_NOT_WATCHING: BrnCloseWatch = { kind: 'none' };

interface BrnCloseWatcherWindow {
	readonly CloseWatcher?: BrnCloseWatcherConstructor;
}

function closeWatcherIn(view: Window & BrnCloseWatcherWindow): BrnCloseWatcherConstructor | null {
	return view.CloseWatcher ?? null;
}

export function brnWatchCloseRequests(view: Window | null, overlay: BrnOverlayRegistration): BrnCloseWatch {
	const CloseWatcher = view === null || !overlay.watchesCloseRequests() ? null : closeWatcherIn(view);
	if (CloseWatcher === null) return BRN_NOT_WATCHING;
	const watcher = new CloseWatcher();
	const cancel = (event: Event) => {
		if (overlay.onCloseRequest(event)) event.preventDefault();
	};
	watcher.addEventListener('cancel', cancel);
	return {
		kind: 'watching',
		stop: () => {
			watcher.removeEventListener('cancel', cancel);
			watcher.destroy();
		},
	};
}

export function brnStopWatching(watch: BrnCloseWatch): void {
	switch (watch.kind) {
		case 'none': {
			return;
		}
		case 'watching': {
			watch.stop();
			return;
		}
	}
}

export function brnWatchesCloseRequests(watch: BrnCloseWatch): boolean {
	switch (watch.kind) {
		case 'none': {
			return false;
		}
		case 'watching': {
			return true;
		}
	}
}

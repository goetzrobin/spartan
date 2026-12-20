import { untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverRunnerHost } from './brn-popover-runner-host';
import {
	BRN_CLOSE_WATCH_IDLE,
	type BrnCloseWatchCommand,
	type BrnCloseWatchEvent,
	type BrnCloseWatchState,
	brnCloseWatchArmed,
	nextBrnCloseWatch,
} from './model/brn-popover-close-watch';
import { brnRequestKept } from './model/brn-popover-decision';

interface BrnCloseWatcher extends EventTarget {
	destroy(): void;
}

interface BrnCloseWatcherWindow {
	readonly CloseWatcher?: new () => BrnCloseWatcher;
}

type BrnCloseWatchHost = Pick<BrnPopoverRunnerHost, 'document' | 'behavior' | 'emit'>;

export class BrnPopoverCloseWatch {
	private readonly _program = brnProgram<
		BrnCloseWatchState<BrnCloseWatcher>,
		BrnCloseWatchEvent<BrnCloseWatcher>,
		BrnCloseWatchCommand<BrnCloseWatcher>,
		null
	>({
		initial: BRN_CLOSE_WATCH_IDLE,
		update: nextBrnCloseWatch,
		run: (command) => {
			this._run(command);
		},
	});

	constructor(private readonly _host: BrnCloseWatchHost) {}

	private readonly _cancel = (event: Event) => {
		const kept = brnRequestKept(this._host.emit({ type: 'close-requested', cancelable: event.cancelable }, event));
		if (kept) event.preventDefault();
		this._program.send({ type: 'request-answered', kept });
	};

	private readonly _closed = () => {
		this._program.send({ type: 'watcher-closed' });
	};

	public entered(): void {
		this._program.send({ type: 'entered', wanted: this._host.behavior.closeWatcher() });
	}

	public left(): void {
		this._program.send({ type: 'left' });
	}

	public armed(): boolean {
		return brnCloseWatchArmed(untracked(this._program.state));
	}

	private _run(command: BrnCloseWatchCommand<BrnCloseWatcher>): void {
		switch (command.type) {
			case 'create-watcher': {
				const view: (Window & BrnCloseWatcherWindow) | null = this._host.document.defaultView;
				const CloseWatcher = view?.CloseWatcher;
				if (CloseWatcher === undefined) {
					this._program.send({ type: 'unavailable' });
					return;
				}
				const watcher = new CloseWatcher();
				watcher.addEventListener('cancel', this._cancel);
				watcher.addEventListener('close', this._closed);
				this._program.send({ type: 'armed', watcher });
				return;
			}
			case 'destroy-watcher': {
				command.watcher.removeEventListener('cancel', this._cancel);
				command.watcher.removeEventListener('close', this._closed);
				command.watcher.destroy();
				return;
			}
			case 'request-close': {
				this._host.emit({ type: 'close-requested', cancelable: false }, null);
				return;
			}
		}
	}
}

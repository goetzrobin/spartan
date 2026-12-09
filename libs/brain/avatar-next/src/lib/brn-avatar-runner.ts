import { afterNextRender, DestroyRef, type Injector, type NgZone } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import type { BrnAvatarImageRef } from './brn-avatar-token';
import type { BrnAvatarFallbackCommand } from './model/brn-avatar-fallback-model';
import type { BrnAvatarCommand } from './model/brn-avatar-model';

const ENTRANCE_FRAME = 'entrance-frame';
const FALLBACK_DELAY = 'fallback-delay';

type BrnAvatarFrameWait = Extract<BrnTimeCommand<typeof ENTRANCE_FRAME>, { readonly type: 'after-frame' }>;
type BrnAvatarDelayWait = Extract<BrnTimeCommand<typeof FALLBACK_DELAY>, { readonly type: 'after-delay' }>;

export interface BrnAvatarFallbackRunHost {
	readonly destroyRef: DestroyRef;
	readonly zone: NgZone;
	elapsed(outcome: 'completed' | 'refused'): void;
}

export interface BrnAvatarRunHost {
	readonly injector: Injector;
	readonly zone: NgZone;
	rendered(): void;
	elapsed(outcome: 'completed' | 'refused'): void;
}

export class BrnAvatarRunner {
	private readonly _time: BrnTimeExecutor<BrnAvatarFrameWait>;

	constructor(private readonly _host: BrnAvatarRunHost) {
		this._time = new BrnTimeExecutor<BrnAvatarFrameWait>({
			destroyRef: _host.injector.get(DestroyRef),
			zone: _host.zone,
			finished: (ended) => {
				_host.elapsed(ended.outcome);
			},
		});
	}

	public run(command: BrnAvatarCommand<BrnAvatarImageRef>): void {
		switch (command.type) {
			case 'report-status': {
				command.image.loadingStatusChange.emit(command.status);
				return;
			}
			case 'await-entrance-render': {
				if (this._host.injector.get(DestroyRef).destroyed) return;
				afterNextRender(
					{
						write: () => {
							this._host.rendered();
						},
					},
					{ injector: this._host.injector },
				);
				return;
			}
			case 'await-entrance-frame': {
				this._time.run({ type: 'after-frame', token: ENTRANCE_FRAME });
				return;
			}
			case 'cancel-entrance-frame': {
				this._time.cancel(ENTRANCE_FRAME);
				return;
			}
		}
	}
}

export class BrnAvatarFallbackRunner {
	private readonly _time: BrnTimeExecutor<BrnAvatarDelayWait>;

	constructor(host: BrnAvatarFallbackRunHost) {
		this._time = new BrnTimeExecutor<BrnAvatarDelayWait>({
			destroyRef: host.destroyRef,
			zone: host.zone,
			finished: (ended) => {
				host.elapsed(ended.outcome);
			},
		});
	}

	public run(command: BrnAvatarFallbackCommand): void {
		switch (command.type) {
			case 'start-delay': {
				this._time.run({ type: 'after-delay', delay: command.delay, token: FALLBACK_DELAY });
				return;
			}
			case 'cancel-delay': {
				this._time.cancel(FALLBACK_DELAY);
				return;
			}
		}
	}
}

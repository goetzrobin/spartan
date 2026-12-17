import { DestroyRef, NgZone } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import type { BrnPopoverRunnerHost } from './brn-popover-runner-host';

type BrnScrollFrame = Extract<BrnTimeCommand<(event: Event) => void>, { type: 'after-frame' }>;

type BrnScrollWatchHost = Pick<BrnPopoverRunnerHost, 'injector' | 'document' | 'content' | 'closesOnScroll' | 'emit'>;

export class BrnPopoverScrollWatch {
	private _unwatchScroll: (() => void) | null = null;
	private readonly _scrollFrame: BrnTimeExecutor<BrnScrollFrame>;

	constructor(private readonly _host: BrnScrollWatchHost) {
		const zone = _host.injector.get(NgZone);
		this._scrollFrame = new BrnTimeExecutor<BrnScrollFrame>({
			destroyRef: _host.injector.get(DestroyRef),
			zone,
			finished: (painted) => {
				switch (painted.outcome) {
					case 'completed':
					case 'refused': {
						zone.runOutsideAngular(() => {
							_host.document.addEventListener('scroll', painted.token, { capture: true, passive: true });
						});
						return;
					}
				}
			},
		});
	}

	public watch(): void {
		if (this._unwatchScroll !== null || !this._host.closesOnScroll()) return;
		const document = this._host.document;
		if (document.defaultView === null) return;
		const onScroll = (event: Event) => {
			const content = this._host.content();
			if (content !== null && event.target instanceof Node && content.contains(event.target)) return;
			this.stop();
			this._host.emit({ type: 'scroll' }, event);
		};
		this._scrollFrame.run({ type: 'after-frame', token: onScroll });
		this._unwatchScroll = () => {
			this._scrollFrame.cancel(onScroll);
			document.removeEventListener('scroll', onScroll, { capture: true });
		};
	}

	public stop(): void {
		this._unwatchScroll?.();
		this._unwatchScroll = null;
	}
}

import { DestroyRef, type Injector, type NgZone, afterNextRender } from '@angular/core';
import type { BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';

export interface BrnAnimationHost {
	readonly injector: Injector;
	readonly zone: NgZone;
	content(): HTMLElement | null;
	send(event: BrnPopoverEvent): void;
}

function afterAnimations(host: BrnAnimationHost, finished: 'enter-finished' | 'exit-finished'): void {
	const running = host.content()?.getAnimations({ subtree: true }) ?? [];
	void Promise.all(running.map((animation) => animation.finished)).then(
		() => {
			host.zone.run(() => {
				host.send({ type: finished });
			});
		},
		() => undefined,
	);
}

function startEnter(host: BrnAnimationHost, destroyRef: DestroyRef): void {
	requestAnimationFrame(() => {
		if (destroyRef.destroyed) return;
		host.zone.run(() => {
			host.send({ type: 'enter-started' });
		});
		afterNextRender(
			{
				read: () => {
					afterAnimations(host, 'enter-finished');
				},
			},
			{ injector: host.injector },
		);
	});
}

export function brnWatchAnimations(host: BrnAnimationHost, before: BrnPopoverState, after: BrnPopoverState): void {
	const opened = before.kind !== 'open' && after.kind === 'open';
	const closing = before.kind === 'open' && after.kind === 'closing';
	if (!opened && !closing) return;
	const destroyRef = host.injector.get(DestroyRef);
	afterNextRender(
		{
			write: () => {
				if (closing) afterAnimations(host, 'exit-finished');
				else startEnter(host, destroyRef);
			},
		},
		{ injector: host.injector },
	);
}

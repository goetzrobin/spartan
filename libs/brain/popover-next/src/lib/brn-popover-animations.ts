import { DestroyRef, type Injector, type NgZone, afterNextRender } from '@angular/core';
import type { BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';

export interface BrnAnimationHost {
	readonly injector: Injector;
	readonly zone: NgZone;
	content(): HTMLElement | null;
	send(event: BrnPopoverEvent): void;
}

export function brnAfterAnimations(element: () => HTMLElement | null, zone: NgZone, done: () => void): void {
	const running = element()?.getAnimations() ?? [];
	void Promise.all(running.map((animation) => animation.finished)).then(
		() => {
			zone.run(done);
		},
		() => {
			brnAfterAnimations(element, zone, done);
		},
	);
}

export function brnAfterFrame(destroyRef: DestroyRef, zone: NgZone, done: () => void): void {
	requestAnimationFrame(() => {
		if (destroyRef.destroyed) return;
		zone.run(done);
	});
}

function afterOwnAnimations(host: BrnAnimationHost, finished: 'enter-finished' | 'exit-finished'): void {
	brnAfterAnimations(
		() => host.content(),
		host.zone,
		() => {
			host.send({ type: finished });
		},
	);
}

function startEnter(host: BrnAnimationHost, destroyRef: DestroyRef): void {
	brnAfterFrame(destroyRef, host.zone, () => {
		host.send({ type: 'enter-started' });
		afterNextRender(
			{
				read: () => {
					afterOwnAnimations(host, 'enter-finished');
				},
			},
			{ injector: host.injector },
		);
	});
}

const fillModeBeforeExit = new WeakMap<HTMLElement, string>();

function holdExitEndState(content: HTMLElement | null): void {
	if (content === null || fillModeBeforeExit.has(content)) return;
	fillModeBeforeExit.set(content, content.style.animationFillMode);
	content.style.animationFillMode = 'forwards';
}

function releaseExitEndState(content: HTMLElement | null): void {
	if (content === null || !fillModeBeforeExit.has(content)) return;
	content.style.animationFillMode = fillModeBeforeExit.get(content) ?? '';
	fillModeBeforeExit.delete(content);
}

export function brnWatchAnimations(host: BrnAnimationHost, before: BrnPopoverState, after: BrnPopoverState): void {
	const opened = before.kind !== 'open' && after.kind === 'open';
	const closing = before.kind === 'open' && after.kind === 'closing';
	if (!opened && !closing) return;
	const destroyRef = host.injector.get(DestroyRef);
	if (destroyRef.destroyed) return;
	afterNextRender(
		{
			write: () => {
				if (closing) {
					holdExitEndState(host.content());
					afterOwnAnimations(host, 'exit-finished');
				} else {
					releaseExitEndState(host.content());
					startEnter(host, destroyRef);
				}
			},
		},
		{ injector: host.injector },
	);
}

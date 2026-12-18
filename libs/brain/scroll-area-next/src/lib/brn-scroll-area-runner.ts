import { afterNextRender, type DestroyRef, type Injector } from '@angular/core';
import type { BrnTimeCommand, BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnScrollAreaPositionOf } from './brn-scroll-area-dom';
import type { BrnScrollAreaEffect, BrnScrollAreaMessage } from './brn-scroll-area-token';
import type { BrnScrollAreaMeasurement, BrnScrollAreaWait } from './model/brn-scroll-area-model';

export type BrnScrollAreaTimeCommand = BrnTimeCommand<BrnScrollAreaWait<HTMLElement>>;

export interface BrnScrollAreaRunTarget {
	readonly injector: Injector;
	readonly destroyRef: DestroyRef;
	readonly time: BrnTimeExecutor<BrnScrollAreaTimeCommand>;
	measure(): BrnScrollAreaMeasurement;
	send(event: BrnScrollAreaMessage): void;
}

function rendered(target: BrnScrollAreaRunTarget, then: () => void): void {
	if (target.destroyRef.destroyed) return;
	afterNextRender({ mixedReadWrite: then }, { injector: target.injector });
}

function measured(target: BrnScrollAreaRunTarget): void {
	if (target.destroyRef.destroyed) return;
	target.send({ type: 'measured', measurement: target.measure() });
}

export function brnScrollAreaTimeEnded(
	ended: BrnTimeEnded<BrnScrollAreaTimeCommand>,
	target: BrnScrollAreaRunTarget,
): void {
	target.send({ type: 'wait-ended', wait: ended.token });
}

function capture(thumb: HTMLElement, pointerId: number): void {
	try {
		thumb.setPointerCapture(pointerId);
	} catch (error) {
		if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error;
	}
}

export function brnRunScrollAreaCommand(command: BrnScrollAreaEffect, target: BrnScrollAreaRunTarget): void {
	switch (command.type) {
		case 'measure': {
			if (command.timing === 'now') measured(target);
			else
				rendered(target, () => {
					measured(target);
				});
			return;
		}
		case 'probe-hover': {
			rendered(target, () => {
				if (!command.viewport.isConnected) return;
				target.send({ type: 'hover-probed', hovering: command.viewport.matches(':hover') });
			});
			return;
		}
		case 'await-animations': {
			target.time.run({ type: 'after-animations', element: command.wait.viewport, subtree: true, token: command.wait });
			return;
		}
		case 'start-timer': {
			target.time.run({ type: 'after-delay', delay: command.delay, token: command.wait });
			return;
		}
		case 'cancel-timer': {
			target.time.cancel(command.wait);
			return;
		}
		case 'scroll-viewport': {
			const viewport = command.viewport;
			if (command.orientation === 'vertical') viewport.scrollTop = command.to;
			else viewport.scrollLeft = command.to;
			if (command.report) {
				target.send({ type: 'gesture-scrolled', position: brnScrollAreaPositionOf(viewport) });
			}
			return;
		}
		case 'set-snap': {
			command.viewport.style.scrollSnapType = command.value;
			return;
		}
		case 'capture-pointer': {
			capture(command.thumb, command.pointerId);
			return;
		}
		case 'release-pointer': {
			if (command.thumb.hasPointerCapture(command.pointerId)) command.thumb.releasePointerCapture(command.pointerId);
			return;
		}
		case 'prevent-default': {
			command.source.preventDefault();
			return;
		}
	}
}

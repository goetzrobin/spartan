import { afterNextRender, type DestroyRef, type Injector } from '@angular/core';
import { type BrnMs, brnMs, type BrnTimeEnded, type BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnScrollAreaFiniteSubtreeAnimations, brnScrollAreaPositionOf } from './brn-scroll-area-dom';
import type { BrnScrollAreaEffect, BrnScrollAreaMessage } from './brn-scroll-area-token';
import type { BrnScrollAreaMeasurement, BrnScrollAreaWait } from './model/brn-scroll-area-model';

export type BrnScrollAreaTimeToken =
	| { readonly kind: 'wait'; readonly wait: BrnScrollAreaWait }
	| { readonly kind: 'animations'; readonly viewport: HTMLElement };

export interface BrnScrollAreaTimeCommand {
	readonly type: 'after-delay';
	readonly delay: BrnMs;
	readonly token: BrnScrollAreaTimeToken;
}

const BRN_SCROLL_AREA_ANIMATIONS_DELAY = brnMs(0);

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
	const token = ended.token;
	switch (token.kind) {
		case 'wait': {
			target.send({ type: 'wait-ended', wait: token.wait });
			return;
		}
		case 'animations': {
			const finished = brnScrollAreaFiniteSubtreeAnimations(token.viewport);
			if (finished.length === 0) return;
			void Promise.allSettled(finished).then(() => {
				if (!target.destroyRef.destroyed) target.send({ type: 'animations-settled', viewport: token.viewport });
			});
			return;
		}
	}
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
		case 'detect-hover': {
			rendered(target, () => {
				if (command.viewport.isConnected && command.viewport.matches(':hover')) target.send({ type: 'hover-detected' });
			});
			return;
		}
		case 'await-animations': {
			target.time.run({
				type: 'after-delay',
				delay: BRN_SCROLL_AREA_ANIMATIONS_DELAY,
				token: { kind: 'animations', viewport: command.viewport },
			});
			return;
		}
		case 'start-timer': {
			target.time.run({ type: 'after-delay', delay: command.delay, token: { kind: 'wait', wait: command.wait } });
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
			target.send({
				type: 'capture-changed',
				pointerId: command.pointerId,
				captured: command.thumb.hasPointerCapture(command.pointerId),
			});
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

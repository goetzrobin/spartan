import type { BrnSliderAxis } from './brn-slider-dom';
import { brnSliderEdgesOf, brnSliderPointOf } from './brn-slider-dom';
import type { BrnSliderEvent } from './model/brn-slider-model';

export interface BrnSliderTouchWatchTarget {
	readonly document: Document;
	readonly alive: AbortSignal;
	control(): HTMLElement | null;
	axis(): BrnSliderAxis;
	isPress(press: number): boolean;
	send(event: BrnSliderEvent<Event>): void;
}

type BrnSliderWatchedTouch = 'touchmove' | 'touchend' | 'touchcancel';

function touchOf(event: TouchEvent, identifier: number): Touch | null {
	return Array.from(event.changedTouches).find((touch) => touch.identifier === identifier) ?? null;
}

function eventOf(
	target: BrnSliderTouchWatchTarget,
	event: TouchEvent,
	identifier: number,
): BrnSliderEvent<Event> | null {
	const touch = touchOf(event, identifier);
	if (touch === null) return null;
	switch (event.type as BrnSliderWatchedTouch) {
		case 'touchmove': {
			const control = target.control();
			if (control === null) return null;
			const axis = target.axis();
			return {
				type: 'touch-moved',
				cause: event,
				identifier,
				point: brnSliderPointOf(touch, axis),
				edges: brnSliderEdgesOf(control, axis),
			};
		}
		case 'touchend':
		case 'touchcancel': {
			return { type: 'touch-ended', cause: event, identifier };
		}
	}
}

export function brnSliderWatchTouch(target: BrnSliderTouchWatchTarget, identifier: number, press: number): void {
	const watch = new AbortController();
	const stop = () => {
		watch.abort();
	};
	if (target.alive.aborted) return;
	target.alive.addEventListener('abort', stop, { signal: watch.signal });
	const observe = (event: TouchEvent) => {
		const observed = target.isPress(press) ? eventOf(target, event, identifier) : null;
		if (observed !== null) target.send(observed);
		if (!target.isPress(press)) stop();
	};
	for (const type of ['touchmove', 'touchend', 'touchcancel'] as const) {
		target.document.addEventListener(type, observe, { signal: watch.signal, passive: true });
	}
}

import type { BrnSliderAxis } from './brn-slider-dom';
import { brnSliderEdgesOf, brnSliderPointOf } from './brn-slider-dom';
import type { BrnSliderEvent } from './model/brn-slider-model';

export interface BrnSliderWatchTarget {
	readonly document: Document;
	readonly alive: AbortSignal;
	control(): HTMLElement | null;
	axis(): BrnSliderAxis;
	isPress(press: number): boolean;
	send(event: BrnSliderEvent<Event>): void;
}

type BrnSliderWatchedType = 'pointermove' | 'pointerup' | 'pointercancel';

function eventOf(target: BrnSliderWatchTarget, event: PointerEvent): BrnSliderEvent<Event> | null {
	switch (event.type as BrnSliderWatchedType) {
		case 'pointermove': {
			const control = target.control();
			if (control === null) return null;
			const axis = target.axis();
			return {
				type: 'pointer-moved',
				cause: event,
				pointerId: event.pointerId,
				buttons: event.buttons,
				point: brnSliderPointOf(event, axis),
				edges: brnSliderEdgesOf(control, axis),
			};
		}
		case 'pointerup': {
			return { type: 'pointer-released', cause: event, pointerId: event.pointerId };
		}
		case 'pointercancel': {
			return { type: 'pointer-cancelled', cause: event, pointerId: event.pointerId };
		}
	}
}

export function brnSliderWatchPointer(target: BrnSliderWatchTarget, press: number): void {
	const watch = new AbortController();
	const stop = () => {
		watch.abort();
	};
	if (target.alive.aborted) return;
	target.alive.addEventListener('abort', stop, { signal: watch.signal });
	const observe = (event: PointerEvent) => {
		const observed = target.isPress(press) ? eventOf(target, event) : null;
		if (observed !== null) target.send(observed);
		if (!target.isPress(press)) stop();
	};
	for (const type of ['pointermove', 'pointerup', 'pointercancel'] as const) {
		target.document.addEventListener(type, observe, { signal: watch.signal });
	}
}

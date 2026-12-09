import type { DestroyRef } from '@angular/core';
import { brnPx, type BrnOrientation, type BrnPx } from '@spartan-ng/brain/core';
import { brnListenToPointer, brnPointerPrecisionOf, brnRegionAt } from './brn-resizable-dom';
import {
	brnConsumed,
	type BrnResizableGroupRef,
	type BrnResizableHandleRef,
	type BrnResizablePanelRef,
} from './brn-resizable-token';
import { brnHitTargetSize, type BrnResizeTargetMinimumSize } from './model/brn-resizable-hit-regions';
import type { BrnSeparation } from './model/brn-resizable-model';

type Panel = BrnResizablePanelRef;
type Handle = BrnResizableHandleRef;

export interface BrnGroupPointerSource {
	readonly document: Document;
	readonly element: HTMLElement;
	readonly pointerHost: HTMLElement;
	readonly destroyRef: DestroyRef;
	readonly send: BrnResizableGroupRef['send'];
	readonly orientation: () => BrnOrientation;
	readonly panels: () => readonly Panel[];
	readonly handles: () => readonly Handle[];
	readonly minimumSize: () => BrnResizeTargetMinimumSize;
}

function regionAt(source: BrnGroupPointerSource, event: PointerEvent): BrnSeparation<Panel, Handle> | null {
	const minimum = brnHitTargetSize(source.minimumSize(), brnPointerPrecisionOf(source.document.defaultView));
	return brnRegionAt(source.element, source.panels(), source.handles(), source.orientation(), minimum, event);
}

function positionOf(source: BrnGroupPointerSource, event: PointerEvent): BrnPx {
	return brnPx(source.orientation() === 'vertical' ? event.clientY : event.clientX);
}

export function brnListenToGroupPointer(source: BrnGroupPointerSource): void {
	const { send } = source;
	brnListenToPointer(source.document, source.pointerHost, source.destroyRef, {
		pressed: (event) => {
			const outcome = send({
				type: 'pointer-pressed',
				pointerId: event.pointerId,
				button: event.button,
				position: positionOf(source, event),
				region: regionAt(source, event),
			});
			if (brnConsumed(outcome)) event.preventDefault();
		},
		moved: (event) => {
			send({
				type: 'pointer-moved',
				pointerId: event.pointerId,
				position: positionOf(source, event),
				region: regionAt(source, event),
			});
		},
		released: (event) => {
			const outcome = send({ type: 'pointer-released', pointerId: event.pointerId, region: regionAt(source, event) });
			if (brnConsumed(outcome)) event.preventDefault();
		},
		cancelled: (event) => {
			send({ type: 'pointer-cancelled', pointerId: event.pointerId });
		},
		captureLost: (event) => {
			send({ type: 'pointer-capture-lost', pointerId: event.pointerId });
		},
		left: () => {
			send({ type: 'pointer-left' });
		},
	});
}

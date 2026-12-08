import type { OutputEmitterRef } from '@angular/core';
import type { BrnTextDirection } from '@spartan-ng/brain/core';
import { brnCompositeScrollMeasureOf } from './brn-composite-dom';
import type { BrnCompositeField, BrnCompositeItemRef } from './brn-composite-token';
import type { BrnCompositeCommand, BrnCompositeLoopTarget, BrnCompositeOrientation } from './model/brn-composite-model';
import { brnCompositeScrollPosition } from './model/brn-composite-scroll';

export interface BrnCompositeRunTarget {
	readonly element: HTMLElement;
	readonly highlightedIndexChange: OutputEmitterRef<number>;
	direction(): BrnTextDirection;
	orientation(): BrnCompositeOrientation;
	loopTarget(): BrnCompositeLoopTarget | null;
	loopResolved(index: number): void;
}

export function brnScrollCompositeItemIntoView(
	container: HTMLElement,
	element: HTMLElement,
	direction: BrnTextDirection,
	orientation: BrnCompositeOrientation,
): void {
	const measure = brnCompositeScrollMeasureOf(container, element);
	if (measure === null) return;
	container.scrollTo({ ...brnCompositeScrollPosition(measure, direction, orientation), behavior: 'auto' });
}

export function brnRunCompositeCommand(
	command: BrnCompositeCommand<BrnCompositeItemRef, BrnCompositeField>,
	target: BrnCompositeRunTarget,
): void {
	switch (command.type) {
		case 'focus-item': {
			command.item.element.focus();
			return;
		}
		case 'scroll-into-view': {
			brnScrollCompositeItemIntoView(target.element, command.item.element, target.direction(), target.orientation());
			return;
		}
		case 'select-field-text': {
			command.field.setSelectionRange(0, command.field.value.length);
			return;
		}
		case 'report-highlight': {
			target.highlightedIndexChange.emit(command.index);
			return;
		}
		case 'ask-loop-target': {
			target.loopResolved(target.loopTarget()?.(command.loop) ?? command.loop.nextIndex);
			return;
		}
	}
}

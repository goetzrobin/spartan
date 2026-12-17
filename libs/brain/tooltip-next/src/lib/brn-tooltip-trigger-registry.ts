import type { Signal } from '@angular/core';

export interface BrnTooltipTriggerRef {
	readonly text: Signal<string | undefined>;
	readonly isDisabled: Signal<boolean>;
	readonly keepsFocus: Signal<boolean>;
	tooltipEnabled(): void;
	tooltipClosed(): void;
}

const TRIGGERS = new WeakMap<Element, BrnTooltipTriggerRef>();

export function brnTrackTooltipTrigger(element: Element, trigger: BrnTooltipTriggerRef): () => void {
	TRIGGERS.set(element, trigger);
	return () => {
		if (TRIGGERS.get(element) === trigger) TRIGGERS.delete(element);
	};
}

export function brnTooltipTriggerAt(element: Element | null | undefined): BrnTooltipTriggerRef | null {
	return (element ? TRIGGERS.get(element) : undefined) ?? null;
}

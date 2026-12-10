import { brnPx } from '@spartan-ng/brain/core';
import { brnOverrideStyle } from './brn-popover-size-dom';
import type { BrnPopoverViewportPoint, BrnPopoverViewportPoints } from './model/brn-popover-viewport';

const SNAPSHOT_FORM_CONTROLS = 'input, select, textarea, button';

function centerOf(element: HTMLElement): BrnPopoverViewportPoint {
	const rect = element.getBoundingClientRect();
	return { x: brnPx(rect.left + rect.width / 2), y: brnPx(rect.top + rect.height / 2) };
}

export function brnPopoverViewportPointsBetween(
	from: HTMLElement | null,
	to: HTMLElement | null,
): BrnPopoverViewportPoints {
	if (from === null || to === null) return { kind: 'unmeasured' };
	return { kind: 'measured', from: centerOf(from), to: centerOf(to) };
}

export function brnPopoverViewportForSnapshot(node: Node): Node {
	const copy = node.cloneNode(true);
	if (!(copy instanceof Element)) return copy;
	for (const element of [copy, ...Array.from(copy.querySelectorAll('*'))]) {
		element.removeAttribute('id');
		if (element.matches(SNAPSHOT_FORM_CONTROLS)) element.removeAttribute('name');
	}
	return copy;
}

export function brnPopoverViewportStill(current: HTMLElement | null, previous: HTMLElement | null): () => void {
	const restores = [
		...(current === null
			? []
			: [brnOverrideStyle(current, 'animation', 'none'), brnOverrideStyle(current, 'transition', 'none')]),
		...(previous === null ? [] : [brnOverrideStyle(previous, 'display', 'none')]),
	];
	return () => {
		for (const restore of restores) restore();
	};
}

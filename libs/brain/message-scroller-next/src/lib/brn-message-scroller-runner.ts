import type { BrnPx, BrnTimeCommand, BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnSizeMessageScrollerSpacer } from './brn-message-scroller-dom';
import type {
	BrnMessageScrollerEffect,
	BrnMessageScrollerMessage,
	BrnMessageScrollerSnapshot,
} from './brn-message-scroller-token';
import type { BrnMessageScrollerIntersection, BrnMessageScrollerWait } from './model/brn-message-scroller-model';

export type BrnMessageScrollerTimeCommand = BrnTimeCommand<BrnMessageScrollerWait>;

export interface BrnMessageScrollerRunTarget {
	readonly time: BrnTimeExecutor<BrnMessageScrollerTimeCommand>;
	measure(): BrnMessageScrollerSnapshot;
	send(event: BrnMessageScrollerMessage): void;
}

export function brnMessageScrollerTimeEnded(
	ended: BrnTimeEnded<BrnMessageScrollerTimeCommand>,
	target: BrnMessageScrollerRunTarget,
): void {
	target.send({ type: 'wait-ended', wait: ended.token, measurement: target.measure() });
}

function intersectionsOf(
	entries: readonly IntersectionObserverEntry[],
	isElement: (target: Element) => target is HTMLElement,
): readonly BrnMessageScrollerIntersection<HTMLElement>[] {
	return entries.flatMap((entry) =>
		isElement(entry.target) ? [{ part: entry.target, intersecting: entry.isIntersecting }] : [],
	);
}

function createObserver(viewport: HTMLElement, inset: BrnPx, target: BrnMessageScrollerRunTarget): void {
	const view = viewport.ownerDocument.defaultView;
	if (view === null || typeof view.IntersectionObserver !== 'function') {
		target.send({ type: 'observer-unavailable' });
		return;
	}
	const isElement = (element: Element): element is HTMLElement => element instanceof view.HTMLElement;
	const watch = new view.IntersectionObserver(
		(entries) => {
			target.send({ type: 'intersections-observed', entries: intersectionsOf(entries, isElement) });
		},
		{ root: viewport, rootMargin: `${-inset}px 0px 0px 0px`, threshold: [0, 0.01, 0.5, 1] },
	);
	target.send({ type: 'observer-created', watch, inset });
}

export function brnRunMessageScrollerCommand(
	command: BrnMessageScrollerEffect,
	target: BrnMessageScrollerRunTarget,
): void {
	switch (command.type) {
		case 'scroll-viewport': {
			if (command.behavior === 'instant') command.viewport.scrollTop = command.top;
			else command.viewport.scrollTo({ top: command.top, behavior: command.behavior });
			return;
		}
		case 'size-spacer': {
			brnSizeMessageScrollerSpacer(command.spacer, command.height);
			return;
		}
		case 'start-timer': {
			const wait = command.wait;
			if (wait.kind === 'frame') target.time.run({ type: 'after-frame', token: wait });
			else target.time.run({ type: 'after-delay', delay: wait.delay, token: wait });
			return;
		}
		case 'cancel-timer': {
			target.time.cancel(command.wait);
			return;
		}
		case 'create-observer': {
			createObserver(command.viewport, command.inset, target);
			return;
		}
		case 'observe': {
			command.watch.observe(command.part);
			return;
		}
		case 'unobserve': {
			command.watch.unobserve(command.part);
			return;
		}
		case 'disconnect-observer': {
			command.watch.disconnect();
			return;
		}
	}
}

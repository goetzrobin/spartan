import type { BrnPx } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core/pure';
import {
	BRN_MESSAGE_SCROLLER_NO_VISIBILITY,
	BRN_MESSAGE_SCROLLER_POSITION_EPSILON,
	type BrnMessageScrollerItemBox,
	type BrnMessageScrollerItemProbe,
	type BrnMessageScrollerLayout,
	type BrnMessageScrollerMeasurement,
	type BrnMessageScrollerRegistration,
	type BrnMessageScrollerScrollable,
	type BrnMessageScrollerScrollAlign,
	type BrnMessageScrollerVisibilityState,
} from './brn-message-scroller-model';

type Probe<Part> = BrnMessageScrollerItemProbe<Part>;
type Measurement<Part> = BrnMessageScrollerLayout<Part>;

export function brnMessageScrollerResolve<Part>(
	measurement: BrnMessageScrollerMeasurement<Part>,
	messages: readonly BrnMessageScrollerRegistration<Part>[],
): BrnMessageScrollerLayout<Part> {
	const registered = new Map([...messages].reverse().map((message) => [message.part, message]));
	const probe = (box: BrnMessageScrollerItemBox<Part>): Probe<Part> => {
		const registration = registered.get(box.part);
		return {
			part: box.part,
			top: box.top,
			height: box.height,
			messageId: registration?.messageId ?? null,
			anchor: registration?.anchor ?? false,
		};
	};
	return { ...measurement, items: measurement.items.map(probe), nested: measurement.nested.map(probe) };
}

export function brnMessageScrollerContentTop<Part>(item: Probe<Part>, measurement: Measurement<Part>): number {
	return item.top + measurement.scrollTop;
}

export function brnMessageScrollerContentBottom<Part>(measurement: Measurement<Part>): number {
	return measurement.items.reduce(
		(bottom, item) => Math.max(bottom, item.top + item.height + measurement.scrollTop + measurement.paddingEnd),
		measurement.paddingStart + measurement.paddingEnd,
	);
}

export function brnMessageScrollerMaxScrollTop<Part>(measurement: Measurement<Part>): number {
	return Math.max(0, measurement.scrollHeight - measurement.clientHeight);
}

export function brnMessageScrollerScrollableOf<Part>(
	measurement: Measurement<Part>,
	threshold: BrnPx,
): BrnMessageScrollerScrollable {
	const bottom = brnMessageScrollerContentBottom(measurement);
	return {
		start: measurement.scrollTop > threshold,
		end: bottom - measurement.scrollTop - measurement.clientHeight > threshold,
	};
}

export function brnMessageScrollerElementScrollTop<Part>(
	item: Probe<Part>,
	align: BrnMessageScrollerScrollAlign,
	scrollMargin: number,
	measurement: Measurement<Part>,
): number {
	const top = brnMessageScrollerContentTop(item, measurement);
	const { paddingStart, paddingEnd, clientHeight, scrollTop } = measurement;
	switch (align) {
		case 'center': {
			const inset = Math.max(0, clientHeight - paddingStart - paddingEnd);
			return top - paddingStart - (inset - item.height) / 2 - scrollMargin;
		}
		case 'end': {
			return top - clientHeight + item.height + paddingEnd + scrollMargin;
		}
		case 'nearest': {
			const bottom = top + item.height;
			const viewTop = scrollTop + paddingStart;
			const viewBottom = scrollTop + clientHeight - paddingEnd;
			if (top >= viewTop && bottom <= viewBottom) return scrollTop;
			if (top < viewTop) return top - paddingStart - scrollMargin;
			return bottom - clientHeight + paddingEnd + scrollMargin;
		}
		case 'start': {
			return top - paddingStart - scrollMargin;
		}
	}
}

export function brnMessageScrollerTailSpacer<Part>(measurement: Measurement<Part>, scrollTop: number): number {
	return scrollTop + measurement.clientHeight - brnMessageScrollerContentBottom(measurement);
}

export function brnMessageScrollerNewAnchor<Part>(
	items: readonly Probe<Part>[],
	previousCount: number,
): Probe<Part> | null {
	return items.slice(previousCount).find((item) => item.anchor) ?? null;
}

export function brnMessageScrollerHasMultipleNewAnchors<Part>(
	items: readonly Probe<Part>[],
	previousCount: number,
): boolean {
	return items.slice(previousCount).filter((item) => item.anchor).length > 1;
}

export function brnMessageScrollerUnhandledAnchor<Part>(
	items: readonly Probe<Part>[],
	handled: readonly Part[],
): Probe<Part> | null {
	return items.find((item) => item.anchor && !handled.includes(item.part)) ?? null;
}

export function brnMessageScrollerLastAnchor<Part>(items: readonly Probe<Part>[]): Probe<Part> | null {
	for (let index = items.length - 1; index >= 0; index -= 1) {
		const item = items[index];
		if (item?.anchor === true) return item;
	}
	return null;
}

export function brnMessageScrollerFirstVisible<Part>(measurement: Measurement<Part>): Probe<Part> | null {
	return (
		measurement.items.find(
			(item) => item.messageId !== null && item.top + item.height > 0 && item.top < measurement.viewportHeight,
		) ?? null
	);
}

export function brnMessageScrollerProbeOf<Part>(measurement: Measurement<Part>, part: Part): Probe<Part> | null {
	const matches = (item: Probe<Part>) => item.part === part;
	return measurement.items.find(matches) ?? measurement.nested.find(matches) ?? null;
}

export function brnMessageScrollerVisibilityOf<Part>(
	measurement: Measurement<Part>,
	readingLine: number,
	intersecting: readonly string[] | 'by-layout',
): BrnMessageScrollerVisibilityState {
	const visible: string[] = [];
	let currentAnchorId: string | null = null;
	for (const item of measurement.items) {
		if (item.messageId === null) continue;
		const isVisible =
			intersecting === 'by-layout'
				? item.top + item.height > readingLine && item.top < measurement.viewportHeight
				: intersecting.includes(item.messageId);
		if (isVisible) visible.push(item.messageId);
		if (item.anchor && item.top <= readingLine + BRN_MESSAGE_SCROLLER_POSITION_EPSILON)
			currentAnchorId = item.messageId;
	}
	if (visible.length === 0 && currentAnchorId === null) return BRN_MESSAGE_SCROLLER_NO_VISIBILITY;
	return { currentAnchorId, visibleMessageIds: visible };
}

export function brnMessageScrollerScrolledTo<Part>(measurement: Measurement<Part>, top: number): Measurement<Part> {
	const clamped = Math.min(Math.max(0, top), brnMessageScrollerMaxScrollTop(measurement));
	const shift = clamped - measurement.scrollTop;
	if (shift === 0) return measurement;
	return {
		...measurement,
		scrollTop: brnPx(clamped),
		items: measurement.items.map((item) => ({ ...item, top: brnPx(item.top - shift) })),
		nested: measurement.nested.map((item) => ({ ...item, top: brnPx(item.top - shift) })),
	};
}

export function brnMessageScrollerSpacerSized<Part>(measurement: Measurement<Part>, height: BrnPx): Measurement<Part> {
	const grown = measurement.scrollHeight - measurement.spacerHeight + height;
	return { ...measurement, spacerHeight: height, scrollHeight: brnPx(Math.max(measurement.clientHeight, grown)) };
}

export function brnMessageScrollerEqualEdges(
	a: BrnMessageScrollerScrollable,
	b: BrnMessageScrollerScrollable,
): boolean {
	return a.start === b.start && a.end === b.end;
}

export function brnMessageScrollerEqualVisibility(
	a: BrnMessageScrollerVisibilityState,
	b: BrnMessageScrollerVisibilityState,
): boolean {
	return (
		a.currentAnchorId === b.currentAnchorId &&
		a.visibleMessageIds.length === b.visibleMessageIds.length &&
		a.visibleMessageIds.every((id, index) => id === b.visibleMessageIds[index])
	);
}

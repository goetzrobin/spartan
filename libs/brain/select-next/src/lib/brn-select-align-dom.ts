import { type BrnPx, brnPx } from '@spartan-ng/brain/core';
import type {
	BrnSelectAlignedScroll,
	BrnSelectAlignedScrollTo,
	BrnSelectAlignmentMeasure,
	BrnSelectAlignmentPin,
	BrnSelectBox,
} from './model/brn-select-alignment';

export interface BrnSelectAlignParts {
	readonly trigger: HTMLElement;
	readonly positioner: HTMLElement;
	readonly popup: HTMLElement;
	readonly scroller: HTMLElement;
}

interface Scale {
	readonly x: number;
	readonly y: number;
}

const TRANSFORM_RESETS = [
	['transform', 'none'],
	['scale', '1'],
	['translate', '0 0'],
] as const;
const TRANSFORM_ORIGIN = '--transform-origin';
const CLEARED = ['right', 'height', 'bottom', 'min-height', 'max-height', 'margin-top', 'margin-bottom'] as const;

const SCROLLS = [
	['overflow-x', 'hidden'],
	['overflow-y', 'auto'],
] as const;
const SCROLLS_MARK = 'data-brn-select-aligned-scroll';

function scrollsInside(scroller: HTMLElement): void {
	const written = SCROLLS.filter(([property]) => scroller.style.getPropertyValue(property) === '');
	for (const [property, value] of written) scroller.style.setProperty(property, value);
	scroller.setAttribute(SCROLLS_MARK, written.map(([property]) => property).join(' '));
}

function scrollsAsStyled(root: HTMLElement | null): void {
	if (root === null) return;
	const marked = root.matches(`[${SCROLLS_MARK}]`) ? [root] : [];
	for (const scroller of [...marked, ...Array.from(root.querySelectorAll<HTMLElement>(`[${SCROLLS_MARK}]`))]) {
		const written = (scroller.getAttribute(SCROLLS_MARK) ?? '').split(' ');
		for (const [property] of SCROLLS) if (written.includes(property)) scroller.style.removeProperty(property);
		scroller.removeAttribute(SCROLLS_MARK);
	}
}

function ratio(rendered: number, laidOut: number): number {
	const value = rendered / laidOut;
	return value === 0 || !Number.isFinite(value) ? 1 : value;
}

function scaleOf(element: HTMLElement): Scale {
	const rect = element.getBoundingClientRect();
	const style = getComputedStyle(element);
	const [width, height] = [Number.parseFloat(style.width) || 0, Number.parseFloat(style.height) || 0];
	const offset = Math.round(width) !== element.offsetWidth || Math.round(height) !== element.offsetHeight;
	if (!offset) return { x: ratio(rect.width, width), y: ratio(rect.height, height) };
	return {
		x: ratio(Math.round(rect.width), element.offsetWidth),
		y: ratio(Math.round(rect.height), element.offsetHeight),
	};
}

function boxOf(element: HTMLElement, scale: Scale): BrnSelectBox {
	const rect = element.getBoundingClientRect();
	return {
		left: brnPx(rect.x / scale.x),
		top: brnPx(rect.y / scale.y),
		width: brnPx(rect.width / scale.x),
		height: brnPx(rect.height / scale.y),
	};
}

function pixels(value: string): BrnPx | null {
	const parsed = Number.parseFloat(value);
	return Number.isFinite(parsed) ? brnPx(parsed) : null;
}

function maxPopupHeight(popup: HTMLElement): BrnPx | null {
	const value = getComputedStyle(popup).maxHeight;
	const parsed = value.endsWith('px') ? pixels(value) : null;
	return parsed === null || parsed === 0 ? null : parsed;
}

function maxScrollTop(scroller: HTMLElement): BrnPx {
	return brnPx(Math.max(0, scroller.scrollHeight - scroller.clientHeight));
}

function withoutTransforms<Result>(popup: HTMLElement, read: () => Result): Result {
	const before = TRANSFORM_RESETS.map(([property]) => popup.style.getPropertyValue(property));
	for (const [property, value] of TRANSFORM_RESETS) popup.style.setProperty(property, value, 'important');
	try {
		return read();
	} finally {
		for (const [index, [property]] of TRANSFORM_RESETS.entries()) {
			const value = before[index] ?? '';
			if (value === '') popup.style.removeProperty(property);
			else popup.style.setProperty(property, value);
		}
	}
}

function pinchZoomedWebKit(view: Window): boolean {
	const webkit = typeof CSS !== 'undefined' && CSS.supports('-webkit-backdrop-filter', 'none');
	return webkit && (view.visualViewport?.scale ?? 1) !== 1;
}

export function brnMeasureSelectAlignment(
	parts: BrnSelectAlignParts,
	value: HTMLElement | null,
	text: HTMLElement | null,
): BrnSelectAlignmentMeasure {
	const { trigger, positioner, popup, scroller } = parts;
	popup.style.removeProperty(TRANSFORM_ORIGIN);
	return withoutTransforms(popup, () => {
		const root = trigger.ownerDocument.documentElement;
		const view = trigger.ownerDocument.defaultView ?? window;
		const scale = scaleOf(trigger);
		const style = getComputedStyle(positioner);
		const aligned = text !== null && value !== null && text.isConnected;
		return {
			trigger: boxOf(trigger, scale),
			positioner: boxOf(positioner, scale),
			value: aligned ? boxOf(value, scale) : null,
			text: aligned ? boxOf(text, scale) : null,
			scrollHeight: brnPx(scroller.scrollHeight),
			borderBottom: pixels(getComputedStyle(popup).borderBottomWidth) ?? brnPx(0),
			marginTop: pixels(style.marginTop),
			marginBottom: pixels(style.marginBottom),
			minHeight: pixels(style.minHeight),
			maxPopupHeight: maxPopupHeight(popup),
			viewportWidth: brnPx(root.clientWidth),
			viewportHeight: brnPx(root.clientHeight),
			rtl: getComputedStyle(trigger).direction === 'rtl',
			pinchZoomed: pinchZoomedWebKit(view),
		};
	});
}

export function brnSizeAlignedSelect(
	parts: BrnSelectAlignParts,
	size: { readonly left: BrnPx; readonly height: BrnPx; readonly marginTop: BrnPx; readonly marginBottom: BrnPx },
): BrnPx {
	const style = parts.positioner.style;
	style.left = `${size.left}px`;
	style.height = `${size.height}px`;
	style.maxHeight = 'none';
	style.marginTop = `${size.marginTop}px`;
	style.marginBottom = `${size.marginBottom}px`;
	scrollsInside(parts.scroller);
	return maxScrollTop(parts.scroller);
}

export function brnPlaceAlignedSelect(
	parts: BrnSelectAlignParts,
	pin: BrnSelectAlignmentPin,
	originY: number | null,
): void {
	const { positioner, popup, scroller } = parts;
	switch (pin.kind) {
		case 'top': {
			positioner.style.top = `${pin.top}px`;
			positioner.style.height = `${pin.height}px`;
			scroller.scrollTop = maxScrollTop(scroller);
			break;
		}
		case 'bottom': {
			positioner.style.top = '';
			positioner.style.bottom = '0px';
			scroller.scrollTop = pin.scrollTop;
			break;
		}
	}
	if (originY !== null) popup.style.setProperty(TRANSFORM_ORIGIN, `50% ${originY}%`);
}

export function brnResetAlignedSelectHeight(positioner: HTMLElement | null): void {
	positioner?.style.removeProperty('height');
}

export function brnClearSelectAlignment(positioner: HTMLElement | null, popup: HTMLElement | null): void {
	if (positioner !== null) {
		for (const property of CLEARED) positioner.style.removeProperty(property);
		positioner.style.left = '0px';
		positioner.style.top = '0px';
	}
	popup?.style.removeProperty(TRANSFORM_ORIGIN);
	scrollsAsStyled(popup);
}

export function brnMeasureAlignedSelectScroll(parts: BrnSelectAlignParts): BrnSelectAlignedScroll {
	const { positioner, popup, scroller } = parts;
	const style = getComputedStyle(positioner);
	return {
		scrollTop: brnPx(scroller.scrollTop),
		maxScrollTop: maxScrollTop(scroller),
		positionerHeight: brnPx(positioner.getBoundingClientRect().height / scaleOf(positioner).y),
		viewportHeight: brnPx(positioner.ownerDocument.documentElement.clientHeight),
		marginTop: pixels(style.marginTop) ?? brnPx(0),
		marginBottom: pixels(style.marginBottom) ?? brnPx(0),
		maxPopupHeight: maxPopupHeight(popup),
	};
}

export function brnResizeAlignedSelect(
	parts: BrnSelectAlignParts,
	height: BrnPx | null,
	scroll: BrnSelectAlignedScrollTo,
	tolerance: BrnPx,
): void {
	const { positioner, scroller } = parts;
	if (height !== null) positioner.style.height = `${height}px`;
	switch (scroll.kind) {
		case 'keep': {
			return;
		}
		case 'set': {
			scroller.scrollTop = scroll.top;
			return;
		}
		case 'near':
		case 'near-end': {
			const max = maxScrollTop(scroller);
			const target = scroll.kind === 'near' ? Math.max(0, Math.min(scroll.top, max)) : max;
			if (Math.abs(scroller.scrollTop - target) > tolerance) scroller.scrollTop = target;
			return;
		}
	}
}

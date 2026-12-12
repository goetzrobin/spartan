import { brnPx } from '@spartan-ng/brain/core';
import type { BrnPopoverPopupSize, BrnPopoverPositionerSize, BrnPopoverSizeBox } from './model/brn-popover-size';

const POPUP_WIDTH = '--popup-width';
const POPUP_HEIGHT = '--popup-height';
const POSITIONER_WIDTH = '--positioner-width';
const POSITIONER_HEIGHT = '--positioner-height';
const AVAILABLE_WIDTH = '--available-width';
const AVAILABLE_HEIGHT = '--available-height';

export interface BrnPopoverMeasuredSize {
	readonly rendered: BrnPopoverSizeBox;
	readonly natural: BrnPopoverSizeBox;
}

function pixels(value: string): number {
	const parsed = Number.parseFloat(value);
	return Number.isFinite(parsed) ? parsed : 0;
}

export function brnCssSize(element: HTMLElement): BrnPopoverSizeBox {
	const style = getComputedStyle(element);
	const width = pixels(style.width);
	const height = pixels(style.height);
	const rounded = Math.round(width) === element.offsetWidth && Math.round(height) === element.offsetHeight;
	return rounded
		? { width: brnPx(width), height: brnPx(height) }
		: { width: brnPx(element.offsetWidth), height: brnPx(element.offsetHeight) };
}

export function brnOverrideStyle(element: HTMLElement, property: string, value: string): () => void {
	const original = element.style.getPropertyValue(property);
	element.style.setProperty(property, value);
	return () => {
		element.style.setProperty(property, original);
	};
}

export function brnMeasurePopupSize(
	popup: HTMLElement,
	positioner: HTMLElement,
	still: () => () => void,
): BrnPopoverMeasuredSize {
	const rendered = brnCssSize(popup);
	const restores = [
		brnOverrideStyle(popup, POPUP_WIDTH, 'auto'),
		brnOverrideStyle(popup, POPUP_HEIGHT, 'auto'),
		brnOverrideStyle(popup, 'position', 'static'),
		brnOverrideStyle(popup, 'transform', 'none'),
		brnOverrideStyle(popup, 'scale', '1'),
		brnOverrideStyle(positioner, AVAILABLE_WIDTH, 'max-content'),
		brnOverrideStyle(positioner, AVAILABLE_HEIGHT, 'max-content'),
		brnOverrideStyle(positioner, POSITIONER_WIDTH, 'max-content'),
		brnOverrideStyle(positioner, POSITIONER_HEIGHT, 'max-content'),
		still(),
	];
	const natural = brnCssSize(popup);
	for (const restore of restores) restore();
	return { rendered, natural };
}

function write(element: HTMLElement, width: string, height: string, size: BrnPopoverPopupSize): void {
	switch (size.kind) {
		case 'unset': {
			element.style.removeProperty(width);
			element.style.removeProperty(height);
			return;
		}
		case 'auto': {
			element.style.setProperty(width, 'auto');
			element.style.setProperty(height, 'auto');
			return;
		}
		case 'fixed': {
			element.style.setProperty(width, `${size.size.width}px`);
			element.style.setProperty(height, `${size.size.height}px`);
			return;
		}
	}
}

function commitStyle(element: HTMLElement): void {
	getComputedStyle(element).getPropertyValue('width');
}

export function brnWritePopupSize(popup: HTMLElement | null, size: BrnPopoverPopupSize): void {
	if (popup === null) return;
	write(popup, POPUP_WIDTH, POPUP_HEIGHT, size);
	if (size.kind === 'fixed') commitStyle(popup);
}

export function brnWritePositionerSize(positioner: HTMLElement | null, size: BrnPopoverPositionerSize): void {
	if (positioner !== null) write(positioner, POSITIONER_WIDTH, POSITIONER_HEIGHT, size);
}

import { type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';

export const BRN_DRAWER_KEYBOARD_RESIZE_THRESHOLD = 60;

export type BrnDrawerKeyboardViewportReading =
	| { readonly kind: 'unavailable' }
	| {
			readonly kind: 'available';
			readonly scale: number;
			readonly layoutHeight: BrnPx;
			readonly layoutWidth: BrnPx;
			readonly visualHeight: BrnPx;
			readonly visualTop: BrnPx;
			readonly smallViewportHeight: BrnPx;
	  };

export interface BrnDrawerKeyboardMemory {
	readonly keyboardVisualHeight: BrnPx | null;
	readonly tallestLayoutHeight: BrnPx;
	readonly layoutWidth: BrnPx;
}

export interface BrnDrawerKeyboardViewport {
	readonly top: BrnPx;
	readonly bottom: BrnPx;
	readonly resizing: boolean;
}

export interface BrnDrawerKeyboardDetection {
	readonly memory: BrnDrawerKeyboardMemory;
	readonly viewport: BrnDrawerKeyboardViewport | null;
}

export interface BrnDrawerLayoutSize {
	readonly layoutHeight: BrnPx;
	readonly layoutWidth: BrnPx;
}

export function brnDrawerKeyboardMemory(size: BrnDrawerLayoutSize): BrnDrawerKeyboardMemory {
	return { keyboardVisualHeight: null, tallestLayoutHeight: size.layoutHeight, layoutWidth: size.layoutWidth };
}

export function brnDrawerKeyboardForgotten(memory: BrnDrawerKeyboardMemory): BrnDrawerKeyboardMemory {
	return { ...memory, keyboardVisualHeight: null };
}

function brnDrawerAndroidMemory(
	memory: BrnDrawerKeyboardMemory,
	reading: Extract<BrnDrawerKeyboardViewportReading, { kind: 'available' }>,
	android: boolean,
): { readonly memory: BrnDrawerKeyboardMemory; readonly layoutShrunk: boolean } {
	if (!android) return { memory, layoutShrunk: false };
	const reset = reading.layoutWidth !== memory.layoutWidth;
	const tallest = Math.max(reset ? reading.layoutHeight : memory.tallestLayoutHeight, reading.layoutHeight);
	return {
		memory: { ...memory, layoutWidth: reading.layoutWidth, tallestLayoutHeight: brnPx(tallest) },
		layoutShrunk: tallest - reading.layoutHeight > BRN_DRAWER_KEYBOARD_RESIZE_THRESHOLD,
	};
}

export function brnDrawerDetectKeyboard(
	memory: BrnDrawerKeyboardMemory,
	reading: BrnDrawerKeyboardViewportReading,
	android: boolean,
): BrnDrawerKeyboardDetection {
	if (reading.kind === 'unavailable' || reading.scale !== 1) return { memory, viewport: null };
	const measured = brnDrawerAndroidMemory(memory, reading, android);
	const overlap = reading.layoutHeight - reading.visualHeight > BRN_DRAWER_KEYBOARD_RESIZE_THRESHOLD;
	if (overlap || measured.layoutShrunk) {
		return { memory: { ...measured.memory, keyboardVisualHeight: reading.visualHeight }, viewport: open(reading) };
	}
	const remembered = measured.memory.keyboardVisualHeight ?? -1;
	if (Math.abs(reading.visualHeight - remembered) > BRN_DRAWER_KEYBOARD_RESIZE_THRESHOLD) {
		return { memory: brnDrawerKeyboardForgotten(measured.memory), viewport: null };
	}
	return { memory: measured.memory, viewport: open(reading) };
}

function open(reading: Extract<BrnDrawerKeyboardViewportReading, { kind: 'available' }>): BrnDrawerKeyboardViewport {
	const follows = reading.smallViewportHeight - reading.visualHeight <= BRN_DRAWER_KEYBOARD_RESIZE_THRESHOLD;
	const top = Math.max(0, reading.visualTop);
	return {
		top: brnPx(top),
		bottom: follows ? reading.layoutHeight : brnPx(Math.min(reading.layoutHeight, top + reading.visualHeight)),
		resizing: follows && Math.abs(reading.layoutHeight - reading.visualHeight) >= 1,
	};
}

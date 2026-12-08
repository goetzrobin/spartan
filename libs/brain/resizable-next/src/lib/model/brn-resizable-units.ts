import type { BrnPx } from '@spartan-ng/brain/core';
import { BRN_LAYOUT_TOTAL, brnFormatLayoutNumber } from './brn-resizable-numbers';

export type BrnSizeUnit = '%' | 'px' | 'em' | 'rem' | 'vh' | 'vw';

export type BrnPanelSize = number | string;

export interface BrnPanelInputs {
	readonly panelId: string;
	readonly collapsible: boolean;
	readonly defaultSize: BrnPanelSize | null;
	readonly minSize: BrnPanelSize;
	readonly maxSize: BrnPanelSize;
	readonly collapsedSize: BrnPanelSize;
}

export interface BrnParsedSize {
	readonly value: number;
	readonly unit: BrnSizeUnit;
}

export interface BrnSizeContext {
	readonly groupSize: BrnPx;
	readonly fontSize: BrnPx;
	readonly rootFontSize: BrnPx;
	readonly viewportWidth: BrnPx;
	readonly viewportHeight: BrnPx;
}

const SUFFIXES: readonly BrnSizeUnit[] = ['%', 'px', 'rem', 'em', 'vh', 'vw'];

export function brnParseSize(size: BrnPanelSize): BrnParsedSize {
	if (typeof size === 'number') return { value: size, unit: '%' };
	const value = parseFloat(size);
	const unit = SUFFIXES.find((suffix) => size.trim().endsWith(suffix)) ?? '%';
	return { value, unit };
}

export function brnSizeToPixels(size: BrnPanelSize, context: BrnSizeContext): number {
	const { value, unit } = brnParseSize(size);
	switch (unit) {
		case '%': {
			return (value / BRN_LAYOUT_TOTAL) * context.groupSize;
		}
		case 'px': {
			return value;
		}
		case 'em': {
			return value * context.fontSize;
		}
		case 'rem': {
			return value * context.rootFontSize;
		}
		case 'vh': {
			return (value / BRN_LAYOUT_TOTAL) * context.viewportHeight;
		}
		case 'vw': {
			return (value / BRN_LAYOUT_TOTAL) * context.viewportWidth;
		}
	}
}

export function brnSizeToPercent(size: BrnPanelSize, context: BrnSizeContext): number {
	const { value, unit } = brnParseSize(size);
	if (unit === '%') return brnFormatLayoutNumber(value);
	if (context.groupSize <= 0) return 0;
	return brnFormatLayoutNumber((brnSizeToPixels(size, context) / context.groupSize) * BRN_LAYOUT_TOTAL);
}

export function brnNeedsMeasure(size: BrnPanelSize | null): boolean {
	return size !== null && brnParseSize(size).unit !== '%';
}

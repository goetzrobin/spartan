import type { BrnPx } from '@spartan-ng/brain/core';
import { BRN_NO_CURSOR_LIMIT, type BrnCursorLimit } from './brn-resizable-cursor';
import {
	brnDefaultLayout,
	type BrnLayout,
	type BrnPanelConstraints,
	brnValidateLayout,
	brnValidLayoutOr,
} from './brn-resizable-layout';
import type {
	BrnLayoutInput,
	BrnOrientation,
	BrnPanelSizeReport,
	BrnResizableState,
	BrnStoredLayout,
} from './brn-resizable-model';
import { BRN_LAYOUT_TOTAL } from './brn-resizable-numbers';
import { brnNeedsMeasure, type BrnPanelSize, type BrnSizeContext, brnSizeToPercent } from './brn-resizable-units';

export interface BrnPanelInputs {
	readonly panelId: string;
	readonly collapsible: boolean;
	readonly defaultSize: BrnPanelSize | null;
	readonly minSize: BrnPanelSize;
	readonly maxSize: BrnPanelSize;
	readonly collapsedSize: BrnPanelSize;
}

export interface BrnLayoutSources {
	readonly constraints: readonly BrnPanelConstraints[];
	readonly input: readonly number[];
	readonly defaultLayout: BrnLayout | null;
	readonly saved: BrnLayout | null;
}

export function brnLayoutKey(constraints: readonly BrnPanelConstraints[]): string {
	return constraints.map((panel) => panel.panelId).join(',');
}

export function brnStorageKey(prefix: string, groupId: string, constraints: readonly BrnPanelConstraints[]): string {
	return [prefix, groupId, ...constraints.map((panel) => panel.panelId)].join(':');
}

export function brnStoredLayout(layouts: readonly BrnStoredLayout[], key: string): BrnLayout | null {
	return layouts.find((stored) => stored.key === key)?.layout ?? null;
}

export function brnWithStoredLayout(
	layouts: readonly BrnStoredLayout[],
	key: string,
	layout: BrnLayout,
): readonly BrnStoredLayout[] {
	return [...layouts.filter((stored) => stored.key !== key), { key, layout }];
}

function matches(layout: BrnLayout | null, constraints: readonly BrnPanelConstraints[]): layout is BrnLayout {
	if (layout === null) return false;
	const keys = Object.keys(layout);
	return keys.length === constraints.length && constraints.every((panel) => layout[panel.panelId] !== undefined);
}

function changedInput(input: BrnLayoutInput, value: readonly number[], count: number): boolean {
	switch (input.kind) {
		case 'unseen': {
			return false;
		}
		case 'seen': {
			return value !== input.value && value.length === count && count > 0;
		}
	}
}

function fromValues(values: readonly number[], constraints: readonly BrnPanelConstraints[]): BrnLayout {
	return Object.fromEntries(constraints.map((panel, index) => [panel.panelId, values[index] ?? 0]));
}

function initialLayout(sources: BrnLayoutSources): BrnLayout {
	const { constraints, input } = sources;
	const explicit = constraints.map((panel, index) => panel.defaultSize ?? input[index] ?? null);
	const withInput = constraints.map((panel, index) => ({ ...panel, defaultSize: explicit[index] ?? null }));
	return brnDefaultLayout(withInput);
}

function carriedOver(previous: BrnLayout, constraints: readonly BrnPanelConstraints[]): BrnLayout {
	const count = constraints.length;
	const known = constraints.map((panel) => previous[panel.panelId] ?? null);
	const added = constraints.map((panel, index) =>
		known[index] === null ? (panel.defaultSize ?? BRN_LAYOUT_TOTAL / count) : 0,
	);
	const addedTotal = added.reduce((sum, size) => sum + size, 0);
	const knownTotal = known.reduce<number>((sum, size) => sum + (size ?? 0), 0);
	if (addedTotal <= BRN_LAYOUT_TOTAL && knownTotal > 0) {
		const room = BRN_LAYOUT_TOTAL - addedTotal;
		return fromValues(
			known.map((size, index) => (size === null ? (added[index] ?? 0) : (size / knownTotal) * room)),
			constraints,
		);
	}
	const raw = known.map((size, index) => size ?? added[index] ?? 0);
	const total = raw.reduce((sum, size) => sum + size, 0);
	return fromValues(total > 0 ? raw.map((size) => (size / total) * BRN_LAYOUT_TOTAL) : raw, constraints);
}

function requestedLayout<Panel, Handle>(state: BrnResizableState<Panel, Handle>, sources: BrnLayoutSources): BrnLayout {
	const { constraints, input } = sources;
	if (changedInput(state.input, input, constraints.length)) return fromValues(input, constraints);
	const stored = brnStoredLayout(state.layouts, brnLayoutKey(constraints));
	if (stored !== null && matches(stored, constraints)) return stored;
	if (matches(sources.saved, constraints)) return sources.saved;
	if (matches(sources.defaultLayout, constraints)) return sources.defaultLayout;
	if (Object.keys(state.reported).length > 0) return carriedOver(state.reported, constraints);
	return initialLayout(sources);
}

export function brnResolveLayout<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
	sources: BrnLayoutSources,
): BrnLayout {
	if (sources.constraints.length === 0 || state.groupSize <= 0) return {};
	const requested = requestedLayout(state, sources);
	const fallback = brnValidLayoutOr(initialLayout(sources), sources.constraints, {});
	const validation = brnValidateLayout(requested, sources.constraints);
	switch (validation.kind) {
		case 'valid': {
			return validation.layout;
		}
		case 'invalid': {
			return fallback;
		}
	}
}

export function brnPanelSizeReport(percentage: number, groupSize: BrnPx): BrnPanelSizeReport {
	return { asPercentage: percentage, inPixels: (percentage / BRN_LAYOUT_TOTAL) * groupSize };
}

export function brnPanelCollapsed(panel: BrnPanelConstraints, size: number): boolean {
	return panel.collapsible && Math.abs(panel.collapsedSize - size) < BRN_COLLAPSED_TOLERANCE;
}

export const BRN_COLLAPSED_TOLERANCE = 0.001;

function percentOr(size: BrnPanelSize, context: BrnSizeContext, unmeasured: number | null): number | null {
	return brnNeedsMeasure(size) && context.groupSize <= 0 ? unmeasured : brnSizeToPercent(size, context);
}

export function brnPanelConstraintsOf(panel: BrnPanelInputs, context: BrnSizeContext): BrnPanelConstraints {
	return {
		panelId: panel.panelId,
		collapsible: panel.collapsible,
		collapsedSize: percentOr(panel.collapsedSize, context, 0) ?? 0,
		minSize: percentOr(panel.minSize, context, 0) ?? 0,
		maxSize: percentOr(panel.maxSize, context, BRN_LAYOUT_TOTAL) ?? BRN_LAYOUT_TOTAL,
		defaultSize: panel.defaultSize === null ? null : percentOr(panel.defaultSize, context, null),
	};
}

export function brnPanelFallbackSize(defaultSize: BrnPanelSize | null, context: BrnSizeContext): number {
	return defaultSize === null ? BRN_LAYOUT_TOTAL : brnSizeToPercent(defaultSize, context);
}

export function brnCursorLimitOf<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
	orientation: BrnOrientation,
): BrnCursorLimit {
	const interaction = state.interaction;
	switch (interaction.kind) {
		case 'idle':
		case 'hovering': {
			return BRN_NO_CURSOR_LIMIT;
		}
		case 'dragging': {
			return orientation === 'horizontal'
				? { horizontal: interaction.edge, vertical: 'none' }
				: { horizontal: 'none', vertical: interaction.edge };
		}
	}
}

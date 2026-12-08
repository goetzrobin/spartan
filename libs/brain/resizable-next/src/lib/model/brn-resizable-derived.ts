import type { BrnPx } from '@spartan-ng/brain/core';
import { BRN_NO_CURSOR_LIMIT, type BrnCursorLimit, brnCursorStyle } from './brn-resizable-cursor';
import { type BrnLayout, brnLayoutsEqual, type BrnPanelConstraints } from './brn-resizable-layout';
import {
	type BrnLayoutState,
	type BrnOrientation,
	type BrnOrientedPivots,
	type BrnPanelEntry,
	type BrnPanelMetrics,
	type BrnPanelSizeReport,
	type BrnResizableInteraction,
	type BrnResizableLive,
	type BrnResizableState,
	type BrnSeparation,
	type BrnSeparatorState,
} from './brn-resizable-model';
import { BRN_LAYOUT_TOTAL } from './brn-resizable-numbers';
import { brnPixels } from './brn-resizable-pixels';
import {
	brnNeedsMeasure,
	type BrnPanelInputs,
	type BrnPanelSize,
	type BrnSizeContext,
	brnSizeToPercent,
} from './brn-resizable-units';

export interface BrnKnownPanel<Panel> {
	readonly panel: Panel;
	readonly constraints: BrnPanelConstraints;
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

export function brnEntryPercent<Panel>(entry: BrnPanelEntry<Panel>, size: BrnPanelSize, groupSize: BrnPx): number {
	return brnSizeToPercent(size, brnSizeContextOf(entry.metrics, groupSize));
}

export function brnPanelsOf<Panel, Handle>(state: BrnResizableState<Panel, Handle>): readonly Panel[] {
	switch (state.kind) {
		case 'destroyed': {
			return [];
		}
		case 'live': {
			return state.panels.map((entry) => entry.panel);
		}
	}
}

export function brnGroupSizeOf<Panel, Handle>(state: BrnResizableState<Panel, Handle>): BrnPx {
	switch (state.kind) {
		case 'destroyed': {
			return brnPixels(0);
		}
		case 'live': {
			return state.groupSize;
		}
	}
}

export function brnKnownPanelsOf<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
): readonly BrnKnownPanel<Panel>[] {
	switch (state.kind) {
		case 'destroyed': {
			return [];
		}
		case 'live': {
			return brnKnownPanels(state);
		}
	}
}

export function brnSizeContextOf(metrics: BrnPanelMetrics, groupSize: BrnPx): BrnSizeContext {
	return {
		groupSize,
		fontSize: metrics.fontSize,
		rootFontSize: metrics.rootFontSize,
		viewportWidth: metrics.viewportWidth,
		viewportHeight: metrics.viewportHeight,
	};
}

export function brnKnownPanels<Panel, Handle>(live: BrnResizableLive<Panel, Handle>): readonly BrnKnownPanel<Panel>[] {
	return live.panels.map((entry) => ({
		panel: entry.panel,
		constraints: brnPanelConstraintsOf(entry.inputs, brnSizeContextOf(entry.metrics, live.groupSize)),
	}));
}

export function brnConstraintsOf<Panel>(known: readonly BrnKnownPanel<Panel>[]): readonly BrnPanelConstraints[] {
	return known.map((entry) => entry.constraints);
}

export function brnPivotsOf<Panel, Handle>(
	known: readonly BrnKnownPanel<Panel>[],
	separation: BrnSeparation<Panel, Handle> | null,
): BrnOrientedPivots | null {
	if (separation === null) return null;
	const [before, after] = separation.panels;
	const first = known.findIndex((entry) => entry.panel === before);
	const second = known.findIndex((entry) => entry.panel === after);
	if (first >= 0 && second === first + 1) return { indices: [first, second], primary: first, sign: 1 };
	if (second >= 0 && first === second + 1) return { indices: [second, first], primary: first, sign: -1 };
	return null;
}

export function brnCurrentLayout<Panel, Handle>(state: BrnResizableState<Panel, Handle>): BrnLayout {
	switch (state.kind) {
		case 'destroyed': {
			return {};
		}
		case 'live': {
			return brnResolvedLayout(state.layout);
		}
	}
}

export function brnResolvedLayout<Panel, Handle>(layout: BrnLayoutState<Panel, Handle>): BrnLayout {
	switch (layout.kind) {
		case 'unmeasured': {
			return {};
		}
		case 'resolved': {
			return layout.layout;
		}
	}
}

export function brnInteractionOf<Panel, Handle>(
	layout: BrnLayoutState<Panel, Handle>,
): BrnResizableInteraction<Panel, Handle> {
	switch (layout.kind) {
		case 'unmeasured': {
			return { kind: 'idle' };
		}
		case 'resolved': {
			return layout.interaction;
		}
	}
}

export function brnLayoutStatesEqual<Panel, Handle>(
	first: BrnLayoutState<Panel, Handle>,
	second: BrnLayoutState<Panel, Handle>,
): boolean {
	const a = brnResolvedLayout(first);
	const b = brnResolvedLayout(second);
	const ids = Object.keys(a);
	const otherIds = Object.keys(b);
	return first.kind === second.kind && brnLayoutsEqual(a, b) && ids.every((id, index) => otherIds[index] === id);
}

export function brnProvisionalSize(
	defaultLayout: BrnLayout | null,
	panelId: string,
	defaultSize: BrnPanelSize | null,
): number {
	const fromLayout = defaultLayout?.[panelId];
	if (fromLayout !== undefined) return fromLayout;
	if (defaultSize === null || brnNeedsMeasure(defaultSize)) return BRN_LAYOUT_TOTAL;
	return brnSizeToPercent(defaultSize, {
		groupSize: brnPixels(0),
		fontSize: brnPixels(0),
		rootFontSize: brnPixels(0),
		viewportWidth: brnPixels(0),
		viewportHeight: brnPixels(0),
	});
}

export interface BrnPanelIdentity {
	readonly panelId: string;
	readonly defaultSize: BrnPanelSize | null;
}

export function brnPanelSizeOf<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
	panel: BrnPanelIdentity,
): number {
	switch (state.kind) {
		case 'destroyed': {
			return brnProvisionalSize(null, panel.panelId, panel.defaultSize);
		}
		case 'live': {
			const provisional = brnProvisionalSize(state.options.defaultLayout, panel.panelId, panel.defaultSize);
			return brnLayoutStateSize(state.layout, panel.panelId, provisional);
		}
	}
}

function brnLayoutStateSize<Panel, Handle>(
	layout: BrnLayoutState<Panel, Handle>,
	panelId: string,
	provisional: number,
): number {
	switch (layout.kind) {
		case 'unmeasured': {
			return provisional;
		}
		case 'resolved': {
			return layout.layout[panelId] ?? provisional;
		}
	}
}

export function brnPanelSizeReport(percentage: number, groupSize: BrnPx): BrnPanelSizeReport {
	return { asPercentage: percentage, inPixels: brnPixels((percentage / BRN_LAYOUT_TOTAL) * groupSize) };
}

export function brnPanelCollapsed(panel: BrnPanelConstraints, size: number): boolean {
	return panel.collapsible && Math.abs(panel.collapsedSize - size) < BRN_COLLAPSED_TOLERANCE;
}

export function brnDragging<Panel, Handle>(state: BrnResizableState<Panel, Handle>): boolean {
	switch (state.kind) {
		case 'destroyed': {
			return false;
		}
		case 'live': {
			return brnInteractionOf(state.layout).kind === 'dragging';
		}
	}
}

export function brnActiveRegion<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
): { readonly region: BrnSeparation<Panel, Handle>; readonly state: BrnSeparatorState } | null {
	if (state.kind === 'destroyed') return null;
	const interaction = brnInteractionOf(state.layout);
	switch (interaction.kind) {
		case 'idle': {
			return null;
		}
		case 'hovering': {
			return { region: interaction.region, state: 'hover' };
		}
		case 'dragging': {
			return { region: interaction.region, state: 'active' };
		}
	}
}

export function brnSeparatorState<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
	handle: Handle,
): BrnSeparatorState {
	const active = brnActiveRegion(state);
	return active !== null && active.region.handle === handle ? active.state : 'inactive';
}

export function brnCursorLimitOf<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
	orientation: BrnOrientation,
): BrnCursorLimit {
	if (state.kind === 'destroyed') return BRN_NO_CURSOR_LIMIT;
	const interaction = brnInteractionOf(state.layout);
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

export function brnGroupCursor<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
	orientation: BrnOrientation,
	disableCursor: boolean,
	advanced: boolean,
): string | null {
	const active = brnActiveRegion(state);
	if (active === null) return null;
	return brnCursorStyle({
		state: active.state,
		groups: [{ orientation, disableCursor }],
		limit: brnCursorLimitOf(state, orientation),
		advanced,
	});
}

import {
	brnCurrentLayout,
	brnGroupSizeOf,
	brnKnownPanelsOf,
	brnPanelCollapsed,
	type BrnPanelIdentity,
	brnPanelSizeOf,
	brnPanelSizeReport,
	brnPivotsOf,
} from './brn-resizable-derived';
import { brnSeparatorAria, type BrnSeparatorAria } from './brn-resizable-layout';
import type { BrnPanelSizeReport, BrnResizableState, BrnSeparation } from './brn-resizable-model';

export function brnSeparatorAriaOf<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
	separation: BrnSeparation<Panel, Handle> | null,
): BrnSeparatorAria | null {
	const known = brnKnownPanelsOf(state);
	const pivots = brnPivotsOf(known, separation);
	const layout = brnCurrentLayout(state);
	if (pivots === null || Object.keys(layout).length === 0) return null;
	return brnSeparatorAria(
		layout,
		known.map((entry) => entry.constraints),
		pivots.primary,
	);
}

export function brnPanelReportOf<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
	panel: BrnPanelIdentity,
): BrnPanelSizeReport {
	return brnPanelSizeReport(brnPanelSizeOf(state, panel), brnGroupSizeOf(state));
}

export function brnPanelCollapsedOf<Panel, Handle>(
	state: BrnResizableState<Panel, Handle>,
	panel: Panel,
	identity: BrnPanelIdentity,
): boolean {
	const entry = brnKnownPanelsOf(state).find((candidate) => candidate.panel === panel);
	return entry !== undefined && brnPanelCollapsed(entry.constraints, brnPanelSizeOf(state, identity));
}

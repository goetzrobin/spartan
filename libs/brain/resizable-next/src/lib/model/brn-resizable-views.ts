import {
	brnCurrentLayout,
	brnGroupSizeOf,
	brnKnownPanelsOf,
	brnPanelCollapsed,
	brnPanelSizeOf,
	brnPanelSizeReport,
	brnPercentOf,
	brnPivotsOf,
} from './brn-resizable-derived';
import { brnSeparatorAria, type BrnSeparatorAria } from './brn-resizable-layout';
import type { BrnPanelSizeReport, BrnResizableContext, BrnResizableState, BrnSeparation } from './brn-resizable-model';
import type { BrnPanelSize } from './brn-resizable-units';

export interface BrnResizableView<Panel, Handle> {
	readonly state: BrnResizableState<Panel, Handle>;
	readonly context: BrnResizableContext<Panel, Handle>;
}

export function brnSeparatorAriaOf<Panel, Handle>(
	view: BrnResizableView<Panel, Handle>,
	separation: BrnSeparation<Panel, Handle> | null,
): BrnSeparatorAria | null {
	const known = brnKnownPanelsOf(view.state, view.context);
	const pivots = brnPivotsOf(known, separation);
	const layout = brnCurrentLayout(view.state);
	if (pivots === null || Object.keys(layout).length === 0) return null;
	return brnSeparatorAria(
		layout,
		known.map((entry) => entry.constraints),
		pivots.primary,
	);
}

export function brnPanelReportOf<Panel, Handle>(
	view: BrnResizableView<Panel, Handle>,
	panel: Panel,
): BrnPanelSizeReport {
	return brnPanelSizeReport(brnPanelSizeOf(view.state, view.context, panel), brnGroupSizeOf(view.state));
}

export function brnPanelCollapsedOf<Panel, Handle>(view: BrnResizableView<Panel, Handle>, panel: Panel): boolean {
	const entry = brnKnownPanelsOf(view.state, view.context).find((candidate) => candidate.panel === panel);
	return entry !== undefined && brnPanelCollapsed(entry.constraints, brnPanelSizeOf(view.state, view.context, panel));
}

export function brnPanelPercentOf<Panel, Handle>(
	view: BrnResizableView<Panel, Handle>,
	panel: Panel,
	size: BrnPanelSize,
): number {
	return brnPercentOf(size, view.context.environments.get(panel), brnGroupSizeOf(view.state));
}

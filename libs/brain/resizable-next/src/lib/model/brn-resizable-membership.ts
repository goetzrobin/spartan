import { brnLayoutStatesEqual } from './brn-resizable-derived';
import { brnSortByOffset } from './brn-resizable-hit-regions';
import type { BrnLayout } from './brn-resizable-layout';
import type {
	BrnElementOffset,
	BrnLayoutSource,
	BrnLayoutState,
	BrnMembership,
	BrnOrientation,
	BrnPanelEntry,
	BrnPanelMeasure,
	BrnPanelMetrics,
	BrnPendingInput,
} from './brn-resizable-model';
import {
	type Event,
	interactionOf,
	type Live,
	sceneOf,
	stay,
	type Step,
	withInteraction,
	withLayout,
} from './brn-resizable-moves';
import {
	brnParseSavedLayout,
	brnPendingFits,
	brnRequestedLayout,
	brnSavedKey,
	brnSettledLayout,
	brnWithSavedRead,
} from './brn-resizable-resolution';

type Resolution =
	| { readonly kind: 'waiting' }
	| { readonly kind: 'reading'; readonly key: string }
	| {
			readonly kind: 'settled';
			readonly count: number;
			readonly layout: BrnLayout;
			readonly source: BrnLayoutSource;
	  };

function resolutionOf<Panel, Handle>(live: Live<Panel, Handle>): Resolution {
	if (live.membership.kind === 'awaiting' || live.groupSize <= 0 || live.panels.length === 0) {
		return { kind: 'waiting' };
	}
	const scene = sceneOf(live);
	const key = brnSavedKey(
		live.options,
		scene.constraints.map((panel) => panel.panelId),
	);
	if (key !== null && !live.reads.some((read) => read.key === key)) return { kind: 'reading', key };
	const settled = brnSettledLayout(brnRequestedLayout(live, scene.constraints), scene.constraints, live.pendingInput);
	return { kind: 'settled', count: scene.constraints.length, layout: settled.layout, source: settled.source };
}

function absorbed(pending: BrnPendingInput, count: number): BrnPendingInput {
	return brnPendingFits(pending, count) ? { kind: 'none' } : pending;
}

function settledLayout<Panel, Handle>(live: Live<Panel, Handle>): Step<Panel, Handle> {
	const resolution = resolutionOf(live);
	switch (resolution.kind) {
		case 'waiting': {
			return stay(live);
		}
		case 'reading': {
			return stay(live, [{ type: 'read-layout', key: resolution.key }]);
		}
		case 'settled': {
			const pendingInput = absorbed(live.pendingInput, resolution.count);
			const interaction = interactionOf(live);
			const layout: BrnLayoutState<Panel, Handle> = {
				kind: 'resolved',
				layout: resolution.layout,
				source: resolution.source,
				interaction,
			};
			const unchanged = brnLayoutStatesEqual(live.layout, layout);
			return stay({ ...live, pendingInput, layout: unchanged ? live.layout : layout });
		}
	}
}

function revalidated<Panel, Handle>(live: Live<Panel, Handle>): Step<Panel, Handle> {
	switch (live.layout.kind) {
		case 'unmeasured': {
			return settledLayout(live);
		}
		case 'resolved': {
			const resolution = resolutionOf(live);
			switch (resolution.kind) {
				case 'waiting': {
					return stay(live);
				}
				case 'reading': {
					return stay(live, [{ type: 'read-layout', key: resolution.key }]);
				}
				case 'settled': {
					const pendingInput = absorbed(live.pendingInput, resolution.count);
					return stay(withLayout({ ...live, pendingInput }, sceneOf(live), resolution.layout, resolution.source));
				}
			}
		}
	}
}

function ordered<Panel>(
	entries: readonly BrnPanelEntry<Panel>[],
	offsets: readonly BrnElementOffset<Panel>[],
	orientation: BrnOrientation,
): readonly BrnPanelEntry<Panel>[] {
	const panels = entries.map((entry) => entry.panel);
	const measured = brnSortByOffset(
		orientation,
		offsets.filter((offset) => panels.includes(offset.item)),
	).flatMap((offset) => entries.filter((entry) => entry.panel === offset.item));
	return [...measured, ...entries.filter((entry) => !measured.includes(entry))];
}

function joined<Panel>(membership: BrnMembership<Panel>, panel: Panel): BrnMembership<Panel> {
	switch (membership.kind) {
		case 'settled': {
			return membership;
		}
		case 'awaiting': {
			const panels = membership.panels.filter((candidate) => candidate !== panel);
			return panels.length === 0 ? { kind: 'settled' } : { kind: 'awaiting', panels };
		}
	}
}

export function announced<Panel>(membership: BrnMembership<Panel>, panel: Panel): BrnMembership<Panel> {
	switch (membership.kind) {
		case 'settled': {
			return { kind: 'awaiting', panels: [panel] };
		}
		case 'awaiting': {
			return membership.panels.includes(panel)
				? membership
				: { kind: 'awaiting', panels: [...membership.panels, panel] };
		}
	}
}

function awaits<Panel>(membership: BrnMembership<Panel>, panel: Panel): boolean {
	switch (membership.kind) {
		case 'settled': {
			return false;
		}
		case 'awaiting': {
			return membership.panels.includes(panel);
		}
	}
}

export function hasPanel<Panel, Handle>(live: Live<Panel, Handle>, panel: Panel): boolean {
	return live.panels.some((entry) => entry.panel === panel);
}

function withoutPanel<Panel, Handle>(live: Live<Panel, Handle>, panel: Panel): Step<Panel, Handle> {
	const panels = live.panels.filter((entry) => entry.panel !== panel);
	const membership = joined(live.membership, panel);
	const next = { ...live, panels, membership };
	const interaction = interactionOf(live);
	switch (interaction.kind) {
		case 'idle': {
			return stay(next);
		}
		case 'hovering': {
			const touched = interaction.region.panels.includes(panel);
			return stay(touched ? withInteraction(next, { kind: 'idle' }) : next);
		}
		case 'dragging': {
			if (!interaction.region.panels.includes(panel)) return stay(next);
			return stay(withInteraction(next, { kind: 'idle' }), [
				{ type: 'release-pointer', pointerId: interaction.pointerId },
				{ type: 'drag-ended' },
			]);
		}
	}
}

function then<Panel, Handle>(
	step: Step<Panel, Handle>,
	next: (live: Live<Panel, Handle>) => Step<Panel, Handle>,
): Step<Panel, Handle> {
	switch (step.state.kind) {
		case 'destroyed': {
			return step;
		}
		case 'live': {
			const after = next(step.state);
			return { state: after.state, commands: [...step.commands, ...after.commands], result: step.result };
		}
	}
}

function metricsEqual(first: BrnPanelMetrics, second: BrnPanelMetrics): boolean {
	return (
		first.fontSize === second.fontSize &&
		first.rootFontSize === second.rootFontSize &&
		first.viewportWidth === second.viewportWidth &&
		first.viewportHeight === second.viewportHeight
	);
}

function remeasured<Panel>(
	entries: readonly BrnPanelEntry<Panel>[],
	metrics: readonly BrnPanelMeasure<Panel>[],
): readonly BrnPanelEntry<Panel>[] {
	return entries.map((entry) => {
		const measured = metrics.find((candidate) => candidate.panel === entry.panel);
		return measured === undefined || metricsEqual(measured.metrics, entry.metrics)
			? entry
			: { ...entry, metrics: measured.metrics };
	});
}

export function measured<Panel, Handle>(
	live: Live<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'measured' }>,
): Step<Panel, Handle> {
	const panels = remeasured(live.panels, event.metrics);
	const same = panels.every((entry, index) => entry === live.panels[index]);
	if (event.groupSize === live.groupSize && same) return stay(live);
	const next = { ...live, groupSize: event.groupSize, panels };
	return event.groupSize > 0 ? revalidated(next) : stay(next);
}

export function panelAdded<Panel, Handle>(
	live: Live<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'panel-added' }>,
): Step<Panel, Handle> {
	if (hasPanel(live, event.panel)) return stay(live);
	const entry: BrnPanelEntry<Panel> = { panel: event.panel, inputs: event.inputs, metrics: event.metrics };
	const panels = ordered([...live.panels, entry], event.offsets, live.options.orientation);
	return settledLayout({ ...live, panels, membership: joined(live.membership, event.panel) });
}

export function panelRemoved<Panel, Handle>(live: Live<Panel, Handle>, panel: Panel): Step<Panel, Handle> {
	if (!hasPanel(live, panel) && !awaits(live.membership, panel)) return stay(live);
	return then(withoutPanel(live, panel), settledLayout);
}

export function panelInputChanged<Panel, Handle>(
	live: Live<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'panel-input-changed' }>,
): Step<Panel, Handle> {
	if (!hasPanel(live, event.panel)) return stay(live);
	const panels = live.panels.map((entry) => (entry.panel === event.panel ? { ...entry, inputs: event.inputs } : entry));
	return revalidated({ ...live, panels });
}

export function layoutLoaded<Panel, Handle>(
	live: Live<Panel, Handle>,
	event: Extract<Event<Panel, Handle>, { type: 'layout-loaded' }>,
): Step<Panel, Handle> {
	const reads = brnWithSavedRead(live.reads, { key: event.key, saved: brnParseSavedLayout(event.text) });
	return settledLayout({ ...live, reads });
}

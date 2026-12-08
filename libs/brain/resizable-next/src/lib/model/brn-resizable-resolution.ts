import {
	brnDefaultLayout,
	type BrnLayout,
	brnLayoutOf,
	type BrnPanelConstraints,
	brnValidLayoutOr,
} from './brn-resizable-layout';
import {
	BRN_RESIZABLE_STORAGE_PREFIX,
	type BrnResizableContext,
	type BrnResizableLive,
	type BrnStoredLayout,
} from './brn-resizable-model';
import { BRN_LAYOUT_TOTAL } from './brn-resizable-numbers';

export type BrnSavedLayout =
	{ readonly kind: 'absent' } | { readonly kind: 'corrupt' } | { readonly kind: 'layout'; readonly layout: BrnLayout };

export function brnLayoutKey(ids: readonly string[]): string {
	return ids.join(',');
}

export function brnStorageKey(groupId: string, ids: readonly string[]): string {
	return [BRN_RESIZABLE_STORAGE_PREFIX, groupId, ...ids].join(':');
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

function parsed(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

export function brnParseSavedLayout(text: string | null): BrnSavedLayout {
	if (text === null) return { kind: 'absent' };
	const value = parsed(text);
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return { kind: 'corrupt' };
	const entries: readonly (readonly [string, unknown])[] = Object.entries(value);
	const sizes = entries.flatMap(([id, size]) =>
		typeof size === 'number' && Number.isFinite(size) ? [[id, size] as const] : [],
	);
	return sizes.length === entries.length ? { kind: 'layout', layout: Object.fromEntries(sizes) } : { kind: 'corrupt' };
}

function matches(layout: BrnLayout | null, ids: readonly string[]): layout is BrnLayout {
	if (layout === null) return false;
	return Object.keys(layout).length === ids.length && ids.every((id) => layout[id] !== undefined);
}

function fromValues(values: readonly number[], constraints: readonly BrnPanelConstraints[]): BrnLayout {
	return Object.fromEntries(constraints.map((panel, index) => [panel.panelId, values[index] ?? 0]));
}

function initialLayout(constraints: readonly BrnPanelConstraints[], input: readonly number[]): BrnLayout {
	const withInput = constraints.map((panel, index) => ({
		...panel,
		defaultSize: panel.defaultSize ?? input[index] ?? null,
	}));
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

function savedFor<Panel, Handle>(
	context: BrnResizableContext<Panel, Handle>,
	ids: readonly string[],
): BrnLayout | null {
	const groupId = context.autoSaveId;
	const saved = context.saved;
	if (groupId === null || saved?.key !== brnStorageKey(groupId, ids)) return null;
	const result = brnParseSavedLayout(saved.text);
	switch (result.kind) {
		case 'absent':
		case 'corrupt': {
			return null;
		}
		case 'layout': {
			return result.layout;
		}
	}
}

export function brnRequestedLayout<Panel, Handle>(
	live: BrnResizableLive<Panel, Handle>,
	context: BrnResizableContext<Panel, Handle>,
	constraints: readonly BrnPanelConstraints[],
): BrnLayout {
	const ids = constraints.map((panel) => panel.panelId);
	const stored = brnStoredLayout(live.layouts, brnLayoutKey(ids));
	if (matches(stored, ids)) return stored;
	const saved = savedFor(context, ids);
	if (matches(saved, ids)) return saved;
	if (matches(context.defaultLayout, ids)) return context.defaultLayout;
	switch (live.layout.kind) {
		case 'unmeasured': {
			return initialLayout(constraints, context.input);
		}
		case 'resolved': {
			return context.input.length === constraints.length && !matches(live.layout.layout, ids)
				? brnLayoutOf(context.input, constraints)
				: carriedOver(live.layout.layout, constraints);
		}
	}
}

export function brnSettledLayout(
	requested: BrnLayout,
	constraints: readonly BrnPanelConstraints[],
	input: readonly number[],
): BrnLayout {
	const fallback = brnValidLayoutOr(initialLayout(constraints, input), constraints, {});
	return brnValidLayoutOr(requested, constraints, fallback);
}

import type { BrnCompositeEntry, BrnCompositeList } from './brn-composite-model';

export type BrnCompositeSlots<Item> = readonly (BrnCompositeEntry<Item> | null)[];

export interface BrnCompositeView<Item> {
	readonly slots: BrnCompositeSlots<Item>;
	readonly disabledIndices: readonly number[] | null;
}

export const BRN_COMPOSITE_NO_INDEX = -1;

function reservedSlot<Item>(entry: BrnCompositeEntry<Item>): number | null {
	return entry.inputs.index !== null && entry.inputs.index >= 0 ? entry.inputs.index : null;
}

export function brnCompositeSlots<Item>(entries: readonly BrnCompositeEntry<Item>[]): BrnCompositeSlots<Item> {
	const listed = entries.filter((entry) => entry.measure.connected);
	const explicit = listed.filter((entry) => reservedSlot(entry) !== null);
	const automatic = listed.filter((entry) => entry.inputs.index === null);
	const taken = new Set<number>();
	const placed: [number, BrnCompositeEntry<Item>][] = [];
	for (const entry of explicit) {
		let slot = reservedSlot(entry) ?? 0;
		while (taken.has(slot)) slot += 1;
		taken.add(slot);
		placed.push([slot, entry]);
	}
	let next = 0;
	for (const entry of automatic) {
		while (taken.has(next)) next += 1;
		placed.push([next, entry]);
		next += 1;
	}
	const length = placed.reduce((size, [slot]) => Math.max(size, slot + 1), 0);
	const slots: (BrnCompositeEntry<Item> | null)[] = Array.from({ length }, () => null);
	for (const [slot, entry] of placed) slots[slot] = entry;
	return slots;
}

export function brnCompositeViewOf<Item>(list: BrnCompositeList<Item>): BrnCompositeView<Item> {
	return { slots: brnCompositeSlots(list.entries), disabledIndices: list.disabledIndices };
}

export function brnCompositeSlotOf<Item>(slots: BrnCompositeSlots<Item>, item: Item): number {
	return slots.findIndex((entry) => entry !== null && entry.item === item);
}

export function brnCompositeOutOfBounds<Item>(slots: BrnCompositeSlots<Item>, index: number): boolean {
	return index < 0 || index >= slots.length;
}

export function brnCompositeBlocked<Item>(
	view: BrnCompositeView<Item>,
	index: number,
	ignoreAncestorVisibility = false,
): boolean {
	const entry = view.slots[index] ?? null;
	const listed =
		view.disabledIndices === null
			? entry !== null && entry.inputs.disabled && !entry.inputs.focusableWhenDisabled
			: view.disabledIndices.includes(index);
	if (listed) return true;
	if (entry === null) return true;
	if (entry.measure.nativeDisabled) return true;
	return ignoreAncestorVisibility ? entry.measure.hidden : !entry.measure.visible;
}

export interface BrnCompositeSearch {
	readonly from: number;
	readonly decrement: boolean;
	readonly amount: number;
}

export function brnCompositeSearch(
	length: number,
	blocked: (index: number) => boolean,
	search: BrnCompositeSearch,
): number {
	const step = search.decrement ? -search.amount : search.amount;
	let index = search.from + step;
	while (index >= 0 && index <= length - 1 && blocked(index)) index += step;
	return index;
}

export function brnCompositeNextEnabled<Item>(view: BrnCompositeView<Item>, from: number, decrement: boolean): number {
	return brnCompositeSearch(view.slots.length, (index) => brnCompositeBlocked(view, index), {
		from,
		decrement,
		amount: 1,
	});
}

export function brnCompositeMinIndex<Item>(view: BrnCompositeView<Item>): number {
	return brnCompositeNextEnabled(view, BRN_COMPOSITE_NO_INDEX, false);
}

export function brnCompositeMaxIndex<Item>(view: BrnCompositeView<Item>): number {
	return brnCompositeNextEnabled(view, view.slots.length, true);
}

export function brnCompositeFallbackIndex<Item>(
	view: BrnCompositeView<Item>,
	defaultIndex: number,
	ignoreAncestorVisibility = false,
): number {
	const eligible = view.slots.flatMap((entry, index) =>
		entry === null || brnCompositeBlocked(view, index, ignoreAncestorVisibility) ? [] : [{ entry, index }],
	);
	const active = eligible.find((candidate) => candidate.entry.inputs.active);
	return active?.index ?? eligible[0]?.index ?? defaultIndex;
}

export function brnCompositeActiveIndex<Item>(slots: BrnCompositeSlots<Item>): number {
	return slots.findIndex((entry) => entry?.inputs.active ?? false);
}

export function brnCompositeSyncedIndex<Item>(list: BrnCompositeList<Item>): number {
	const view = brnCompositeViewOf(list);
	const active = brnCompositeActiveIndex(view.slots);
	if (active === BRN_COMPOSITE_NO_INDEX && list.index >= view.slots.length) return list.index;
	const probe = active === BRN_COMPOSITE_NO_INDEX ? list.index : active;
	if (!brnCompositeBlocked(view, probe)) return active === BRN_COMPOSITE_NO_INDEX ? list.index : active;
	const fallback = brnCompositeFallbackIndex(view, BRN_COMPOSITE_NO_INDEX);
	if (fallback !== BRN_COMPOSITE_NO_INDEX) return fallback;
	const hiddenFallback = list.rootVisible ? active : brnCompositeFallbackIndex(view, active, true);
	return hiddenFallback === BRN_COMPOSITE_NO_INDEX ? list.index : hiddenFallback;
}

export interface BrnCompositeListStep {
	readonly decrement: boolean;
	readonly loopFocus: boolean;
	readonly allowEscape: boolean;
}

export interface BrnCompositeListStepResult {
	readonly index: number;
	readonly wrapped: boolean;
}

export function brnCompositeNextIndex<Item>(
	view: BrnCompositeView<Item>,
	currentIndex: number,
	step: BrnCompositeListStep,
): BrnCompositeListStepResult {
	const minIndex = brnCompositeMinIndex(view);
	const maxIndex = brnCompositeMaxIndex(view);
	const stepped = brnCompositeNextEnabled(view, currentIndex, step.decrement);
	const bounded = (index: number): number =>
		brnCompositeOutOfBounds(view.slots, index) ? BRN_COMPOSITE_NO_INDEX : index;
	if (!step.loopFocus) {
		return {
			index: bounded(step.decrement ? Math.max(minIndex, stepped) : Math.min(maxIndex, stepped)),
			wrapped: false,
		};
	}
	const atEnd = step.decrement ? currentIndex <= minIndex : currentIndex >= maxIndex;
	if (!atEnd) return { index: bounded(stepped), wrapped: false };
	const outside = step.decrement ? BRN_COMPOSITE_NO_INDEX : view.slots.length;
	if (step.allowEscape && currentIndex !== outside) return { index: BRN_COMPOSITE_NO_INDEX, wrapped: false };
	return { index: bounded(step.decrement ? maxIndex : minIndex), wrapped: true };
}

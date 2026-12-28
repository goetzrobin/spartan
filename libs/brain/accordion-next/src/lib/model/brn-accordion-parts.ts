import type {
	BrnAccordionEntry,
	BrnAccordionInnerEvent,
	BrnAccordionPanelEvent,
	BrnAccordionRefs,
} from './brn-accordion-model';
import {
	brnAccordionEntryKept,
	type BrnAccordionEntryStep,
	brnAccordionEntryThen,
	brnAccordionPanelIsAttached,
	brnAccordionPanelStepped,
	brnAccordionPresenceAligned,
	brnAccordionPresenceKeepsMounted,
	type BrnAccordionSurroundings,
} from './brn-accordion-panels';

type Entry<R extends BrnAccordionRefs> = BrnAccordionEntry<R>;

function holdsPanel<R extends BrnAccordionRefs>(entry: Entry<R>, panel: R['panel']): boolean {
	return entry.panel.kind !== 'destroyed' && entry.panel.panel.kind === 'attached' && entry.panel.panel.panel === panel;
}

function holdsPresence<R extends BrnAccordionRefs>(entry: Entry<R>, presence: R['presence']): boolean {
	return (
		entry.panel.kind !== 'destroyed' &&
		entry.panel.presence.kind === 'attached' &&
		entry.panel.presence.presence === presence
	);
}

export function brnAccordionPanelAttached<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	panel: R['panel'],
	id: string | null,
	hiddenUntilFound: boolean | null,
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	const owned =
		brnAccordionPanelIsAttached(entry) && !holdsPanel(entry, panel) ? entry : { ...entry, hiddenUntilFound };
	return brnAccordionEntryThen(brnAccordionPresenceAligned(owned, around), (aligned) =>
		brnAccordionPanelStepped(
			aligned,
			{ type: 'panel-attached', panel, id, hiddenUntilFound: hiddenUntilFound ?? around.hiddenUntilFound },
			around,
		),
	);
}

export function brnAccordionPanelInputChanged<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	panel: R['panel'],
	id: string | null,
	hiddenUntilFound: boolean | null,
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	const owned = holdsPanel(entry, panel) ? { ...entry, hiddenUntilFound } : entry;
	return brnAccordionEntryThen(brnAccordionPresenceAligned(owned, around), (aligned) =>
		brnAccordionPanelStepped(
			aligned,
			{ type: 'panel-input-changed', panel, id, hiddenUntilFound: hiddenUntilFound ?? around.hiddenUntilFound },
			around,
		),
	);
}

export function brnAccordionPanelDetached<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	panel: R['panel'],
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	return brnAccordionPanelStepped(entry, { type: 'panel-detached', panel }, around);
}

export function brnAccordionPresenceAttached<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	presence: R['presence'],
	keepMounted: boolean | null,
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	const owned = { ...entry, keepMounted };
	return brnAccordionPanelStepped(
		owned,
		{ type: 'presence-attached', presence, keepMounted: brnAccordionPresenceKeepsMounted(owned, around) },
		around,
	);
}

export function brnAccordionPresenceInputChanged<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	presence: R['presence'],
	keepMounted: boolean | null,
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	if (!holdsPresence(entry, presence)) return brnAccordionEntryKept(entry);
	const owned = { ...entry, keepMounted };
	return brnAccordionPanelStepped(
		owned,
		{ type: 'presence-input-changed', presence, keepMounted: brnAccordionPresenceKeepsMounted(owned, around) },
		around,
	);
}

export function brnAccordionPresenceDetached<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	presence: R['presence'],
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	if (!holdsPresence(entry, presence)) return brnAccordionEntryKept(entry);
	return brnAccordionPanelStepped({ ...entry, keepMounted: null }, { type: 'presence-detached', presence }, around);
}

export function brnAccordionPanelEventOf<R extends BrnAccordionRefs>(
	event: BrnAccordionInnerEvent<R>,
): BrnAccordionPanelEvent<R> | null {
	switch (event.type) {
		case 'initialized':
		case 'expanded-input-changed':
		case 'destroyed':
		case 'panel-attached':
		case 'panel-input-changed':
		case 'panel-detached':
		case 'presence-attached':
		case 'presence-input-changed':
		case 'presence-detached': {
			return null;
		}
		case 'trigger-pressed':
		case 'program-toggle':
		case 'trigger-toggle':
		case 'match-found':
		case 'change-cancelled':
		case 'change-announced':
		case 'animation-suppressed':
		case 'mount-due':
		case 'unmount-due':
		case 'panel-measured':
		case 'panel-missing':
		case 'wait-ended':
		case 'wait-interrupted':
		case 'content-changed':
		case 'natural-measured':
		case 'natural-unavailable': {
			return event;
		}
	}
}

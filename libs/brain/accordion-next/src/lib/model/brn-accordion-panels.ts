import type { BrnCollapsibleContext } from '@spartan-ng/brain/collapsible-next';
import { brnAccordionHolds, brnAccordionLocks } from './brn-accordion-derived';
import type {
	BrnAccordionChangeReason,
	BrnAccordionCommand,
	BrnAccordionContext,
	BrnAccordionEntry,
	BrnAccordionInnerCommand,
	BrnAccordionInnerEvent,
	BrnAccordionPanels,
	BrnAccordionRefs,
	BrnAccordionShared,
	BrnAccordionValue,
} from './brn-accordion-model';

type Entry<R extends BrnAccordionRefs> = BrnAccordionEntry<R>;
type Command<R extends BrnAccordionRefs> = BrnAccordionCommand<R>;

export interface BrnAccordionAsk<R extends BrnAccordionRefs> {
	readonly expanded: boolean;
	readonly reason: BrnAccordionChangeReason;
	readonly source: R['source'];
}

export interface BrnAccordionEntryStep<R extends BrnAccordionRefs> {
	readonly entry: Entry<R>;
	readonly commands: readonly Command<R>[];
	readonly asks: readonly BrnAccordionAsk<R>[];
}

export interface BrnAccordionSurroundings<R extends BrnAccordionRefs> {
	readonly value: BrnAccordionValue;
	readonly hiddenUntilFound: boolean;
	readonly keepMounted: boolean | null;
	readonly context: BrnAccordionContext;
	readonly panels: BrnAccordionPanels<R>;
}

export function brnAccordionSurroundings<R extends BrnAccordionRefs>(
	shared: BrnAccordionShared<R>,
	context: BrnAccordionContext,
	panels: BrnAccordionPanels<R>,
): BrnAccordionSurroundings<R> {
	return {
		value: shared.value,
		hiddenUntilFound: shared.hiddenUntilFound,
		keepMounted: shared.keepMounted,
		context,
		panels,
	};
}

export function brnAccordionEntryKept<R extends BrnAccordionRefs>(entry: Entry<R>): BrnAccordionEntryStep<R> {
	return { entry, commands: [], asks: [] };
}

function panelContext<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	around: BrnAccordionSurroundings<R>,
): BrnCollapsibleContext {
	const locked = brnAccordionLocks(brnAccordionHolds(around.value, entry.value), around.context);
	return {
		disabled: around.context.disabled || entry.disabled || locked,
		controlled: true,
		revealDecisionDelay: around.context.revealDecisionDelay,
	};
}

function lifted<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	command: BrnAccordionInnerCommand<R>,
): Pick<BrnAccordionEntryStep<R>, 'commands' | 'asks'> {
	const item = entry.item;
	switch (command.type) {
		case 'emit-change': {
			return { commands: [], asks: [{ expanded: command.expanded, reason: command.reason, source: command.source }] };
		}
		case 'announce-change':
		case 'queue-mount':
		case 'queue-unmount':
		case 'mount-panel':
		case 'unmount-panel':
		case 'measure-panel':
		case 'measure-natural':
		case 'restore-styles':
		case 'reveal-panel':
		case 'suppress-animation':
		case 'rehide-panel':
		case 'await-frame':
		case 'await-delay':
		case 'await-animations':
		case 'warn-kept-mounted':
		case 'report-second-panel': {
			return { commands: [{ type: 'panel-command', item, command }], asks: [] };
		}
	}
}

export function brnAccordionPanelStepped<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	event: BrnAccordionInnerEvent<R>,
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	const step = around.panels.update(entry.panel, event, panelContext(entry, around));
	const parts = step.commands.map((command) => lifted(entry, command));
	return {
		entry: step.state === entry.panel ? entry : { ...entry, panel: step.state },
		commands: parts.flatMap((part) => part.commands),
		asks: parts.flatMap((part) => part.asks),
	};
}

export function brnAccordionEntryThen<R extends BrnAccordionRefs>(
	first: BrnAccordionEntryStep<R>,
	next: (entry: Entry<R>) => BrnAccordionEntryStep<R>,
): BrnAccordionEntryStep<R> {
	const second = next(first.entry);
	return {
		entry: second.entry,
		commands: [...first.commands, ...second.commands],
		asks: [...first.asks, ...second.asks],
	};
}

export function brnAccordionPanelIsAttached<R extends BrnAccordionRefs>(entry: Entry<R>): boolean {
	return entry.panel.kind !== 'destroyed' && entry.panel.panel.kind === 'attached';
}

function panelHidesUntilFound<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	around: BrnAccordionSurroundings<R>,
): boolean {
	return entry.hiddenUntilFound ?? around.hiddenUntilFound;
}

export function brnAccordionPresenceKeepsMounted<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	around: BrnAccordionSurroundings<R>,
): boolean {
	if (entry.keepMounted !== null) return entry.keepMounted;
	if (around.keepMounted === true) return true;
	if (!panelHidesUntilFound(entry, around)) return false;
	return !(around.keepMounted === false && entry.hiddenUntilFound === true);
}

function panelAligned<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	const state = entry.panel;
	if (state.kind === 'destroyed' || state.panel.kind !== 'attached') return brnAccordionEntryKept(entry);
	const hiddenUntilFound = panelHidesUntilFound(entry, around);
	if (state.panel.hiddenUntilFound === hiddenUntilFound) return brnAccordionEntryKept(entry);
	return brnAccordionPanelStepped(
		entry,
		{ type: 'panel-input-changed', panel: state.panel.panel, id: state.panel.id, hiddenUntilFound },
		around,
	);
}

export function brnAccordionPresenceAligned<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	const state = entry.panel;
	if (state.kind === 'destroyed' || state.presence.kind !== 'attached') return brnAccordionEntryKept(entry);
	const keepMounted = brnAccordionPresenceKeepsMounted(entry, around);
	if (state.presence.keepMounted === keepMounted) return brnAccordionEntryKept(entry);
	return brnAccordionPanelStepped(
		entry,
		{ type: 'presence-input-changed', presence: state.presence.presence, keepMounted },
		around,
	);
}

export function brnAccordionEntryAligned<R extends BrnAccordionRefs>(
	entry: Entry<R>,
	around: BrnAccordionSurroundings<R>,
): BrnAccordionEntryStep<R> {
	return brnAccordionEntryThen(brnAccordionPresenceAligned(entry, around), (aligned) => panelAligned(aligned, around));
}

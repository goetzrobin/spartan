import type { BrnTabsDraft } from './brn-tabs-lookup';
import type {
	BrnTabsCommand,
	BrnTabsParts,
	BrnTabsPresenceEntry,
	BrnTabsRendered,
	BrnTabsShared,
	BrnTabsStep,
} from './brn-tabs-model';

export interface BrnTabsRendering<P extends BrnTabsParts> {
	readonly rendered: BrnTabsRendered;
	readonly commands: readonly BrnTabsCommand<P>[];
}

function wantedRendering<P extends BrnTabsParts>(
	presence: P['presence'],
	rendered: BrnTabsRendered,
): BrnTabsRendering<P> {
	switch (rendered) {
		case 'no': {
			return { rendered: 'due', commands: [{ type: 'queue-mount', presence }] };
		}
		case 'due':
		case 'yes': {
			return { rendered, commands: [] };
		}
	}
}

function unwantedRendering<P extends BrnTabsParts>(
	presence: P['presence'],
	rendered: BrnTabsRendered,
): BrnTabsRendering<P> {
	switch (rendered) {
		case 'no':
		case 'due': {
			return { rendered: 'no', commands: [] };
		}
		case 'yes': {
			return { rendered: 'no', commands: [{ type: 'unmount-presence', presence }] };
		}
	}
}

export function brnTabsRenderingOf<P extends BrnTabsParts>(
	presence: P['presence'],
	rendered: BrnTabsRendered,
	wanted: boolean,
): BrnTabsRendering<P> {
	return wanted ? wantedRendering(presence, rendered) : unwantedRendering(presence, rendered);
}

export function brnTabsLazyRendering<P extends BrnTabsParts>(
	presence: P['presence'],
	rendered: BrnTabsRendered,
	wanted: boolean,
): BrnTabsRendering<P> {
	if (wanted) return wantedRendering(presence, rendered);
	switch (rendered) {
		case 'no':
		case 'due': {
			return { rendered: 'no', commands: [] };
		}
		case 'yes': {
			return { rendered, commands: [] };
		}
	}
}

function isDue<P extends BrnTabsParts>(entry: BrnTabsPresenceEntry<P>): boolean {
	switch (entry.rendered) {
		case 'due': {
			return true;
		}
		case 'no':
		case 'yes': {
			return false;
		}
	}
}

export function brnTabsMountDue<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
): BrnTabsDraft<P> {
	const due = shared.presences.find((entry) => entry.presence === presence && isDue(entry));
	if (due === undefined) return { shared, commands: [] };
	return {
		shared: {
			...shared,
			presences: shared.presences.map((entry) => (entry === due ? { ...entry, rendered: 'yes' } : entry)),
		},
		commands: [{ type: 'mount-presence', presence }],
	};
}

function queuesMount<P extends BrnTabsParts>(command: BrnTabsCommand<P>): boolean {
	return command.type === 'queue-mount';
}

export function brnTabsMountsQueuedFirst<P extends BrnTabsParts>(step: BrnTabsStep<P>): BrnTabsStep<P> {
	return {
		state: step.state,
		commands: [...step.commands.filter(queuesMount), ...step.commands.filter((command) => !queuesMount(command))],
	};
}

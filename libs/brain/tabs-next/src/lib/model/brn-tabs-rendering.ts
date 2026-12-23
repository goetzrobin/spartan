import type { BrnViewCreation } from '@spartan-ng/brain/core';
import { brnTabsSlotStatus } from './brn-tabs-derived';
import type { BrnTabsDraft } from './brn-tabs-lookup';
import type { BrnTabsCommand, BrnTabsParts, BrnTabsPresenceEntry, BrnTabsShared, BrnTabsStep } from './brn-tabs-model';

export interface BrnTabsRendering<P extends BrnTabsParts> {
	readonly view: BrnViewCreation;
	readonly commands: readonly BrnTabsCommand<P>[];
}

function wantedRendering<P extends BrnTabsParts>(presence: P['presence'], view: BrnViewCreation): BrnTabsRendering<P> {
	switch (view) {
		case 'absent': {
			return { view: 'queued', commands: [{ type: 'queue-mount', presence }] };
		}
		case 'queued':
		case 'created': {
			return { view, commands: [] };
		}
	}
}

function unwantedRendering<P extends BrnTabsParts>(
	presence: P['presence'],
	view: BrnViewCreation,
): BrnTabsRendering<P> {
	switch (view) {
		case 'absent':
		case 'queued': {
			return { view: 'absent', commands: [] };
		}
		case 'created': {
			return { view: 'absent', commands: [{ type: 'unmount-presence', presence }] };
		}
	}
}

export function brnTabsRenderingOf<P extends BrnTabsParts>(
	presence: P['presence'],
	view: BrnViewCreation,
	wanted: boolean,
): BrnTabsRendering<P> {
	return wanted ? wantedRendering(presence, view) : unwantedRendering(presence, view);
}

export function brnTabsLazyRendering<P extends BrnTabsParts>(
	presence: P['presence'],
	view: BrnViewCreation,
	wanted: boolean,
): BrnTabsRendering<P> {
	if (wanted) return wantedRendering(presence, view);
	switch (view) {
		case 'absent':
		case 'queued': {
			return { view: 'absent', commands: [] };
		}
		case 'created': {
			return { view, commands: [] };
		}
	}
}

function isQueued<P extends BrnTabsParts>(entry: BrnTabsPresenceEntry<P>): boolean {
	switch (entry.view) {
		case 'queued': {
			return true;
		}
		case 'absent':
		case 'created': {
			return false;
		}
	}
}

function enters<P extends BrnTabsParts>(entry: BrnTabsPresenceEntry<P>): boolean {
	switch (entry.policy) {
		case 'once-selected': {
			return false;
		}
		case 'while-selected':
		case 'always': {
			return brnTabsSlotStatus(entry.slot) === 'starting';
		}
	}
}

export function brnTabsMountDue<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
): BrnTabsDraft<P> {
	const due = shared.presences.find((entry) => entry.presence === presence && isQueued(entry));
	if (due === undefined) return { shared, commands: [] };
	return {
		shared: {
			...shared,
			presences: shared.presences.map((entry) => (entry === due ? { ...entry, view: 'created' } : entry)),
		},
		commands: enters(due)
			? [
					{ type: 'mount-presence', presence },
					{ type: 'render-presence', presence },
				]
			: [{ type: 'mount-presence', presence }],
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

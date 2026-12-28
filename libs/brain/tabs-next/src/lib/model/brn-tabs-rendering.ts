import type { BrnRemovableView, BrnViewCreation } from '@spartan-ng/brain/core';
import { type BrnTabsDraft, brnTabsSlotPresence } from './brn-tabs-lookup';
import type { BrnTabsCommand, BrnTabsParts, BrnTabsPresenceEntry, BrnTabsShared, BrnTabsStep } from './brn-tabs-model';

export interface BrnTabsRendering<P extends BrnTabsParts, View extends BrnRemovableView> {
	readonly view: View;
	readonly commands: readonly BrnTabsCommand<P>[];
}

function wantedRendering<P extends BrnTabsParts>(
	presence: P['presence'],
	view: BrnRemovableView,
): BrnTabsRendering<P, BrnRemovableView> {
	switch (view) {
		case 'absent': {
			return { view: 'queued', commands: [{ type: 'queue-mount', presence }] };
		}
		case 'removing': {
			return { view: 'created', commands: [] };
		}
		case 'queued':
		case 'created': {
			return { view, commands: [] };
		}
	}
}

function unwantedRendering<P extends BrnTabsParts>(
	presence: P['presence'],
	view: BrnRemovableView,
): BrnTabsRendering<P, BrnRemovableView> {
	switch (view) {
		case 'absent':
		case 'queued': {
			return { view: 'absent', commands: [] };
		}
		case 'created': {
			return { view: 'removing', commands: [{ type: 'queue-unmount', presence }] };
		}
		case 'removing': {
			return { view, commands: [] };
		}
	}
}

export function brnTabsRenderingOf<P extends BrnTabsParts>(
	presence: P['presence'],
	view: BrnRemovableView,
	wanted: boolean,
): BrnTabsRendering<P, BrnRemovableView> {
	return wanted ? wantedRendering(presence, view) : unwantedRendering(presence, view);
}

export function brnTabsLazyRendering<P extends BrnTabsParts>(
	presence: P['presence'],
	view: BrnViewCreation,
	wanted: boolean,
): BrnTabsRendering<P, BrnViewCreation> {
	switch (view) {
		case 'absent': {
			return wanted ? { view: 'queued', commands: [{ type: 'queue-mount', presence }] } : { view, commands: [] };
		}
		case 'queued': {
			return { view: wanted ? 'queued' : 'absent', commands: [] };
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
		case 'created':
		case 'removing': {
			return false;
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
		commands: [{ type: 'mount-presence', presence }],
	};
}

export function brnTabsUnmountDue<P extends BrnTabsParts>(
	shared: BrnTabsShared<P>,
	presence: P['presence'],
): BrnTabsDraft<P> {
	const due = brnTabsSlotPresence(shared, presence);
	if (due === null) return { shared, commands: [] };
	switch (due.view) {
		case 'absent':
		case 'queued':
		case 'created': {
			return { shared, commands: [] };
		}
		case 'removing': {
			return {
				shared: {
					...shared,
					presences: shared.presences.map((entry) => (entry === due ? { ...due, view: 'absent' } : entry)),
				},
				commands: [{ type: 'unmount-presence', presence }],
			};
		}
	}
}

export function brnTabsQueuedFirst<P extends BrnTabsParts>(step: BrnTabsStep<P>): BrnTabsStep<P> {
	const removals = step.commands.filter((command) => command.type === 'queue-unmount');
	const creations = step.commands.filter((command) => command.type === 'queue-mount');
	const others = step.commands.filter((command) => command.type !== 'queue-unmount' && command.type !== 'queue-mount');
	return { state: step.state, commands: [...removals, ...creations, ...others] };
}

import { computed, DestroyRef, inject, type Signal } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnFieldWatcher } from './brn-field-token';
import {
	type BrnFieldWatchersCommand,
	brnFieldWatchersDisabled,
	type BrnFieldWatchersEvent,
	brnFieldWatchersInitial,
	type BrnFieldWatchersResult,
	type BrnFieldWatchersState,
	nextBrnFieldWatchersState,
} from './model/brn-field-watchers-model';

export interface BrnFieldWatchers {
	readonly disabled: Signal<boolean>;
	join(watcher: BrnFieldWatcher): void;
	leave(watcher: BrnFieldWatcher): void;
	ownChanged(disabled: boolean): void;
	inheritedChanged(disabled: boolean): void;
	ping(): void;
}

export function brnFieldWatchers(): BrnFieldWatchers {
	const program = brnProgram<
		BrnFieldWatchersState<BrnFieldWatcher>,
		BrnFieldWatchersEvent<BrnFieldWatcher>,
		BrnFieldWatchersCommand<BrnFieldWatcher>,
		BrnFieldWatchersResult
	>({
		initial: brnFieldWatchersInitial<BrnFieldWatcher>(),
		update: nextBrnFieldWatchersState,
		run: (command) => {
			for (const member of command.members) member.disabledChanged(command.disabled);
		},
	});
	inject(DestroyRef).onDestroy(() => {
		program.send({ type: 'destroyed' });
	});
	return {
		disabled: computed(() => brnFieldWatchersDisabled(program.state())),
		join: (member) => {
			program.send({ type: 'member-joined', member });
		},
		leave: (member) => {
			program.send({ type: 'member-left', member });
		},
		ownChanged: (disabled) => {
			program.send({ type: 'own-changed', disabled });
		},
		inheritedChanged: (disabled) => {
			program.send({ type: 'inherited-changed', disabled });
		},
		ping: () => {
			program.send({ type: 'pinged' });
		},
	};
}

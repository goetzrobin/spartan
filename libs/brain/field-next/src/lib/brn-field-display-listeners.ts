import { DestroyRef, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnFieldDisplayWatcher } from './brn-field-token';
import {
	type BrnFieldDisplayCommand,
	type BrnFieldDisplayEvent,
	brnFieldDisplayInitial,
	type BrnFieldDisplayResult,
	type BrnFieldDisplayState,
	nextBrnFieldDisplayState,
} from './model/brn-field-display-model';

export interface BrnFieldDisplayListeners {
	join(watcher: BrnFieldDisplayWatcher): void;
	leave(watcher: BrnFieldDisplayWatcher): void;
	changed(): void;
}

export function brnFieldDisplayListeners(): BrnFieldDisplayListeners {
	const program = brnProgram<
		BrnFieldDisplayState<BrnFieldDisplayWatcher>,
		BrnFieldDisplayEvent<BrnFieldDisplayWatcher>,
		BrnFieldDisplayCommand<BrnFieldDisplayWatcher>,
		BrnFieldDisplayResult
	>({
		initial: brnFieldDisplayInitial<BrnFieldDisplayWatcher>(),
		update: nextBrnFieldDisplayState,
		run: (command) => {
			for (const member of command.members) member.displayChanged();
		},
	});
	inject(DestroyRef).onDestroy(() => {
		program.send({ type: 'destroyed' });
	});
	return {
		join: (member) => {
			program.send({ type: 'member-joined', member });
		},
		leave: (member) => {
			program.send({ type: 'member-left', member });
		},
		changed: () => {
			program.send({ type: 'display-changed' });
		},
	};
}

import { DestroyRef, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnFieldBindersCommand,
	type BrnFieldBindersEvent,
	brnFieldBindersInitial,
	type BrnFieldBindersResult,
	type BrnFieldBindersState,
	nextBrnFieldBindersState,
} from './model/brn-field-binders-model';
import type { BrnFieldFormsBound } from './model/brn-field-model';

export interface BrnFieldFormsBinder {
	readonly source: string;
	bind(bound: BrnFieldFormsBound | null): void;
	claim(): void;
}

export interface BrnFieldBinders {
	join(binder: BrnFieldFormsBinder): void;
	leave(binder: BrnFieldFormsBinder): void;
	bind(source: string, bound: BrnFieldFormsBound | null): void;
	offer(except: string): void;
}

export function brnFieldBinders(): BrnFieldBinders {
	const program = brnProgram<
		BrnFieldBindersState<BrnFieldFormsBinder>,
		BrnFieldBindersEvent<BrnFieldFormsBinder, BrnFieldFormsBound>,
		BrnFieldBindersCommand<BrnFieldFormsBinder, BrnFieldFormsBound>,
		BrnFieldBindersResult
	>({
		initial: brnFieldBindersInitial<BrnFieldFormsBinder>(),
		update: nextBrnFieldBindersState,
		run: (command) => {
			switch (command.type) {
				case 'bind-member': {
					command.member.bind(command.control);
					return;
				}
				case 'offer-claim': {
					for (const member of command.members) member.claim();
					return;
				}
			}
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
		bind: (source, bound) => {
			program.send({ type: 'bind-requested', source, control: bound });
		},
		offer: (except) => {
			program.send({ type: 'claims-offered', except });
		},
	};
}

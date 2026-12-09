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

export interface BrnFieldFormsBinder {
	readonly source: string;
	bind(control: object | null): void;
}

export interface BrnFieldBinders {
	join(binder: BrnFieldFormsBinder): void;
	leave(binder: BrnFieldFormsBinder): void;
	bind(source: string, control: object | null): void;
}

export function brnFieldBinders(): BrnFieldBinders {
	const program = brnProgram<
		BrnFieldBindersState<BrnFieldFormsBinder>,
		BrnFieldBindersEvent<BrnFieldFormsBinder, object>,
		BrnFieldBindersCommand<BrnFieldFormsBinder, object>,
		BrnFieldBindersResult
	>({
		initial: brnFieldBindersInitial<BrnFieldFormsBinder>(),
		update: nextBrnFieldBindersState,
		run: (command) => {
			command.member.bind(command.control);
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
		bind: (source, control) => {
			program.send({ type: 'bind-requested', source, control });
		},
	};
}

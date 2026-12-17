import type {
	BrnFieldCommand,
	BrnFieldEvent,
	BrnFieldIdle,
	BrnFieldLive,
	BrnFieldReadAfter,
	BrnFieldReadPhase,
	BrnFieldResult,
	BrnFieldStep,
} from './brn-field-model';

type Live<Handle> = BrnFieldLive<Handle>;
type Command<Handle> = BrnFieldCommand<Handle>;
type Inspected<Handle> = Extract<BrnFieldEvent<Handle>, { readonly type: 'custom-validity-inspected' }>;

const ACCEPTED: BrnFieldResult = { decision: 'accepted' };
const IGNORED: BrnFieldResult = { decision: 'ignored' };
const NO_READ: BrnFieldReadAfter = { kind: 'none' };

function inspected<Handle>(state: Live<Handle>, then: BrnFieldReadAfter): readonly Command<Handle>[] {
	switch (state.custom.kind) {
		case 'none': {
			return [];
		}
		case 'installed': {
			return [{ type: 'inspect-custom-validity', custom: state.custom, then, control: state.control }];
		}
	}
}

export function brnFieldCustomRestored<Handle>(state: Live<Handle>): readonly Command<Handle>[] {
	return inspected(state, NO_READ);
}

export function brnFieldReadAfterRestore<Handle>(
	next: BrnFieldIdle<Handle>,
	previous: Live<Handle>,
	value: unknown,
	phase: BrnFieldReadPhase,
	before: readonly Command<Handle>[],
): BrnFieldStep<Handle> {
	const read = { kind: 'read', id: next.commits, value, phase } as const;
	const restoring = inspected(previous, read);
	const commands: readonly Command<Handle>[] =
		restoring.length > 0
			? [...before, ...restoring]
			: [...before, { type: 'read-validity', id: next.commits, value, phase, control: next.control }];
	return { state: next, commands, result: ACCEPTED };
}

function readAfter<Handle>(state: Live<Handle>, then: BrnFieldReadAfter): readonly Command<Handle>[] {
	switch (then.kind) {
		case 'none': {
			return [];
		}
		case 'read': {
			if (state.kind !== 'idle' || state.commits !== then.id) return [];
			return [{ type: 'read-validity', id: then.id, value: then.value, phase: then.phase, control: state.control }];
		}
	}
}

export function brnFieldCustomInspected<Handle>(state: Live<Handle>, event: Inspected<Handle>): BrnFieldStep<Handle> {
	const ours = !event.present || event.message === event.custom.message;
	const restore: readonly Command<Handle>[] = ours
		? [
				{
					type: 'set-custom-validity',
					message: event.custom.displaced,
					target: event.custom.target,
					control: state.control,
				},
			]
		: [];
	const commands = [...restore, ...readAfter(state, event.then)];
	return { state, commands, result: commands.length > 0 ? ACCEPTED : IGNORED };
}

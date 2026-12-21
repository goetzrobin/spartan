export type BrnMenuFilterRendering = 'settled' | 'pending';

export type BrnMenuFilterState<Input> =
	| { readonly kind: 'live'; readonly input: Input | null; readonly rendering: BrnMenuFilterRendering }
	| { readonly kind: 'destroyed' };

export type BrnMenuFilterEvent<Input> =
	| { readonly type: 'input-rendered'; readonly input: Input }
	| { readonly type: 'input-removed'; readonly input: Input }
	| { readonly type: 'input-edited' }
	| { readonly type: 'items-changed' }
	| { readonly type: 'content-mutated' }
	| { readonly type: 'render-passed' }
	| { readonly type: 'destroyed' };

export type BrnMenuFilterOutsideEvent = never;

export type BrnMenuFilterCommand =
	{ readonly type: 'await-render' } | { readonly type: 'read-items' } | { readonly type: 'write-input' };

export interface BrnMenuFilterStep<Input> {
	readonly state: BrnMenuFilterState<Input>;
	readonly commands: readonly BrnMenuFilterCommand[];
	readonly result: null;
}

type Live<Input> = Extract<BrnMenuFilterState<Input>, { readonly kind: 'live' }>;

export const BRN_MENU_FILTER_WITHOUT_INPUT: BrnMenuFilterState<never> = {
	kind: 'live',
	input: null,
	rendering: 'settled',
};

function stepOf<Input>(
	state: BrnMenuFilterState<Input>,
	commands: readonly BrnMenuFilterCommand[] = [],
): BrnMenuFilterStep<Input> {
	return { state, commands, result: null };
}

function awaited<Input>(state: Live<Input>): BrnMenuFilterStep<Input> {
	switch (state.rendering) {
		case 'pending': {
			return stepOf(state);
		}
		case 'settled': {
			return stepOf({ ...state, rendering: 'pending' }, [{ type: 'await-render' }]);
		}
	}
}

function rendered<Input>(state: Live<Input>): BrnMenuFilterStep<Input> {
	switch (state.rendering) {
		case 'settled': {
			return stepOf(state);
		}
		case 'pending': {
			return stepOf({ ...state, rendering: 'settled' }, [{ type: 'read-items' }, { type: 'write-input' }]);
		}
	}
}

/** The part of a filterable menu that waits for the DOM: its input, and items whose text and order it reads. */
export function nextBrnMenuFilterState<Input>(
	state: BrnMenuFilterState<Input>,
	event: BrnMenuFilterEvent<Input>,
): BrnMenuFilterStep<Input> {
	if (state.kind === 'destroyed') return stepOf(state);
	switch (event.type) {
		case 'input-rendered': {
			return stepOf({ ...state, input: event.input });
		}
		case 'input-removed': {
			return stepOf(state.input === event.input ? { ...state, input: null } : state);
		}
		case 'input-edited':
		case 'items-changed': {
			return awaited(state);
		}
		case 'content-mutated': {
			return stepOf(state, [{ type: 'read-items' }]);
		}
		case 'render-passed': {
			return rendered(state);
		}
		case 'destroyed': {
			return stepOf({ kind: 'destroyed' });
		}
	}
}

export function brnMenuFilterInputOf<Input>(state: BrnMenuFilterState<Input>): Input | null {
	switch (state.kind) {
		case 'live': {
			return state.input;
		}
		case 'destroyed': {
			return null;
		}
	}
}

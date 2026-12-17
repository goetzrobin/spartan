export type BrnDialogRefState<Result> =
	| { readonly kind: 'open' }
	| { readonly kind: 'closing'; readonly result: Result | undefined }
	| { readonly kind: 'finished' };

export type BrnDialogRefEvent<Result> =
	{ readonly type: 'program-close'; readonly result: Result | undefined } | { readonly type: 'program-finish' };

export type BrnDialogRefOutsideEvent = never;

export type BrnDialogRefCommand<Result> = { readonly type: 'emit-closed'; readonly result: Result | undefined };

export interface BrnDialogRefStep<Result> {
	readonly state: BrnDialogRefState<Result>;
	readonly commands: readonly BrnDialogRefCommand<Result>[];
	readonly result: null;
}

export function brnDialogRefOpened<Result>(): BrnDialogRefState<Result> {
	return { kind: 'open' };
}

function step<Result>(
	state: BrnDialogRefState<Result>,
	commands: readonly BrnDialogRefCommand<Result>[] = [],
): BrnDialogRefStep<Result> {
	return { state, commands, result: null };
}

function closeAsked<Result>(state: BrnDialogRefState<Result>, result: Result | undefined): BrnDialogRefStep<Result> {
	switch (state.kind) {
		case 'open': {
			return step({ kind: 'closing', result });
		}
		case 'closing':
		case 'finished': {
			return step(state);
		}
	}
}

function closedWith<Result>(result: Result | undefined): BrnDialogRefStep<Result> {
	return step({ kind: 'finished' }, [{ type: 'emit-closed', result }]);
}

function finishAsked<Result>(state: BrnDialogRefState<Result>): BrnDialogRefStep<Result> {
	switch (state.kind) {
		case 'open': {
			return closedWith<Result>(undefined);
		}
		case 'closing': {
			return closedWith(state.result);
		}
		case 'finished': {
			return step(state);
		}
	}
}

export function nextBrnDialogRefState<Result>(
	state: BrnDialogRefState<Result>,
	event: BrnDialogRefEvent<Result>,
): BrnDialogRefStep<Result> {
	switch (event.type) {
		case 'program-close': {
			return closeAsked(state, event.result);
		}
		case 'program-finish': {
			return finishAsked(state);
		}
	}
}

export function brnDialogRefIsOpen<Result>(state: BrnDialogRefState<Result>): boolean {
	switch (state.kind) {
		case 'open': {
			return true;
		}
		case 'closing':
		case 'finished': {
			return false;
		}
	}
}

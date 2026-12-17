export type BrnDialogStackState<Dialog> =
	{ readonly kind: 'active'; readonly dialogs: readonly Dialog[] } | { readonly kind: 'destroyed' };

export type BrnDialogStackEvent<Dialog> =
	| { readonly type: 'dialog-opened'; readonly dialog: Dialog }
	| { readonly type: 'dialog-closed'; readonly dialog: Dialog }
	| { readonly type: 'program-close-all' }
	| { readonly type: 'service-destroyed' };

export type BrnDialogStackOutsideEvent = never;

export type BrnDialogStackCommand<Dialog> =
	| { readonly type: 'close'; readonly dialog: Dialog }
	| { readonly type: 'finish'; readonly dialog: Dialog }
	| { readonly type: 'dispose'; readonly dialog: Dialog }
	| { readonly type: 'announce-all-closed' }
	| { readonly type: 'complete-all-closed' };

export interface BrnDialogStackStep<Dialog> {
	readonly state: BrnDialogStackState<Dialog>;
	readonly commands: readonly BrnDialogStackCommand<Dialog>[];
	readonly result: null;
}

export function brnDialogStackEmpty<Dialog>(): BrnDialogStackState<Dialog> {
	return { kind: 'active', dialogs: [] };
}

function step<Dialog>(
	state: BrnDialogStackState<Dialog>,
	commands: readonly BrnDialogStackCommand<Dialog>[] = [],
): BrnDialogStackStep<Dialog> {
	return { state, commands, result: null };
}

function dialogOpened<Dialog>(state: BrnDialogStackState<Dialog>, dialog: Dialog): BrnDialogStackStep<Dialog> {
	switch (state.kind) {
		case 'active': {
			if (state.dialogs.includes(dialog)) return step(state);
			return step({ kind: 'active', dialogs: [...state.dialogs, dialog] });
		}
		case 'destroyed': {
			return step(state);
		}
	}
}

function dialogClosed<Dialog>(state: BrnDialogStackState<Dialog>, dialog: Dialog): BrnDialogStackStep<Dialog> {
	const dispose: BrnDialogStackCommand<Dialog> = { type: 'dispose', dialog };
	switch (state.kind) {
		case 'active': {
			if (!state.dialogs.includes(dialog)) return step(state, [dispose]);
			const dialogs = state.dialogs.filter((other) => other !== dialog);
			return step(
				{ kind: 'active', dialogs },
				dialogs.length === 0 ? [dispose, { type: 'announce-all-closed' }] : [dispose],
			);
		}
		case 'destroyed': {
			return step(state, [dispose]);
		}
	}
}

function closeAllAsked<Dialog>(state: BrnDialogStackState<Dialog>): BrnDialogStackStep<Dialog> {
	switch (state.kind) {
		case 'active': {
			return step(
				state,
				[...state.dialogs].reverse().map((dialog) => ({ type: 'close', dialog })),
			);
		}
		case 'destroyed': {
			return step(state);
		}
	}
}

function serviceDestroyed<Dialog>(state: BrnDialogStackState<Dialog>): BrnDialogStackStep<Dialog> {
	switch (state.kind) {
		case 'active': {
			const finishes = state.dialogs.map((dialog): BrnDialogStackCommand<Dialog> => ({ type: 'finish', dialog }));
			const announced: readonly BrnDialogStackCommand<Dialog>[] =
				state.dialogs.length === 0 ? [] : [{ type: 'announce-all-closed' }];
			return step({ kind: 'destroyed' }, [...finishes, ...announced, { type: 'complete-all-closed' }]);
		}
		case 'destroyed': {
			return step(state);
		}
	}
}

export function nextBrnDialogStackState<Dialog>(
	state: BrnDialogStackState<Dialog>,
	event: BrnDialogStackEvent<Dialog>,
): BrnDialogStackStep<Dialog> {
	switch (event.type) {
		case 'dialog-opened': {
			return dialogOpened(state, event.dialog);
		}
		case 'dialog-closed': {
			return dialogClosed(state, event.dialog);
		}
		case 'program-close-all': {
			return closeAllAsked(state);
		}
		case 'service-destroyed': {
			return serviceDestroyed(state);
		}
	}
}

export function brnDialogStackOpen<Dialog>(state: BrnDialogStackState<Dialog>): readonly Dialog[] {
	switch (state.kind) {
		case 'active': {
			return state.dialogs;
		}
		case 'destroyed': {
			return [];
		}
	}
}

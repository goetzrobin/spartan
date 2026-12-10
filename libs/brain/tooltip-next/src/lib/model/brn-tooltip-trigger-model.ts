import { brnTooltipTriggerCovered, brnTooltipTriggerKeepsFocus } from './brn-tooltip-trigger-derived';

export type BrnTooltipShowVia = 'hover' | 'focus' | 'program';

export type BrnTooltipTriggerPointer =
	{ kind: 'away' } | { kind: 'arriving-covered' } | { kind: 'over' } | { kind: 'covered' };

export type BrnTooltipTriggerFocus<Target> =
	{ kind: 'blurred'; to: Target | null } | { kind: 'window-blurred' } | { kind: 'focused'; shows: boolean };

export type BrnTooltipTriggerOverflow = { kind: 'unmeasured' } | { kind: 'measured'; overflowing: boolean };

export type BrnTooltipTriggerText = { kind: 'unread' } | { kind: 'read'; text: string };

export interface BrnTooltipTriggerState<Target> {
	readonly pointer: BrnTooltipTriggerPointer;
	readonly focus: BrnTooltipTriggerFocus<Target>;
	readonly overflow: BrnTooltipTriggerOverflow;
	readonly text: BrnTooltipTriggerText;
}

export type BrnTooltipTriggerEvent<Target, Pointer> =
	| { type: 'pointer-over'; covered: boolean }
	| { type: 'pointer-entered'; pointer: Pointer }
	| { type: 'pointer-left'; pointer: Pointer }
	| { type: 'pointer-moved'; pointer: Pointer }
	| { type: 'focused'; visible: boolean; handedBack: boolean }
	| { type: 'blurred'; to: Target | null; stillActive: boolean }
	| { type: 'trigger-enabled' }
	| { type: 'tooltip-enabled' }
	| { type: 'tooltip-closed' }
	| { type: 'show-requested' }
	| { type: 'text-read'; text: string; via: BrnTooltipShowVia }
	| { type: 'overflow-measured'; overflowing: boolean; via: BrnTooltipShowVia };

export type BrnTooltipTriggerCommand<Target, Pointer> =
	| { type: 'show'; via: BrnTooltipShowVia }
	| { type: 'read-text'; via: BrnTooltipShowVia }
	| { type: 'measure-overflow'; via: BrnTooltipShowVia }
	| { type: 'cancel-pending' }
	| { type: 'withdraw-hover' }
	| { type: 'leave'; pointer: Pointer }
	| { type: 'end-focus'; to: Target | null }
	| { type: 'hover-move'; pointer: Pointer }
	| { type: 'aim'; pointer: Pointer };

export interface BrnTooltipTriggerContext {
	readonly disabled: boolean;
	readonly showOnOverflow: boolean;
	readonly textContent: boolean;
	readonly active: boolean;
	readonly openedByHover: boolean;
	readonly tooltipOpen: boolean;
}

export interface BrnTooltipTriggerStep<Target, Pointer> {
	readonly state: BrnTooltipTriggerState<Target>;
	readonly commands: readonly BrnTooltipTriggerCommand<Target, Pointer>[];
}

export function brnTooltipTriggerIdle<Target>(): BrnTooltipTriggerState<Target> {
	return {
		pointer: { kind: 'away' },
		focus: { kind: 'blurred', to: null },
		overflow: { kind: 'unmeasured' },
		text: { kind: 'unread' },
	};
}

function measureOrShow<Target, Pointer>(
	via: BrnTooltipShowVia,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerCommand<Target, Pointer>[] {
	if (context.showOnOverflow) return [{ type: 'measure-overflow', via }];
	return [{ type: 'show', via }];
}

function attempt<Target, Pointer>(
	via: BrnTooltipShowVia,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerCommand<Target, Pointer>[] {
	if (via !== 'program' && context.disabled) return [];
	if (context.textContent) return [{ type: 'read-text', via }];
	return measureOrShow(via, context);
}

function step<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	commands: readonly BrnTooltipTriggerCommand<Target, Pointer>[],
): BrnTooltipTriggerStep<Target, Pointer> {
	return { state, commands };
}

function withdraw<Target, Pointer>(context: BrnTooltipTriggerContext): BrnTooltipTriggerCommand<Target, Pointer>[] {
	if (!context.tooltipOpen) return [{ type: 'cancel-pending' }];
	return context.active && context.openedByHover ? [{ type: 'withdraw-hover' }] : [];
}

function pointerOver<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	covered: boolean,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target, Pointer> {
	const pointer = state.pointer;
	switch (pointer.kind) {
		case 'away': {
			return covered ? step({ ...state, pointer: { kind: 'arriving-covered' } }, withdraw(context)) : step(state, []);
		}
		case 'arriving-covered': {
			return covered ? step(state, []) : step({ ...state, pointer: { kind: 'away' } }, []);
		}
		case 'over': {
			return covered ? step({ ...state, pointer: { kind: 'covered' } }, withdraw(context)) : step(state, []);
		}
		case 'covered': {
			return covered ? step(state, []) : step({ ...state, pointer: { kind: 'over' } }, attempt('hover', context));
		}
	}
}

function pointerEntered<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	pointer: Pointer,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target, Pointer> {
	switch (state.pointer.kind) {
		case 'away':
		case 'over': {
			const aim: BrnTooltipTriggerCommand<Target, Pointer>[] = context.disabled ? [] : [{ type: 'aim', pointer }];
			return step({ ...state, pointer: { kind: 'over' } }, [...aim, ...attempt<Target, Pointer>('hover', context)]);
		}
		case 'arriving-covered':
		case 'covered': {
			return step({ ...state, pointer: { kind: 'covered' } }, []);
		}
	}
}

function pointerLeft<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	pointer: Pointer,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target, Pointer> {
	const left = { ...state, pointer: { kind: 'away' } } as const;
	const kept = context.active && brnTooltipTriggerKeepsFocus(state);
	switch (state.pointer.kind) {
		case 'away':
		case 'arriving-covered':
		case 'over':
		case 'covered': {
			return step(left, context.disabled || kept ? [] : [{ type: 'leave', pointer }]);
		}
	}
}

function focused<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	event: Extract<BrnTooltipTriggerEvent<Target, Pointer>, { type: 'focused' }>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target, Pointer> {
	switch (state.focus.kind) {
		case 'window-blurred': {
			return step({ ...state, focus: { kind: 'focused', shows: false } }, []);
		}
		case 'blurred':
		case 'focused': {
			const shows = event.visible && !event.handedBack;
			return step({ ...state, focus: { kind: 'focused', shows } }, shows ? attempt('focus', context) : []);
		}
	}
}

function blurred<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	event: Extract<BrnTooltipTriggerEvent<Target, Pointer>, { type: 'blurred' }>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target, Pointer> {
	const focus: BrnTooltipTriggerFocus<Target> = event.stillActive
		? { kind: 'window-blurred' }
		: { kind: 'blurred', to: event.to };
	const commands: BrnTooltipTriggerCommand<Target, Pointer>[] =
		context.disabled || !context.active ? [] : [{ type: 'end-focus', to: event.to }];
	switch (state.focus.kind) {
		case 'blurred':
		case 'window-blurred':
		case 'focused': {
			return step({ ...state, focus }, commands);
		}
	}
}

function enabled<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target, Pointer> {
	if (state.focus.kind === 'focused' && state.focus.shows) return step(state, attempt('focus', context));
	switch (state.pointer.kind) {
		case 'over': {
			return step(state, attempt('hover', context));
		}
		case 'away':
		case 'arriving-covered':
		case 'covered': {
			return step(state, []);
		}
	}
}

function pointerMoved<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	pointer: Pointer,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target, Pointer> {
	if (context.disabled || brnTooltipTriggerCovered(state)) return step(state, []);
	return step(state, [{ type: 'hover-move', pointer }]);
}

function tooltipClosed<Target, Pointer>(state: BrnTooltipTriggerState<Target>): BrnTooltipTriggerStep<Target, Pointer> {
	switch (state.focus.kind) {
		case 'focused': {
			return step({ ...state, focus: { kind: 'focused', shows: false } }, []);
		}
		case 'blurred':
		case 'window-blurred': {
			return step(state, []);
		}
	}
}

function measured<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	event: Extract<BrnTooltipTriggerEvent<Target, Pointer>, { type: 'overflow-measured' }>,
): BrnTooltipTriggerStep<Target, Pointer> {
	const overflow: BrnTooltipTriggerOverflow = { kind: 'measured', overflowing: event.overflowing };
	switch (state.overflow.kind) {
		case 'unmeasured':
		case 'measured': {
			return step({ ...state, overflow }, event.overflowing ? [{ type: 'show', via: event.via }] : []);
		}
	}
}

function textRead<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	event: Extract<BrnTooltipTriggerEvent<Target, Pointer>, { type: 'text-read' }>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target, Pointer> {
	const text: BrnTooltipTriggerText = { kind: 'read', text: event.text.trim() };
	const commands = text.text === '' ? [] : measureOrShow<Target, Pointer>(event.via, context);
	switch (state.text.kind) {
		case 'unread':
		case 'read': {
			return step({ ...state, text }, commands);
		}
	}
}

export function nextBrnTooltipTriggerState<Target, Pointer>(
	state: BrnTooltipTriggerState<Target>,
	event: BrnTooltipTriggerEvent<Target, Pointer>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target, Pointer> {
	switch (event.type) {
		case 'pointer-over': {
			return pointerOver(state, event.covered, context);
		}
		case 'pointer-entered': {
			return pointerEntered(state, event.pointer, context);
		}
		case 'pointer-left': {
			return pointerLeft(state, event.pointer, context);
		}
		case 'pointer-moved': {
			return pointerMoved(state, event.pointer, context);
		}
		case 'focused': {
			return focused(state, event, context);
		}
		case 'blurred': {
			return blurred(state, event, context);
		}
		case 'trigger-enabled':
		case 'tooltip-enabled': {
			return enabled(state, context);
		}
		case 'tooltip-closed': {
			return tooltipClosed(state);
		}
		case 'show-requested': {
			return step(state, attempt('program', context));
		}
		case 'text-read': {
			return textRead(state, event, context);
		}
		case 'overflow-measured': {
			return measured(state, event);
		}
	}
}

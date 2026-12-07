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

export type BrnTooltipTriggerEvent<Target> =
	| { type: 'pointer-over'; covered: boolean }
	| { type: 'pointer-entered' }
	| { type: 'pointer-left' }
	| { type: 'focused'; visible: boolean; handedBack: boolean }
	| { type: 'blurred'; to: Target | null; stillActive: boolean }
	| { type: 'enabled' }
	| { type: 'show-requested' }
	| { type: 'text-read'; text: string; via: BrnTooltipShowVia }
	| { type: 'overflow-measured'; overflowing: boolean; via: BrnTooltipShowVia };

export type BrnTooltipTriggerCommand<Target> =
	| { type: 'show'; via: BrnTooltipShowVia }
	| { type: 'read-text'; via: BrnTooltipShowVia }
	| { type: 'measure-overflow'; via: BrnTooltipShowVia }
	| { type: 'withdraw-hover' }
	| { type: 'leave' }
	| { type: 'release-focus' }
	| { type: 'end-focus'; to: Target | null };

export interface BrnTooltipTriggerContext {
	readonly disabled: boolean;
	readonly showOnOverflow: boolean;
	readonly textContent: boolean;
}

export interface BrnTooltipTriggerStep<Target> {
	readonly state: BrnTooltipTriggerState<Target>;
	readonly commands: readonly BrnTooltipTriggerCommand<Target>[];
}

export function brnTooltipTriggerIdle<Target>(): BrnTooltipTriggerState<Target> {
	return {
		pointer: { kind: 'away' },
		focus: { kind: 'blurred', to: null },
		overflow: { kind: 'unmeasured' },
		text: { kind: 'unread' },
	};
}

function measureOrShow<Target>(
	via: BrnTooltipShowVia,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerCommand<Target>[] {
	if (context.showOnOverflow) return [{ type: 'measure-overflow', via }];
	return [{ type: 'show', via }];
}

function attempt<Target>(
	via: BrnTooltipShowVia,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerCommand<Target>[] {
	if (via !== 'program' && context.disabled) return [];
	if (context.textContent) return [{ type: 'read-text', via }];
	return measureOrShow(via, context);
}

function step<Target>(
	state: BrnTooltipTriggerState<Target>,
	commands: readonly BrnTooltipTriggerCommand<Target>[],
): BrnTooltipTriggerStep<Target> {
	return { state, commands };
}

function pointerOver<Target>(
	state: BrnTooltipTriggerState<Target>,
	covered: boolean,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target> {
	const pointer = state.pointer;
	switch (pointer.kind) {
		case 'away': {
			return covered
				? step({ ...state, pointer: { kind: 'arriving-covered' } }, [{ type: 'withdraw-hover' }])
				: step(state, []);
		}
		case 'arriving-covered': {
			return covered ? step(state, []) : step({ ...state, pointer: { kind: 'away' } }, []);
		}
		case 'over': {
			return covered ? step({ ...state, pointer: { kind: 'covered' } }, [{ type: 'withdraw-hover' }]) : step(state, []);
		}
		case 'covered': {
			return covered ? step(state, []) : step({ ...state, pointer: { kind: 'over' } }, attempt('hover', context));
		}
	}
}

function pointerEntered<Target>(
	state: BrnTooltipTriggerState<Target>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target> {
	switch (state.pointer.kind) {
		case 'away':
		case 'over': {
			return step({ ...state, pointer: { kind: 'over' } }, attempt('hover', context));
		}
		case 'arriving-covered':
		case 'covered': {
			return step({ ...state, pointer: { kind: 'covered' } }, []);
		}
	}
}

function pointerLeft<Target>(
	state: BrnTooltipTriggerState<Target>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target> {
	const left = { ...state, pointer: { kind: 'away' } } as const;
	switch (state.pointer.kind) {
		case 'away':
		case 'arriving-covered':
		case 'over':
		case 'covered': {
			return step(left, context.disabled ? [] : [{ type: 'leave' }]);
		}
	}
}

function focused<Target>(
	state: BrnTooltipTriggerState<Target>,
	event: Extract<BrnTooltipTriggerEvent<Target>, { type: 'focused' }>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target> {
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

function blurred<Target>(
	state: BrnTooltipTriggerState<Target>,
	event: Extract<BrnTooltipTriggerEvent<Target>, { type: 'blurred' }>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target> {
	const focus: BrnTooltipTriggerFocus<Target> = event.stillActive
		? { kind: 'window-blurred' }
		: { kind: 'blurred', to: event.to };
	const commands: BrnTooltipTriggerCommand<Target>[] = [{ type: 'release-focus' }];
	if (!context.disabled) commands.push({ type: 'end-focus', to: event.to });
	switch (state.focus.kind) {
		case 'blurred':
		case 'window-blurred':
		case 'focused': {
			return step({ ...state, focus }, commands);
		}
	}
}

function enabled<Target>(
	state: BrnTooltipTriggerState<Target>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target> {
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

function measured<Target>(
	state: BrnTooltipTriggerState<Target>,
	event: Extract<BrnTooltipTriggerEvent<Target>, { type: 'overflow-measured' }>,
): BrnTooltipTriggerStep<Target> {
	const overflow: BrnTooltipTriggerOverflow = { kind: 'measured', overflowing: event.overflowing };
	switch (state.overflow.kind) {
		case 'unmeasured':
		case 'measured': {
			return step({ ...state, overflow }, event.overflowing ? [{ type: 'show', via: event.via }] : []);
		}
	}
}

function textRead<Target>(
	state: BrnTooltipTriggerState<Target>,
	event: Extract<BrnTooltipTriggerEvent<Target>, { type: 'text-read' }>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target> {
	const text: BrnTooltipTriggerText = { kind: 'read', text: event.text.trim() };
	const commands = text.text === '' ? [] : measureOrShow<Target>(event.via, context);
	switch (state.text.kind) {
		case 'unread':
		case 'read': {
			return step({ ...state, text }, commands);
		}
	}
}

export function nextBrnTooltipTriggerState<Target>(
	state: BrnTooltipTriggerState<Target>,
	event: BrnTooltipTriggerEvent<Target>,
	context: BrnTooltipTriggerContext,
): BrnTooltipTriggerStep<Target> {
	switch (event.type) {
		case 'pointer-over': {
			return pointerOver(state, event.covered, context);
		}
		case 'pointer-entered': {
			return pointerEntered(state, context);
		}
		case 'pointer-left': {
			return pointerLeft(state, context);
		}
		case 'focused': {
			return focused(state, event, context);
		}
		case 'blurred': {
			return blurred(state, event, context);
		}
		case 'enabled': {
			return enabled(state, context);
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

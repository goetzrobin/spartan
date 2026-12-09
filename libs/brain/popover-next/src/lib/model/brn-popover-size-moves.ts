import {
	type BrnPopoverSizeBox,
	type BrnPopoverSizeCommand,
	type BrnPopoverSizeContext,
	type BrnPopoverSizeEvent,
	type BrnPopoverSizePopup,
	type BrnPopoverSizeState,
	type BrnPopoverSizeStep,
	type BrnPopoverSizing,
	brnPopoverSizeIsEmpty,
} from './brn-popover-size';

export type BrnPopoverSizingOf<Kind extends BrnPopoverSizing['kind']> = Extract<
	BrnPopoverSizing,
	{ readonly kind: Kind }
>;
export type BrnPopoverSizeMeasured = Extract<BrnPopoverSizeEvent, { readonly type: 'content-measured' }>;

export function stay(state: BrnPopoverSizeState, commands: readonly BrnPopoverSizeCommand[] = []): BrnPopoverSizeStep {
	return { state, commands };
}

export function become(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizing,
	commands: readonly BrnPopoverSizeCommand[] = [],
): BrnPopoverSizeStep {
	return { state: { sizing, runs: state.runs }, commands };
}

export function measureFirst(state: BrnPopoverSizeState): BrnPopoverSizeStep {
	const run = state.runs + 1;
	return { state: { sizing: { kind: 'unmeasured', run }, runs: run }, commands: [{ type: 'measure', run }] };
}

export function remeasure(
	state: BrnPopoverSizeState,
	from: BrnPopoverSizeBox,
	popup: BrnPopoverSizePopup,
): BrnPopoverSizeStep {
	const run = state.runs + 1;
	return {
		state: { sizing: { kind: 'remeasuring', from, popup, run }, runs: run },
		commands: [{ type: 'measure', run }],
	};
}

export function fixed(popup: BrnPopoverSizeBox, positioner: BrnPopoverSizeBox): BrnPopoverSizeCommand {
	return {
		type: 'write-size-variables',
		popup: { kind: 'fixed', size: popup },
		positioner: { kind: 'fixed', size: positioner },
	};
}

export function released(size: BrnPopoverSizeBox): BrnPopoverSizeCommand {
	return { type: 'write-size-variables', popup: { kind: 'auto' }, positioner: { kind: 'fixed', size } };
}

export function removed(state: BrnPopoverSizeState): BrnPopoverSizeStep {
	return become(state, { kind: 'unsized' }, [
		{ type: 'write-size-variables', popup: { kind: 'unset' }, positioner: { kind: 'unset' } },
	]);
}

export function closing(
	state: BrnPopoverSizeState,
	size: BrnPopoverSizeBox,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	switch (context.method) {
		case 'auto-resize': {
			return stay(state);
		}
		case 'fixed-size': {
			return become(state, { kind: 'held', size }, [fixed(size, size)]);
		}
	}
}

export function keepsPrevious(natural: BrnPopoverSizeBox, context: BrnPopoverSizeContext): boolean {
	switch (context.method) {
		case 'auto-resize': {
			return false;
		}
		case 'fixed-size': {
			return brnPopoverSizeIsEmpty(natural);
		}
	}
}

export function morphStart(
	sizing: BrnPopoverSizingOf<'remeasuring'>,
	rendered: BrnPopoverSizeBox,
	target: BrnPopoverSizeBox,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeBox {
	if (sizing.popup === 'released') return sizing.from;
	switch (context.method) {
		case 'auto-resize': {
			return sizing.from;
		}
		case 'fixed-size': {
			return brnPopoverSizeIsEmpty(rendered) ? target : rendered;
		}
	}
}

export function firstMeasured(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'unmeasured'>,
	event: BrnPopoverSizeMeasured,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	if (event.run !== sizing.run || keepsPrevious(event.natural, context)) return stay(state);
	return become(state, { kind: 'auto', size: event.natural }, [released(event.natural)]);
}

export function remeasured(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'remeasuring'>,
	event: BrnPopoverSizeMeasured,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	if (event.run !== sizing.run) return stay(state);
	if (keepsPrevious(event.natural, context)) {
		return become(state, { kind: 'kept', size: sizing.from }, [fixed(sizing.from, sizing.from)]);
	}
	const from = morphStart(sizing, event.rendered, event.natural, context);
	return become(state, { kind: 'morphing', from, to: event.natural, run: sizing.run }, [
		fixed(from, event.natural),
		{ type: 'await-frame', run: sizing.run },
	]);
}

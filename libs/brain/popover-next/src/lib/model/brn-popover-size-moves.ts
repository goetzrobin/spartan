import {
	type BrnPopoverSizeBox,
	type BrnPopoverSizeCommand,
	type BrnPopoverSizeContext,
	type BrnPopoverSizeEvent,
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

export function remeasure(state: BrnPopoverSizeState, from: BrnPopoverSizeBox): BrnPopoverSizeStep {
	const run = state.runs + 1;
	return { state: { sizing: { kind: 'remeasuring', from, run }, runs: run }, commands: [{ type: 'measure', run }] };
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
	switch (context.whileClosing) {
		case 'follow': {
			return stay(state);
		}
		case 'hold': {
			return become(state, { kind: 'held', size }, [fixed(size, size)]);
		}
	}
}

export function keepsPrevious(natural: BrnPopoverSizeBox, context: BrnPopoverSizeContext): boolean {
	switch (context.emptyMeasure) {
		case 'commit': {
			return false;
		}
		case 'keep': {
			return brnPopoverSizeIsEmpty(natural);
		}
	}
}

export function morphStart(
	committed: BrnPopoverSizeBox,
	rendered: BrnPopoverSizeBox,
	target: BrnPopoverSizeBox,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeBox {
	switch (context.morphFrom) {
		case 'committed': {
			return committed;
		}
		case 'rendered': {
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
	const to = keepsPrevious(event.natural, context) ? sizing.from : event.natural;
	const from = morphStart(sizing.from, event.rendered, to, context);
	return become(state, { kind: 'morphing', from, to, run: sizing.run }, [
		fixed(from, to),
		{ type: 'await-frame', run: sizing.run },
	]);
}

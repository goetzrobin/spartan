import {
	type BrnPopoverSizeBox,
	type BrnPopoverSizeCommand,
	type BrnPopoverSizeContext,
	type BrnPopoverSizeEvent,
	type BrnPopoverSizePopup,
	type BrnPopoverSizeShown,
	type BrnPopoverSizeState,
	type BrnPopoverSizeStep,
	type BrnPopoverSizing,
	brnPopoverSizeIsEmpty,
	brnPopoverSizeIsSame,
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

export const BRN_POPOVER_NOTHING_SHOWN: BrnPopoverSizeShown = { kind: 'none' };

export function measureFirst(state: BrnPopoverSizeState, shown: BrnPopoverSizeShown): BrnPopoverSizeStep {
	const run = state.runs + 1;
	return { state: { sizing: { kind: 'unmeasured', run, shown }, runs: run }, commands: [{ type: 'measure', run }] };
}

export function resync(state: BrnPopoverSizeState, size: BrnPopoverSizeBox): BrnPopoverSizeStep {
	return measureFirst(state, { kind: 'sized', size });
}

export function measureMissed(state: BrnPopoverSizeState, shown: BrnPopoverSizeShown): BrnPopoverSizeStep {
	switch (shown.kind) {
		case 'none': {
			return become(state, { kind: 'resting' });
		}
		case 'sized': {
			return become(state, { kind: 'auto', size: shown.size }, [released(shown.size)]);
		}
	}
}

function keptShown(state: BrnPopoverSizeState, shown: BrnPopoverSizeShown): BrnPopoverSizeStep {
	switch (shown.kind) {
		case 'none': {
			return stay(state);
		}
		case 'sized': {
			return become(state, { kind: 'kept', size: shown.size }, [fixed(shown.size, shown.size)]);
		}
	}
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

function fixedStart(
	from: BrnPopoverSizeBox,
	rendered: BrnPopoverSizeBox,
	target: BrnPopoverSizeBox,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeBox {
	switch (context.method) {
		case 'auto-resize': {
			return from;
		}
		case 'fixed-size': {
			return brnPopoverSizeIsEmpty(rendered) ? target : rendered;
		}
	}
}

export function morphStart(
	sizing: BrnPopoverSizingOf<'remeasuring'>,
	rendered: BrnPopoverSizeBox,
	target: BrnPopoverSizeBox,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeBox {
	switch (sizing.popup) {
		case 'released': {
			return sizing.from;
		}
		case 'fixed':
		case 'pinned': {
			return fixedStart(sizing.from, rendered, target, context);
		}
	}
}

function headsTo(sizing: BrnPopoverSizingOf<'remeasuring'>, natural: BrnPopoverSizeBox): boolean {
	switch (sizing.popup) {
		case 'released':
		case 'fixed': {
			return false;
		}
		case 'pinned': {
			return brnPopoverSizeIsSame(sizing.from, natural);
		}
	}
}

function staysReleased(sizing: BrnPopoverSizingOf<'remeasuring'>, natural: BrnPopoverSizeBox): boolean {
	switch (sizing.popup) {
		case 'released': {
			return brnPopoverSizeIsSame(sizing.from, natural);
		}
		case 'fixed':
		case 'pinned': {
			return false;
		}
	}
}

export function firstMeasured(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'unmeasured'>,
	event: BrnPopoverSizeMeasured,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	if (event.run !== sizing.run) return stay(state);
	if (keepsPrevious(event.natural, context)) return keptShown(state, sizing.shown);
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
	if (staysReleased(sizing, event.natural)) return become(state, { kind: 'auto', size: sizing.from });
	if (headsTo(sizing, event.natural)) {
		return become(state, { kind: 'pinned', size: sizing.from, run: sizing.run }, [
			fixed(sizing.from, sizing.from),
			{ type: 'await-frame', run: sizing.run },
		]);
	}
	const from = morphStart(sizing, event.rendered, event.natural, context);
	return become(state, { kind: 'morphing', from, to: event.natural, run: sizing.run }, [
		fixed(from, event.natural),
		{ type: 'await-frame', run: sizing.run },
	]);
}

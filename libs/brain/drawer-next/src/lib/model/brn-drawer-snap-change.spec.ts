import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import type {
	BrnDrawerCommand,
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerSnapChange,
	BrnDrawerState,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import { brnDrawerSnapChangeReason, brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

const context: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [0.5, 1],
	defaultSnapPoint: 0.5,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };

const measured: BrnDrawerEvent = {
	type: 'measured',
	layout: { popupHeight: brnPx(400), popupWidth: brnPx(200), viewportHeight: brnPx(400), rootFontSize: brnPx(16) },
};

function pointer(y: number, time: number) {
	return { clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) };
}

interface Run {
	readonly state: BrnDrawerState;
	readonly commands: readonly BrnDrawerCommand[];
}

function run(events: readonly BrnDrawerEvent[]): Run {
	const initial: Run = { state: brnInitialDrawerState({ kind: 'unset' }, context), commands: [] };
	return [measured, ...events].reduce<Run>((current, event) => {
		const step = nextBrnDrawerState(current.state, event, context);
		return { state: step.state, commands: [...current.commands, ...step.commands] };
	}, initial);
}

function changes(commands: readonly BrnDrawerCommand[]): readonly BrnDrawerSnapChange[] {
	return commands.flatMap((command) => (command.type === 'emit-snap-point-change' ? [command.change] : []));
}

const flungShut: readonly BrnDrawerEvent[] = [
	{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
	{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 10) },
	{ type: 'swipe-moved', source: mouse, pointer: pointer(300, 200) },
	{ type: 'swipe-released', source: mouse, pointer: pointer(300, 210) },
];

describe('BrnDrawer snap change', () => {
	it.each<[BrnDrawerSnapChange, string]>([
		[{ kind: 'swipe-settled', value: 1 }, 'swipe'],
		[{ kind: 'swipe-dismissed', value: null }, 'swipe'],
		[{ kind: 'swipe-refused', value: 0.5 }, 'swipe'],
		[{ kind: 'swipe-closed', value: 0.5 }, 'swipe'],
		[{ kind: 'requested', value: 1 }, 'none'],
		[{ kind: 'drawer-closed', value: 0.5, reason: 'escape-key' }, 'escape-key'],
	])('reports %o with the reason %s', (change, reason) => {
		expect(brnDrawerSnapChangeReason(change)).toBe(reason);
	});

	it('tags the snap point a swipe settles on', () => {
		const settled = run([
			{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(200, 10) },
			{ type: 'swipe-moved', source: mouse, pointer: pointer(200, 10) },
			{ type: 'swipe-moved', source: mouse, pointer: pointer(100, 400) },
			{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 1000) },
			{ type: 'swipe-released', source: mouse, pointer: pointer(0, 2000) },
		]);
		expect(changes(settled.commands)).toEqual([{ kind: 'swipe-settled', value: 1 }]);
	});

	it('tags the cleared snap point of a swipe that dismisses', () => {
		expect(changes(run(flungShut).commands)).toEqual([{ kind: 'swipe-dismissed', value: null }]);
	});

	it('tags the restored snap point when the close of a swipe is refused', () => {
		const refused = run([...flungShut, { type: 'swipe-close-answered', answer: 'refused' }]);
		expect(changes(refused.commands).at(-1)).toEqual({ kind: 'swipe-refused', value: 0.5 });
	});

	it('tags a requested snap point', () => {
		expect(changes(run([{ type: 'snap-point-requested', value: 1 }]).commands)).toEqual([
			{ kind: 'requested', value: 1 },
		]);
	});
});

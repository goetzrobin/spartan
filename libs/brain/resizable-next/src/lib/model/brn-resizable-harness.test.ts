import { brnPx } from '@spartan-ng/brain/core';
import { brnLayoutKey, brnResolveLayout } from './brn-resizable-derived';
import type { BrnLayout, BrnPanelConstraints } from './brn-resizable-layout';
import {
	brnInitialResizableState,
	type BrnResizableCommand,
	type BrnResizableContext,
	type BrnResizableEvent,
	type BrnResizableState,
} from './brn-resizable-model';
import { nextBrnResizableState } from './brn-resizable-steps';

export type TestPanel = string;
export type TestHandle = string;
export type TestEvent = BrnResizableEvent<TestPanel, TestHandle>;

export interface Harness {
	layout(): number[];
	send(event: TestEvent): readonly BrnResizableCommand<TestHandle>[];
	state(): BrnResizableState<TestPanel, TestHandle>;
	readonly changes: number[][];
}

export interface HarnessOptions {
	readonly orientation?: 'horizontal' | 'vertical';
	readonly direction?: 'ltr' | 'rtl';
	readonly disabled?: boolean;
	readonly keyboardStep?: number;
	readonly groupSize?: number;
	readonly handles?: readonly TestHandle[];
	readonly inert?: readonly TestHandle[];
}

export function constraints(partials: Partial<BrnPanelConstraints>[]): BrnPanelConstraints[] {
	return partials.map((current, index) => ({
		collapsedSize: 0,
		collapsible: false,
		defaultSize: null,
		maxSize: 100,
		minSize: 0,
		...current,
		panelId: current.panelId ?? `${index}`,
	}));
}

export function harness(panels: Partial<BrnPanelConstraints>[], options: HarnessOptions = {}): Harness {
	const panelConstraints = constraints(panels);
	const ids = panelConstraints.map((panel) => panel.panelId);
	const changes: number[][] = [];
	const resolve = (state: BrnResizableState<TestPanel, TestHandle>): BrnLayout =>
		brnResolveLayout(state, { constraints: panelConstraints, input: [], defaultLayout: null, saved: null });
	const context = (state: BrnResizableState<TestPanel, TestHandle>): BrnResizableContext<TestPanel, TestHandle> => ({
		panels: ids,
		handles: options.handles ?? [],
		inert: options.inert ?? [],
		constraints: panelConstraints,
		layout: resolve(state),
		input: [],
		orientation: options.orientation ?? 'horizontal',
		direction: options.direction ?? 'ltr',
		disabled: options.disabled ?? false,
		keyboardStep: options.keyboardStep ?? 5,
	});
	const values = (layout: BrnLayout): number[] => ids.map((id) => layout[id] ?? 0);
	const box = { state: brnInitialResizableState<TestPanel, TestHandle>(brnPx(0)) };
	const report = () => {
		const layout = resolve(box.state);
		box.state = nextBrnResizableState(box.state, { type: 'layout-resolved', layout }, context(box.state)).state;
	};
	box.state = nextBrnResizableState(
		box.state,
		{ type: 'measured', groupSize: brnPx(options.groupSize ?? 1000) },
		context(box.state),
	).state;
	report();
	return {
		changes,
		layout: () => values(resolve(box.state)),
		state: () => box.state,
		send: (event) => {
			const before = resolve(box.state);
			const step = nextBrnResizableState(box.state, event, context(box.state));
			box.state = step.state;
			const after = resolve(box.state);
			if (brnLayoutKey(panelConstraints) && JSON.stringify(before) !== JSON.stringify(after)) {
				changes.push(values(after));
			}
			report();
			return step.commands;
		},
	};
}

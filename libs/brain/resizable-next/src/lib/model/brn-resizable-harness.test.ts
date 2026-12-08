import { brnPx } from '@spartan-ng/brain/core';
import { brnCurrentLayout } from './brn-resizable-derived';
import type { BrnPanelConstraints } from './brn-resizable-layout';
import {
	type BrnElementOffset,
	brnInitialResizableState,
	type BrnPanelEnvironment,
	type BrnResizableCommand,
	type BrnResizableContext,
	type BrnResizableEvent,
	type BrnResizableState,
} from './brn-resizable-model';
import { nextBrnResizableState } from './brn-resizable-steps';

export type TestPanel = string;
export type TestHandle = string;
export type TestEvent = BrnResizableEvent<TestPanel, TestHandle>;
export type TestContext = BrnResizableContext<TestPanel, TestHandle>;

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

export function environmentOf(panel: BrnPanelConstraints): BrnPanelEnvironment {
	return {
		inputs: {
			panelId: panel.panelId,
			collapsible: panel.collapsible,
			defaultSize: panel.defaultSize,
			minSize: panel.minSize,
			maxSize: panel.maxSize,
			collapsedSize: panel.collapsedSize,
		},
		fontSize: brnPx(16),
		rootFontSize: brnPx(16),
		viewportWidth: brnPx(1000),
		viewportHeight: brnPx(1000),
	};
}

export function testContext(panels: readonly BrnPanelConstraints[], options: HarnessOptions = {}): TestContext {
	return {
		environments: new Map(panels.map((panel) => [panel.panelId, environmentOf(panel)])),
		handles: options.handles ?? [],
		inert: options.inert ?? [],
		input: [],
		defaultLayout: null,
		autoSaveId: null,
		saved: null,
		orientation: options.orientation ?? 'horizontal',
		direction: options.direction ?? 'ltr',
		disabled: options.disabled ?? false,
		keyboardStep: options.keyboardStep ?? 5,
	};
}

export function offsetsOf(ids: readonly string[]): BrnElementOffset<string>[] {
	return ids.map((item, index) => ({
		item,
		box: { offsetLeft: brnPx(index * 100), offsetTop: brnPx(0), offsetWidth: brnPx(100), offsetHeight: brnPx(100) },
	}));
}

export function harness(panels: Partial<BrnPanelConstraints>[], options: HarnessOptions = {}): Harness {
	const panelConstraints = constraints(panels);
	const ids = panelConstraints.map((panel) => panel.panelId);
	const context = testContext(panelConstraints, options);
	const changes: number[][] = [];
	const box = { state: brnInitialResizableState<TestPanel, TestHandle>(brnPx(0)) };
	const send = (event: TestEvent): readonly BrnResizableCommand<TestHandle>[] => {
		const step = nextBrnResizableState(box.state, event, context);
		box.state = step.state;
		for (const command of step.commands) if (command.type === 'report-layout') changes.push([...command.values]);
		return step.commands;
	};
	ids.forEach((panel, index) => send({ type: 'panel-added', panel, offsets: offsetsOf(ids.slice(0, index + 1)) }));
	send({ type: 'measured', groupSize: brnPx(options.groupSize ?? 1000) });
	changes.length = 0;
	return {
		changes,
		layout: () => {
			const layout = brnCurrentLayout(box.state);
			return ids.map((id) => layout[id] ?? 0);
		},
		state: () => box.state,
		send,
	};
}

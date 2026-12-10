import { brnPx, type BrnOrientation, type BrnTextDirection } from '@spartan-ng/brain/core';
import { brnCurrentLayout } from './brn-resizable-derived';
import type { BrnPanelConstraints } from './brn-resizable-layout';
import {
	BRN_DEFAULT_GROUP_OPTIONS,
	brnInitialResizableState,
	type BrnElementOffset,
	type BrnGroupOptions,
	type BrnPanelMetrics,
	type BrnResizableCommand,
	type BrnResizableContext,
	type BrnResizableEvent,
	type BrnResizableState,
} from './brn-resizable-model';
import { nextBrnResizableState } from './brn-resizable-steps';
import type { BrnPanelInputs } from './brn-resizable-units';

export type TestPanel = string;
export type TestHandle = string;
export type TestEvent = BrnResizableEvent<TestPanel, TestHandle>;
export type TestContext = BrnResizableContext<TestHandle>;

export interface Harness {
	layout(): number[];
	send(event: TestEvent): readonly BrnResizableCommand<TestHandle>[];
	state(): BrnResizableState<TestPanel, TestHandle>;
	readonly changes: number[][];
}

export interface HarnessOptions {
	readonly orientation?: BrnOrientation;
	readonly direction?: BrnTextDirection;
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

export const METRICS: BrnPanelMetrics = {
	fontSize: brnPx(16),
	rootFontSize: brnPx(16),
	viewportWidth: brnPx(1000),
	viewportHeight: brnPx(1000),
};

function percent(size: number): string {
	return `${size}%`;
}

export function inputsOf(panel: BrnPanelConstraints): BrnPanelInputs {
	return {
		panelId: panel.panelId,
		collapsible: panel.collapsible,
		defaultSize: panel.defaultSize === null ? null : percent(panel.defaultSize),
		minSize: percent(panel.minSize),
		maxSize: percent(panel.maxSize),
		collapsedSize: percent(panel.collapsedSize),
	};
}

export function panelInputs(panelId: string, partial: Partial<BrnPanelInputs> = {}): BrnPanelInputs {
	return {
		panelId,
		collapsible: false,
		defaultSize: null,
		minSize: '0%',
		maxSize: '100%',
		collapsedSize: '0%',
		...partial,
	};
}

export function testContext(options: HarnessOptions = {}): TestContext {
	return { handles: options.handles ?? [], inert: options.inert ?? [] };
}

export function optionsOf(options: HarnessOptions = {}): BrnGroupOptions {
	return {
		...BRN_DEFAULT_GROUP_OPTIONS,
		orientation: options.orientation ?? 'horizontal',
		disabled: options.disabled ?? false,
		keyboardStep: options.keyboardStep ?? BRN_DEFAULT_GROUP_OPTIONS.keyboardStep,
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
	const context = testContext(options);
	const changes: number[][] = [];
	const box = { state: brnInitialResizableState<TestPanel, TestHandle>(brnPx(0)) };
	const send = (event: TestEvent): readonly BrnResizableCommand<TestHandle>[] => {
		const step = nextBrnResizableState(box.state, event, context);
		box.state = step.state;
		for (const command of step.commands) if (command.type === 'report-layout') changes.push([...command.values]);
		return step.commands;
	};
	send({ type: 'options-changed', options: optionsOf(options) });
	panelConstraints.forEach((panel, index) =>
		send({
			type: 'panel-added',
			panel: panel.panelId,
			inputs: inputsOf(panel),
			metrics: METRICS,
			offsets: offsetsOf(ids.slice(0, index + 1)),
		}),
	);
	send({ type: 'measured', groupSize: brnPx(options.groupSize ?? 1000), metrics: [] });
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

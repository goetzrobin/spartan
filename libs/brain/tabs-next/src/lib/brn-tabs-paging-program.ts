import { DestroyRef, DOCUMENT, ElementRef, ErrorHandler, inject, Injector, NgZone, untracked } from '@angular/core';
import { BRN_TEXT_DIRECTION, brnMs, brnProgram, type BrnTextDirection } from '@spartan-ng/brain/core';
import { BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import { brnTabsPagingDirectionOf, brnTabsPagingElementsOf, brnTabsPagingMetricsOf } from './brn-tabs-paging-dom';
import {
	brnRunTabsPagingCommand,
	type BrnTabsPagingRunTarget,
	type BrnTabsPagingTimeCommand,
} from './brn-tabs-paging-runner';
import { BRN_TABS_PAGING_OUTPUTS, type BrnTabsPagingRef } from './brn-tabs-token';
import {
	brnInitialTabsPagingState,
	type BrnTabsPagingCommand,
	type BrnTabsPagingEvent,
	type BrnTabsPagingMetrics,
	type BrnTabsPagingState,
} from './model/brn-tabs-paging-model';
import { type BrnTabsPagingTiming, nextBrnTabsPagingState } from './model/brn-tabs-paging-steps';

const TIMING: BrnTabsPagingTiming = { holdDelay: brnMs(650), holdInterval: brnMs(100) };

type Event = BrnTabsPagingEvent<HTMLElement>;
type Command = BrnTabsPagingCommand<HTMLElement>;

export function brnCreateTabsPaging(): BrnTabsPagingRef {
	const destroyRef = inject(DestroyRef);
	const injector = inject(Injector);
	const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	const provided = inject(BRN_TEXT_DIRECTION, { optional: true });
	const direction = (): BrnTextDirection => untracked(() => provided?.()) ?? brnTabsPagingDirectionOf(host);
	const metrics = (): BrnTabsPagingMetrics | null => {
		const elements = brnTabsPagingElementsOf(host);
		return elements === null ? null : brnTabsPagingMetricsOf(elements, direction());
	};
	const time: BrnTimeExecutor<BrnTabsPagingTimeCommand> = new BrnTimeExecutor<BrnTabsPagingTimeCommand>({
		destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			program.send({ type: 'hold-elapsed', hold: ended.token, metrics: metrics() });
		},
	});
	const target: BrnTabsPagingRunTarget = {
		injector,
		destroyRef,
		document: inject(DOCUMENT),
		errors: inject(ErrorHandler),
		host,
		time,
		outputs: () => injector.get(BRN_TABS_PAGING_OUTPUTS),
		direction,
		send: (event) => {
			program.send(event);
		},
	};
	const program = brnProgram<BrnTabsPagingState, Event, Command, null>({
		initial: brnInitialTabsPagingState(),
		update: (state, event) => ({ ...nextBrnTabsPagingState(state, event, TIMING), result: null }),
		run: (command) => {
			brnRunTabsPagingCommand(command, target);
		},
	});
	destroyRef.onDestroy(() => {
		program.send({ type: 'destroyed' });
	});
	return {
		state: program.state,
		send: (event) => {
			program.send(event);
		},
		metrics,
	};
}

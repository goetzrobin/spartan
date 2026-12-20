import { DestroyRef, inject, InjectionToken, NgZone, type Signal, untracked } from '@angular/core';
import { brnProgram, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnMeasureMessageScroller } from './brn-message-scroller-dom';
import {
	type BrnMessageScrollerRunTarget,
	type BrnMessageScrollerTimeCommand,
	brnMessageScrollerTimeEnded,
	brnRunMessageScrollerCommand,
} from './brn-message-scroller-runner';
import {
	BRN_MESSAGE_SCROLLER_AUTOSCROLLING_CLEAR_DELAY,
	type BrnMessageScrollerEffect,
	type BrnMessageScrollerMachine,
	type BrnMessageScrollerMessage,
	type BrnMessageScrollerOutcome,
	brnMessageScrollerSettings,
	type BrnMessageScrollerSnapshot,
	injectBrnMessageScrollerConfig,
} from './brn-message-scroller-token';
import { brnInitialMessageScrollerState } from './model/brn-message-scroller-model';
import { brnMessageScrollerUpdate } from './model/brn-message-scroller-update';

export interface BrnMessageScrollerEngine {
	readonly machine: Signal<BrnMessageScrollerMachine>;
	send(event: BrnMessageScrollerMessage): BrnMessageScrollerOutcome;
	measure(): BrnMessageScrollerSnapshot;
}

export const BRN_MESSAGE_SCROLLER_ENGINE = new InjectionToken<BrnMessageScrollerEngine>('BRN_MESSAGE_SCROLLER_ENGINE');

export function brnCreateMessageScrollerEngine(): BrnMessageScrollerEngine {
	const destroyRef = inject(DestroyRef);
	const time = new BrnTimeExecutor<BrnMessageScrollerTimeCommand>({
		destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			brnMessageScrollerTimeEnded(ended, target);
		},
	});
	const program = brnProgram<BrnMessageScrollerMachine, BrnMessageScrollerMessage, BrnMessageScrollerEffect, boolean>({
		initial: brnInitialMessageScrollerState(brnMessageScrollerSettings(injectBrnMessageScrollerConfig())),
		update: (state, event) => {
			const step = brnMessageScrollerUpdate(state, event, {
				autoscrollingClearDelay: BRN_MESSAGE_SCROLLER_AUTOSCROLLING_CLEAR_DELAY,
			});
			return { state: step.state, commands: step.commands, result: step.accepted };
		},
		run: (command) => {
			brnRunMessageScrollerCommand(command, target);
		},
	});
	const measure = (): BrnMessageScrollerSnapshot => brnMeasureMessageScroller(untracked(program.state));
	const target: BrnMessageScrollerRunTarget = {
		time,
		measure,
		send: (event) => {
			program.send(event);
		},
	};
	destroyRef.onDestroy(() => program.send({ type: 'destroyed' }));
	return { machine: program.state, send: program.send, measure };
}

export function injectBrnMessageScrollerEngine(part: string): BrnMessageScrollerEngine {
	const engine = inject(BRN_MESSAGE_SCROLLER_ENGINE, { optional: true });
	if (engine === null) {
		throw new Error(
			`BrnMessageScroller${part} must be placed inside an element with brnMessageScrollerProvider. ` +
				'It reads the scroll state of the transcript from that provider. ' +
				'Fix: wrap it in an element with `brnMessageScrollerProvider`.',
		);
	}
	return engine;
}

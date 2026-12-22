import { ChangeDetectorRef, inject, untracked } from '@angular/core';
import { brnProgram, type BrnProgram, type BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnSliderSettings } from './brn-slider-config';
import { brnRunSliderCommand, type BrnSliderRunnerContext } from './brn-slider-runner';
import { brnSliderWatchPointer, type BrnSliderWatchTarget } from './brn-slider-watch';
import { brnSliderWatchTouch } from './brn-slider-watch-touch';
import {
	BRN_SLIDER_INITIAL,
	type BrnSliderCommand,
	type BrnSliderContext,
	type BrnSliderEvent,
	type BrnSliderResult,
	type BrnSliderState,
} from './model/brn-slider-model';
import type { BrnSliderNumericValue } from './model/brn-slider-numbers';
import { nextBrnSliderState } from './model/brn-slider-steps';
import { brnSliderIsPress } from './model/brn-slider-views';

export interface BrnSliderProgramSource {
	readonly watch: Omit<BrnSliderWatchTarget, 'isPress' | 'send'>;
	context(): BrnSliderContext;
	runner(): Omit<BrnSliderRunnerContext, 'send' | 'watchPointer' | 'watchTouch'>;
}

export function brnSliderProgram(
	source: BrnSliderProgramSource,
): BrnProgram<BrnSliderState, BrnSliderEvent<Event>, BrnSliderResult> {
	const program: BrnProgram<BrnSliderState, BrnSliderEvent<Event>, BrnSliderResult> = brnProgram<
		BrnSliderState,
		BrnSliderEvent<Event>,
		BrnSliderCommand<Event>,
		BrnSliderResult
	>({
		initial: BRN_SLIDER_INITIAL,
		update: (state, event) => nextBrnSliderState(state, event, untracked(source.context)),
		run: (command) => {
			const send = (event: BrnSliderEvent<Event>) => {
				program.send(event);
			};
			const isPress = (press: number) => brnSliderIsPress(untracked(program.state), press);
			brnRunSliderCommand(command, {
				...source.runner(),
				send,
				watchPointer: (press) => {
					brnSliderWatchPointer({ ...source.watch, isPress, send }, press);
				},
				watchTouch: (identifier, press) => {
					brnSliderWatchTouch({ ...source.watch, isPress, send }, identifier, press);
				},
			});
		},
	});
	return program;
}

export function brnSliderContextOf(
	settings: BrnSliderSettings,
	value: BrnSliderNumericValue | null,
	values: readonly number[],
	direction: BrnTextDirection,
	disabled: boolean,
): BrnSliderContext {
	return {
		value,
		values,
		min: settings.min(),
		max: settings.max(),
		step: settings.step(),
		largeStep: settings.largeStep(),
		minStepsBetweenValues: settings.minStepsBetweenValues(),
		collision: settings.thumbCollisionBehavior(),
		alignment: settings.thumbAlignment(),
		rangeDrag: settings.rangeDrag(),
		orientation: settings.orientation(),
		direction,
		inverted: settings.inverted(),
		disabled,
	};
}

export function brnSliderRenderer(): () => void {
	const changes = inject(ChangeDetectorRef);
	return () => {
		changes.detectChanges();
	};
}

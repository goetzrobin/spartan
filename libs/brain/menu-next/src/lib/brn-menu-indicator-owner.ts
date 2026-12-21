import { DestroyRef, InjectionToken, type Signal, inject, untracked } from '@angular/core';
import {
	type BrnIndicatorPresence,
	type BrnIndicatorPresenceState,
	type BrnIndicatorSurface,
	brnIndicatorPresence,
	brnProgram,
} from '@spartan-ng/brain/core';
import {
	BRN_NO_MENU_INDICATORS,
	type BrnMenuIndicatorsCommand,
	type BrnMenuIndicatorsEvent,
	type BrnMenuIndicatorsState,
	nextBrnMenuIndicatorsState,
} from './model/brn-menu-indicators-model';

export interface BrnMenuIndicatorHandle {
	readDisplay(): void;
}

export class BrnMenuIndicatorOwner {
	private readonly _program = brnProgram<
		BrnMenuIndicatorsState<BrnMenuIndicatorHandle>,
		BrnMenuIndicatorsEvent<BrnMenuIndicatorHandle>,
		BrnMenuIndicatorsCommand<BrnMenuIndicatorHandle>,
		null
	>({
		initial: BRN_NO_MENU_INDICATORS,
		update: nextBrnMenuIndicatorsState,
		run: (command) => {
			for (const indicator of command.indicators) indicator.readDisplay();
		},
	});

	public add(indicator: BrnMenuIndicatorHandle): () => void {
		this._program.send({ type: 'indicator-added', indicator });
		return () => {
			this._program.send({ type: 'indicator-removed', indicator });
		};
	}

	public checkSourceChanged(): void {
		this._program.send({ type: 'check-source-changed' });
	}
}

export interface BrnMenuIndicatorPresenceRef {
	readonly state: Signal<BrnIndicatorPresenceState>;
}

export const BRN_MENU_INDICATOR_PRESENCE = new InjectionToken<BrnMenuIndicatorPresenceRef>('BrnMenuIndicatorPresence');

export function brnMenuIndicatorPresence(
	owner: BrnMenuIndicatorOwner,
	checked: () => boolean,
	surface: BrnIndicatorSurface,
): BrnIndicatorPresence {
	const presence = brnIndicatorPresence(surface);
	const remove = owner.add({
		readDisplay: () => {
			presence.displayChanged(untracked(checked));
		},
	});
	inject(DestroyRef).onDestroy(() => {
		remove();
		presence.destroyed();
	});
	return presence;
}

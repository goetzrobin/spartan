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

export interface BrnMenuIndicatorSource {
	readonly indicators: BrnMenuIndicatorOwner;
	readonly checked: Signal<boolean>;
}

export interface BrnMenuIndicatorPresence extends Pick<BrnIndicatorPresence, 'state' | 'keepMountedChanged'> {
	/** Call from `ngOnInit`: only then may the owner ask for a display, as `checked` reads inputs. */
	attached(): void;
}

export function brnMenuIndicatorPresence(
	source: BrnMenuIndicatorSource,
	surface: BrnIndicatorSurface,
): BrnMenuIndicatorPresence {
	const presence = brnIndicatorPresence(surface);
	const destroyRef = inject(DestroyRef);
	destroyRef.onDestroy(() => {
		presence.destroyed();
	});
	return {
		state: presence.state,
		keepMountedChanged: () => {
			presence.keepMountedChanged();
		},
		attached: () => {
			presence.attached(untracked(source.checked));
			destroyRef.onDestroy(
				source.indicators.add({
					readDisplay: () => {
						presence.displayChanged(untracked(source.checked));
					},
				}),
			);
		},
	};
}

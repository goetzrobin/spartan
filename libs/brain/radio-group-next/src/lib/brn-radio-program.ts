import { DestroyRef, inject, Injectable, Injector, NgZone } from '@angular/core';
import { BRN_COMPOSITE_ROOT } from '@spartan-ng/brain/composite-next';
import { brnAfterNextRender, brnProgram, type BrnRenderScope, BrnTimeExecutor } from '@spartan-ng/brain/core';
import {
	BRN_RADIO,
	BRN_RADIO_GROUP,
	type BrnRadioButtonRef,
	type BrnRadioIndicatorRef,
	type BrnRadioPresenceRef,
	type BrnRadioProgramState,
} from './brn-radio-group-token';
import {
	brnInitialRadioState,
	type BrnRadioCommand,
	type BrnRadioEvent,
	type BrnRadioResult,
	type BrnRadioWait,
} from './model/brn-radio-model';
import { brnRadioWaitEnded, nextBrnRadioState } from './model/brn-radio-steps';

type Event = BrnRadioEvent<BrnRadioIndicatorRef, BrnRadioPresenceRef, BrnRadioButtonRef>;
type Command = BrnRadioCommand<BrnRadioIndicatorRef, BrnRadioPresenceRef, BrnRadioButtonRef>;

type BrnRadioTimeCommand =
	| { readonly type: 'after-frame'; readonly token: BrnRadioWait }
	| { readonly type: 'after-animations'; readonly element: HTMLElement | null; readonly token: BrnRadioWait };

@Injectable()
export class BrnRadioProgram {
	private readonly _injector = inject(Injector);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _renderScope: BrnRenderScope = { injector: this._injector, destroyRef: this._destroyRef };
	private readonly _composite = inject(BRN_COMPOSITE_ROOT, { optional: true });
	private readonly _group = inject(BRN_RADIO_GROUP, { optional: true });
	private readonly _program = brnProgram<BrnRadioProgramState, Event, Command, BrnRadioResult>({
		initial: brnInitialRadioState<BrnRadioIndicatorRef, BrnRadioPresenceRef, BrnRadioButtonRef>(),
		update: nextBrnRadioState,
		run: (command) => {
			this._run(command);
		},
	});
	private readonly _time: BrnTimeExecutor<BrnRadioTimeCommand> = new BrnTimeExecutor<BrnRadioTimeCommand>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			this._program.send(brnRadioWaitEnded(ended.token, ended.outcome));
		},
	});
	protected readonly _teardown = this._destroyRef.onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly state = this._program.state;
	public readonly send = this._program.send;

	private _run(command: Command): void {
		switch (command.type) {
			case 'mount-indicator': {
				command.presence.mount();
				return;
			}
			case 'unmount-indicator': {
				command.presence.unmount();
				return;
			}
			case 'sync-button': {
				command.button.sync(command.checked, command.disabled);
				return;
			}
			case 'announce-button-id': {
				command.button.idChanged();
				return;
			}
			case 'report-disabled': {
				this._group?.send({ type: 'radio-disabled', radio: this._injector.get(BRN_RADIO) });
				return;
			}
			case 'sync-tab-stop': {
				brnAfterNextRender(this._renderScope, () => this._composite?.syncTabStop());
				return;
			}
			case 'await-frame': {
				this._time.run({ type: 'after-frame', token: command.wait });
				return;
			}
			case 'await-animations': {
				brnAfterNextRender(this._renderScope, () => {
					this._time.run({
						type: 'after-animations',
						element: command.indicator?.element ?? null,
						token: command.wait,
					});
				});
				return;
			}
		}
	}
}

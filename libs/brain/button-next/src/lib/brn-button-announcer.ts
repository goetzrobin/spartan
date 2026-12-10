import { DestroyRef, DOCUMENT, inject, Injectable, NgZone } from '@angular/core';
import {
	brnMs,
	brnProgram,
	BrnTimeExecutor,
	type BrnDecision,
	type BrnTimeCommand,
	type BrnTimeEnded,
} from '@spartan-ng/brain/core';
import { brnAnnouncement, brnCreateRegion, brnRegionOf } from './brn-button-dom';
import {
	BRN_BUTTON_ANNOUNCER_INITIAL_STATE,
	nextBrnButtonAnnouncerState,
	type BrnButtonAnnouncerCommand,
	type BrnButtonAnnouncerEvent,
	type BrnButtonAnnouncerState,
} from './model/brn-button-announcer-model';

const NEW_REGION_DELAY = brnMs(100);
const ANNOUNCEMENT_LIFETIME = brnMs(7000);
const REGION = 'region';

type BrnButtonAnnouncerTimer = BrnTimeCommand<typeof REGION | HTMLElement>;

@Injectable({ providedIn: 'root' })
export class BrnButtonAnnouncer {
	private readonly _document = inject(DOCUMENT);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _time = new BrnTimeExecutor<BrnButtonAnnouncerTimer>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			this._timerFinished(ended);
		},
	});
	private readonly _program = brnProgram<
		BrnButtonAnnouncerState,
		BrnButtonAnnouncerEvent,
		BrnButtonAnnouncerCommand,
		BrnDecision
	>({
		initial: BRN_BUTTON_ANNOUNCER_INITIAL_STATE,
		update: (state, event) => nextBrnButtonAnnouncerState(state, event),
		run: (command) => {
			this._run(command);
		},
	});
	public readonly state = this._program.state;

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._program.send({ type: 'destroyed' });
		});
	}

	public announceName(id: string): void {
		this._program.send({ type: 'announce', id });
	}

	private _run(command: BrnButtonAnnouncerCommand): void {
		switch (command.type) {
			case 'create-region': {
				brnCreateRegion(this._document);
				this._time.run({ type: 'after-delay', delay: NEW_REGION_DELAY, token: REGION });
				return;
			}
			case 'append': {
				const node = brnAnnouncement(this._document, command.id);
				if (node !== null) this._time.run({ type: 'after-delay', delay: ANNOUNCEMENT_LIFETIME, token: node });
				return;
			}
			case 'remove-region': {
				brnRegionOf(this._document)?.remove();
				return;
			}
		}
	}

	private _timerFinished(ended: BrnTimeEnded<BrnButtonAnnouncerTimer>): void {
		if (ended.token === REGION) this._program.send({ type: 'region-registered' });
		else ended.token.remove();
	}
}

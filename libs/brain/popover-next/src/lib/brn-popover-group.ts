import { DestroyRef, NgZone, inject } from '@angular/core';
import { type BrnMs, type BrnTimeCommand, BrnTimeExecutor, brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverAnnouncement } from './brn-popover-behavior';
import {
	type BrnPopoverGroupCommand,
	type BrnPopoverGroupEvent,
	type BrnPopoverGroupTimer,
	brnPopoverGroupEmpty,
	brnPopoverGroupHoverOpens,
	nextBrnPopoverGroupState,
} from './model/brn-popover-group';
import type { BrnPopoverEvent } from './model/brn-popover-model';

export interface BrnPopoverGroupMember {
	send(event: BrnPopoverEvent, cause: Event | null): unknown;
}

export interface BrnPopoverGroupMembership {
	announced(announcement: BrnPopoverAnnouncement, cooldown: BrnMs): void;
	leave(): void;
}

function handOver(
	command: Extract<BrnPopoverGroupCommand<BrnPopoverGroupMember>, { type: 'hand-over' | 'drop-exit' }>,
): void {
	const sibling = command.from;
	sibling.send({ type: 'dismiss', reason: command.reason }, null);
}

function groupEvent(
	member: BrnPopoverGroupMember,
	announcement: BrnPopoverAnnouncement,
	cooldown: BrnMs,
): BrnPopoverGroupEvent<BrnPopoverGroupMember> | null {
	switch (announcement.type) {
		case 'announce-opened': {
			return { type: 'member-opened', member, cooldown };
		}
		case 'announce-closed': {
			return { type: 'member-closed', member, cooldown };
		}
		case 'announce-hidden': {
			return { type: 'member-hidden', member };
		}
		case 'announce-positioned': {
			return null;
		}
	}
}

export class BrnPopoverGroup {
	private readonly _time = new BrnTimeExecutor<BrnTimeCommand<BrnPopoverGroupTimer>>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: (ended) => {
			if (ended.outcome === 'completed') this._program.send({ type: 'window-elapsed' });
		},
	});
	private readonly _program = brnProgram({
		initial: brnPopoverGroupEmpty<BrnPopoverGroupMember>(),
		update: nextBrnPopoverGroupState<BrnPopoverGroupMember>,
		run: (command: BrnPopoverGroupCommand<BrnPopoverGroupMember>) => {
			this._run(command);
		},
	});

	public hoverOpens(cooldown: BrnMs): boolean {
		return brnPopoverGroupHoverOpens(this._program.state(), cooldown);
	}

	public join(member: BrnPopoverGroupMember): BrnPopoverGroupMembership {
		return {
			announced: (announcement, cooldown) => {
				const event = groupEvent(member, announcement, cooldown);
				if (event !== null) this._program.send(event);
			},
			leave: () => {
				this._program.send({ type: 'member-left', member });
			},
		};
	}

	private _run(command: BrnPopoverGroupCommand<BrnPopoverGroupMember>): void {
		switch (command.type) {
			case 'hand-over':
			case 'drop-exit': {
				handOver(command);
				return;
			}
			case 'start-timer': {
				this._time.run({ type: 'after-delay', delay: command.ms, token: command.timer });
				return;
			}
			case 'cancel-timer': {
				this._time.cancel(command.timer);
				return;
			}
		}
	}
}

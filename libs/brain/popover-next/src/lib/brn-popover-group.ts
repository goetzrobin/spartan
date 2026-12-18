import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverAnnouncement } from './brn-popover-behavior';
import {
	type BrnPopoverGroupCommand,
	type BrnPopoverGroupEvent,
	brnPopoverGroupEmpty,
	nextBrnPopoverGroupState,
} from './model/brn-popover-group';
import type { BrnPopoverEvent } from './model/brn-popover-model';

export interface BrnPopoverGroupMember {
	send(event: BrnPopoverEvent, cause: Event | null): unknown;
}

export interface BrnPopoverGroupMembership {
	announced(announcement: BrnPopoverAnnouncement): void;
	leave(): void;
}

function handOver(command: BrnPopoverGroupCommand<BrnPopoverGroupMember>): void {
	const sibling = command.from;
	sibling.send({ type: 'dismiss', reason: command.reason }, null);
}

function groupEvent(
	member: BrnPopoverGroupMember,
	announcement: BrnPopoverAnnouncement,
): BrnPopoverGroupEvent<BrnPopoverGroupMember> | null {
	switch (announcement.type) {
		case 'announce-opened': {
			return { type: 'member-opened', member };
		}
		case 'announce-closed': {
			return { type: 'member-closed', member };
		}
		case 'announce-hidden': {
			return null;
		}
	}
}

export class BrnPopoverGroup {
	private readonly _program = brnProgram({
		initial: brnPopoverGroupEmpty<BrnPopoverGroupMember>(),
		update: nextBrnPopoverGroupState<BrnPopoverGroupMember>,
		run: handOver,
	});

	public join(member: BrnPopoverGroupMember): BrnPopoverGroupMembership {
		return {
			announced: (announcement) => {
				const event = groupEvent(member, announcement);
				if (event !== null) this._program.send(event);
			},
			leave: () => {
				this._program.send({ type: 'member-left', member });
			},
		};
	}
}

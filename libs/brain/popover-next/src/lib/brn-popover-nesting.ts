import { InjectionToken, computed } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnPopoverChildrenEvent,
	type BrnPopoverChildrenState,
	brnPopoverChildren,
	nextBrnPopoverChildren,
} from './model/brn-popover-children';
import type { BrnPopoverCommand } from './model/brn-popover-command';
import type { BrnPopoverEvent } from './model/brn-popover-model';

export interface BrnNestedPopover {
	readonly nesting: BrnPopoverNesting;
	send(event: BrnPopoverEvent, cause: Event | null): unknown;
}

export const BRN_POPOVER_PARENT = new InjectionToken<BrnNestedPopover>('BrnPopoverParent');

export type BrnNestingCommand = Extract<BrnPopoverCommand, { type: 'release-children' | 'bubble' }>;

type BrnChildren = BrnPopoverChildrenState<BrnNestedPopover>;
type BrnChildrenEvent = BrnPopoverChildrenEvent<BrnNestedPopover>;

export class BrnPopoverNesting {
	private readonly _children = brnProgram<BrnChildren, BrnChildrenEvent, never, null>({
		initial: { kind: 'none' },
		update: nextBrnPopoverChildren,
		run: () => undefined,
	});

	public readonly hasChildren = computed(() => this._children.state().kind === 'some');

	constructor(public readonly parent: BrnNestedPopover | null) {}

	public registerChild(child: BrnNestedPopover): () => void {
		this._children.send({ type: 'child-added', child });
		return () => {
			this._children.send({ type: 'child-removed', child });
		};
	}

	public run(command: BrnNestingCommand): void {
		switch (command.type) {
			case 'release-children': {
				for (const child of brnPopoverChildren(this._children.state())) release(child, command);
				return;
			}
			case 'bubble': {
				this.parent?.send(command.event, null);
				return;
			}
		}
	}
}

function release(child: BrnNestedPopover, command: Extract<BrnNestingCommand, { type: 'release-children' }>): void {
	switch (command.as) {
		case 'parent-closed': {
			child.send({ type: 'parent-released', timing: { kind: 'now' }, release: command.release }, null);
			return;
		}
		case 'parent-item-press': {
			child.send({ type: 'parent-item-press' }, null);
			return;
		}
	}
}

import { type Signal, computed } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { type BrnHandleTarget, BrnPopoverHandle } from './brn-popover-handle';
import type { BrnNestedPopover } from './brn-popover-nesting';
import {
	type BrnPopoverLinksCommand,
	type BrnPopoverLinksEvent,
	type BrnPopoverLinksState,
	nextBrnPopoverLinks,
} from './model/brn-popover-links';

type BrnUnlink = () => void;
type BrnLinks = BrnPopoverLinksState<BrnPopoverHandle, BrnUnlink>;
type BrnLinksEvent = BrnPopoverLinksEvent<BrnPopoverHandle, BrnUnlink>;

export class BrnPopoverRelations {
	private readonly _links = brnProgram<BrnLinks, BrnLinksEvent, BrnPopoverLinksCommand<BrnUnlink>, null>({
		initial: { kind: 'apart', handle: new BrnPopoverHandle() },
		update: nextBrnPopoverLinks,
		run: (command) => {
			command.unlink();
		},
	});

	public readonly handle: Signal<BrnPopoverHandle> = computed(() => this._links.state().handle);

	public link(popover: BrnHandleTarget & BrnNestedPopover, given: BrnPopoverHandle | undefined): void {
		const handle = given ?? this.handle();
		const parent = popover.nesting.parent;
		const unlinks = [handle.attach(popover)];
		if (parent !== null) unlinks.push(parent.nesting.registerChild(popover));
		this._links.send({ type: 'linked', handle, unlinks });
	}

	public unlink(): void {
		this._links.send({ type: 'unlinked' });
	}
}

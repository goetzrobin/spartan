import { computed, DestroyRef, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type {
	BrnHoverExitCommand,
	BrnPopover,
	BrnPopoverOwnerChange,
	BrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import {
	type BrnNavigationMenuLockTarget,
	type BrnNavigationMenuScopeOwner,
	BrnNavigationMenuPointerScopes,
} from './brn-navigation-menu-pointer-scopes';
import {
	type BrnNavigationMenuLockCommand,
	brnNavigationMenuHoverOpened,
	brnNavigationMenuLockMenu,
	initialBrnNavigationMenuLock,
	nextBrnNavigationMenuLock,
} from './model/brn-navigation-menu-lock';

function lockTarget(trigger: HTMLElement): BrnNavigationMenuLockTarget {
	return { scope: trigger.closest('ul') ?? trigger.ownerDocument.body, trigger };
}

export class BrnNavigationMenuPointerLock implements BrnNavigationMenuScopeOwner {
	private readonly _scopes = inject(BrnNavigationMenuPointerScopes);
	private readonly _program = brnProgram({
		initial: initialBrnNavigationMenuLock<BrnNavigationMenuLockTarget>(),
		update: nextBrnNavigationMenuLock<BrnNavigationMenuLockTarget>,
		run: (command: BrnNavigationMenuLockCommand<BrnNavigationMenuLockTarget>) => {
			this._run(command);
		},
	});

	public readonly locked = computed(() => this._program.state().kind === 'locked');

	constructor(private readonly _popover: BrnPopover) {
		inject(DestroyRef).onDestroy(() => this._program.send({ type: 'closed' }));
	}

	public scopeTaken(): void {
		this._program.send({ type: 'scope-taken' });
	}

	public pointerOnTrigger(trigger: BrnTriggerId, element: HTMLElement): void {
		const state = this._popover.api.state();
		this._program.send({
			type: 'pointer-on-trigger',
			trigger,
			target: lockTarget(element),
			menu: brnNavigationMenuLockMenu(state),
			owner: state.kind === 'open' && state.owner.trigger === trigger,
		});
	}

	public popupEntered(): void {
		this._program.send({ type: 'popup-entered' });
	}

	public triggerPressed(): void {
		this._program.send({ type: 'trigger-pressed' });
	}

	public triggerRemoved(trigger: BrnTriggerId): void {
		this._program.send({ type: 'trigger-removed', trigger });
	}

	public hoverExit(command: BrnHoverExitCommand): void {
		if (command.type === 'stop-hover-exit-tracking') this._program.send({ type: 'traversal-ended' });
	}

	public ownerChanged(change: BrnPopoverOwnerChange): void {
		switch (change.kind) {
			case 'moved':
			case 'renamed': {
				const element = this._popover.parts.triggerElement(change.to);
				if (element !== null && brnNavigationMenuHoverOpened(this._popover.api.state())) {
					this._program.send({ type: 'hover-opened', trigger: change.to, target: lockTarget(element) });
				}
				return;
			}
			case 'unowned-open': {
				return;
			}
			case 'closing':
			case 'closed': {
				this._program.send({ type: 'closed' });
				return;
			}
		}
	}

	private _run(command: BrnNavigationMenuLockCommand<BrnNavigationMenuLockTarget>): void {
		switch (command.type) {
			case 'block-pointer': {
				this._scopes.claim(this, command.target);
				return;
			}
			case 'restore-pointer': {
				this._scopes.release(this, command.target);
				return;
			}
		}
	}
}

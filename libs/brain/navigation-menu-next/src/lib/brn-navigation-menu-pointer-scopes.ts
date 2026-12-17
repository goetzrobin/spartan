import { Injectable } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnNavigationMenuScopesCommand,
	initialBrnNavigationMenuScopes,
	nextBrnNavigationMenuScopes,
} from './model/brn-navigation-menu-scopes';

export interface BrnNavigationMenuLockTarget {
	readonly scope: HTMLElement;
	readonly trigger: HTMLElement;
}

export interface BrnNavigationMenuScopeOwner {
	scopeTaken(): void;
}

function runScope(
	command: BrnNavigationMenuScopesCommand<BrnNavigationMenuScopeOwner, BrnNavigationMenuLockTarget>,
): void {
	switch (command.type) {
		case 'block-pointer': {
			command.target.scope.style.pointerEvents = 'none';
			command.target.trigger.style.pointerEvents = 'auto';
			return;
		}
		case 'restore-pointer': {
			command.target.scope.style.removeProperty('pointer-events');
			command.target.trigger.style.removeProperty('pointer-events');
			return;
		}
		case 'scope-taken': {
			command.owner.scopeTaken();
			return;
		}
	}
}

@Injectable({ providedIn: 'root' })
export class BrnNavigationMenuPointerScopes {
	private readonly _program = brnProgram({
		initial: initialBrnNavigationMenuScopes<HTMLElement, BrnNavigationMenuScopeOwner, BrnNavigationMenuLockTarget>(),
		update: nextBrnNavigationMenuScopes<HTMLElement, BrnNavigationMenuScopeOwner, BrnNavigationMenuLockTarget>,
		run: runScope,
	});

	public claim(owner: BrnNavigationMenuScopeOwner, target: BrnNavigationMenuLockTarget): void {
		this._program.send({ type: 'claim', claim: { scope: target.scope, owner, target } });
	}

	public release(owner: BrnNavigationMenuScopeOwner, target: BrnNavigationMenuLockTarget): void {
		this._program.send({ type: 'release', scope: target.scope, owner });
	}
}

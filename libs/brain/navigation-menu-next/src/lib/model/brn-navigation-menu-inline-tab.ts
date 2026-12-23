export type BrnNavigationMenuReach<P> = { readonly kind: 'reachable' } | { readonly kind: 'passed'; readonly panel: P };

export type BrnNavigationMenuReachEvent<P> =
	| { readonly type: 'panel-passed'; readonly panel: P }
	| { readonly type: 'panel-reentered' }
	| { readonly type: 'owner-focused' }
	| { readonly type: 'focus-left-menu' };

export interface BrnNavigationMenuReachCommand {
	readonly type: 'focus-panel-end';
}

export interface BrnNavigationMenuReachStep<P> {
	readonly state: BrnNavigationMenuReach<P>;
	readonly commands: readonly BrnNavigationMenuReachCommand[];
	readonly result: null;
}

export function initialBrnNavigationMenuReach<P>(): BrnNavigationMenuReach<P> {
	return { kind: 'reachable' };
}

export function nextBrnNavigationMenuReach<P>(
	_state: BrnNavigationMenuReach<P>,
	event: BrnNavigationMenuReachEvent<P>,
): BrnNavigationMenuReachStep<P> {
	switch (event.type) {
		case 'panel-passed': {
			return { state: { kind: 'passed', panel: event.panel }, commands: [], result: null };
		}
		case 'panel-reentered': {
			return { state: initialBrnNavigationMenuReach(), commands: [{ type: 'focus-panel-end' }], result: null };
		}
		case 'owner-focused':
		case 'focus-left-menu': {
			return { state: initialBrnNavigationMenuReach(), commands: [], result: null };
		}
	}
}

export interface BrnNavigationMenuInlineTabQuery<E> {
	readonly from: E;
	readonly shift: boolean;
	readonly owner: E;
	readonly panel: readonly E[];
	readonly between: readonly E[];
}

export type BrnNavigationMenuInlineTab<E> =
	| { readonly kind: 'browser' }
	| { readonly kind: 'focus'; readonly target: E }
	| { readonly kind: 'pass'; readonly target: E }
	| { readonly kind: 'reenter' };

export function brnNavigationMenuInlineTab<E>(
	query: BrnNavigationMenuInlineTabQuery<E>,
): BrnNavigationMenuInlineTab<E> {
	const { from, shift, owner, panel, between } = query;
	const [afterOwner] = between;
	const [first] = panel;
	if (!shift && from === owner && first !== undefined) return { kind: 'focus', target: first };
	if (!shift && first !== undefined && from === panel.at(-1) && afterOwner !== undefined) {
		return { kind: 'pass', target: afterOwner };
	}
	if (shift && first !== undefined && from === first) return { kind: 'focus', target: owner };
	if (shift && afterOwner !== undefined && from === afterOwner) return { kind: 'reenter' };
	return { kind: 'browser' };
}

export interface BrnNavigationMenuScopeClaim<S, O, T> {
	readonly scope: S;
	readonly owner: O;
	readonly target: T;
}

export interface BrnNavigationMenuScopesState<S, O, T> {
	readonly kind: 'scopes';
	readonly claims: readonly BrnNavigationMenuScopeClaim<S, O, T>[];
}

export type BrnNavigationMenuScopesEvent<S, O, T> =
	| { readonly type: 'claim'; readonly claim: BrnNavigationMenuScopeClaim<S, O, T> }
	| { readonly type: 'release'; readonly scope: S; readonly owner: O };

export type BrnNavigationMenuScopesOutsideEvent = never;

export type BrnNavigationMenuScopesCommand<O, T> =
	| { readonly type: 'block-pointer'; readonly target: T }
	| { readonly type: 'restore-pointer'; readonly target: T }
	| { readonly type: 'scope-taken'; readonly owner: O };

export interface BrnNavigationMenuScopesStep<S, O, T> {
	readonly state: BrnNavigationMenuScopesState<S, O, T>;
	readonly commands: readonly BrnNavigationMenuScopesCommand<O, T>[];
	readonly result: null;
}

export function initialBrnNavigationMenuScopes<S, O, T>(): BrnNavigationMenuScopesState<S, O, T> {
	return { kind: 'scopes', claims: [] };
}

function without<S, O, T>(
	state: BrnNavigationMenuScopesState<S, O, T>,
	held: BrnNavigationMenuScopeClaim<S, O, T>,
): BrnNavigationMenuScopesState<S, O, T> {
	return { kind: 'scopes', claims: state.claims.filter((claim) => claim !== held) };
}

function claimScope<S, O, T>(
	state: BrnNavigationMenuScopesState<S, O, T>,
	claim: BrnNavigationMenuScopeClaim<S, O, T>,
): BrnNavigationMenuScopesStep<S, O, T> {
	const held = state.claims.find((existing) => existing.scope === claim.scope);
	const block: BrnNavigationMenuScopesCommand<O, T> = { type: 'block-pointer', target: claim.target };
	if (held === undefined) {
		return { state: { kind: 'scopes', claims: [...state.claims, claim] }, commands: [block], result: null };
	}
	const claims = [...without(state, held).claims, claim];
	const restore: BrnNavigationMenuScopesCommand<O, T> = { type: 'restore-pointer', target: held.target };
	const commands: readonly BrnNavigationMenuScopesCommand<O, T>[] =
		held.owner === claim.owner ? [restore, block] : [restore, { type: 'scope-taken', owner: held.owner }, block];
	return { state: { kind: 'scopes', claims }, commands, result: null };
}

function releaseScope<S, O, T>(
	state: BrnNavigationMenuScopesState<S, O, T>,
	scope: S,
	owner: O,
): BrnNavigationMenuScopesStep<S, O, T> {
	const held = state.claims.find((claim) => claim.scope === scope && claim.owner === owner);
	if (held === undefined) return { state, commands: [], result: null };
	return { state: without(state, held), commands: [{ type: 'restore-pointer', target: held.target }], result: null };
}

export function nextBrnNavigationMenuScopes<S, O, T>(
	state: BrnNavigationMenuScopesState<S, O, T>,
	event: BrnNavigationMenuScopesEvent<S, O, T>,
): BrnNavigationMenuScopesStep<S, O, T> {
	switch (event.type) {
		case 'claim': {
			return claimScope(state, event.claim);
		}
		case 'release': {
			return releaseScope(state, event.scope, event.owner);
		}
	}
}

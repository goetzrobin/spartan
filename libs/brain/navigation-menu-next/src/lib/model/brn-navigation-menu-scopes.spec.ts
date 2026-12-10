import {
	type BrnNavigationMenuScopeClaim,
	type BrnNavigationMenuScopesEvent,
	type BrnNavigationMenuScopesState,
	type BrnNavigationMenuScopesStep,
	initialBrnNavigationMenuScopes,
	nextBrnNavigationMenuScopes,
} from './brn-navigation-menu-scopes';

type Scope = 'body' | 'list';
type Owner = 'menu-a' | 'menu-b';
type Target = 'a-on-body' | 'b-on-body' | 'a-on-list' | 'a-on-body-again';
type Claim = BrnNavigationMenuScopeClaim<Scope, Owner, Target>;
type State = BrnNavigationMenuScopesState<Scope, Owner, Target>;
type Event = BrnNavigationMenuScopesEvent<Scope, Owner, Target>;
type Step = BrnNavigationMenuScopesStep<Scope, Owner, Target>;

const aOnBody: Claim = { scope: 'body', owner: 'menu-a', target: 'a-on-body' };
const aOnBodyAgain: Claim = { scope: 'body', owner: 'menu-a', target: 'a-on-body-again' };
const bOnBody: Claim = { scope: 'body', owner: 'menu-b', target: 'b-on-body' };
const aOnList: Claim = { scope: 'list', owner: 'menu-a', target: 'a-on-list' };

const held = (...claims: Claim[]): State => ({ kind: 'scopes', claims });
const none = held();
const same = (state: State): Step => ({ state, commands: [], result: null });
const block = (target: Target) => ({ type: 'block-pointer' as const, target });
const restore = (target: Target) => ({ type: 'restore-pointer' as const, target });
const claim = (value: Claim): Event => ({ type: 'claim', claim: value });
const release = (scope: Scope, owner: Owner): Event => ({ type: 'release', scope, owner });

const table: readonly [string, string, State, Event, Step][] = [
	[
		'a free scope is blocked for its first owner',
		'free×claim',
		none,
		claim(aOnBody),
		{ state: held(aOnBody), commands: [block('a-on-body')], result: null },
	],
	['releasing a free scope changes nothing', 'free×release', none, release('body', 'menu-a'), same(none)],
	[
		'claiming another scope leaves the held one alone',
		'other-scope×claim',
		held(aOnList),
		claim(bOnBody),
		{ state: held(aOnList, bOnBody), commands: [block('b-on-body')], result: null },
	],
	[
		'releasing another scope leaves the held one alone',
		'other-scope×release',
		held(aOnList),
		release('body', 'menu-a'),
		same(held(aOnList)),
	],
	[
		'the owner claiming its scope again restores its old target before blocking the new one',
		'own×claim',
		held(aOnBody),
		claim(aOnBodyAgain),
		{ state: held(aOnBodyAgain), commands: [restore('a-on-body'), block('a-on-body-again')], result: null },
	],
	[
		'the owner releasing its scope restores it',
		'own×release',
		held(aOnBody),
		release('body', 'menu-a'),
		{ state: none, commands: [restore('a-on-body')], result: null },
	],
	[
		'another owner takes the scope over: the old owner is restored and told, then the new one blocks',
		'taken×claim',
		held(aOnBody),
		claim(bOnBody),
		{
			state: held(bOnBody),
			commands: [restore('a-on-body'), { type: 'scope-taken', owner: 'menu-a' }, block('b-on-body')],
			result: null,
		},
	],
	[
		'an owner that lost the scope cannot release the one that took it',
		'taken×release',
		held(bOnBody),
		release('body', 'menu-a'),
		same(held(bOnBody)),
	],
];

describe('nextBrnNavigationMenuScopes', () => {
	it('starts with no claims', () => {
		expect(initialBrnNavigationMenuScopes()).toEqual({ kind: 'scopes', claims: [] });
	});

	it.each(table)('%s', (_name, _pair, state, event, expected) => {
		expect(nextBrnNavigationMenuScopes(state, event)).toEqual(expected);
	});

	it('has a row for every kind of scope holder and event', () => {
		const pairs = table.map(([, pair]) => pair).sort();
		const holders = ['free', 'other-scope', 'own', 'taken'];
		expect(pairs).toEqual(holders.flatMap((holder) => ['claim', 'release'].map((type) => `${holder}×${type}`)).sort());
	});

	it('labels every row with the holder it starts from', () => {
		const holder = (state: State, event: Event): string => {
			const scope = event.type === 'claim' ? event.claim.scope : event.scope;
			const owner = event.type === 'claim' ? event.claim.owner : event.owner;
			const current = state.claims.find((value) => value.scope === scope);
			if (current === undefined) return state.claims.length === 0 ? 'free' : 'other-scope';
			return current.owner === owner ? 'own' : 'taken';
		};
		expect(table.map(([, pair, state, event]) => [pair, `${holder(state, event)}×${event.type}`])).toEqual(
			table.map(([, pair]) => [pair, pair]),
		);
	});
});

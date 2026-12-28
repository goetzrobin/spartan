import { type BrnTriggerId, toBrnTriggerId } from './brn-popover-model';
import {
	type BrnTriggerCellClick,
	type BrnTriggerCellCommand,
	type BrnTriggerCellEvent,
	type BrnTriggerCellState,
	type BrnTriggerLink,
	brnInitialTriggerCell,
	brnTriggerCellId,
	brnTriggerCellOwner,
	nextBrnTriggerCell,
} from './brn-popover-trigger-cell';

type Owner = { readonly name: string };
type Link = { readonly for: BrnTriggerId };
type State = BrnTriggerCellState<Owner, Link>;
type Event = BrnTriggerCellEvent<Owner, Link>;
type Command = BrnTriggerCellCommand<Owner, Link>;

const owner: Owner = { name: 'owner' };
const other: Owner = { name: 'other' };
const a = toBrnTriggerId('a');
const b = toBrnTriggerId('b');
const linkA: Link = { for: a };
const linkB: Link = { for: b };

const at = (registration: BrnTriggerLink<Owner, Link>): State => ({ registration, lastInput: 'touch', press: 'none' });
const unregistered = at({ kind: 'unregistered' });
const registeringA = at({ kind: 'registering', owner, id: a, namedBy: 'trigger' });
const registeringB = at({ kind: 'registering', owner, id: b, namedBy: 'trigger' });
const registeringAByOwner = at({ kind: 'registering', owner, id: a, namedBy: 'owner' });
const registeringBByOwner = at({ kind: 'registering', owner, id: b, namedBy: 'owner' });
const registeredA = at({ kind: 'registered', owner, id: a, link: linkA });
const registeredB = at({ kind: 'registered', owner, id: b, link: linkB });

const events = {
	register: { type: 'register', owner: other, id: b },
	'linked/same-id': { type: 'linked', id: a, link: linkA },
	'linked/other-id': { type: 'linked', id: b, link: linkB },
	'rename/new-id': { type: 'rename', id: b, by: 'trigger' },
	'rename/by-owner': { type: 'rename', id: b, by: 'owner' },
	'rename/same-id': { type: 'rename', id: a, by: 'owner' },
	'payload-changed': { type: 'payload-changed' },
	unregister: { type: 'unregister' },
	'pointer-down': { type: 'pointer-down', input: 'pen' },
	'virtual-press': { type: 'virtual-press' },
	'key-down': { type: 'key-down' },
	clicked: { type: 'clicked' },
} satisfies Record<string, Event>;

type Column = keyof typeof events;
type Outcome = readonly [State, readonly Command[], BrnTriggerCellClick?];

const virtual = (state: State): State => ({ ...state, lastInput: 'keyboard', press: 'virtual' });
const registeredVirtual = virtual(registeredA);

const states = {
	unregistered,
	registering: registeringA,
	'registering/by-owner': registeringAByOwner,
	registered: registeredA,
	'registered/virtual': registeredVirtual,
} satisfies Record<BrnTriggerLink<Owner, Link>['kind'] | 'registering/by-owner' | 'registered/virtual', State>;

const pen = (state: State): State => ({ ...state, lastInput: 'pen', press: 'none' });

const table: Record<keyof typeof states, Record<Column, Outcome>> = {
	unregistered: {
		register: [
			at({ kind: 'registering', owner: other, id: b, namedBy: 'trigger' }),
			[{ type: 'link', owner: other, id: b }],
		],
		'linked/same-id': [unregistered, [{ type: 'unlink', link: linkA }]],
		'linked/other-id': [unregistered, [{ type: 'unlink', link: linkB }]],
		'rename/new-id': [unregistered, []],
		'rename/by-owner': [unregistered, []],
		'rename/same-id': [unregistered, []],
		'payload-changed': [unregistered, []],
		unregister: [unregistered, []],
		'pointer-down': [pen(unregistered), []],
		'virtual-press': [virtual(unregistered), []],
		'key-down': [unregistered, []],
		clicked: [unregistered, [], 'free'],
	},
	registering: {
		register: [registeringA, []],
		'linked/same-id': [registeredA, []],
		'linked/other-id': [registeringA, [{ type: 'relink', link: linkB, id: a, by: 'trigger' }]],
		'rename/new-id': [registeringB, []],
		'rename/by-owner': [registeringBByOwner, []],
		'rename/same-id': [registeringA, []],
		'payload-changed': [registeringA, []],
		unregister: [unregistered, []],
		'pointer-down': [pen(registeringA), []],
		'virtual-press': [virtual(registeringA), []],
		'key-down': [registeringA, []],
		clicked: [registeringA, [], 'free'],
	},
	'registering/by-owner': {
		register: [registeringAByOwner, []],
		'linked/same-id': [registeredA, []],
		'linked/other-id': [registeringAByOwner, [{ type: 'relink', link: linkB, id: a, by: 'owner' }]],
		'rename/new-id': [registeringB, []],
		'rename/by-owner': [registeringBByOwner, []],
		'rename/same-id': [registeringAByOwner, []],
		'payload-changed': [registeringAByOwner, []],
		unregister: [unregistered, []],
		'pointer-down': [pen(registeringAByOwner), []],
		'virtual-press': [virtual(registeringAByOwner), []],
		'key-down': [registeringAByOwner, []],
		clicked: [registeringAByOwner, [], 'free'],
	},
	registered: {
		register: [registeredA, []],
		'linked/same-id': [registeredA, [{ type: 'unlink', link: linkA }]],
		'linked/other-id': [registeredA, [{ type: 'unlink', link: linkB }]],
		'rename/new-id': [registeringB, [{ type: 'relink', link: linkA, id: b, by: 'trigger' }]],
		'rename/by-owner': [registeringBByOwner, [{ type: 'relink', link: linkA, id: b, by: 'owner' }]],
		'rename/same-id': [registeredA, []],
		'payload-changed': [registeredA, [{ type: 'notify-payload', link: linkA }]],
		unregister: [unregistered, [{ type: 'unlink', link: linkA }]],
		'pointer-down': [pen(registeredA), []],
		'virtual-press': [virtual(registeredA), []],
		'key-down': [registeredA, []],
		clicked: [registeredA, [], 'free'],
	},
	'registered/virtual': {
		register: [registeredVirtual, []],
		'linked/same-id': [registeredVirtual, [{ type: 'unlink', link: linkA }]],
		'linked/other-id': [registeredVirtual, [{ type: 'unlink', link: linkB }]],
		'rename/new-id': [virtual(registeringB), [{ type: 'relink', link: linkA, id: b, by: 'trigger' }]],
		'rename/by-owner': [virtual(registeringBByOwner), [{ type: 'relink', link: linkA, id: b, by: 'owner' }]],
		'rename/same-id': [registeredVirtual, []],
		'payload-changed': [registeredVirtual, [{ type: 'notify-payload', link: linkA }]],
		unregister: [virtual(unregistered), [{ type: 'unlink', link: linkA }]],
		'pointer-down': [pen(registeredA), []],
		'virtual-press': [registeredVirtual, []],
		'key-down': [{ ...registeredVirtual, press: 'none' }, []],
		clicked: [{ ...registeredVirtual, press: 'none' }, [], 'consumed'],
	},
};

const rows = Object.entries(table).flatMap(([kind, columns]) =>
	Object.entries(columns).map(([column, outcome]) => ({ kind, column, outcome })),
);

describe('nextBrnTriggerCell', () => {
	it.each(rows)('$kind x $column', ({ kind, column, outcome }) => {
		const state = states[kind as keyof typeof states];
		const [expected, commands, result = 'free'] = outcome;
		expect(nextBrnTriggerCell(state, events[column as Column])).toEqual({ state: expected, commands, result });
	});

	it('has one outcome for every state kind and event variant', () => {
		const columns = Object.keys(events).sort();
		expect(Object.keys(table).sort()).toEqual(Object.keys(states).sort());
		for (const row of Object.values(table)) expect(Object.keys(row).sort()).toEqual(columns);
		const types: Record<Event['type'], true> = {
			register: true,
			linked: true,
			rename: true,
			'payload-changed': true,
			unregister: true,
			'pointer-down': true,
			'virtual-press': true,
			'key-down': true,
			clicked: true,
		};
		expect(new Set(Object.values(events).map((event) => event.type))).toEqual(new Set(Object.keys(types)));
	});

	it('keeps the same state object when nothing changes', () => {
		expect(nextBrnTriggerCell(registeredA, events['rename/same-id']).state).toBe(registeredA);
		expect(nextBrnTriggerCell(unregistered, events.unregister).state).toBe(unregistered);
	});

	it('starts unregistered, with a mouse as the last input', () => {
		expect(brnInitialTriggerCell<Owner, Link>()).toEqual({
			registration: { kind: 'unregistered' },
			lastInput: 'mouse',
			press: 'none',
		});
	});

	it('reads the owner and the id while registering and once registered, and null before', () => {
		expect([brnTriggerCellOwner(unregistered), brnTriggerCellId(unregistered)]).toEqual([null, null]);
		expect([brnTriggerCellOwner(registeringB), brnTriggerCellId(registeringB)]).toEqual([owner, b]);
		expect([brnTriggerCellOwner(registeredB), brnTriggerCellId(registeredB)]).toEqual([owner, b]);
	});

	it('registers, renames and unregisters through a run of events, releasing every link it was given', () => {
		const sequence: readonly Event[] = [
			{ type: 'pointer-down', input: 'touch' },
			{ type: 'register', owner, id: a },
			{ type: 'linked', id: a, link: linkA },
			{ type: 'rename', id: b, by: 'trigger' },
			{ type: 'linked', id: b, link: linkB },
			{ type: 'unregister' },
		];
		const run = sequence.reduce<{ state: State; commands: Command[] }>(
			(acc, event) => {
				const next = nextBrnTriggerCell(acc.state, event);
				return { state: next.state, commands: [...acc.commands, ...next.commands] };
			},
			{ state: brnInitialTriggerCell(), commands: [] },
		);
		expect(run.state).toEqual(unregistered);
		expect(run.commands).toEqual([
			{ type: 'link', owner, id: a },
			{ type: 'relink', link: linkA, id: b, by: 'trigger' },
			{ type: 'unlink', link: linkB },
		]);
	});
});

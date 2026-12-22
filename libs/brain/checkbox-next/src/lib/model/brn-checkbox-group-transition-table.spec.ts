import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type {
	BrnCheckboxGroupContext,
	BrnCheckboxGroupEvent,
	BrnCheckboxGroupMemberFacts,
	BrnCheckboxGroupState,
} from './brn-checkbox-group-model';
import { brnInitialCheckboxGroupState } from './brn-checkbox-group-model';
import { nextBrnCheckboxGroupState } from './brn-checkbox-group-steps';
import {
	brnCheckboxGroupControls,
	brnCheckboxGroupDisabledValues,
	brnCheckboxGroupMarks,
	brnCheckboxGroupMembers,
	brnCheckboxGroupParent,
	brnCheckboxGroupParentChange,
} from './brn-checkbox-group-views';

type Member = 'A' | 'B' | 'C' | 'P';
type State = BrnCheckboxGroupState<Member, string>;
type Event = BrnCheckboxGroupEvent<Member, string>;

const facts: Record<Member, BrnCheckboxGroupMemberFacts> = {
	A: { value: 'a', child: true, disabled: false, id: 'id-a' },
	B: { value: 'b', child: true, disabled: false, id: 'id-b' },
	C: { value: 'c', child: true, disabled: true, id: 'id-c' },
	P: { value: null, child: false, disabled: false, id: 'id-p' },
};

function contextOf(value: readonly string[], disabled = false): BrnCheckboxGroupContext<Member> {
	return { value, disabled, allValues: ['a', 'b', 'c'], facts: (member) => facts[member] };
}

const members: readonly Member[] = ['P', 'A', 'B', 'C'];
const live = {
	kind: 'live',
	last: { kind: 'none' },
	pending: { kind: 'none' },
	proposals: 0,
	members,
	focused: null,
} as const satisfies State;

function asked(): void {
	return undefined;
}

const PENDING_ID = 1;
const STALE_ID = 7;

const asking = {
	kind: 'asked',
	id: PENDING_ID,
	change: { proposed: ['a', 'b'], mixed: ['a'], origin: { kind: 'parent', from: ['a'] } },
	waiting: [],
} as const;

const changed = {
	kind: 'changed',
	id: PENDING_ID,
	proposed: [],
	mixed: ['a'],
	origin: { kind: 'parent', from: ['a'] },
	stored: { kind: 'unset' },
} as const;

const starts = {
	live,
	'live/changed': { ...live, last: changed },
	'live/stored': { ...live, last: { ...changed, stored: { kind: 'set', value: [] } } },
	'live/stored/child': {
		...live,
		last: { ...changed, proposed: ['a'], origin: { kind: 'child' }, stored: { kind: 'set', value: ['a'] } },
	},
	'live/stored/reverted': { ...live, last: { ...changed, stored: { kind: 'set', value: ['a'] } } },
	'live/pending': { ...live, proposals: PENDING_ID, pending: asking },
	'live/pending/waiting': {
		...live,
		proposals: PENDING_ID,
		pending: {
			...asking,
			waiting: [
				{ type: 'child-toggled', value: 'a', checked: true, cause: 'key', settle: asked },
				{ type: 'parent-toggled', forced: false, cause: 'key', settle: asked },
				{ type: 'child-toggled', value: 'b', checked: true, cause: 'key', settle: asked },
			],
		},
	},
	'live/bare': { ...live, members: [] },
	'live/focused': { ...live, focused: 'A' },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, State>;

interface Column {
	readonly event: Event;
	readonly value: readonly string[];
	readonly disabled: boolean;
}

const columns = {
	'member-added': { event: { type: 'member-added', member: 'A' }, value: [], disabled: false },
	'member-added/group-disabled': { event: { type: 'member-added', member: 'A' }, value: [], disabled: true },
	'member-removed': { event: { type: 'member-removed', member: 'A' }, value: [], disabled: false },
	'child-toggled': {
		event: { type: 'child-toggled', value: 'b', checked: true, cause: 'click', settle: asked },
		value: ['a'],
		disabled: false,
	},
	'child-toggled/off': {
		event: { type: 'child-toggled', value: 'a', checked: false, cause: 'click', settle: asked },
		value: ['a'],
		disabled: false,
	},
	'child-toggled/already': {
		event: { type: 'child-toggled', value: 'a', checked: true, cause: 'click', settle: asked },
		value: ['a'],
		disabled: false,
	},
	'parent-toggled': {
		event: { type: 'parent-toggled', forced: false, cause: 'click', settle: asked },
		value: ['a'],
		disabled: false,
	},
	'parent-toggled/none': {
		event: { type: 'parent-toggled', forced: false, cause: 'key', settle: asked },
		value: [],
		disabled: false,
	},
	'parent-toggled/forced': {
		event: { type: 'parent-toggled', forced: true, cause: 'key', settle: asked },
		value: [],
		disabled: false,
	},
	'change-settled': {
		event: { type: 'change-settled', id: PENDING_ID, outcome: 'emitted' },
		value: ['a', 'b'],
		disabled: false,
	},
	'change-settled/refused': {
		event: { type: 'change-settled', id: PENDING_ID, outcome: 'refused' },
		value: ['a'],
		disabled: false,
	},
	'change-settled/repeated': {
		event: { type: 'change-settled', id: PENDING_ID, outcome: 'repeated' },
		value: ['a'],
		disabled: false,
	},
	'change-settled/equal': {
		event: { type: 'change-settled', id: PENDING_ID, outcome: 'equal' },
		value: ['a'],
		disabled: false,
	},
	'change-settled/failed': {
		event: { type: 'change-settled', id: PENDING_ID, outcome: 'failed' },
		value: ['a', 'b'],
		disabled: false,
	},
	'change-settled/destroyed': {
		event: { type: 'change-settled', id: PENDING_ID, outcome: 'destroyed' },
		value: ['a'],
		disabled: false,
	},
	'change-settled/stale': {
		event: { type: 'change-settled', id: STALE_ID, outcome: 'emitted' },
		value: ['c'],
		disabled: false,
	},
	'change-rendered': { event: { type: 'change-rendered', id: PENDING_ID }, value: ['b'], disabled: false },
	'change-rendered/stale': { event: { type: 'change-rendered', id: STALE_ID }, value: ['b'], disabled: false },
	'display-changed': { event: { type: 'display-changed' }, value: ['a'], disabled: false },
	'disabled-changed': { event: { type: 'disabled-changed', disabled: true }, value: ['a'], disabled: false },
	'member-focused': { event: { type: 'member-focused', member: 'A' }, value: ['a'], disabled: false },
	'member-blurred': { event: { type: 'member-blurred', member: 'A' }, value: ['a'], disabled: false },
	'member-blurred/other': { event: { type: 'member-blurred', member: 'B' }, value: ['a'], disabled: false },
	'member-disabled-changed': {
		event: { type: 'member-disabled-changed', member: 'A', disabled: true },
		value: ['a'],
		disabled: false,
	},
	'member-disabled-changed/enabled': {
		event: { type: 'member-disabled-changed', member: 'A', disabled: false },
		value: ['a'],
		disabled: false,
	},
	'member-disabled-changed/other': {
		event: { type: 'member-disabled-changed', member: 'B', disabled: true },
		value: ['a'],
		disabled: false,
	},
	destroyed: { event: { type: 'destroyed' }, value: ['a'], disabled: false },
} satisfies Record<string, Column>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'member-added': 'same | []',
		'member-added/group-disabled': 'same | []',
		'member-removed': 'live | {"members":["P","B","C"]} | []',
		'child-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a","b"],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'child-toggled/off':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":[],"mixed":[],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":[],"cause":"click"}]',
		'child-toggled/already': 'same | [{"type":"refuse-member"}]',
		'parent-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'parent-toggled/none':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'parent-toggled/forced':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'change-settled': 'same | []',
		'change-settled/refused': 'same | []',
		'change-settled/repeated': 'same | []',
		'change-settled/equal': 'same | []',
		'change-settled/failed': 'same | []',
		'change-settled/destroyed': 'same | []',
		'change-settled/stale': 'same | []',
		'change-rendered': 'same | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | [{"type":"notify-members","members":["P","A","B","C"]}]',
		'disabled-changed': 'same | [{"type":"notify-members-disabled","members":["P","A","B","C"],"disabled":true}]',
		'member-focused': 'live/focused | {"focused":"A"} | []',
		'member-blurred': 'same | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'same | []',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/changed': {
		'member-added': 'same | []',
		'member-added/group-disabled': 'same | []',
		'member-removed': 'live/changed | {"members":["P","B","C"]} | []',
		'child-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a","b"],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'child-toggled/off':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":[],"mixed":[],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":[],"cause":"click"}]',
		'child-toggled/already': 'same | [{"type":"refuse-member"}]',
		'parent-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'parent-toggled/none':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'parent-toggled/forced':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'change-settled': 'same | []',
		'change-settled/refused': 'same | []',
		'change-settled/repeated': 'same | []',
		'change-settled/equal': 'same | []',
		'change-settled/failed': 'same | []',
		'change-settled/destroyed': 'same | []',
		'change-settled/stale': 'same | []',
		'change-rendered':
			'live/stored | {"last":{"kind":"changed","id":1,"proposed":[],"mixed":["a"],"origin":{"kind":"parent","from":["a"]},"stored":{"kind":"set","value":["b"]}}} | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | [{"type":"notify-members","members":["P","A","B","C"]}]',
		'disabled-changed': 'same | [{"type":"notify-members-disabled","members":["P","A","B","C"],"disabled":true}]',
		'member-focused': 'live/focused | {"focused":"A"} | []',
		'member-blurred': 'same | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'same | []',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/stored': {
		'member-added': 'same | []',
		'member-added/group-disabled': 'same | []',
		'member-removed': 'live/stored | {"members":["P","B","C"]} | []',
		'child-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a","b"],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'child-toggled/off':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":[],"mixed":[],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":[],"cause":"click"}]',
		'child-toggled/already': 'same | [{"type":"refuse-member"}]',
		'parent-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'parent-toggled/none':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a"],"mixed":["a"],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a"],"cause":"key"}]',
		'parent-toggled/forced':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'change-settled': 'same | []',
		'change-settled/refused': 'same | []',
		'change-settled/repeated': 'same | []',
		'change-settled/equal': 'same | []',
		'change-settled/failed': 'same | []',
		'change-settled/destroyed': 'same | []',
		'change-settled/stale': 'same | []',
		'change-rendered': 'same | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | [{"type":"notify-members","members":["P","A","B","C"]}]',
		'disabled-changed': 'same | [{"type":"notify-members-disabled","members":["P","A","B","C"],"disabled":true}]',
		'member-focused': 'live/focused | {"focused":"A"} | []',
		'member-blurred': 'same | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'same | []',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/stored/child': {
		'member-added': 'same | []',
		'member-added/group-disabled': 'same | []',
		'member-removed': 'live/stored/child | {"members":["P","B","C"]} | []',
		'child-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a","b"],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'child-toggled/off':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":[],"mixed":[],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":[],"cause":"click"}]',
		'child-toggled/already': 'same | [{"type":"refuse-member"}]',
		'parent-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'parent-toggled/none':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'parent-toggled/forced':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'change-settled': 'same | []',
		'change-settled/refused': 'same | []',
		'change-settled/repeated': 'same | []',
		'change-settled/equal': 'same | []',
		'change-settled/failed': 'same | []',
		'change-settled/destroyed': 'same | []',
		'change-settled/stale': 'same | []',
		'change-rendered': 'same | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | [{"type":"notify-members","members":["P","A","B","C"]}]',
		'disabled-changed': 'same | [{"type":"notify-members-disabled","members":["P","A","B","C"],"disabled":true}]',
		'member-focused': 'live/focused | {"focused":"A"} | []',
		'member-blurred': 'same | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'same | []',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/stored/reverted': {
		'member-added': 'same | []',
		'member-added/group-disabled': 'same | []',
		'member-removed': 'live/stored/reverted | {"members":["P","B","C"]} | []',
		'child-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a","b"],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'child-toggled/off':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":[],"mixed":[],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":[],"cause":"click"}]',
		'child-toggled/already': 'same | [{"type":"refuse-member"}]',
		'parent-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'parent-toggled/none':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a"],"mixed":["a"],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a"],"cause":"key"}]',
		'parent-toggled/forced':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'change-settled': 'same | []',
		'change-settled/refused': 'same | []',
		'change-settled/repeated': 'same | []',
		'change-settled/equal': 'same | []',
		'change-settled/failed': 'same | []',
		'change-settled/destroyed': 'same | []',
		'change-settled/stale': 'same | []',
		'change-rendered': 'same | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | [{"type":"notify-members","members":["P","A","B","C"]}]',
		'disabled-changed': 'same | [{"type":"notify-members-disabled","members":["P","A","B","C"],"disabled":true}]',
		'member-focused': 'live/focused | {"focused":"A"} | []',
		'member-blurred': 'same | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'same | []',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/pending': {
		'member-added': 'same | []',
		'member-added/group-disabled': 'same | []',
		'member-removed': 'live/pending | {"members":["P","B","C"]} | []',
		'child-toggled':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"b","checked":true,"cause":"click"}]}} | []',
		'child-toggled/off':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"a","checked":false,"cause":"click"}]}} | []',
		'child-toggled/already':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"a","checked":true,"cause":"click"}]}} | []',
		'parent-toggled':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"parent-toggled","forced":false,"cause":"click"}]}} | []',
		'parent-toggled/none':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"parent-toggled","forced":false,"cause":"key"}]}} | []',
		'parent-toggled/forced':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"parent-toggled","forced":true,"cause":"key"}]}} | []',
		'change-settled':
			'live/changed | {"last":{"kind":"changed","id":1,"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]},"stored":{"kind":"unset"}},"pending":{"kind":"none"}} | [{"type":"await-render","id":1}]',
		'change-settled/refused': 'live | {"pending":{"kind":"none"}} | []',
		'change-settled/repeated': 'live | {"pending":{"kind":"none"}} | []',
		'change-settled/equal': 'live | {"pending":{"kind":"none"}} | []',
		'change-settled/failed':
			'live/changed | {"last":{"kind":"changed","id":1,"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]},"stored":{"kind":"unset"}},"pending":{"kind":"none"}} | [{"type":"await-render","id":1}]',
		'change-settled/destroyed': 'live | {"pending":{"kind":"none"}} | []',
		'change-settled/stale': 'same | []',
		'change-rendered': 'same | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | [{"type":"notify-members","members":["P","A","B","C"]}]',
		'disabled-changed': 'same | [{"type":"notify-members-disabled","members":["P","A","B","C"],"disabled":true}]',
		'member-focused': 'live/pending | {"focused":"A"} | []',
		'member-blurred': 'same | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'same | []',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/pending/waiting': {
		'member-added': 'same | []',
		'member-added/group-disabled': 'same | []',
		'member-removed': 'live/pending/waiting | {"members":["P","B","C"]} | []',
		'child-toggled':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"a","checked":true,"cause":"key"},{"type":"parent-toggled","forced":false,"cause":"key"},{"type":"child-toggled","value":"b","checked":true,"cause":"key"},{"type":"child-toggled","value":"b","checked":true,"cause":"click"}]}} | []',
		'child-toggled/off':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"a","checked":true,"cause":"key"},{"type":"parent-toggled","forced":false,"cause":"key"},{"type":"child-toggled","value":"b","checked":true,"cause":"key"},{"type":"child-toggled","value":"a","checked":false,"cause":"click"}]}} | []',
		'child-toggled/already':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"a","checked":true,"cause":"key"},{"type":"parent-toggled","forced":false,"cause":"key"},{"type":"child-toggled","value":"b","checked":true,"cause":"key"},{"type":"child-toggled","value":"a","checked":true,"cause":"click"}]}} | []',
		'parent-toggled':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"a","checked":true,"cause":"key"},{"type":"parent-toggled","forced":false,"cause":"key"},{"type":"child-toggled","value":"b","checked":true,"cause":"key"},{"type":"parent-toggled","forced":false,"cause":"click"}]}} | []',
		'parent-toggled/none':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"a","checked":true,"cause":"key"},{"type":"parent-toggled","forced":false,"cause":"key"},{"type":"child-toggled","value":"b","checked":true,"cause":"key"},{"type":"parent-toggled","forced":false,"cause":"key"}]}} | []',
		'parent-toggled/forced':
			'live/pending/waiting | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"a","checked":true,"cause":"key"},{"type":"parent-toggled","forced":false,"cause":"key"},{"type":"child-toggled","value":"b","checked":true,"cause":"key"},{"type":"parent-toggled","forced":true,"cause":"key"}]}} | []',
		'change-settled':
			'live/pending/waiting | {"last":{"kind":"changed","id":1,"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]},"stored":{"kind":"unset"}},"pending":{"kind":"asked","id":2,"change":{"proposed":[],"mixed":["a","b"],"origin":{"kind":"parent","from":["a","b"]}},"waiting":[{"type":"child-toggled","value":"b","checked":true,"cause":"key"}]},"proposals":2} | [{"type":"await-render","id":1},{"type":"refuse-member"},{"type":"propose-change","id":2,"value":[],"cause":"key"}]',
		'change-settled/refused':
			'live/pending/waiting | {"pending":{"kind":"asked","id":2,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"b","checked":true,"cause":"key"}]},"proposals":2} | [{"type":"refuse-member"},{"type":"propose-change","id":2,"value":["a","b"],"cause":"key"}]',
		'change-settled/repeated':
			'live/pending/waiting | {"pending":{"kind":"asked","id":2,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"b","checked":true,"cause":"key"}]},"proposals":2} | [{"type":"refuse-member"},{"type":"propose-change","id":2,"value":["a","b"],"cause":"key"}]',
		'change-settled/equal':
			'live/pending/waiting | {"pending":{"kind":"asked","id":2,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"b","checked":true,"cause":"key"}]},"proposals":2} | [{"type":"refuse-member"},{"type":"propose-change","id":2,"value":["a","b"],"cause":"key"}]',
		'change-settled/failed':
			'live/pending/waiting | {"last":{"kind":"changed","id":1,"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]},"stored":{"kind":"unset"}},"pending":{"kind":"asked","id":2,"change":{"proposed":[],"mixed":["a","b"],"origin":{"kind":"parent","from":["a","b"]}},"waiting":[{"type":"child-toggled","value":"b","checked":true,"cause":"key"}]},"proposals":2} | [{"type":"await-render","id":1},{"type":"refuse-member"},{"type":"propose-change","id":2,"value":[],"cause":"key"}]',
		'change-settled/destroyed':
			'live/pending/waiting | {"pending":{"kind":"asked","id":2,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[{"type":"child-toggled","value":"b","checked":true,"cause":"key"}]},"proposals":2} | [{"type":"refuse-member"},{"type":"propose-change","id":2,"value":["a","b"],"cause":"key"}]',
		'change-settled/stale': 'same | []',
		'change-rendered': 'same | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | [{"type":"notify-members","members":["P","A","B","C"]}]',
		'disabled-changed': 'same | [{"type":"notify-members-disabled","members":["P","A","B","C"],"disabled":true}]',
		'member-focused': 'live/pending/waiting | {"focused":"A"} | []',
		'member-blurred': 'same | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'same | []',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed:
			'destroyed | {"kind":"destroyed"} | [{"type":"refuse-member"},{"type":"refuse-member"},{"type":"refuse-member"}]',
	},
	'live/bare': {
		'member-added': 'live | {"members":["A"]} | []',
		'member-added/group-disabled':
			'live | {"members":["A"]} | [{"type":"notify-members-disabled","members":["A"],"disabled":true}]',
		'member-removed': 'same | []',
		'child-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a","b"],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'child-toggled/off':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":[],"mixed":[],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":[],"cause":"click"}]',
		'child-toggled/already': 'same | [{"type":"refuse-member"}]',
		'parent-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b","c"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b","c"],"cause":"click"}]',
		'parent-toggled/none':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b","c"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b","c"],"cause":"key"}]',
		'parent-toggled/forced':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b","c"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b","c"],"cause":"key"}]',
		'change-settled': 'same | []',
		'change-settled/refused': 'same | []',
		'change-settled/repeated': 'same | []',
		'change-settled/equal': 'same | []',
		'change-settled/failed': 'same | []',
		'change-settled/destroyed': 'same | []',
		'change-settled/stale': 'same | []',
		'change-rendered': 'same | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | []',
		'disabled-changed': 'same | []',
		'member-focused': 'same | []',
		'member-blurred': 'same | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'same | []',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/focused': {
		'member-added': 'same | []',
		'member-added/group-disabled': 'same | []',
		'member-removed': 'live | {"members":["P","B","C"],"focused":null} | []',
		'child-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a","b"],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'child-toggled/off':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":[],"mixed":[],"origin":{"kind":"child"}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":[],"cause":"click"}]',
		'child-toggled/already': 'same | [{"type":"refuse-member"}]',
		'parent-toggled':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":["a"],"origin":{"kind":"parent","from":["a"]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"click"}]',
		'parent-toggled/none':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'parent-toggled/forced':
			'live/pending | {"pending":{"kind":"asked","id":1,"change":{"proposed":["a","b"],"mixed":[],"origin":{"kind":"parent","from":[]}},"waiting":[]},"proposals":1} | [{"type":"propose-change","id":1,"value":["a","b"],"cause":"key"}]',
		'change-settled': 'same | []',
		'change-settled/refused': 'same | []',
		'change-settled/repeated': 'same | []',
		'change-settled/equal': 'same | []',
		'change-settled/failed': 'same | []',
		'change-settled/destroyed': 'same | []',
		'change-settled/stale': 'same | []',
		'change-rendered': 'same | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | [{"type":"notify-members","members":["P","A","B","C"]}]',
		'disabled-changed': 'same | [{"type":"notify-members-disabled","members":["P","A","B","C"],"disabled":true}]',
		'member-focused': 'same | []',
		'member-blurred': 'live | {"focused":null} | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'live | {"focused":null} | [{"type":"report-focus-lost"}]',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'member-added': 'same | []',
		'member-added/group-disabled': 'same | []',
		'member-removed': 'same | []',
		'child-toggled': 'same | [{"type":"refuse-member"}]',
		'child-toggled/off': 'same | [{"type":"refuse-member"}]',
		'child-toggled/already': 'same | [{"type":"refuse-member"}]',
		'parent-toggled': 'same | [{"type":"refuse-member"}]',
		'parent-toggled/none': 'same | [{"type":"refuse-member"}]',
		'parent-toggled/forced': 'same | [{"type":"refuse-member"}]',
		'change-settled': 'same | []',
		'change-settled/refused': 'same | []',
		'change-settled/repeated': 'same | []',
		'change-settled/equal': 'same | []',
		'change-settled/failed': 'same | []',
		'change-settled/destroyed': 'same | []',
		'change-settled/stale': 'same | []',
		'change-rendered': 'same | []',
		'change-rendered/stale': 'same | []',
		'display-changed': 'same | []',
		'disabled-changed': 'same | []',
		'member-focused': 'same | []',
		'member-blurred': 'same | []',
		'member-blurred/other': 'same | []',
		'member-disabled-changed': 'same | []',
		'member-disabled-changed/enabled': 'same | []',
		'member-disabled-changed/other': 'same | []',
		destroyed: 'same | []',
	},
};

function rowOf(state: State): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			if (state.pending.kind === 'asked') {
				return state.pending.waiting.length > 0 ? 'live/pending/waiting' : 'live/pending';
			}
			if (state.members.length === 0) return 'live/bare';
			if (state.focused !== null) return 'live/focused';
			if (state.last.kind === 'none') return 'live';
			if (state.last.stored.kind === 'unset') return 'live/changed';
			if (state.last.origin.kind === 'child') return 'live/stored/child';
			const reverted = JSON.stringify(state.last.stored.value) === JSON.stringify(state.last.origin.from);
			return reverted ? 'live/stored/reverted' : 'live/stored';
		}
	}
}

function changes(before: State, after: State): Record<string, unknown> {
	if (before.kind !== after.kind) return { ...after };
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function outcomeOf(row: Row, column: ColumnName): string {
	const before: State = starts[row];
	const sent: Column = columns[column];
	const step = nextBrnCheckboxGroupState(before, sent.event, contextOf(sent.value, sent.disabled));
	const commandList = JSON.stringify(step.commands);
	if (JSON.stringify(step.state) === JSON.stringify(before)) return `same | ${commandList}`;
	return [rowOf(step.state), JSON.stringify(changes(before, step.state)), commandList].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('checkbox group transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	it('adds a member once and starts empty', () => {
		const start = brnInitialCheckboxGroupState<Member, string>();
		const added = nextBrnCheckboxGroupState(start, { type: 'member-added', member: 'A' }, contextOf([]));
		expect(brnCheckboxGroupMembers(added.state)).toEqual(['A']);
		expect(brnCheckboxGroupMembers({ kind: 'destroyed' })).toEqual([]);
	});

	it('a parent press with every enabled value on turns the group off, keeping what is disabled and on', () => {
		const step = nextBrnCheckboxGroupState(
			starts.live,
			{ type: 'parent-toggled', forced: false, cause: 'key', settle: asked },
			contextOf(['a', 'b', 'c']),
		);
		expect(step.commands).toEqual([{ type: 'propose-change', id: 1, value: ['c'], cause: 'key', settle: asked }]);
	});

	describe('one answer per proposal', () => {
		function after(state: State, events: readonly Event[], value: readonly string[]): State {
			return events.reduce<State>(
				(current, event) => nextBrnCheckboxGroupState(current, event, contextOf(value)).state,
				state,
			);
		}

		it('cancel, then a different press: the refused proposal leaves nothing behind', () => {
			const refusedParent = after(
				starts.live,
				[
					{ type: 'parent-toggled', forced: false, cause: 'click', settle: asked },
					{ type: 'change-settled', id: 1, outcome: 'refused' },
				],
				['a'],
			);
			expect(refusedParent).toEqual({ ...starts.live, proposals: 1 });

			const pressed = nextBrnCheckboxGroupState(
				refusedParent,
				{ type: 'child-toggled', value: 'b', checked: true, cause: 'click', settle: asked },
				contextOf(['a']),
			);
			expect(pressed.commands).toEqual([
				{ type: 'propose-change', id: 2, value: ['a', 'b'], cause: 'click', settle: asked },
			]);
			const taken = after(pressed.state, [{ type: 'change-settled', id: 2, outcome: 'emitted' }], ['a', 'b']);
			expect(taken).toEqual({
				...starts.live,
				proposals: 2,
				last: {
					kind: 'changed',
					id: 2,
					proposed: ['a', 'b'],
					mixed: ['a', 'b'],
					origin: { kind: 'child' },
					stored: { kind: 'unset' },
				},
			});
		});

		it('never gives two proposals the same id, also after a refusal', () => {
			const twice = after(
				starts.live,
				[
					{ type: 'parent-toggled', forced: false, cause: 'click', settle: asked },
					{ type: 'change-settled', id: 1, outcome: 'refused' },
					{ type: 'parent-toggled', forced: false, cause: 'click', settle: asked },
				],
				['a'],
			);
			expect(twice).toMatchObject({ proposals: 2, pending: { id: 2, change: { proposed: ['a', 'b'], mixed: ['a'] } } });
		});

		it('a toggle that arrives before the answer waits for it, and is asked with what the answer left', () => {
			const parent = { type: 'parent-toggled', forced: false, cause: 'click', settle: asked } as const;
			const on = after(starts.live, [parent, { type: 'change-settled', id: 1, outcome: 'emitted' }], ['a']);
			expect(on).toMatchObject({ last: { proposed: ['a', 'b'], mixed: ['a'], stored: { kind: 'unset' } } });

			const waiting = after(
				on,
				[{ type: 'child-toggled', value: 'b', checked: false, cause: 'click', settle: asked }, parent],
				['a', 'b'],
			);
			expect(waiting).toMatchObject({
				pending: { id: 2, change: { proposed: ['a'], mixed: ['a'] }, waiting: [parent] },
			});

			const answered = nextBrnCheckboxGroupState(
				waiting,
				{ type: 'change-settled', id: 2, outcome: 'emitted' },
				contextOf(['a']),
			);
			expect(answered.commands).toEqual([
				{ type: 'await-render', id: 2 },
				{ type: 'propose-change', id: 3, value: ['a', 'b'], cause: 'click', settle: asked },
			]);
			expect(answered.state).toMatchObject({
				last: { origin: { kind: 'child' }, stored: { kind: 'unset' } },
				pending: { id: 3, change: { proposed: ['a', 'b'], mixed: ['a'] }, waiting: [] },
			});
		});

		it('stores the value of the first render after a taken change, and only that one', () => {
			const parent = { type: 'parent-toggled', forced: false, cause: 'click', settle: asked } as const;
			const taken = after(starts.live, [parent, { type: 'change-settled', id: 1, outcome: 'emitted' }], ['a']);
			expect(after(taken, [{ type: 'change-rendered', id: STALE_ID }], ['b'])).toEqual(taken);
			const once = after(taken, [{ type: 'change-rendered', id: 1 }], ['b']);
			expect(once).toMatchObject({ last: { stored: { kind: 'set', value: ['b'] } } });
			expect(after(once, [{ type: 'change-rendered', id: 1 }], ['c'])).toEqual(once);
		});

		it('an answer to another proposal changes nothing', () => {
			const one = after(starts.live, [{ type: 'parent-toggled', forced: false, cause: 'click', settle: asked }], ['a']);
			expect(after(one, [{ type: 'change-settled', id: STALE_ID, outcome: 'emitted' }], ['a', 'b'])).toEqual(one);
		});
	});

	describe('views', () => {
		const press = { value: ['a'], allValues: ['a', 'b', 'c'], disabled: [], last: starts.live.last, forced: false };
		const stored = (value: readonly string[]) => ({ ...changed, stored: { kind: 'set', value } }) as const;

		it('cycles from the last proposed value through none and back to the remembered mixed one', () => {
			expect(brnCheckboxGroupParentChange(press)).toEqual({
				proposed: ['a', 'b', 'c'],
				mixed: ['a'],
				origin: { kind: 'parent', from: ['a'] },
			});
			expect(brnCheckboxGroupParentChange({ ...press, value: [], last: stored([]) }).proposed).toEqual(['a']);
			expect(brnCheckboxGroupParentChange({ ...press, value: [], last: changed }).proposed).toEqual(['a', 'b', 'c']);
		});

		it('restarts from a value set from outside, or from a forced parent over a group that is not mixed', () => {
			expect(brnCheckboxGroupParentChange({ ...press, value: ['b'], last: stored([]) }).mixed).toEqual(['b']);
			expect(brnCheckboxGroupParentChange({ ...press, value: [], last: stored([]), forced: true }).proposed).toEqual([
				'a',
				'b',
				'c',
			]);
		});

		it('retries a parent change the handler did not store, keeps disabled values and the mixed order', () => {
			expect(brnCheckboxGroupParentChange({ ...press, last: stored(['a']) }).proposed).toEqual(['a', 'b', 'c']);
			expect(brnCheckboxGroupParentChange({ ...press, value: ['a', 'b', 'c'], disabled: ['a'] }).proposed).toEqual([
				'a',
			]);
			const mixed = { ...stored([]), mixed: ['c', 'a'] };
			expect(brnCheckboxGroupParentChange({ ...press, value: [], last: mixed }).proposed).toEqual(['c', 'a']);
		});

		it('derives the parent state from the value and all values', () => {
			expect(brnCheckboxGroupParent([], ['a', 'b'])).toEqual({ checked: false, mixed: false });
			expect(brnCheckboxGroupParent(['a'], ['a', 'b'])).toEqual({ checked: false, mixed: true });
			expect(brnCheckboxGroupParent(['a', 'b'], ['a', 'b'])).toEqual({ checked: true, mixed: false });
		});

		it('lists the disabled values, the last member of a value deciding', () => {
			const all = Object.values(facts);
			expect(brnCheckboxGroupDisabledValues(all)).toEqual(['c']);
			expect(brnCheckboxGroupDisabledValues([...all, { ...facts.C, disabled: false }])).toEqual([]);
		});

		it('names the children in the order of all values', () => {
			const all = Object.values(facts);
			expect(brnCheckboxGroupControls(['c', 'a', 'constructor'], all)).toBe('id-c id-a');
			expect(brnCheckboxGroupControls([], all)).toBeNull();
		});

		it('marks what is true', () => {
			const none = { disabled: false, touched: false, dirty: false, filled: false, focused: false, invalid: false };
			expect(brnCheckboxGroupMarks(none)).toEqual({
				disabled: null,
				touched: null,
				dirty: null,
				filled: null,
				focused: null,
				invalid: null,
			});
			expect(brnCheckboxGroupMarks({ ...none, disabled: true, filled: true })).toMatchObject({
				disabled: '',
				filled: '',
			});
		});
	});

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('checkbox-next/src/lib/model/brn-checkbox-group-model.ts');
			stateKinds = declared(source, 'BrnCheckboxGroupState', 'kind');
			eventTypes = declared(source, 'BrnCheckboxGroupEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

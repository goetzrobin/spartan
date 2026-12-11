import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { BRN_BUTTON_NO_ACTIVE_SOURCES, brnButtonContext } from './brn-button-context';
import type { BrnButtonContext, BrnButtonEvent, BrnButtonLive, BrnButtonState } from './brn-button-model';
import { BRN_BUTTON_INITIAL_STATE } from './brn-button-model';
import { nextBrnButtonState } from './brn-button-update';

const base: BrnButtonLive = BRN_BUTTON_INITIAL_STATE;
const inactive = (): boolean => false;

const starts = {
	live: base,
	'live/over': { ...base, pointer: 'over' },
	'live/pressed': { ...base, pointer: 'pressed' },
	'live/focused': { ...base, focus: 'focused' },
	'live/focus-visible': { ...base, focus: 'focus-visible' },
	'live/pending': { ...base, pending: true },
	'live/focus-visible-pending': { ...base, focus: 'focus-visible', pending: true },
	'live/href': { ...base, href: true },
	'live/source': { ...base, sources: [{ active: inactive, kind: 'disabled' }] },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnButtonState>;

const NONE = BRN_BUTTON_NO_ACTIVE_SOURCES;
const ENABLED = brnButtonContext(false, false, NONE);
const FOCUSABLE_DISABLED = brnButtonContext(true, true, NONE);
const DISABLED = brnButtonContext(true, false, NONE);
const ACTIVE_DISABLED_SOURCE = brnButtonContext(false, false, { ...NONE, disabled: true });
const INACTIVE_DISABLED_SOURCE = brnButtonContext(false, false, { ...NONE, disabled: false });
const ACTIVE_ANNOUNCED_SOURCE = brnButtonContext(false, false, { ...NONE, announced: true });

const columns = {
	'pending-changed': { event: { type: 'pending-changed', pending: true }, context: ENABLED },
	'pending-changed/off': { event: { type: 'pending-changed', pending: false }, context: ENABLED },
	'pointer-entered': { event: { type: 'pointer-entered', pointerType: 'mouse' }, context: ENABLED },
	'pointer-entered/touch': { event: { type: 'pointer-entered', pointerType: 'touch' }, context: ENABLED },
	'pointer-left': { event: { type: 'pointer-left' }, context: ENABLED },
	'pointer-pressed': { event: { type: 'pointer-pressed' }, context: ENABLED },
	'pointer-pressed/focusable-disabled': { event: { type: 'pointer-pressed' }, context: FOCUSABLE_DISABLED },
	'pointer-pressed/disabled': { event: { type: 'pointer-pressed' }, context: DISABLED },
	'pointer-pressed/active-disabled-source': { event: { type: 'pointer-pressed' }, context: ACTIVE_DISABLED_SOURCE },
	'pointer-pressed/inactive-disabled-source': { event: { type: 'pointer-pressed' }, context: INACTIVE_DISABLED_SOURCE },
	'pointer-pressed/active-announced-source': { event: { type: 'pointer-pressed' }, context: ACTIVE_ANNOUNCED_SOURCE },
	'pointer-released': { event: { type: 'pointer-released', pointerType: 'mouse' }, context: ENABLED },
	'pointer-released/touch': { event: { type: 'pointer-released', pointerType: 'touch' }, context: ENABLED },
	focused: { event: { type: 'focused', visible: false }, context: ENABLED },
	'focused/visible': { event: { type: 'focused', visible: true }, context: ENABLED },
	blurred: { event: { type: 'blurred' }, context: ENABLED },
	'href-changed': { event: { type: 'href-changed', href: true }, context: ENABLED },
	'href-changed/removed': { event: { type: 'href-changed', href: false }, context: ENABLED },
	'source-registered': {
		event: { type: 'source-registered', source: { active: inactive, kind: 'announced' } },
		context: ENABLED,
	},
	'source-unregistered': {
		event: { type: 'source-unregistered', active: inactive, kinds: ['disabled'] },
		context: ENABLED,
	},
	'source-unregistered/other-kind': {
		event: { type: 'source-unregistered', active: inactive, kinds: ['announced'] },
		context: ENABLED,
	},
	destroyed: { event: { type: 'destroyed' }, context: ENABLED },
} satisfies Record<string, { event: BrnButtonEvent; context: BrnButtonContext }>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const D = 'destroyed | accepted | []';
const I = 'destroyed | ignored | []';

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'pending-changed': 'live away blurred pending no-href 0 | accepted | []',
		'pending-changed/off': 'live away blurred idle no-href 0 | ignored | []',
		'pointer-entered': 'live over blurred idle no-href 0 | accepted | []',
		'pointer-entered/touch': 'live away blurred idle no-href 0 | ignored | []',
		'pointer-left': 'live away blurred idle no-href 0 | ignored | []',
		'pointer-pressed': 'live pressed blurred idle no-href 0 | accepted | []',
		'pointer-pressed/focusable-disabled': 'live away blurred idle no-href 0 | ignored | []',
		'pointer-pressed/disabled': 'live away blurred idle no-href 0 | ignored | []',
		'pointer-pressed/active-disabled-source': 'live away blurred idle no-href 0 | ignored | []',
		'pointer-pressed/inactive-disabled-source': 'live pressed blurred idle no-href 0 | accepted | []',
		'pointer-pressed/active-announced-source': 'live pressed blurred idle no-href 0 | accepted | []',
		'pointer-released': 'live away blurred idle no-href 0 | ignored | []',
		'pointer-released/touch': 'live away blurred idle no-href 0 | ignored | []',
		focused: 'live away focused idle no-href 0 | accepted | []',
		'focused/visible': 'live away focus-visible idle no-href 0 | accepted | []',
		blurred: 'live away blurred idle no-href 0 | ignored | []',
		'href-changed': 'live away blurred idle href 0 | accepted | []',
		'href-changed/removed': 'live away blurred idle no-href 0 | ignored | []',
		'source-registered': 'live away blurred idle no-href 1 | accepted | []',
		'source-unregistered': 'live away blurred idle no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live away blurred idle no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/over': {
		'pending-changed': 'live over blurred pending no-href 0 | accepted | []',
		'pending-changed/off': 'live over blurred idle no-href 0 | ignored | []',
		'pointer-entered': 'live over blurred idle no-href 0 | ignored | []',
		'pointer-entered/touch': 'live over blurred idle no-href 0 | ignored | []',
		'pointer-left': 'live away blurred idle no-href 0 | accepted | []',
		'pointer-pressed': 'live pressed blurred idle no-href 0 | accepted | []',
		'pointer-pressed/focusable-disabled': 'live over blurred idle no-href 0 | ignored | []',
		'pointer-pressed/disabled': 'live over blurred idle no-href 0 | ignored | []',
		'pointer-pressed/active-disabled-source': 'live over blurred idle no-href 0 | ignored | []',
		'pointer-pressed/inactive-disabled-source': 'live pressed blurred idle no-href 0 | accepted | []',
		'pointer-pressed/active-announced-source': 'live pressed blurred idle no-href 0 | accepted | []',
		'pointer-released': 'live over blurred idle no-href 0 | ignored | []',
		'pointer-released/touch': 'live over blurred idle no-href 0 | ignored | []',
		focused: 'live over focused idle no-href 0 | accepted | []',
		'focused/visible': 'live over focus-visible idle no-href 0 | accepted | []',
		blurred: 'live over blurred idle no-href 0 | ignored | []',
		'href-changed': 'live over blurred idle href 0 | accepted | []',
		'href-changed/removed': 'live over blurred idle no-href 0 | ignored | []',
		'source-registered': 'live over blurred idle no-href 1 | accepted | []',
		'source-unregistered': 'live over blurred idle no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live over blurred idle no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/pressed': {
		'pending-changed': 'live pressed blurred pending no-href 0 | accepted | []',
		'pending-changed/off': 'live pressed blurred idle no-href 0 | ignored | []',
		'pointer-entered': 'live pressed blurred idle no-href 0 | ignored | []',
		'pointer-entered/touch': 'live pressed blurred idle no-href 0 | ignored | []',
		'pointer-left': 'live away blurred idle no-href 0 | accepted | []',
		'pointer-pressed': 'live pressed blurred idle no-href 0 | ignored | []',
		'pointer-pressed/focusable-disabled': 'live pressed blurred idle no-href 0 | ignored | []',
		'pointer-pressed/disabled': 'live pressed blurred idle no-href 0 | ignored | []',
		'pointer-pressed/active-disabled-source': 'live pressed blurred idle no-href 0 | ignored | []',
		'pointer-pressed/inactive-disabled-source': 'live pressed blurred idle no-href 0 | ignored | []',
		'pointer-pressed/active-announced-source': 'live pressed blurred idle no-href 0 | ignored | []',
		'pointer-released': 'live over blurred idle no-href 0 | accepted | []',
		'pointer-released/touch': 'live away blurred idle no-href 0 | accepted | []',
		focused: 'live pressed focused idle no-href 0 | accepted | []',
		'focused/visible': 'live pressed focus-visible idle no-href 0 | accepted | []',
		blurred: 'live pressed blurred idle no-href 0 | ignored | []',
		'href-changed': 'live pressed blurred idle href 0 | accepted | []',
		'href-changed/removed': 'live pressed blurred idle no-href 0 | ignored | []',
		'source-registered': 'live pressed blurred idle no-href 1 | accepted | []',
		'source-unregistered': 'live pressed blurred idle no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live pressed blurred idle no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/focused': {
		'pending-changed': 'live away focused pending no-href 0 | accepted | [{"type":"announce"}]',
		'pending-changed/off': 'live away focused idle no-href 0 | ignored | []',
		'pointer-entered': 'live over focused idle no-href 0 | accepted | []',
		'pointer-entered/touch': 'live away focused idle no-href 0 | ignored | []',
		'pointer-left': 'live away focused idle no-href 0 | ignored | []',
		'pointer-pressed': 'live pressed focused idle no-href 0 | accepted | []',
		'pointer-pressed/focusable-disabled': 'live away focused idle no-href 0 | ignored | []',
		'pointer-pressed/disabled': 'live away focused idle no-href 0 | ignored | []',
		'pointer-pressed/active-disabled-source': 'live away focused idle no-href 0 | ignored | []',
		'pointer-pressed/inactive-disabled-source': 'live pressed focused idle no-href 0 | accepted | []',
		'pointer-pressed/active-announced-source': 'live pressed focused idle no-href 0 | accepted | []',
		'pointer-released': 'live away focused idle no-href 0 | ignored | []',
		'pointer-released/touch': 'live away focused idle no-href 0 | ignored | []',
		focused: 'live away focused idle no-href 0 | ignored | []',
		'focused/visible': 'live away focus-visible idle no-href 0 | accepted | []',
		blurred: 'live away blurred idle no-href 0 | accepted | []',
		'href-changed': 'live away focused idle href 0 | accepted | []',
		'href-changed/removed': 'live away focused idle no-href 0 | ignored | []',
		'source-registered': 'live away focused idle no-href 1 | accepted | []',
		'source-unregistered': 'live away focused idle no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live away focused idle no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/focus-visible': {
		'pending-changed': 'live away focus-visible pending no-href 0 | accepted | [{"type":"announce"}]',
		'pending-changed/off': 'live away focus-visible idle no-href 0 | ignored | []',
		'pointer-entered': 'live over focus-visible idle no-href 0 | accepted | []',
		'pointer-entered/touch': 'live away focus-visible idle no-href 0 | ignored | []',
		'pointer-left': 'live away focus-visible idle no-href 0 | ignored | []',
		'pointer-pressed': 'live pressed focus-visible idle no-href 0 | accepted | []',
		'pointer-pressed/focusable-disabled': 'live away focus-visible idle no-href 0 | ignored | []',
		'pointer-pressed/disabled': 'live away focus-visible idle no-href 0 | ignored | []',
		'pointer-pressed/active-disabled-source': 'live away focus-visible idle no-href 0 | ignored | []',
		'pointer-pressed/inactive-disabled-source': 'live pressed focus-visible idle no-href 0 | accepted | []',
		'pointer-pressed/active-announced-source': 'live pressed focus-visible idle no-href 0 | accepted | []',
		'pointer-released': 'live away focus-visible idle no-href 0 | ignored | []',
		'pointer-released/touch': 'live away focus-visible idle no-href 0 | ignored | []',
		focused: 'live away focused idle no-href 0 | accepted | []',
		'focused/visible': 'live away focus-visible idle no-href 0 | ignored | []',
		blurred: 'live away blurred idle no-href 0 | accepted | []',
		'href-changed': 'live away focus-visible idle href 0 | accepted | []',
		'href-changed/removed': 'live away focus-visible idle no-href 0 | ignored | []',
		'source-registered': 'live away focus-visible idle no-href 1 | accepted | []',
		'source-unregistered': 'live away focus-visible idle no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live away focus-visible idle no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/pending': {
		'pending-changed': 'live away blurred pending no-href 0 | ignored | []',
		'pending-changed/off': 'live away blurred idle no-href 0 | accepted | []',
		'pointer-entered': 'live over blurred pending no-href 0 | accepted | []',
		'pointer-entered/touch': 'live away blurred pending no-href 0 | ignored | []',
		'pointer-left': 'live away blurred pending no-href 0 | ignored | []',
		'pointer-pressed': 'live away blurred pending no-href 0 | ignored | []',
		'pointer-pressed/focusable-disabled': 'live away blurred pending no-href 0 | ignored | []',
		'pointer-pressed/disabled': 'live away blurred pending no-href 0 | ignored | []',
		'pointer-pressed/active-disabled-source': 'live away blurred pending no-href 0 | ignored | []',
		'pointer-pressed/inactive-disabled-source': 'live away blurred pending no-href 0 | ignored | []',
		'pointer-pressed/active-announced-source': 'live away blurred pending no-href 0 | ignored | []',
		'pointer-released': 'live away blurred pending no-href 0 | ignored | []',
		'pointer-released/touch': 'live away blurred pending no-href 0 | ignored | []',
		focused: 'live away focused pending no-href 0 | accepted | []',
		'focused/visible': 'live away focus-visible pending no-href 0 | accepted | []',
		blurred: 'live away blurred pending no-href 0 | ignored | []',
		'href-changed': 'live away blurred pending href 0 | accepted | []',
		'href-changed/removed': 'live away blurred pending no-href 0 | ignored | []',
		'source-registered': 'live away blurred pending no-href 1 | accepted | []',
		'source-unregistered': 'live away blurred pending no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live away blurred pending no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/focus-visible-pending': {
		'pending-changed': 'live away focus-visible pending no-href 0 | ignored | []',
		'pending-changed/off': 'live away focus-visible idle no-href 0 | accepted | [{"type":"announce"}]',
		'pointer-entered': 'live over focus-visible pending no-href 0 | accepted | []',
		'pointer-entered/touch': 'live away focus-visible pending no-href 0 | ignored | []',
		'pointer-left': 'live away focus-visible pending no-href 0 | ignored | []',
		'pointer-pressed': 'live away focus-visible pending no-href 0 | ignored | []',
		'pointer-pressed/focusable-disabled': 'live away focus-visible pending no-href 0 | ignored | []',
		'pointer-pressed/disabled': 'live away focus-visible pending no-href 0 | ignored | []',
		'pointer-pressed/active-disabled-source': 'live away focus-visible pending no-href 0 | ignored | []',
		'pointer-pressed/inactive-disabled-source': 'live away focus-visible pending no-href 0 | ignored | []',
		'pointer-pressed/active-announced-source': 'live away focus-visible pending no-href 0 | ignored | []',
		'pointer-released': 'live away focus-visible pending no-href 0 | ignored | []',
		'pointer-released/touch': 'live away focus-visible pending no-href 0 | ignored | []',
		focused: 'live away focused pending no-href 0 | accepted | []',
		'focused/visible': 'live away focus-visible pending no-href 0 | ignored | []',
		blurred: 'live away blurred pending no-href 0 | accepted | []',
		'href-changed': 'live away focus-visible pending href 0 | accepted | []',
		'href-changed/removed': 'live away focus-visible pending no-href 0 | ignored | []',
		'source-registered': 'live away focus-visible pending no-href 1 | accepted | []',
		'source-unregistered': 'live away focus-visible pending no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live away focus-visible pending no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/href': {
		'pending-changed': 'live away blurred pending href 0 | accepted | []',
		'pending-changed/off': 'live away blurred idle href 0 | ignored | []',
		'pointer-entered': 'live over blurred idle href 0 | accepted | []',
		'pointer-entered/touch': 'live away blurred idle href 0 | ignored | []',
		'pointer-left': 'live away blurred idle href 0 | ignored | []',
		'pointer-pressed': 'live pressed blurred idle href 0 | accepted | []',
		'pointer-pressed/focusable-disabled': 'live away blurred idle href 0 | ignored | []',
		'pointer-pressed/disabled': 'live away blurred idle href 0 | ignored | []',
		'pointer-pressed/active-disabled-source': 'live away blurred idle href 0 | ignored | []',
		'pointer-pressed/inactive-disabled-source': 'live pressed blurred idle href 0 | accepted | []',
		'pointer-pressed/active-announced-source': 'live pressed blurred idle href 0 | accepted | []',
		'pointer-released': 'live away blurred idle href 0 | ignored | []',
		'pointer-released/touch': 'live away blurred idle href 0 | ignored | []',
		focused: 'live away focused idle href 0 | accepted | []',
		'focused/visible': 'live away focus-visible idle href 0 | accepted | []',
		blurred: 'live away blurred idle href 0 | ignored | []',
		'href-changed': 'live away blurred idle href 0 | ignored | []',
		'href-changed/removed': 'live away blurred idle no-href 0 | accepted | []',
		'source-registered': 'live away blurred idle href 1 | accepted | []',
		'source-unregistered': 'live away blurred idle href 0 | ignored | []',
		'source-unregistered/other-kind': 'live away blurred idle href 0 | ignored | []',
		destroyed: D,
	},
	'live/source': {
		'pending-changed': 'live away blurred pending no-href 1 | accepted | []',
		'pending-changed/off': 'live away blurred idle no-href 1 | ignored | []',
		'pointer-entered': 'live over blurred idle no-href 1 | accepted | []',
		'pointer-entered/touch': 'live away blurred idle no-href 1 | ignored | []',
		'pointer-left': 'live away blurred idle no-href 1 | ignored | []',
		'pointer-pressed': 'live pressed blurred idle no-href 1 | accepted | []',
		'pointer-pressed/focusable-disabled': 'live away blurred idle no-href 1 | ignored | []',
		'pointer-pressed/disabled': 'live away blurred idle no-href 1 | ignored | []',
		'pointer-pressed/active-disabled-source': 'live away blurred idle no-href 1 | ignored | []',
		'pointer-pressed/inactive-disabled-source': 'live pressed blurred idle no-href 1 | accepted | []',
		'pointer-pressed/active-announced-source': 'live pressed blurred idle no-href 1 | accepted | []',
		'pointer-released': 'live away blurred idle no-href 1 | ignored | []',
		'pointer-released/touch': 'live away blurred idle no-href 1 | ignored | []',
		focused: 'live away focused idle no-href 1 | accepted | []',
		'focused/visible': 'live away focus-visible idle no-href 1 | accepted | []',
		blurred: 'live away blurred idle no-href 1 | ignored | []',
		'href-changed': 'live away blurred idle href 1 | accepted | []',
		'href-changed/removed': 'live away blurred idle no-href 1 | ignored | []',
		'source-registered': 'live away blurred idle no-href 2 | accepted | []',
		'source-unregistered': 'live away blurred idle no-href 0 | accepted | []',
		'source-unregistered/other-kind': 'live away blurred idle no-href 1 | ignored | []',
		destroyed: D,
	},
	destroyed: {
		'pending-changed': I,
		'pending-changed/off': I,
		'pointer-entered': I,
		'pointer-entered/touch': I,
		'pointer-left': I,
		'pointer-pressed': I,
		'pointer-pressed/focusable-disabled': I,
		'pointer-pressed/disabled': I,
		'pointer-pressed/active-disabled-source': I,
		'pointer-pressed/inactive-disabled-source': I,
		'pointer-pressed/active-announced-source': I,
		'pointer-released': I,
		'pointer-released/touch': I,
		focused: I,
		'focused/visible': I,
		blurred: I,
		'href-changed': I,
		'href-changed/removed': I,
		'source-registered': I,
		'source-unregistered': I,
		'source-unregistered/other-kind': I,
		destroyed: I,
	},
};

function describeState(state: BrnButtonState): string {
	switch (state.kind) {
		case 'live': {
			return [
				state.kind,
				state.pointer,
				state.focus,
				state.pending ? 'pending' : 'idle',
				state.href ? 'href' : 'no-href',
				state.sources.length,
			].join(' ');
		}
		case 'destroyed': {
			return state.kind;
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const { event, context } = columns[column];
	const step = nextBrnButtonState(starts[row], event, context);
	return [describeState(step.state), step.result, JSON.stringify(step.commands)].join(' | ');
}

async function declared(union: string, discriminant: string): Promise<string[]> {
	const source = await commands.readFile('button-next/src/lib/model/brn-button-model.ts');
	const start = source.indexOf(`export type ${union} =`);
	if (start === -1) throw new Error(`${union} is not declared in brn-button-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(name: string): string {
	return name.split('/')[0] ?? name;
}

describe('button transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		it('reads the declared kinds and event types', async () => {
			expect(await declared('BrnButtonState', 'kind')).not.toEqual([]);
			expect(await declared('BrnButtonEvent', 'type')).not.toEqual([]);
		});

		it('has a row for every state kind', async () => {
			const stateKinds = await declared('BrnButtonState', 'kind');
			expect(stateKinds.length).toBeGreaterThan(0);
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
		});

		it('has a column for every event type, and every row has every column', async () => {
			const eventTypes = await declared('BrnButtonEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});

		it('builds its source columns from active and inactive sources', () => {
			expect(ACTIVE_DISABLED_SOURCE.availability).toBe('disabled');
			expect(INACTIVE_DISABLED_SOURCE).toEqual(ENABLED);
			expect(ACTIVE_ANNOUNCED_SOURCE).toEqual({ availability: 'enabled', announcedSource: 'announced' });
		});
	});
});

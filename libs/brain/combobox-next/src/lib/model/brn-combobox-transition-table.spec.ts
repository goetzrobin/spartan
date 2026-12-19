import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type ColumnName,
	columns,
	outcomeOf,
	type Row,
	rowOf,
	starts,
	stateKinds,
} from './brn-combobox-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	closed: {
		'item-added': 'closed "Banana" value=Banana [a b c d e] | - | -',
		'item-added/first': 'closed "Banana" value=Banana [e a b c d] | - | -',
		'item-changed': 'closed "Banana" value=Banana [a b c d] | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closed "Banana" value=Banana [a c d] | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closed "Banana" value=Banana [a b c d] | - | -',
		'value-changed': 'closed "Banana" value=Cherry [b] | - | input "Cherry" none',
		'value-changed/given': 'closed "Banana" value=Cherry [b] | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'closed "ch" value=Banana [c] | - | -',
		'input-value-changed/auto': 'closed "ch" value=Banana [c] | - | -',
		'input-value-changed/cleared': 'closed "" value=Banana [a b c d] | - | -',
		'input-value-input-changed': 'closed "Ch" value=Banana [c] | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited': 'same | - | input "ch" input-change, open input-change',
		'input-edited/autofill': 'same | - | input "ch" input-change',
		'input-edited/empty':
			'closed "Banana" value=Banana [a b c d] pending=input-clear | - | input "" input-change, propose null input-clear',
		'input-edited/empty-no-click-open':
			'closed "Banana" value=Banana [a b c d] pending=input-clear | - | input "" input-change, propose null input-clear',
		'input-edited/composing': 'same | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended': 'same | - | input "ch" input-change, open input-change',
		'key-pressed': 'closed "Banana" value=Banana [a b c d] opening=first | handled | open list-navigation',
		'key-pressed/up': 'closed "Banana" value=Banana [a b c d] opening=last | handled | open list-navigation',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape':
			'closed "Banana" value=Banana [a b c d] pending=escape-key | stopped | input "" escape-key, propose null escape-key',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'input-pressed': 'same | - | open input-press',
		'input-pressed/no-click-open': 'same | - | -',
		'input-pressed/disabled': 'same | - | -',
		'item-hovered': 'same | - | -',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'same | - | -',
		'items-left': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pressed': 'same | - | -',
		'item-pressed/disabled-item': 'same | - | -',
		'item-pressed/read-only': 'same | - | -',
		'clear-pressed':
			'closed "Banana" value=Banana [a b c d] pending=clear-press | - | input "" clear-press, propose null clear-press, focus input',
		'clear-pressed/disabled': 'same | - | -',
		'popup-opened': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | report b@1 none, scroll b',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
	'closed/proposing': {
		'item-added': 'closed "Banana" value=Banana [a b c d e] pending=clear-press | - | -',
		'item-added/first': 'closed "Banana" value=Banana [e a b c d] pending=clear-press | - | -',
		'item-changed': 'closed "Banana" value=Banana [a b c d] pending=clear-press | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closed "Banana" value=Banana [a c d] pending=clear-press | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closed "Banana" value=Banana [a b c d] pending=clear-press | - | -',
		'value-changed': 'closed "Banana" value=Cherry [b] | - | input "Cherry" clear-press',
		'value-changed/given': 'closed "Banana" value=Cherry [b] | - | input "Cherry" clear-press',
		'value-changed/other-mode': 'same | - | -',
		'value-settled': 'closed "Banana" value=Banana [a b c d] | - | -',
		'value-settled/refused': 'closed "Banana" value=Banana [a b c d] | - | -',
		'input-value-changed': 'closed "ch" value=Banana [c] pending=clear-press | - | -',
		'input-value-changed/auto': 'closed "ch" value=Banana [c] pending=clear-press | - | -',
		'input-value-changed/cleared': 'closed "" value=Banana [a b c d] pending=clear-press | - | -',
		'input-value-input-changed': 'closed "Ch" value=Banana [c] pending=clear-press | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited': 'same | - | input "ch" input-change, open input-change',
		'input-edited/autofill': 'same | - | input "ch" input-change',
		'input-edited/empty':
			'closed "Banana" value=Banana [a b c d] pending=input-clear | - | input "" input-change, propose null input-clear',
		'input-edited/empty-no-click-open':
			'closed "Banana" value=Banana [a b c d] pending=input-clear | - | input "" input-change, propose null input-clear',
		'input-edited/composing': 'same | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended': 'same | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closed "Banana" value=Banana [a b c d] pending=clear-press opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closed "Banana" value=Banana [a b c d] pending=clear-press opening=last | handled | open list-navigation',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape':
			'closed "Banana" value=Banana [a b c d] pending=escape-key | stopped | input "" escape-key, propose null escape-key',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'input-pressed': 'same | - | open input-press',
		'input-pressed/no-click-open': 'same | - | -',
		'input-pressed/disabled': 'same | - | -',
		'item-hovered': 'same | - | -',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'same | - | -',
		'items-left': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pressed': 'same | - | -',
		'item-pressed/disabled-item': 'same | - | -',
		'item-pressed/read-only': 'same | - | -',
		'clear-pressed':
			'closed "Banana" value=Banana [a b c d] pending=clear-press | - | input "" clear-press, propose null clear-press, focus input',
		'clear-pressed/disabled': 'same | - | -',
		'popup-opened':
			'open "Banana" value=Banana [a b*@1/none c d] pending=clear-press pointer | - | report b@1 none, scroll b',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
	open: {
		'item-added': 'open "Banana" value=Banana [a b*@1/none c d e] pointer | - | -',
		'item-added/first': 'open "Banana" value=Banana [e a b*@2/none c d] pointer | - | report b@2 none, scroll b',
		'item-changed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "Banana" value=Banana [a c d] pointer | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'value-changed': 'open "Banana" value=Cherry [b] pointer | - | input "Cherry" none, report none@-1 none',
		'value-changed/given': 'open "Banana" value=Cherry [b] pointer | - | report none@-1 none',
		'value-changed/other-mode': 'same | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'open "ch" value=Banana [c] pointer query-changed | - | report none@-1 none',
		'input-value-changed/auto':
			'open "ch" value=Banana [c*@0/none] pointer query-changed | - | report c@0 none, scroll c',
		'input-value-changed/cleared': 'open "" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-value-input-changed': 'open "Ch" value=Banana [c] pointer | - | report none@-1 none',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited': 'same | - | input "ch" input-change',
		'input-edited/autofill': 'same | - | input "ch" input-change',
		'input-edited/empty':
			'open "Banana" value=Banana [a b*@1/none c d] pending=input-clear pointer | - | input "" input-change, propose null input-clear',
		'input-edited/empty-no-click-open':
			'open "Banana" value=Banana [a b*@1/none c d] pending=input-clear pointer | - | input "" input-change, close input-clear, propose null input-clear',
		'input-edited/composing': 'open "Banana" value=Banana [a b c d] pointer | - | report none@-1 none',
		'input-edited/read-only': 'same | - | -',
		'composition-ended': 'same | - | input "ch" input-change',
		'key-pressed':
			'open "Banana" value=Banana [a b c*@2/keyboard d] keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/up':
			'open "Banana" value=Banana [a*@0/keyboard b c d] keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/enter': 'same | consumed | click b',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | consumed | -',
		'input-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-pressed/no-click-open': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-pressed/disabled': 'same | - | -',
		'item-hovered': 'open "Banana" value=Banana [a b c*@2/pointer d] pointer | - | report c@2 pointer',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'items-left': 'open "Banana" value=Banana [a b c d] pointer | - | report none@-1 pointer',
		'items-left/touch': 'same | - | -',
		'item-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] pending=item-press pointer | - | propose Cherry item-press',
		'item-pressed/disabled-item': 'same | - | -',
		'item-pressed/read-only': 'same | - | -',
		'clear-pressed':
			'open "Banana" value=Banana [a b c d] pending=clear-press pointer | - | report none@-1 pointer, input "" clear-press, propose null clear-press, focus input',
		'clear-pressed/disabled': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-closed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
	'open/typed': {
		'item-added': 'open "an" value=Banana [b] pointer query-changed | - | -',
		'item-added/first': 'open "an" value=Banana [b] pointer query-changed | - | -',
		'item-changed': 'open "an" value=Banana [b] pointer query-changed | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "an" value=Banana [] pointer query-changed | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'open "an" value=Banana [b] pointer query-changed | - | -',
		'value-changed': 'open "an" value=Cherry [b] pointer query-changed | - | input "Cherry" none',
		'value-changed/given': 'open "an" value=Cherry [b] pointer query-changed | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'open "ch" value=Banana [c] pointer query-changed | - | -',
		'input-value-changed/auto':
			'open "ch" value=Banana [c*@0/none] pointer query-changed | - | report c@0 none, scroll c',
		'input-value-changed/cleared':
			'open "" value=Banana [a b*@1/none c d] pointer query-changed | - | report b@1 none, scroll b',
		'input-value-input-changed': 'open "Ch" value=Banana [c] pointer query-changed | - | -',
		'input-value-input-changed/same': 'open "Banana" value=Banana [b] pointer query-changed | - | -',
		'input-edited': 'same | - | input "ch" input-change',
		'input-edited/autofill': 'same | - | input "ch" input-change',
		'input-edited/empty':
			'open "an" value=Banana [b] pending=input-clear pointer query-changed | - | input "" input-change, propose null input-clear',
		'input-edited/empty-no-click-open':
			'open "an" value=Banana [b] pending=input-clear pointer query-changed | - | input "" input-change, close input-clear, propose null input-clear',
		'input-edited/composing': 'open "an" value=Banana [b] pointer query-changed | - | -',
		'input-edited/read-only': 'same | - | -',
		'composition-ended': 'same | - | input "ch" input-change',
		'key-pressed':
			'open "an" value=Banana [b*@0/keyboard] keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/up':
			'open "an" value=Banana [b*@0/keyboard] keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/enter': 'same | - | close none',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'input-pressed': 'open "an" value=Banana [b] pointer query-changed | - | -',
		'input-pressed/no-click-open': 'open "an" value=Banana [b] pointer query-changed | - | -',
		'input-pressed/disabled': 'same | - | -',
		'item-hovered': 'open "an" value=Banana [b] pointer query-changed | - | -',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'open "an" value=Banana [b] pointer query-changed | - | -',
		'items-left': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pressed':
			'open "an" value=Banana [b] pending=item-press pointer query-changed | - | propose Cherry item-press',
		'item-pressed/disabled-item': 'same | - | -',
		'item-pressed/read-only': 'same | - | -',
		'clear-pressed':
			'open "an" value=Banana [b] pending=clear-press pointer query-changed | - | input "" clear-press, propose null clear-press, focus input',
		'clear-pressed/disabled': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-closed': 'closing "an" value=Banana [b] close-query="an" | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
	closing: {
		'item-added': 'closing "Banana" value=Banana [a b*@1/none c d e] close-query="" | - | -',
		'item-added/first':
			'closing "Banana" value=Banana [e a b*@2/none c d] close-query="" | - | report b@2 none, scroll b',
		'item-changed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "Banana" value=Banana [a c d] close-query="" | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'value-changed': 'closing "Banana" value=Cherry [a b*@1/none c d] close-query="" | - | input "Cherry" none',
		'value-changed/given': 'closing "Banana" value=Cherry [a b*@1/none c d] close-query="" | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'closing "ch" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-changed/auto': 'closing "ch" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-changed/cleared': 'closing "" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-input-changed': 'closing "Ch" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited': 'same | - | input "ch" input-change, open input-change',
		'input-edited/autofill': 'same | - | input "ch" input-change',
		'input-edited/empty':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=input-clear close-query="" | - | input "" input-change, propose null input-clear',
		'input-edited/empty-no-click-open':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=input-clear close-query="" | - | input "" input-change, propose null input-clear',
		'input-edited/composing': 'same | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended': 'same | - | input "ch" input-change, open input-change',
		'key-pressed': 'same | - | -',
		'key-pressed/up': 'same | - | -',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'input-pressed': 'same | - | open input-press',
		'input-pressed/no-click-open': 'same | - | -',
		'input-pressed/disabled': 'same | - | -',
		'item-hovered': 'same | - | -',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'same | - | -',
		'items-left': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pressed': 'same | - | -',
		'item-pressed/disabled-item': 'same | - | -',
		'item-pressed/read-only': 'same | - | -',
		'clear-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=clear-press close-query="" | - | input "" clear-press, propose null clear-press, focus input',
		'clear-pressed/disabled': 'same | - | -',
		'popup-opened': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'closed "Banana" value=Banana [a b c d] | - | report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
	destroyed: {
		'item-added': 'same | - | -',
		'item-added/first': 'same | - | -',
		'item-changed': 'same | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'same | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'same | - | -',
		'value-changed': 'same | - | -',
		'value-changed/given': 'same | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'same | - | -',
		'input-value-changed/auto': 'same | - | -',
		'input-value-changed/cleared': 'same | - | -',
		'input-value-input-changed': 'same | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited': 'same | - | -',
		'input-edited/autofill': 'same | - | -',
		'input-edited/empty': 'same | - | -',
		'input-edited/empty-no-click-open': 'same | - | -',
		'input-edited/composing': 'same | - | -',
		'input-edited/read-only': 'same | - | -',
		'composition-ended': 'same | - | -',
		'key-pressed': 'same | - | -',
		'key-pressed/up': 'same | - | -',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/home': 'same | - | -',
		'key-pressed/end': 'same | - | -',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'input-pressed': 'same | - | -',
		'input-pressed/no-click-open': 'same | - | -',
		'input-pressed/disabled': 'same | - | -',
		'item-hovered': 'same | - | -',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'same | - | -',
		'items-left': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pressed': 'same | - | -',
		'item-pressed/disabled-item': 'same | - | -',
		'item-pressed/read-only': 'same | - | -',
		'clear-pressed': 'same | - | -',
		'clear-pressed/disabled': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'same | - | -',
	},
};

const EXTRA_ROWS = ['open/typed', 'closed/proposing'];

function declared(modelSource: string, typeName: string, discriminant: 'kind' | 'type'): string[] {
	const start = modelSource.indexOf(`export type ${typeName}`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const unions = [...block.matchAll(new RegExp(`\\b${discriminant}: ((?:'[^']+'(?:\\s*\\|\\s*)?)+)`, 'g'))];
	const found = unions.flatMap((match) =>
		[...(match[1] ?? '').matchAll(/'([^']+)'/g)].map((literal) => literal[1] ?? ''),
	);
	return [...new Set(found)].sort();
}

function columnTypes(): Record<string, string[]> {
	const byType: Record<string, string[]> = {};
	for (const name of Object.keys(columns) as ColumnName[]) {
		const type = columns[name].event.type;
		byType[type] = [...(byType[type] ?? []), name];
	}
	return byType;
}

describe('combobox transition table', () => {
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
		let source = '';

		it('reads the model source', async () => {
			source = await commands.readFile('combobox-next/src/lib/model/brn-combobox-model.ts');
			expect(source).toContain('export type BrnComboboxEvent');
		});

		it('has a row for every state kind, for a typed query and for a pending value proposal', () => {
			expect([...stateKinds].sort()).toEqual(declared(source, 'BrnComboboxState', 'kind'));
			expect(Object.keys(table).sort()).toEqual([...stateKinds, ...EXTRA_ROWS].sort());
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has at least one column for every declared event type', () => {
			expect(Object.keys(columnTypes()).sort()).toEqual(declared(source, 'BrnComboboxEvent', 'type'));
		});

		it('gives every row every column', () => {
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

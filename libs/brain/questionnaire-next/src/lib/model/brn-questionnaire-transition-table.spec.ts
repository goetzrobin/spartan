import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { columns, outcomeOf, starts, type Column, type Row } from './brn-questionnaire-table-fixture.test';

const table: Record<Row, Record<Column, string>> = {
	mounting: {
		rendered: 'ready/pending | active none | focus none |  | accepted | []',
		'inputs-changed': 'mounting/seen | active b | focus b:item |  | accepted | []',
		'inputs-changed/unchanged': 'mounting/seen | active none | focus none |  | accepted | []',
		'item-added':
			'mounting/pending | active none | focus none | c[] | accepted | [{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed': 'same | ignored | []',
		'item-removed': 'same | ignored | []',
		'item-facts-changed': 'same | ignored | []',
		'item-focus-left': 'same | ignored | []',
		'answer-added': 'same | ignored | []',
		'answer-removed': 'same | ignored | []',
		'control-attached': 'same | ignored | []',
		'control-detached': 'same | ignored | []',
		'answer-facts-changed': 'same | ignored | []',
		'choice-toggled': 'same | ignored | []',
		'input-typed': 'same | ignored | []',
		'value-written': 'same | ignored | []',
		'change-registered': 'same | ignored | []',
		'touch-registered': 'same | ignored | []',
		'form-disabled-set': 'same | ignored | []',
		'previous-pressed': 'same | ignored | []',
		'next-pressed': 'same | ignored | []',
		'skip-pressed': 'same | ignored | []',
		submitted: 'same | ignored | []',
		reset: 'same | ignored | []',
		'confirm-key-pressed': 'same | ignored | []',
		'vertical-arrow-pressed': 'same | ignored | []',
		'horizontal-arrow-pressed': 'same | ignored | []',
		'enter-pressed': 'same | ignored | []',
		'shortcut-pressed': 'same | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'mounting/seen': {
		rendered:
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'inputs-changed':
			'mounting/seen | active b | focus none | a[] b[] | accepted | [{"type":"focus-item","item":"item-b"}]',
		'inputs-changed/unchanged':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'item-added':
			'mounting/seen | active a | focus none | a[] b[] c[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"},{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed':
			'mounting/seen | active b | focus none | b[] a[] | accepted | [{"type":"report-item","name":"b"},{"type":"focus-item","item":"item-b"}]',
		'item-removed':
			'mounting/seen | active a | focus none | a[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'item-facts-changed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'item-focus-left':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"emit-touched","touch":"touch-a"},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'answer-added':
			'mounting/seen | active a | focus none | a[a-green] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue","a-green"]},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'answer-removed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'control-attached':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'control-detached':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'answer-facts-changed':
			'mounting/seen | active a | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'choice-toggled':
			'mounting/seen | active a | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":"blue"},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'input-typed':
			'mounting/seen | active a | focus none | a[] b[b-other] | accepted | [{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"teal"},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'value-written':
			'mounting/seen | active a | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'change-registered':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'touch-registered':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'form-disabled-set':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'previous-pressed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'next-pressed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'skip-pressed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		submitted:
			'mounting/seen | active a | focus none | a[]! b[] | accepted prevent | [{"type":"report-item","name":"a"},{"type":"focus-answer","answer":"a-red"}]',
		reset:
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":""},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'confirm-key-pressed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'vertical-arrow-pressed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'horizontal-arrow-pressed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'enter-pressed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'shortcut-pressed':
			'mounting/seen | active a | focus none | a[] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		destroyed: 'destroyed | accepted | []',
	},
	ready: {
		rendered: 'same | ignored | []',
		'inputs-changed':
			'ready/seen | active b | focus none | a[] b[] | accepted | [{"type":"focus-item","item":"item-b"}]',
		'inputs-changed/unchanged': 'same | ignored | []',
		'item-added':
			'ready/seen | active a | focus none | a[] b[] c[] | accepted | [{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed': 'ready/seen | active a | focus none | b[] a[] | accepted | []',
		'item-removed': 'ready/seen | active a | focus none | a[] | accepted | []',
		'item-facts-changed':
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'item-focus-left':
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"emit-touched","touch":"touch-a"}]',
		'answer-added':
			'ready/seen | active a | focus none | a[a-green] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue","a-green"]}]',
		'answer-removed': 'ready/seen | active a | focus none | a[] b[] | accepted | []',
		'control-attached':
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'control-detached':
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'answer-facts-changed':
			'ready/seen | active a | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'choice-toggled':
			'ready/seen | active a | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":"blue"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'input-typed':
			'ready/seen | active a | focus none | a[] b[b-other] | accepted | [{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"teal"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'value-written':
			'ready/seen | active a | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'change-registered': 'ready/seen | active a | focus none | a[] b[] | accepted | []',
		'touch-registered': 'ready/seen | active a | focus none | a[] b[] | accepted | []',
		'form-disabled-set': 'ready/seen | active a | focus none | a[] b[] | accepted | []',
		'previous-pressed': 'same | ignored | []',
		'next-pressed':
			'ready/seen | active a | focus none | a[]! b[] | accepted | [{"type":"focus-answer","answer":"a-red"}]',
		'skip-pressed': 'same | ignored | []',
		submitted:
			'ready/seen | active a | focus none | a[]! b[] | accepted prevent | [{"type":"focus-answer","answer":"a-red"}]',
		reset:
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":""}]',
		'confirm-key-pressed':
			'ready/seen | active a | focus none | a[]! b[] | accepted prevent | [{"type":"focus-answer","answer":"a-red"}]',
		'vertical-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | accepted prevent | [{"type":"focus-answer","answer":"a-red"},{"type":"click-answer","answer":"a-red"}]',
		'horizontal-arrow-pressed': 'ready/seen | active a | focus none | a[] b[] | accepted prevent | []',
		'enter-pressed': 'ready/seen | active a | focus none | a[] b[] | accepted prevent | []',
		'shortcut-pressed':
			'ready/seen | active a | focus none | a[] b[] | accepted prevent | [{"type":"focus-answer","answer":"a-blue"},{"type":"click-answer","answer":"a-blue"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'ready/answered': {
		rendered: 'same | ignored | []',
		'inputs-changed':
			'ready/seen | active b | focus none | a[a-red] b[] | accepted | [{"type":"focus-item","item":"item-b"}]',
		'inputs-changed/unchanged': 'same | ignored | []',
		'item-added':
			'ready/seen | active a | focus none | a[a-red] b[] c[] | accepted | [{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed': 'ready/seen | active a | focus none | b[] a[a-red] | accepted | []',
		'item-removed': 'ready/seen | active a | focus none | a[a-red] | accepted | []',
		'item-facts-changed':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'item-focus-left':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted | [{"type":"emit-touched","touch":"touch-a"}]',
		'answer-added':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue","a-green"]}]',
		'answer-removed':
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"emit-status","item":"item-a","status":"unanswered"}]',
		'control-attached':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'control-detached':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"unanswered"}]',
		'answer-facts-changed':
			'ready/seen | active a | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'choice-toggled':
			'ready/seen | active a | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":"blue"}]',
		'input-typed':
			'ready/seen | active a | focus none | a[a-red] b[b-other] | accepted | [{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"teal"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'value-written':
			'ready/seen | active a | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'change-registered': 'ready/seen | active a | focus none | a[a-red] b[] | accepted | []',
		'touch-registered': 'ready/seen | active a | focus none | a[a-red] b[] | accepted | []',
		'form-disabled-set':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted | [{"type":"emit-status","item":"item-a","status":"unanswered"}]',
		'previous-pressed': 'same | ignored | []',
		'next-pressed':
			'ready/seen | active b | focus none | a[a-red]! b[] | accepted | [{"type":"report-item","name":"b"},{"type":"focus-item","item":"item-b"}]',
		'skip-pressed': 'same | ignored | []',
		submitted:
			'ready/seen | active b | focus none | a[a-red]! b[]! | accepted prevent | [{"type":"report-item","name":"b"},{"type":"focus-answer","answer":"b-s"}]',
		reset:
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":""},{"type":"emit-status","item":"item-a","status":"unanswered"}]',
		'confirm-key-pressed':
			'ready/seen | active b | focus none | a[a-red]! b[] | accepted prevent | [{"type":"report-item","name":"b"},{"type":"focus-item","item":"item-b"}]',
		'vertical-arrow-pressed':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted prevent | [{"type":"focus-answer","answer":"a-red"},{"type":"click-answer","answer":"a-red"}]',
		'horizontal-arrow-pressed':
			'ready/seen | active b | focus none | a[a-red]! b[] | accepted prevent | [{"type":"report-item","name":"b"},{"type":"focus-item","item":"item-b"}]',
		'enter-pressed':
			'ready/seen | active b | focus none | a[a-red]! b[] | accepted prevent | [{"type":"report-item","name":"b"},{"type":"focus-item","item":"item-b"}]',
		'shortcut-pressed':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted prevent | [{"type":"focus-answer","answer":"a-blue"},{"type":"click-answer","answer":"a-blue"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'ready/last': {
		rendered: 'same | ignored | []',
		'inputs-changed': 'same | ignored | []',
		'inputs-changed/unchanged': 'same | ignored | []',
		'item-added':
			'ready/seen | active b | focus none | a[a-red] b[] c[] | accepted | [{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed': 'ready/seen | active b | focus none | b[] a[a-red] | accepted | []',
		'item-removed':
			'ready/seen | active a | focus none | a[a-red] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'item-facts-changed':
			'ready/seen | active b | focus none | a[a-red] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'item-focus-left':
			'ready/seen | active b | focus none | a[a-red] b[] | accepted | [{"type":"emit-touched","touch":"touch-a"}]',
		'answer-added':
			'ready/seen | active b | focus none | a[a-red] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue","a-green"]}]',
		'answer-removed':
			'ready/seen | active b | focus none | a[] b[] | accepted | [{"type":"emit-status","item":"item-a","status":"unanswered"}]',
		'control-attached':
			'ready/seen | active b | focus none | a[a-red] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'control-detached':
			'ready/seen | active b | focus none | a[a-red] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"unanswered"}]',
		'answer-facts-changed':
			'ready/seen | active b | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'choice-toggled':
			'ready/seen | active b | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":"blue"}]',
		'input-typed':
			'ready/seen | active b | focus none | a[a-red] b[b-other] | accepted | [{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"teal"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'value-written':
			'ready/seen | active b | focus none | a[a-blue] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'change-registered': 'ready/seen | active b | focus none | a[a-red] b[] | accepted | []',
		'touch-registered': 'ready/seen | active b | focus none | a[a-red] b[] | accepted | []',
		'form-disabled-set':
			'ready/seen | active b | focus none | a[a-red] b[] | accepted | [{"type":"emit-status","item":"item-a","status":"unanswered"}]',
		'previous-pressed':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted | [{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'next-pressed': 'same | ignored | []',
		'skip-pressed':
			'ready/seen | active b | focus none | a[a-red] b[]skip | accepted | [{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":""},{"type":"submit-form"},{"type":"emit-status","item":"item-b","status":"skipped"}]',
		submitted:
			'ready/seen | active b | focus none | a[a-red]! b[]! | accepted prevent | [{"type":"focus-answer","answer":"b-s"}]',
		reset:
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":""},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"},{"type":"emit-status","item":"item-a","status":"unanswered"}]',
		'confirm-key-pressed':
			'ready/seen | active b | focus none | a[a-red] b[]! | accepted prevent | [{"type":"focus-answer","answer":"b-s"}]',
		'vertical-arrow-pressed': 'same | ignored | []',
		'horizontal-arrow-pressed': 'ready/seen | active b | focus none | a[a-red] b[] | accepted prevent | []',
		'enter-pressed': 'same | ignored | []',
		'shortcut-pressed': 'same | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		rendered: 'same | ignored | []',
		'inputs-changed': 'same | ignored | []',
		'inputs-changed/unchanged': 'same | ignored | []',
		'item-added': 'same | ignored | []',
		'item-placed': 'same | ignored | []',
		'item-removed': 'same | ignored | []',
		'item-facts-changed': 'same | ignored | []',
		'item-focus-left': 'same | ignored | []',
		'answer-added': 'same | ignored | []',
		'answer-removed': 'same | ignored | []',
		'control-attached': 'same | ignored | []',
		'control-detached': 'same | ignored | []',
		'answer-facts-changed': 'same | ignored | []',
		'choice-toggled': 'same | ignored | []',
		'input-typed': 'same | ignored | []',
		'value-written': 'same | ignored | []',
		'change-registered': 'same | ignored | []',
		'touch-registered': 'same | ignored | []',
		'form-disabled-set': 'same | ignored | []',
		'previous-pressed': 'same | ignored | []',
		'next-pressed': 'same | ignored | []',
		'skip-pressed': 'same | ignored | []',
		submitted: 'same | ignored | []',
		reset: 'same | ignored | []',
		'confirm-key-pressed': 'same | ignored | []',
		'vertical-arrow-pressed': 'same | ignored | []',
		'horizontal-arrow-pressed': 'same | ignored | []',
		'enter-pressed': 'same | ignored | []',
		'shortcut-pressed': 'same | ignored | []',
		destroyed: 'same | ignored | []',
	},
};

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

describe('questionnaire transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as Column[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	it('has a row for every state kind and a column for every event type', async () => {
		const source = await commands.readFile('questionnaire-next/src/lib/model/brn-questionnaire-model.ts');
		const kinds = declared(source, 'BrnQuestionnaireState', 'kind');
		const types = declared(source, 'BrnQuestionnaireEvent', 'type');
		expect([...new Set(Object.values(starts).map((state) => state.kind))].sort()).toEqual(kinds);
		expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(types);
		for (const row of Object.keys(table) as Row[]) {
			expect(Object.keys(table[row]).sort()).toEqual(Object.keys(columns).sort());
		}
	});
});

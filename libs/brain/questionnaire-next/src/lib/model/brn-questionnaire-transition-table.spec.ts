import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { columns, outcomeOf, starts, type Column, type Row } from './brn-questionnaire-table-fixture.test';

const table: Record<Row, Record<Column, string>> = {
	mounting: {
		rendered: 'ready/pending | active none | focus none |  | accepted | []',
		'render-awaited': 'same | ignored | []',
		'inputs-changed': 'mounting/seen | active b | focus b:item |  | awaiting render check restore [] | accepted | []',
		'inputs-changed/unchanged':
			'mounting/seen | active none | focus none |  | awaiting render check restore [] | accepted | []',
		'item-added':
			'mounting/pending | active none | focus none | c[] | awaiting render check restore [] | accepted | [{"type":"emit-status","item":"item-c","status":"unanswered"}]',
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
		'input-validity-read': 'same | ignored | []',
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
		'render-awaited': 'same | ignored | []',
		'inputs-changed':
			'mounting/seen | active b | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"focus-item","item":"item-b"}]',
		'inputs-changed/unchanged': 'same | ignored | []',
		'item-added':
			'mounting/seen | active none | focus none | a[] b[] c[] | awaiting render check restore [] | accepted | [{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed':
			'mounting/seen | active none | focus none | b[] a[] | awaiting render check restore [] | accepted | []',
		'item-removed': 'mounting/seen | active none | focus none | a[] | awaiting render check restore [] | accepted | []',
		'item-facts-changed':
			'mounting/seen | active none | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'item-focus-left':
			'mounting/seen | active none | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"emit-touched","touch":"touch-a"}]',
		'answer-added':
			'mounting/seen | active none | focus none | a[a-green] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue","a-green"]}]',
		'answer-removed':
			'mounting/seen | active none | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'control-attached':
			'mounting/seen | active none | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'control-detached':
			'mounting/seen | active none | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'answer-facts-changed':
			'mounting/seen | active none | focus none | a[a-blue] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'choice-toggled':
			'mounting/seen | active none | focus none | a[a-blue] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":"blue"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'input-typed':
			'mounting/seen | active none | focus none | a[] b[b-other] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"teal"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'input-validity-read':
			'mounting/seen | active none | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'value-written':
			'mounting/seen | active none | focus none | a[a-blue] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'change-registered':
			'mounting/seen | active none | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'touch-registered':
			'mounting/seen | active none | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'form-disabled-set':
			'mounting/seen | active none | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'previous-pressed': 'same | ignored | []',
		'next-pressed': 'same | ignored | []',
		'skip-pressed': 'same | ignored | []',
		submitted:
			'mounting/seen | active a | focus none | a[]! b[] | awaiting render check restore [] | accepted prevent | [{"type":"report-item","name":"a"},{"type":"focus-answer","answer":"a-red"}]',
		reset:
			'mounting/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":""},{"type":"report-item","name":"a"},{"type":"focus-item","item":"item-a"}]',
		'confirm-key-pressed': 'same | ignored | []',
		'vertical-arrow-pressed': 'same | ignored | []',
		'horizontal-arrow-pressed': 'same | ignored | []',
		'enter-pressed': 'same | ignored | []',
		'shortcut-pressed': 'same | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	ready: {
		rendered: 'same | ignored | []',
		'render-awaited': 'same | ignored | []',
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
		'input-validity-read': 'ready/seen | active a | focus none | a[] b[] | accepted | []',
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
			'ready/seen | active a | focus none | a[] b[] | accepted prevent | [{"type":"focus-answer-now","answer":"a-red"},{"type":"click-answer","answer":"a-red"}]',
		'horizontal-arrow-pressed': 'ready/seen | active a | focus none | a[] b[] | accepted prevent | []',
		'enter-pressed': 'ready/seen | active a | focus none | a[] b[] | accepted prevent | []',
		'shortcut-pressed':
			'ready/seen | active a | focus none | a[] b[] | accepted prevent | [{"type":"focus-answer-now","answer":"a-blue"},{"type":"click-answer","answer":"a-blue"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'ready/answered': {
		rendered: 'same | ignored | []',
		'render-awaited': 'same | ignored | []',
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
		'input-validity-read': 'ready/seen | active a | focus none | a[a-red] b[] | accepted | []',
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
			'ready/seen | active a | focus none | a[a-red] b[] | accepted prevent | [{"type":"focus-answer-now","answer":"a-red"},{"type":"click-answer","answer":"a-red"}]',
		'horizontal-arrow-pressed':
			'ready/seen | active b | focus none | a[a-red]! b[] | accepted prevent | [{"type":"report-item","name":"b"},{"type":"focus-item","item":"item-b"}]',
		'enter-pressed':
			'ready/seen | active b | focus none | a[a-red]! b[] | accepted prevent | [{"type":"report-item","name":"b"},{"type":"focus-item","item":"item-b"}]',
		'shortcut-pressed':
			'ready/seen | active a | focus none | a[a-red] b[] | accepted prevent | [{"type":"focus-answer-now","answer":"a-blue"},{"type":"click-answer","answer":"a-blue"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'ready/last': {
		rendered: 'same | ignored | []',
		'render-awaited': 'same | ignored | []',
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
		'input-validity-read': 'ready/seen | active b | focus none | a[a-red] b[] | accepted | []',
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
	'ready/defined': {
		rendered: 'same | ignored | []',
		'render-awaited': 'same | ignored | []',
		'inputs-changed':
			'ready/seen | active b | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"await-render"},{"type":"focus-item","item":"item-b"}]',
		'inputs-changed/unchanged':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"await-render"}]',
		'item-added':
			'ready/seen | active a | focus none | a[] b[] c[] | awaiting render check restore [] | accepted | [{"type":"await-render"},{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed':
			'ready/seen | active a | focus none | b[] a[] | awaiting render check restore [] | accepted | [{"type":"await-render"}]',
		'item-removed':
			'ready/seen | active a | focus none | a[] | awaiting render check restore [] | accepted | [{"type":"await-render"}]',
		'item-facts-changed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"await-render"}]',
		'item-focus-left':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"emit-touched","touch":"touch-a"},{"type":"await-render"}]',
		'answer-added':
			'ready/seen | active a | focus none | a[a-green] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue","a-green"]},{"type":"await-render"}]',
		'answer-removed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"await-render"}]',
		'control-attached':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"await-render"}]',
		'control-detached':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"await-render"}]',
		'answer-facts-changed':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"await-render"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'choice-toggled':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":"blue"},{"type":"await-render"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'input-typed':
			'ready/seen | active a | focus none | a[] b[b-other] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"teal"},{"type":"await-render"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'input-validity-read':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"await-render"}]',
		'value-written':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"await-render"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'change-registered':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"await-render"}]',
		'touch-registered':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"await-render"}]',
		'form-disabled-set':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"await-render"}]',
		'previous-pressed': 'same | ignored | []',
		'next-pressed':
			'ready/seen | active a | focus none | a[]! b[] | awaiting render check restore [] | accepted | [{"type":"focus-answer","answer":"a-red"},{"type":"await-render"}]',
		'skip-pressed': 'same | ignored | []',
		submitted:
			'ready/seen | active a | focus none | a[]! b[] | awaiting render check restore [] | accepted prevent | [{"type":"focus-answer","answer":"a-red"},{"type":"await-render"}]',
		reset:
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":""},{"type":"await-render"}]',
		'confirm-key-pressed':
			'ready/seen | active a | focus none | a[]! b[] | awaiting render check restore [] | accepted prevent | [{"type":"focus-answer","answer":"a-red"},{"type":"await-render"}]',
		'vertical-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted prevent | [{"type":"focus-answer-now","answer":"a-red"},{"type":"click-answer","answer":"a-red"},{"type":"await-render"}]',
		'horizontal-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted prevent | [{"type":"await-render"}]',
		'enter-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted prevent | [{"type":"await-render"}]',
		'shortcut-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted prevent | [{"type":"focus-answer-now","answer":"a-blue"},{"type":"click-answer","answer":"a-blue"},{"type":"await-render"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'ready/due': {
		rendered:
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"warn","message":"Item \\"a\\" has different required values in Root.items and Questionnaire.Item."}]',
		'render-awaited':
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"warn","message":"Item \\"a\\" has different required values in Root.items and Questionnaire.Item."}]',
		'inputs-changed':
			'ready/seen | active b | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"focus-item","item":"item-b"}]',
		'inputs-changed/unchanged': 'same | ignored | []',
		'item-added':
			'ready/seen | active a | focus none | a[] b[] c[] | awaiting render check restore [] | accepted | [{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed': 'ready/seen | active a | focus none | b[] a[] | awaiting render check restore [] | accepted | []',
		'item-removed': 'ready/seen | active a | focus none | a[] | awaiting render check restore [] | accepted | []',
		'item-facts-changed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'item-focus-left':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"emit-touched","touch":"touch-a"}]',
		'answer-added':
			'ready/seen | active a | focus none | a[a-green] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue","a-green"]}]',
		'answer-removed': 'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'control-attached':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'control-detached':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'answer-facts-changed':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'choice-toggled':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":"blue"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'input-typed':
			'ready/seen | active a | focus none | a[] b[b-other] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"teal"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'input-validity-read':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'value-written':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'change-registered':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'touch-registered':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'form-disabled-set':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | []',
		'previous-pressed': 'same | ignored | []',
		'next-pressed':
			'ready/seen | active a | focus none | a[]! b[] | awaiting render check restore [] | accepted | [{"type":"focus-answer","answer":"a-red"}]',
		'skip-pressed': 'same | ignored | []',
		submitted:
			'ready/seen | active a | focus none | a[]! b[] | awaiting render check restore [] | accepted prevent | [{"type":"focus-answer","answer":"a-red"}]',
		reset:
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":""}]',
		'confirm-key-pressed':
			'ready/seen | active a | focus none | a[]! b[] | awaiting render check restore [] | accepted prevent | [{"type":"focus-answer","answer":"a-red"}]',
		'vertical-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted prevent | [{"type":"focus-answer-now","answer":"a-red"},{"type":"click-answer","answer":"a-red"}]',
		'horizontal-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted prevent | []',
		'enter-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted prevent | []',
		'shortcut-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [] | accepted prevent | [{"type":"focus-answer-now","answer":"a-blue"},{"type":"click-answer","answer":"a-blue"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'ready/restore': {
		rendered:
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"write-input","answer":"b-other","text":"kept"}]',
		'render-awaited':
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"write-input","answer":"b-other","text":"kept"}]',
		'inputs-changed':
			'ready/seen | active b | focus none | a[] b[] | awaiting render restore [b-other] | accepted | [{"type":"focus-item","item":"item-b"}]',
		'inputs-changed/unchanged': 'same | ignored | []',
		'item-added':
			'ready/seen | active a | focus none | a[] b[] c[] | awaiting render restore [b-other] | accepted | [{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed': 'ready/seen | active a | focus none | b[] a[] | awaiting render restore [b-other] | accepted | []',
		'item-removed': 'ready/seen | active a | focus none | a[] | awaiting render restore [b-other] | accepted | []',
		'item-facts-changed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'item-focus-left':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | [{"type":"emit-touched","touch":"touch-a"}]',
		'answer-added':
			'ready/seen | active a | focus none | a[a-green] b[] | awaiting render restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue","a-green"]}]',
		'answer-removed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | []',
		'control-attached':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'control-detached':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'answer-facts-changed':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'choice-toggled':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":"blue"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'input-typed': 'same | ignored | []',
		'input-validity-read':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | []',
		'value-written':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'change-registered':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | []',
		'touch-registered':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | []',
		'form-disabled-set':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | []',
		'previous-pressed': 'same | ignored | []',
		'next-pressed':
			'ready/seen | active a | focus none | a[]! b[] | awaiting render restore [b-other] | accepted | [{"type":"focus-answer","answer":"a-red"}]',
		'skip-pressed': 'same | ignored | []',
		submitted:
			'ready/seen | active a | focus none | a[]! b[] | awaiting render restore [b-other] | accepted prevent | [{"type":"focus-answer","answer":"a-red"}]',
		reset:
			'ready/seen | active a | focus none | a[] b[b-other] | awaiting render restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"write-input","answer":"b-other","text":"kept"},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"kept"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'confirm-key-pressed':
			'ready/seen | active a | focus none | a[]! b[] | awaiting render restore [b-other] | accepted prevent | [{"type":"focus-answer","answer":"a-red"}]',
		'vertical-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted prevent | [{"type":"focus-answer-now","answer":"a-red"},{"type":"click-answer","answer":"a-red"}]',
		'horizontal-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted prevent | []',
		'enter-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted prevent | []',
		'shortcut-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted prevent | [{"type":"focus-answer-now","answer":"a-blue"},{"type":"click-answer","answer":"a-blue"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'ready/controlled': {
		rendered: 'same | ignored | []',
		'render-awaited': 'same | ignored | []',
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
			'ready/seen | active a | focus none | a[] b[] | awaiting render restore [b-other] | accepted | [{"type":"await-render"}]',
		'input-validity-read': 'ready/seen | active a | focus none | a[] b[] | accepted | []',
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
			'ready/seen | active a | focus none | a[] b[b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"write-input","answer":"b-other","text":"kept"},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"kept"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'confirm-key-pressed':
			'ready/seen | active a | focus none | a[]! b[] | accepted prevent | [{"type":"focus-answer","answer":"a-red"}]',
		'vertical-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | accepted prevent | [{"type":"focus-answer-now","answer":"a-red"},{"type":"click-answer","answer":"a-red"}]',
		'horizontal-arrow-pressed': 'ready/seen | active a | focus none | a[] b[] | accepted prevent | []',
		'enter-pressed': 'ready/seen | active a | focus none | a[] b[] | accepted prevent | []',
		'shortcut-pressed':
			'ready/seen | active a | focus none | a[] b[] | accepted prevent | [{"type":"focus-answer-now","answer":"a-blue"},{"type":"click-answer","answer":"a-blue"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'ready/due+restore': {
		rendered:
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"write-input","answer":"b-other","text":"kept"},{"type":"warn","message":"Item \\"a\\" has different required values in Root.items and Questionnaire.Item."}]',
		'render-awaited':
			'ready/seen | active a | focus none | a[] b[] | accepted | [{"type":"write-input","answer":"b-other","text":"kept"},{"type":"warn","message":"Item \\"a\\" has different required values in Root.items and Questionnaire.Item."}]',
		'inputs-changed':
			'ready/seen | active b | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | [{"type":"focus-item","item":"item-b"}]',
		'inputs-changed/unchanged': 'same | ignored | []',
		'item-added':
			'ready/seen | active a | focus none | a[] b[] c[] | awaiting render check restore [b-other] | accepted | [{"type":"emit-status","item":"item-c","status":"unanswered"}]',
		'item-placed':
			'ready/seen | active a | focus none | b[] a[] | awaiting render check restore [b-other] | accepted | []',
		'item-removed':
			'ready/seen | active a | focus none | a[] | awaiting render check restore [b-other] | accepted | []',
		'item-facts-changed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'item-focus-left':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | [{"type":"emit-touched","touch":"touch-a"}]',
		'answer-added':
			'ready/seen | active a | focus none | a[a-green] b[] | awaiting render check restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue","a-green"]}]',
		'answer-removed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | []',
		'control-attached':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'control-detached':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]}]',
		'answer-facts-changed':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render check restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'choice-toggled':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render check restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":"blue"},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'input-typed': 'same | ignored | []',
		'input-validity-read':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | []',
		'value-written':
			'ready/seen | active a | focus none | a[a-blue] b[] | awaiting render check restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-status","item":"item-a","status":"answered"}]',
		'change-registered':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | []',
		'touch-registered':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | []',
		'form-disabled-set':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted | []',
		'previous-pressed': 'same | ignored | []',
		'next-pressed':
			'ready/seen | active a | focus none | a[]! b[] | awaiting render check restore [b-other] | accepted | [{"type":"focus-answer","answer":"a-red"}]',
		'skip-pressed': 'same | ignored | []',
		submitted:
			'ready/seen | active a | focus none | a[]! b[] | awaiting render check restore [b-other] | accepted prevent | [{"type":"focus-answer","answer":"a-red"}]',
		reset:
			'ready/seen | active a | focus none | a[] b[b-other] | awaiting render check restore [b-other] | accepted | [{"type":"sync-answers","answers":["a-red","a-blue"]},{"type":"emit-value","change":"change-a","value":""},{"type":"write-input","answer":"b-other","text":"kept"},{"type":"sync-answers","answers":["b-s","b-other"]},{"type":"emit-value","change":"change-b","value":"kept"},{"type":"emit-status","item":"item-b","status":"answered"}]',
		'confirm-key-pressed':
			'ready/seen | active a | focus none | a[]! b[] | awaiting render check restore [b-other] | accepted prevent | [{"type":"focus-answer","answer":"a-red"}]',
		'vertical-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted prevent | [{"type":"focus-answer-now","answer":"a-red"},{"type":"click-answer","answer":"a-red"}]',
		'horizontal-arrow-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted prevent | []',
		'enter-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted prevent | []',
		'shortcut-pressed':
			'ready/seen | active a | focus none | a[] b[] | awaiting render check restore [b-other] | accepted prevent | [{"type":"focus-answer-now","answer":"a-blue"},{"type":"click-answer","answer":"a-blue"}]',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		rendered: 'same | ignored | []',
		'render-awaited': 'same | ignored | []',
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
		'input-validity-read': 'same | ignored | []',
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

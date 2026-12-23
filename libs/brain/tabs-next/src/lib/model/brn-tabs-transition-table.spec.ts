import type { BrnPx } from '@spartan-ng/brain/core';
import { describe, expect, it, test } from 'vitest';
import type { BrnTabsEvent } from './brn-tabs-events';
import { brnInitialTabsState, type BrnTabsCommand, type BrnTabsState } from './brn-tabs-model';
import { brnTabsWaitEndEvent, nextBrnTabsState } from './brn-tabs-steps';
import {
	type ColumnName,
	columns,
	columnType,
	outcomeOf,
	type Parts,
	PLACEMENTS,
	type Row,
	rowKind,
	rows,
} from './brn-tabs-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	unbound: {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'unbound | {"value":"c","control":"controlled","initial":{"kind":"established"},"change":1} | []',
		'value-input-changed/unknown':
			'unbound | {"value":"z","control":"controlled","initial":{"kind":"established"},"change":1} | []',
		'value-input-changed/origin':
			'unbound | {"value":"a","control":"controlled","initial":{"kind":"established"},"change":1} | []',
		'value-input-changed/null':
			'unbound | {"value":null,"control":"controlled","initial":{"kind":"established"},"change":1} | []',
		'value-input-unbound': 'unbound | {} | []',
		'default-value-input-changed/c':
			'unbound | {"value":"c","initial":{"kind":"explicit-held","value":"c"},"change":1} | []',
		'default-value-input-changed/null':
			'unbound | {"value":null,"initial":{"kind":"explicit-held","value":null},"change":1} | []',
		'default-value-input-unbound': 'unbound | {} | []',
		'orientation-input-changed': 'unbound | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'unbound | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/false': 'unbound | {} | []',
		'list-added': 'unbound | {"list":"other-list"} | []',
		'list-removed': 'unbound | {} | []',
		'list-removed/other': 'unbound | {} | []',
		'tab-added':
			'unbound | {"tabs":[{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'unbound | {"tabs":[{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'unbound | {"tabs":[{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled': 'unbound | {} | []',
		'tab-input-changed/enabled': 'unbound | {} | []',
		'tab-added/selected-disabled':
			'unbound | {"tabs":[{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value': 'unbound | {} | []',
		'tab-removed': 'unbound | {} | []',
		'tab-removed/unknown': 'unbound | {} | []',
		'parts-moved': 'unbound | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled': 'unbound | {} | []',
		'tab-pointer-down':
			'unbound | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'unbound | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'unbound | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'unbound | {} | []',
		'pointer-ended/stale': 'unbound | {} | []',
		'tab-focused': 'unbound | {} | []',
		'tab-focused/disabled': 'unbound | {} | []',
		'tab-focused/selected': 'unbound | {} | []',
		'tab-pressed': 'unbound | {} | []',
		'tab-pressed/key': 'unbound | {} | []',
		'tab-pressed/key-modified': 'unbound | {} | []',
		'tab-pressed/key-disabled': 'unbound | {} | []',
		'tab-pressed/key-selected': 'unbound | {} | []',
		'tab-pressed/script': 'unbound | {} | []',
		'tab-pressed/disabled': 'unbound | {} | []',
		'tab-pressed/selected': 'unbound | {} | []',
		'program-select': 'unbound | {} | []',
		'program-select/disabled': 'unbound | {} | []',
		'program-select/unknown': 'unbound | {} | []',
		'program-select/same': 'unbound | {} | []',
		'change-cancelled': 'unbound | {} | []',
		'change-cancelled/stale': 'unbound | {} | []',
		'change-answered': 'unbound | {} | []',
		'change-answered/stale': 'unbound | {} | []',
		'panel-added':
			'unbound | {"settled":false,"panels":[{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'unbound | {"settled":false,"panels":[{"panel":"panel-c4","value":"a","id":"pid-c4","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited': 'unbound | {} | []',
		'panel-added/inherited-unknown': 'unbound | {} | []',
		'panel-added/bare-selected':
			'unbound | {"settled":false,"panels":[{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed': 'unbound | {} | []',
		'panel-input-changed/inherited': 'unbound | {} | []',
		'panel-input-changed/own-in-presence': 'unbound | {} | []',
		'panel-input-changed/unknown': 'unbound | {} | []',
		'panel-removed': 'unbound | {} | []',
		'presence-added':
			'unbound | {"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'unbound | {"presences":[{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added': 'unbound | {} | []',
		'lazy-added/selected': 'unbound | {} | []',
		'lazy-added/unknown-panel': 'unbound | {} | []',
		'presence-input-changed': 'unbound | {} | []',
		'presence-input-changed/value': 'unbound | {} | []',
		'presence-input-changed/lazy': 'unbound | {} | []',
		'presence-removed': 'unbound | {} | []',
		'mount-due': 'unbound | {} | []',
		'mount-due/lazy': 'unbound | {} | []',
		'mount-due/unknown': 'unbound | {} | []',
		'unmount-due': 'unbound | {} | []',
		'unmount-due/lazy': 'unbound | {} | []',
		'unmount-due/unknown': 'unbound | {} | []',
		'wait-ended/frame': 'unbound | {} | []',
		'wait-ended/paint': 'unbound | {} | []',
		'wait-ended/animations': 'unbound | {} | []',
		'wait-ended/animations-stale': 'unbound | {} | []',
		'wait-ended/animations-panel': 'unbound | {} | []',
		'wait-ended/frame-presence': 'unbound | {} | []',
		'wait-ended/lazy': 'unbound | {} | []',
		'wait-ended/frame-stale': 'unbound | {} | []',
		'indicator-added': 'unbound | {"indicators":1} | []',
		'indicator-removed': 'unbound | {} | []',
		'layout-changed': 'unbound | {} | []',
		'indicator-measured': 'unbound | {} | []',
		'indicator-measured/same': 'unbound | {} | []',
		'indicator-measured/none': 'unbound | {} | []',
		'indicator-measured/stale': 'unbound | {} | []',
		'indicator-measured/other-list': 'unbound | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'unbound/controlled': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c': 'unbound | {"value":"c","initial":{"kind":"established"},"change":1} | []',
		'value-input-changed/unknown': 'unbound | {"value":"z","initial":{"kind":"established"},"change":1} | []',
		'value-input-changed/origin': 'unbound | {"value":"a","initial":{"kind":"established"},"change":1} | []',
		'value-input-changed/null': 'unbound | {"value":null,"initial":{"kind":"established"},"change":1} | []',
		'value-input-unbound': 'unbound | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'unbound | {"initial":{"kind":"explicit-held","value":"c"}} | []',
		'default-value-input-changed/null': 'unbound | {"initial":{"kind":"explicit-held","value":null}} | []',
		'default-value-input-unbound': 'unbound | {} | []',
		'orientation-input-changed': 'unbound | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'unbound | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/false': 'unbound | {} | []',
		'list-added': 'unbound | {"list":"other-list"} | []',
		'list-removed': 'unbound | {} | []',
		'list-removed/other': 'unbound | {} | []',
		'tab-added':
			'unbound | {"tabs":[{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'unbound | {"tabs":[{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'unbound | {"tabs":[{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled': 'unbound | {} | []',
		'tab-input-changed/enabled': 'unbound | {} | []',
		'tab-added/selected-disabled':
			'unbound | {"tabs":[{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value': 'unbound | {} | []',
		'tab-removed': 'unbound | {} | []',
		'tab-removed/unknown': 'unbound | {} | []',
		'parts-moved': 'unbound | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled': 'unbound | {} | []',
		'tab-pointer-down':
			'unbound | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'unbound | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'unbound | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'unbound | {} | []',
		'pointer-ended/stale': 'unbound | {} | []',
		'tab-focused': 'unbound | {} | []',
		'tab-focused/disabled': 'unbound | {} | []',
		'tab-focused/selected': 'unbound | {} | []',
		'tab-pressed': 'unbound | {} | []',
		'tab-pressed/key': 'unbound | {} | []',
		'tab-pressed/key-modified': 'unbound | {} | []',
		'tab-pressed/key-disabled': 'unbound | {} | []',
		'tab-pressed/key-selected': 'unbound | {} | []',
		'tab-pressed/script': 'unbound | {} | []',
		'tab-pressed/disabled': 'unbound | {} | []',
		'tab-pressed/selected': 'unbound | {} | []',
		'program-select': 'unbound | {} | []',
		'program-select/disabled': 'unbound | {} | []',
		'program-select/unknown': 'unbound | {} | []',
		'program-select/same': 'unbound | {} | []',
		'change-cancelled': 'unbound | {} | []',
		'change-cancelled/stale': 'unbound | {} | []',
		'change-answered': 'unbound | {} | []',
		'change-answered/stale': 'unbound | {} | []',
		'panel-added':
			'unbound | {"settled":false,"panels":[{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'unbound | {"settled":false,"panels":[{"panel":"panel-c4","value":"a","id":"pid-c4","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited': 'unbound | {} | []',
		'panel-added/inherited-unknown': 'unbound | {} | []',
		'panel-added/bare-selected':
			'unbound | {"settled":false,"panels":[{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed': 'unbound | {} | []',
		'panel-input-changed/inherited': 'unbound | {} | []',
		'panel-input-changed/own-in-presence': 'unbound | {} | []',
		'panel-input-changed/unknown': 'unbound | {} | []',
		'panel-removed': 'unbound | {} | []',
		'presence-added':
			'unbound | {"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'unbound | {"presences":[{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added': 'unbound | {} | []',
		'lazy-added/selected': 'unbound | {} | []',
		'lazy-added/unknown-panel': 'unbound | {} | []',
		'presence-input-changed': 'unbound | {} | []',
		'presence-input-changed/value': 'unbound | {} | []',
		'presence-input-changed/lazy': 'unbound | {} | []',
		'presence-removed': 'unbound | {} | []',
		'mount-due': 'unbound | {} | []',
		'mount-due/lazy': 'unbound | {} | []',
		'mount-due/unknown': 'unbound | {} | []',
		'unmount-due': 'unbound | {} | []',
		'unmount-due/lazy': 'unbound | {} | []',
		'unmount-due/unknown': 'unbound | {} | []',
		'wait-ended/frame': 'unbound | {} | []',
		'wait-ended/paint': 'unbound | {} | []',
		'wait-ended/animations': 'unbound | {} | []',
		'wait-ended/animations-stale': 'unbound | {} | []',
		'wait-ended/animations-panel': 'unbound | {} | []',
		'wait-ended/frame-presence': 'unbound | {} | []',
		'wait-ended/lazy': 'unbound | {} | []',
		'wait-ended/frame-stale': 'unbound | {} | []',
		'indicator-added': 'unbound | {"indicators":1} | []',
		'indicator-removed': 'unbound | {} | []',
		'layout-changed': 'unbound | {} | []',
		'indicator-measured': 'unbound | {} | []',
		'indicator-measured/same': 'unbound | {} | []',
		'indicator-measured/none': 'unbound | {} | []',
		'indicator-measured/stale': 'unbound | {} | []',
		'indicator-measured/other-list': 'unbound | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'unbound/explicit': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c': 'unbound | {"value":"c","control":"controlled","change":1} | []',
		'value-input-changed/unknown': 'unbound | {"value":"z","control":"controlled","change":1} | []',
		'value-input-changed/origin': 'unbound | {"value":"a","control":"controlled","change":1} | []',
		'value-input-changed/null': 'unbound | {"value":null,"control":"controlled","change":1} | []',
		'value-input-unbound': 'unbound | {} | []',
		'default-value-input-changed/c':
			'unbound | {"value":"c","initial":{"kind":"explicit-held","value":"c"},"change":1} | []',
		'default-value-input-changed/null':
			'unbound | {"value":null,"initial":{"kind":"explicit-held","value":null},"change":1} | []',
		'default-value-input-unbound': 'unbound | {} | []',
		'orientation-input-changed': 'unbound | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'unbound | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/false': 'unbound | {} | []',
		'list-added': 'unbound | {"list":"other-list"} | []',
		'list-removed': 'unbound | {} | []',
		'list-removed/other': 'unbound | {} | []',
		'tab-added':
			'unbound | {"tabs":[{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'unbound | {"tabs":[{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'unbound | {"tabs":[{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled': 'unbound | {} | []',
		'tab-input-changed/enabled': 'unbound | {} | []',
		'tab-added/selected-disabled':
			'unbound | {"tabs":[{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value': 'unbound | {} | []',
		'tab-removed': 'unbound | {} | []',
		'tab-removed/unknown': 'unbound | {} | []',
		'parts-moved': 'unbound | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled': 'unbound | {} | []',
		'tab-pointer-down':
			'unbound | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'unbound | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'unbound | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'unbound | {} | []',
		'pointer-ended/stale': 'unbound | {} | []',
		'tab-focused': 'unbound | {} | []',
		'tab-focused/disabled': 'unbound | {} | []',
		'tab-focused/selected': 'unbound | {} | []',
		'tab-pressed': 'unbound | {} | []',
		'tab-pressed/key': 'unbound | {} | []',
		'tab-pressed/key-modified': 'unbound | {} | []',
		'tab-pressed/key-disabled': 'unbound | {} | []',
		'tab-pressed/key-selected': 'unbound | {} | []',
		'tab-pressed/script': 'unbound | {} | []',
		'tab-pressed/disabled': 'unbound | {} | []',
		'tab-pressed/selected': 'unbound | {} | []',
		'program-select': 'unbound | {} | []',
		'program-select/disabled': 'unbound | {} | []',
		'program-select/unknown': 'unbound | {} | []',
		'program-select/same': 'unbound | {} | []',
		'change-cancelled': 'unbound | {} | []',
		'change-cancelled/stale': 'unbound | {} | []',
		'change-answered': 'unbound | {} | []',
		'change-answered/stale': 'unbound | {} | []',
		'panel-added':
			'unbound | {"settled":false,"panels":[{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'unbound | {"settled":false,"panels":[{"panel":"panel-c4","value":"a","id":"pid-c4","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited': 'unbound | {} | []',
		'panel-added/inherited-unknown': 'unbound | {} | []',
		'panel-added/bare-selected':
			'unbound | {"settled":false,"panels":[{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed': 'unbound | {} | []',
		'panel-input-changed/inherited': 'unbound | {} | []',
		'panel-input-changed/own-in-presence': 'unbound | {} | []',
		'panel-input-changed/unknown': 'unbound | {} | []',
		'panel-removed': 'unbound | {} | []',
		'presence-added':
			'unbound | {"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'unbound | {"presences":[{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added': 'unbound | {} | []',
		'lazy-added/selected': 'unbound | {} | []',
		'lazy-added/unknown-panel': 'unbound | {} | []',
		'presence-input-changed': 'unbound | {} | []',
		'presence-input-changed/value': 'unbound | {} | []',
		'presence-input-changed/lazy': 'unbound | {} | []',
		'presence-removed': 'unbound | {} | []',
		'mount-due': 'unbound | {} | []',
		'mount-due/lazy': 'unbound | {} | []',
		'mount-due/unknown': 'unbound | {} | []',
		'unmount-due': 'unbound | {} | []',
		'unmount-due/lazy': 'unbound | {} | []',
		'unmount-due/unknown': 'unbound | {} | []',
		'wait-ended/frame': 'unbound | {} | []',
		'wait-ended/paint': 'unbound | {} | []',
		'wait-ended/animations': 'unbound | {} | []',
		'wait-ended/animations-stale': 'unbound | {} | []',
		'wait-ended/animations-panel': 'unbound | {} | []',
		'wait-ended/frame-presence': 'unbound | {} | []',
		'wait-ended/lazy': 'unbound | {} | []',
		'wait-ended/frame-stale': 'unbound | {} | []',
		'indicator-added': 'unbound | {"indicators":1} | []',
		'indicator-removed': 'unbound | {} | []',
		'layout-changed': 'unbound | {} | []',
		'indicator-measured': 'unbound | {} | []',
		'indicator-measured/same': 'unbound | {} | []',
		'indicator-measured/none': 'unbound | {} | []',
		'indicator-measured/stale': 'unbound | {} | []',
		'indicator-measured/other-list': 'unbound | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	resting: {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/controlled': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {} | []',
		'value-input-changed/null':
			'resting | {"value":null,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/null': 'resting | {} | []',
		'default-value-input-unbound': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown':
			'asking | {"asks":1,"proposal":{"value":"z","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"z","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/controlled-from-start': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"ending","since":2}}}],"change":2} | [{"type":"mark-active","tab":"tab-b","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"panel","panel":"panel-b"}},"panel":"panel-b"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","direction":"right","basis":{"kind":"awaiting-tab","from":"b"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"ending","since":2}}}],"change":2} | [{"type":"mark-active","tab":"tab-b","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"panel","panel":"panel-b"}},"panel":"panel-b"}]',
		'value-input-changed/origin':
			'resting | {"value":"a","direction":"left","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":false}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"ending","since":2}}}],"change":2} | [{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"mark-active","tab":"tab-b","active":false},{"type":"await-frame","wait":{"kind":"starting-paint","change":2,"owner":{"kind":"panel","panel":"panel-a"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"panel","panel":"panel-b"}},"panel":"panel-b"}]',
		'value-input-changed/null':
			'resting | {"value":null,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"ending","since":2}}}],"change":2} | [{"type":"mark-active","tab":"tab-b","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"panel","panel":"panel-b"}},"panel":"panel-b"}]',
		'value-input-unbound': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/null': 'resting | {} | []',
		'default-value-input-unbound': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added': 'resting | {"activateOnFocus":false,"list":"other-list"} | []',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/enabled': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"focus"}]',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | [{"type":"emit-activated","value":"b"}]',
		'tab-pressed/key-selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":0},{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"key"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | [{"type":"emit-activated","value":"b"}]',
		'tab-pressed/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"click"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"click"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown':
			'asking | {"asks":1,"proposal":{"value":"z","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"z","direction":"right","source":null}]',
		'program-select/same':
			'asking | {"asks":1,"proposal":{"value":"a","tab":null,"direction":"left","source":null}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":null}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-c4","value":"a","id":"pid-c4","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited': 'resting | {} | []',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'resting | {"presences":[{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-b2"}]',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"absent"}]} | []',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed': 'resting | {} | []',
		'presence-input-changed/value': 'resting | {} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":1} | [{"type":"measure-indicator","tab":"tab-b","list":"list"}]',
		'indicator-removed': 'resting | {} | []',
		'layout-changed': 'resting | {} | []',
		'indicator-measured': 'resting | {} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/unsettled': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}]} | []',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}]} | []',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}]} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | [{"type":"mark-active","tab":"tab-a","active":false}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | []',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}]} | []',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | [{"type":"mark-active","tab":"tab-a","active":false}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | []',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {} | []',
		'parts-settled':
			'resting | {"settled":true,"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | []',
		'panel-added/own-differs':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | []',
		'panel-added/inherited':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | []',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/list-manual': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/false': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/implicit-pending': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","initial":{"kind":"established"},"direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","initial":{"kind":"established"},"direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled","initial":{"kind":"established"}} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","initial":{"kind":"established"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound':
			'resting | {"initial":{"kind":"established"}} | [{"type":"announce-change","value":"a","reason":"initial"}]',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"initial":{"kind":"established"},"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"announce-change","value":"a","reason":"initial"},{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/implicit-unselected': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","initial":{"kind":"established"},"change":1} | [{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","initial":{"kind":"established"},"basis":{"kind":"awaiting-tab","from":0},"change":1} | []',
		'value-input-changed/origin':
			'resting | {"value":"a","control":"controlled","initial":{"kind":"established"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":1,"painted":false}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-a"},{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-a"}}},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"panel","panel":"panel-a"}}},{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","initial":{"kind":"established"},"change":1} | []',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added': 'resting | {"activateOnFocus":false,"list":"other-list"} | []',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}]} | []',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}]} | []',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}]} | []',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | []',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | []',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}]} | []',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | []',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | []',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {} | []',
		'parts-settled':
			'resting | {"value":"a","initial":{"kind":"established"},"settled":true,"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}],"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-a"},{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"measure-indicator","tab":"tab-a","list":"list"},{"type":"announce-change","value":"a","reason":"initial"},{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"none","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"none","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"none","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"none","source":"focus"}]',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"none","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"none","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"none","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"none","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"none","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"none","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"none","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":0},{"type":"ask-change","ask":1,"value":"a","direction":"none","source":"key"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"none","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"none","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"none","source":"click"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"none","source":"click"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"none","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"none","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same':
			'asking | {"asks":1,"proposal":{"value":"a","tab":null,"direction":"none","source":null}} | [{"type":"ask-change","ask":1,"value":"a","direction":"none","source":null}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-added/own-differs':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"a","id":"pid-c4","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-added/inherited': 'resting | {} | []',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added': 'resting | {} | []',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"absent"}]} | []',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed': 'resting | {} | []',
		'presence-input-changed/value': 'resting | {} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | []',
		'indicator-removed': 'resting | {"indicators":0} | []',
		'layout-changed': 'resting | {} | []',
		'indicator-measured': 'resting | {} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/explicit-held': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"ending","since":1}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-b"}},"panel":"panel-b"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"b"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"ending","since":1}}}],"box":null,"change":1} | [{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-b"}},"panel":"panel-b"}]',
		'value-input-changed/origin':
			'resting | {"value":"a","control":"controlled","direction":"left","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":1,"painted":false}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"ending","since":1}}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"panel","panel":"panel-a"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-b"}},"panel":"panel-b"},{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"ending","since":1}}}],"box":null,"change":1} | [{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-b"}},"panel":"panel-b"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-b","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-b","active":true},{"type":"reveal-tab","tab":"tab-b","list":"list"},{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"measure-indicator","tab":"tab-b","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"focus"}]',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":0},{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"key"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"click"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"click"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same':
			'asking | {"asks":1,"proposal":{"value":"a","tab":null,"direction":"left","source":null}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":null}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-b2"}]',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"absent"}]} | []',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-b","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-b","list":"list"}]',
		'indicator-measured': 'resting | {} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/explicit-held-elsewhere': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/primary-press': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down': 'resting | {"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'pointer-ended': 'resting | {"press":{"kind":"primary-released","tab":"tab-c"}} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/key-selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/primary-released': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/key-selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/secondary-press': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/secondary': 'resting | {"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'pointer-ended': 'resting | {"press":{"kind":"none"}} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/key-selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/activated-press-unfollowed': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {} | []',
		'value-input-changed/null':
			'resting | {"value":null,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/null': 'resting | {} | []',
		'default-value-input-unbound': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":2,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":2,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/key':
			'asking | {"press":{"kind":"none"},"asks":2,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":2,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"press":{"kind":"none"},"asks":2,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":2,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/key-selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"press":{"kind":"none"},"asks":2,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":2,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":2,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":2,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown':
			'asking | {"asks":2,"proposal":{"value":"z","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":2,"value":"z","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/activated-press': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c': 'resting | {"control":"controlled"} | []',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","basis":{"kind":"awaiting-tab","from":"c"},"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"}],"box":null,"change":2} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":null}]',
		'value-input-changed/origin':
			'resting | {"value":"a","control":"controlled","direction":"left","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"}],"change":2} | [{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":null},{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","direction":"none","presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"}],"box":null,"change":2} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":null}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-c","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}}]} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":2} | [{"type":"watch-pointer-end","press":2}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected':
			'asking | {"asks":2,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"focus"}} | [{"type":"ask-change","ask":2,"value":"a","direction":"left","source":"focus"}]',
		'tab-pressed': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/key': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key-modified': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key-disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/key-selected':
			'asking | {"press":{"kind":"none"},"asks":2,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":0},{"type":"ask-change","ask":2,"value":"a","direction":"left","source":"key"}]',
		'tab-pressed/script': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/selected':
			'asking | {"press":{"kind":"none"},"asks":2,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"click"}} | [{"type":"ask-change","ask":2,"value":"a","direction":"left","source":"click"}]',
		'program-select': 'resting | {} | []',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same':
			'asking | {"asks":2,"proposal":{"value":"a","tab":null,"direction":"left","source":null}} | [{"type":"ask-change","ask":2,"value":"a","direction":"left","source":null}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"absent"}]} | []',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"}]} | []',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"closed"},"view":"created"}]} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-measured': 'resting | {} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/awaiting-tab': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","basis":{"kind":"settled"},"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown': 'resting | {} | []',
		'value-input-changed/origin':
			'resting | {"value":"a","direction":"none","basis":{"kind":"settled"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":1,"painted":false}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"panel","panel":"panel-a"}}},{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'value-input-changed/null':
			'resting | {"value":null,"direction":"none","basis":{"kind":"settled"},"change":1} | []',
		'value-input-unbound':
			'resting | {"value":"a","control":"uncontrolled","direction":"none","basis":{"kind":"settled"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":1,"painted":false}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"panel","panel":"panel-a"}}},{"type":"measure-indicator","tab":"tab-a","list":"list"},{"type":"announce-change","value":"a","reason":"missing"}]',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/null': 'resting | {} | []',
		'default-value-input-unbound': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added': 'resting | {"activateOnFocus":false,"list":"other-list"} | []',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"mark-active","tab":"tab-z","active":true},{"type":"reveal-tab","tab":"tab-z","list":"list"},{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"left","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"left","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"focus"}]',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"left","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"left","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"left","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"left","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"left","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"left","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":0},{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"key"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"left","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"left","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"click"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"click"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"left","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"left","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same':
			'asking | {"asks":1,"proposal":{"value":"a","tab":null,"direction":"left","source":null}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":null}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"absent"}]} | []',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | []',
		'indicator-removed': 'resting | {"indicators":0} | []',
		'layout-changed': 'resting | {} | []',
		'indicator-measured': 'resting | {} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/linked': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}],"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"queued"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"}],"change":1} | [{"type":"queue-mount","presence":"lazy-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}],"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-b"}]',
		'panel-input-changed/inherited':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c9","link":{"kind":"presence","presence":"presence-c"}}]} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed': 'resting | {} | []',
		'presence-input-changed/value':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"a","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}],"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"queued"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"}]} | [{"type":"queue-mount","presence":"lazy-c"}]',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed':
			'resting | {"presences":[{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"}]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/linked-queued': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c': 'resting | {} | []',
		'value-input-changed/unknown':
			'resting | {"value":"z","basis":{"kind":"awaiting-tab","from":"c"},"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"}],"box":null,"change":2} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":"panel-c"}]',
		'value-input-changed/origin':
			'resting | {"value":"a","direction":"left","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}],"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"}],"change":2} | [{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":"panel-c"},{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'value-input-changed/null':
			'resting | {"value":null,"direction":"none","presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"}],"box":null,"change":2} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":"panel-c"}]',
		'value-input-unbound': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/null': 'resting | {} | []',
		'default-value-input-unbound': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-c","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"focus"}]',
		'tab-pressed': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key-modified': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":0},{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"key"}]',
		'tab-pressed/script': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"click"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"click"}]',
		'program-select': 'resting | {} | []',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown':
			'asking | {"asks":1,"proposal":{"value":"z","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"z","direction":"right","source":null}]',
		'program-select/same':
			'asking | {"asks":1,"proposal":{"value":"a","tab":null,"direction":"left","source":null}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":null}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}]} | []',
		'panel-input-changed/inherited':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c9","link":{"kind":"presence","presence":"presence-c"}}]} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"queued"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"queued"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"queued"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"queued"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"absent"}]} | []',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed': 'resting | {} | []',
		'presence-input-changed/value':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"a","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}],"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"closed"},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"absent"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"}]} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed':
			'resting | {"presences":[{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"queued"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"}]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"},{"policy":"once-selected","presence":"lazy-c","panel":"panel-c","view":"created"},{"policy":"once-selected","presence":"lazy-b","panel":"panel-b","view":"absent"}]} | [{"type":"mount-presence","presence":"lazy-c"}]',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c","value":"c","id":"pid-c","link":{"kind":"presence","presence":"presence-c"}}]} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-measured': 'resting | {} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/queued': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c': 'resting | {} | []',
		'value-input-changed/unknown':
			'resting | {"value":"z","basis":{"kind":"awaiting-tab","from":"c"},"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"queued"}],"box":null,"change":2} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":null}]',
		'value-input-changed/origin':
			'resting | {"value":"a","direction":"left","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"queued"}],"change":2} | [{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":null},{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'value-input-changed/null':
			'resting | {"value":null,"direction":"none","presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"queued"}],"box":null,"change":2} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":null}]',
		'value-input-unbound': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/null': 'resting | {} | []',
		'default-value-input-unbound': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-c","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}}]} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"focus"}]',
		'tab-pressed': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key-modified': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":0},{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"key"}]',
		'tab-pressed/script': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"click"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"click"}]',
		'program-select': 'resting | {} | []',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown':
			'asking | {"asks":1,"proposal":{"value":"z","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"z","direction":"right","source":null}]',
		'program-select/same':
			'asking | {"asks":1,"proposal":{"value":"a","tab":null,"direction":"left","source":null}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":null}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"absent"}]} | []',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}]} | []',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"closed"},"view":"queued"}]} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-measured': 'resting | {} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/removing': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"created"}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"removing"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"removing"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"removing"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"removing"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"created"}]} | []',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"created"}]} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"}]} | [{"type":"unmount-presence","presence":"presence-c"}]',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/switched': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c': 'resting | {} | []',
		'value-input-changed/unknown':
			'resting | {"value":"z","basis":{"kind":"awaiting-tab","from":"c"},"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"}],"box":null,"change":2} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":null}]',
		'value-input-changed/origin':
			'resting | {"value":"a","direction":"left","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"}],"change":2} | [{"type":"mark-active","tab":"tab-a","active":true},{"type":"reveal-tab","tab":"tab-a","list":"list"},{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":null},{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'value-input-changed/null':
			'resting | {"value":null,"direction":"none","presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"}],"box":null,"change":2} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":2,"owner":{"kind":"presence","presence":"presence-c"}},"panel":null}]',
		'value-input-unbound': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/null': 'resting | {} | []',
		'default-value-input-unbound': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-c","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}}]} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"focus"}]',
		'tab-pressed': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key-modified': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":0},{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"key"}]',
		'tab-pressed/script': 'resting | {} | [{"type":"emit-activated","value":"c"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"click"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"click"}]',
		'program-select': 'resting | {} | []',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown':
			'asking | {"asks":1,"proposal":{"value":"z","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"z","direction":"right","source":null}]',
		'program-select/same':
			'asking | {"asks":1,"proposal":{"value":"a","tab":null,"direction":"left","source":null}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":null}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":true},"view":"created"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"closed"},"view":"absent"}]} | []',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":true},"view":"created"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":true},"view":"created"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":true},"view":"created"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"absent"}]} | []',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":true},"view":"created"}]} | []',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"closed"},"view":"created"}]} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'wait-ended/frame-presence':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"open"},"view":"created"}]} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-measured': 'resting | {} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/starting': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":3}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"open"},"view":"created"}],"change":3} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-animations","wait":{"kind":"ending-animations","change":3,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":3}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":3} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":3,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {} | []',
		'value-input-changed/null':
			'resting | {"value":null,"direction":"none","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":3}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":3} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":3,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/null': 'resting | {} | []',
		'default-value-input-unbound': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":false}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown':
			'asking | {"asks":1,"proposal":{"value":"z","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"z","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":false}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":false}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":false}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":false}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":false}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"}]} | []',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"created"}]} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":true}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"await-frame","wait":{"kind":"starting-frame","change":2,"owner":{"kind":"panel","panel":"panel-a"}}}]',
		'wait-ended/animations':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"removing"}]} | [{"type":"queue-unmount","presence":"presence-c"}]',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/painted': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":3}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"open"},"view":"created"}],"change":3} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-animations","wait":{"kind":"ending-animations","change":3,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":3}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":3} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":3,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'resting | {} | []',
		'value-input-changed/null':
			'resting | {"value":null,"direction":"none","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":3}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":3} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":3,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/null': 'resting | {} | []',
		'default-value-input-unbound': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added':
			'resting | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":true}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/key':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"announce-key-activation","list":"list","index":2},{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-modified':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"key"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"key"}]',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'tab-pressed/script':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown':
			'asking | {"asks":1,"proposal":{"value":"z","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"z","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":true}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":true}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":true}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":true}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"starting","since":2,"painted":true}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"ending","since":2},"view":"created"}]} | []',
		'presence-input-changed/value':
			'resting | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"created"}]} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"removing"}]} | [{"type":"queue-unmount","presence":"presence-c"}]',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/empty': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","basis":{"kind":"awaiting-tab","from":"a"},"change":1} | []',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","basis":{"kind":"awaiting-tab","from":"a"},"change":1} | []',
		'value-input-changed/origin': 'resting | {"control":"controlled"} | []',
		'value-input-changed/null': 'resting | {"value":null,"control":"controlled","change":1} | []',
		'value-input-unbound':
			'resting | {"value":null,"change":1} | [{"type":"announce-change","value":null,"reason":"missing"}]',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'resting | {} | []',
		'activate-on-focus-input-changed/false': 'resting | {"activateOnFocus":false} | []',
		'list-added': 'resting | {"activateOnFocus":false,"list":"other-list"} | []',
		'list-removed': 'resting | {"activateOnFocus":false,"list":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'resting | {"tabs":[{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled': 'resting | {} | []',
		'tab-input-changed/enabled': 'resting | {} | []',
		'tab-added/selected-disabled':
			'resting | {"tabs":[{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value': 'resting | {} | []',
		'tab-removed': 'resting | {} | []',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-moved': 'resting | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'resting | {"value":null,"change":1} | [{"type":"announce-change","value":null,"reason":"missing"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'resting | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'resting | {} | []',
		'pointer-ended/stale': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed': 'resting | {} | []',
		'tab-pressed/key': 'resting | {} | []',
		'tab-pressed/key-modified': 'resting | {} | []',
		'tab-pressed/key-disabled': 'resting | {} | []',
		'tab-pressed/key-selected': 'resting | {} | []',
		'tab-pressed/script': 'resting | {} | []',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | []',
		'program-select': 'resting | {} | []',
		'program-select/disabled': 'resting | {} | []',
		'program-select/unknown': 'resting | {} | []',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"own","slot":{"kind":"closed"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'resting | {"settled":false,"panels":[{"panel":"panel-c4","value":"a","id":"pid-c4","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited': 'resting | {} | []',
		'panel-added/inherited-unknown': 'resting | {} | []',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed': 'resting | {} | []',
		'panel-input-changed/inherited': 'resting | {} | []',
		'panel-input-changed/own-in-presence': 'resting | {} | []',
		'panel-input-changed/unknown': 'resting | {} | []',
		'panel-removed': 'resting | {} | []',
		'presence-added':
			'resting | {"presences":[{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'resting | {"presences":[{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added': 'resting | {} | []',
		'lazy-added/selected': 'resting | {} | []',
		'lazy-added/unknown-panel': 'resting | {} | []',
		'presence-input-changed': 'resting | {} | []',
		'presence-input-changed/value': 'resting | {} | []',
		'presence-input-changed/lazy': 'resting | {} | []',
		'presence-removed': 'resting | {} | []',
		'mount-due': 'resting | {} | []',
		'mount-due/lazy': 'resting | {} | []',
		'mount-due/unknown': 'resting | {} | []',
		'unmount-due': 'resting | {} | []',
		'unmount-due/lazy': 'resting | {} | []',
		'unmount-due/unknown': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'wait-ended/animations-stale': 'resting | {} | []',
		'wait-ended/animations-panel': 'resting | {} | []',
		'wait-ended/frame-presence': 'resting | {} | []',
		'wait-ended/lazy': 'resting | {} | []',
		'wait-ended/frame-stale': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | []',
		'indicator-removed': 'resting | {"indicators":0} | []',
		'layout-changed': 'resting | {} | []',
		'indicator-measured': 'resting | {} | []',
		'indicator-measured/same': 'resting | {} | []',
		'indicator-measured/none': 'resting | {} | []',
		'indicator-measured/stale': 'resting | {} | []',
		'indicator-measured/other-list': 'resting | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	asking: {
		'inputs-bound': 'asking | {} | []',
		'value-input-changed/c':
			'asking | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'asking | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'asking | {"control":"controlled"} | []',
		'value-input-changed/null':
			'asking | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'asking | {} | []',
		'default-value-input-changed/c': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'asking | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'asking | {} | []',
		'activate-on-focus-input-changed/false': 'asking | {"activateOnFocus":false} | []',
		'list-added':
			'asking | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'asking | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'asking | {} | []',
		'tab-added':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'asking | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'asking | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'asking | {} | []',
		'parts-moved': 'asking | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'asking | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'asking | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'asking | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'asking | {} | []',
		'pointer-ended/stale': 'asking | {} | []',
		'tab-focused': 'asking | {} | []',
		'tab-focused/disabled': 'asking | {} | []',
		'tab-focused/selected': 'asking | {} | []',
		'tab-pressed': 'asking | {} | []',
		'tab-pressed/key': 'asking | {} | []',
		'tab-pressed/key-modified': 'asking | {} | []',
		'tab-pressed/key-disabled': 'asking | {} | []',
		'tab-pressed/key-selected': 'asking | {} | []',
		'tab-pressed/script': 'asking | {} | []',
		'tab-pressed/disabled': 'asking | {} | []',
		'tab-pressed/selected': 'asking | {} | []',
		'program-select': 'asking | {} | []',
		'program-select/disabled': 'asking | {} | []',
		'program-select/unknown': 'asking | {} | []',
		'program-select/same': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"},{"type":"emit-value-change","value":"c"},{"type":"emit-activated","value":"c"}]',
		'change-answered/stale': 'asking | {} | []',
		'panel-added':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'asking | {} | []',
		'panel-added/bare-selected':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'asking | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'asking | {} | []',
		'panel-input-changed/own-in-presence': 'asking | {} | []',
		'panel-input-changed/unknown': 'asking | {} | []',
		'panel-removed':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'asking | {} | []',
		'presence-input-changed':
			'asking | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'asking | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'asking | {} | []',
		'presence-removed': 'asking | {"presences":[]} | []',
		'mount-due': 'asking | {} | []',
		'mount-due/lazy': 'asking | {} | []',
		'mount-due/unknown': 'asking | {} | []',
		'unmount-due': 'asking | {} | []',
		'unmount-due/lazy': 'asking | {} | []',
		'unmount-due/unknown': 'asking | {} | []',
		'wait-ended/frame': 'asking | {} | []',
		'wait-ended/paint': 'asking | {} | []',
		'wait-ended/animations': 'asking | {} | []',
		'wait-ended/animations-stale': 'asking | {} | []',
		'wait-ended/animations-panel': 'asking | {} | []',
		'wait-ended/frame-presence': 'asking | {} | []',
		'wait-ended/lazy': 'asking | {} | []',
		'wait-ended/frame-stale': 'asking | {} | []',
		'indicator-added': 'asking | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'asking | {"indicators":0,"box":null} | []',
		'layout-changed': 'asking | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'asking | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'asking | {} | []',
		'indicator-measured/none': 'asking | {"box":null} | []',
		'indicator-measured/stale': 'asking | {} | []',
		'indicator-measured/other-list': 'asking | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'asking/controlled': {
		'inputs-bound': 'asking | {} | []',
		'value-input-changed/c':
			'asking | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'asking | {"value":"z","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'asking | {} | []',
		'value-input-changed/null':
			'asking | {"value":null,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'asking | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'asking | {} | []',
		'default-value-input-changed/null': 'asking | {} | []',
		'default-value-input-unbound': 'asking | {} | []',
		'orientation-input-changed': 'asking | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'asking | {} | []',
		'activate-on-focus-input-changed/false': 'asking | {"activateOnFocus":false} | []',
		'list-added':
			'asking | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'asking | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'asking | {} | []',
		'tab-added':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'asking | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'asking | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'asking | {} | []',
		'parts-moved': 'asking | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'asking | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'asking | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'asking | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'asking | {} | []',
		'pointer-ended/stale': 'asking | {} | []',
		'tab-focused': 'asking | {} | []',
		'tab-focused/disabled': 'asking | {} | []',
		'tab-focused/selected': 'asking | {} | []',
		'tab-pressed': 'asking | {} | []',
		'tab-pressed/key': 'asking | {} | []',
		'tab-pressed/key-modified': 'asking | {} | []',
		'tab-pressed/key-disabled': 'asking | {} | []',
		'tab-pressed/key-selected': 'asking | {} | []',
		'tab-pressed/script': 'asking | {} | []',
		'tab-pressed/disabled': 'asking | {} | []',
		'tab-pressed/selected': 'asking | {} | []',
		'program-select': 'asking | {} | []',
		'program-select/disabled': 'asking | {} | []',
		'program-select/unknown': 'asking | {} | []',
		'program-select/same': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered':
			'resting | {} | [{"type":"emit-value-change","value":"c"},{"type":"emit-activated","value":"c"}]',
		'change-answered/stale': 'asking | {} | []',
		'panel-added':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'asking | {} | []',
		'panel-added/bare-selected':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'asking | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'asking | {} | []',
		'panel-input-changed/own-in-presence': 'asking | {} | []',
		'panel-input-changed/unknown': 'asking | {} | []',
		'panel-removed':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'asking | {} | []',
		'presence-input-changed':
			'asking | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'asking | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'asking | {} | []',
		'presence-removed': 'asking | {"presences":[]} | []',
		'mount-due': 'asking | {} | []',
		'mount-due/lazy': 'asking | {} | []',
		'mount-due/unknown': 'asking | {} | []',
		'unmount-due': 'asking | {} | []',
		'unmount-due/lazy': 'asking | {} | []',
		'unmount-due/unknown': 'asking | {} | []',
		'wait-ended/frame': 'asking | {} | []',
		'wait-ended/paint': 'asking | {} | []',
		'wait-ended/animations': 'asking | {} | []',
		'wait-ended/animations-stale': 'asking | {} | []',
		'wait-ended/animations-panel': 'asking | {} | []',
		'wait-ended/frame-presence': 'asking | {} | []',
		'wait-ended/lazy': 'asking | {} | []',
		'wait-ended/frame-stale': 'asking | {} | []',
		'indicator-added': 'asking | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'asking | {"indicators":0,"box":null} | []',
		'layout-changed': 'asking | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'asking | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'asking | {} | []',
		'indicator-measured/none': 'asking | {"box":null} | []',
		'indicator-measured/stale': 'asking | {} | []',
		'indicator-measured/other-list': 'asking | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'asking/program': {
		'inputs-bound': 'asking | {} | []',
		'value-input-changed/c':
			'asking | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'asking | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/origin': 'asking | {"control":"controlled"} | []',
		'value-input-changed/null':
			'asking | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-unbound': 'asking | {} | []',
		'default-value-input-changed/c': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/null': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-unbound': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'asking | {"orientation":"vertical"} | []',
		'activate-on-focus-input-changed/true': 'asking | {} | []',
		'activate-on-focus-input-changed/false': 'asking | {"activateOnFocus":false} | []',
		'list-added':
			'asking | {"activateOnFocus":false,"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'asking | {"activateOnFocus":false,"list":null,"box":null} | []',
		'list-removed/other': 'asking | {} | []',
		'tab-added':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/awaited':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-z","value":"z","disabled":false,"id":"id-z"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"reveal-tab","tab":"tab-a2","list":"list"},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-input-changed/enabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":false,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected-disabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":true,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'asking | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'asking | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'asking | {} | []',
		'parts-moved': 'asking | {"settled":false} | [{"type":"settle-after-render"}]',
		'parts-settled':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'asking | {"press":{"kind":"primary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/other':
			'asking | {"press":{"kind":"primary-down","tab":"tab-a"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'tab-pointer-down/secondary':
			'asking | {"press":{"kind":"secondary-down","tab":"tab-c"},"presses":1} | [{"type":"watch-pointer-end","press":1}]',
		'pointer-ended': 'asking | {} | []',
		'pointer-ended/stale': 'asking | {} | []',
		'tab-focused': 'asking | {} | []',
		'tab-focused/disabled': 'asking | {} | []',
		'tab-focused/selected': 'asking | {} | []',
		'tab-pressed': 'asking | {} | []',
		'tab-pressed/key': 'asking | {} | []',
		'tab-pressed/key-modified': 'asking | {} | []',
		'tab-pressed/key-disabled': 'asking | {} | []',
		'tab-pressed/key-selected': 'asking | {} | []',
		'tab-pressed/script': 'asking | {} | []',
		'tab-pressed/disabled': 'asking | {} | []',
		'tab-pressed/selected': 'asking | {} | []',
		'program-select': 'asking | {} | []',
		'program-select/disabled': 'asking | {} | []',
		'program-select/unknown': 'asking | {} | []',
		'program-select/same': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"ending","since":1}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}],"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"starting","since":1,"painted":false},"view":"queued"}],"change":1} | [{"type":"queue-mount","presence":"presence-c"},{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"reveal-tab","tab":"tab-c","list":"list"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"},{"type":"emit-value-change","value":"c"}]',
		'change-answered/stale': 'asking | {} | []',
		'panel-added':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c2","value":"c","id":"pid-c2","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/own-differs':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c4","value":"c","id":"pid-c4","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-c3","value":"c","id":"pid-c3","link":{"kind":"presence","presence":"presence-c"}}]} | [{"type":"settle-after-render"}]',
		'panel-added/inherited-unknown': 'asking | {} | []',
		'panel-added/bare-selected':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}},{"panel":"panel-a2","value":"a","id":"pid-a2","link":{"kind":"own","slot":{"kind":"open"}}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'asking | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","link":{"kind":"own","slot":{"kind":"open"}}},{"panel":"panel-b","value":"a","id":"pid-b2","link":{"kind":"own","slot":{"kind":"open"}}}]} | []',
		'panel-input-changed/inherited': 'asking | {} | []',
		'panel-input-changed/own-in-presence': 'asking | {} | []',
		'panel-input-changed/unknown': 'asking | {} | []',
		'panel-removed':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","link":{"kind":"own","slot":{"kind":"closed"}}}]} | []',
		'presence-added':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"while-selected","presence":"presence-a","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-a"}]',
		'presence-added/always':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"always","presence":"presence-b","value":"b","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-b"}]',
		'lazy-added':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-b2","panel":"panel-b","view":"absent"}]} | []',
		'lazy-added/selected':
			'asking | {"presences":[{"policy":"while-selected","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"absent"},{"policy":"once-selected","presence":"lazy-a","panel":"panel-a","view":"queued"}]} | [{"type":"queue-mount","presence":"lazy-a"}]',
		'lazy-added/unknown-panel': 'asking | {} | []',
		'presence-input-changed':
			'asking | {"presences":[{"policy":"always","presence":"presence-c","value":"c","slot":{"kind":"closed"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/value':
			'asking | {"presences":[{"policy":"always","presence":"presence-c","value":"a","slot":{"kind":"open"},"view":"queued"}]} | [{"type":"queue-mount","presence":"presence-c"}]',
		'presence-input-changed/lazy': 'asking | {} | []',
		'presence-removed': 'asking | {"presences":[]} | []',
		'mount-due': 'asking | {} | []',
		'mount-due/lazy': 'asking | {} | []',
		'mount-due/unknown': 'asking | {} | []',
		'unmount-due': 'asking | {} | []',
		'unmount-due/lazy': 'asking | {} | []',
		'unmount-due/unknown': 'asking | {} | []',
		'wait-ended/frame': 'asking | {} | []',
		'wait-ended/paint': 'asking | {} | []',
		'wait-ended/animations': 'asking | {} | []',
		'wait-ended/animations-stale': 'asking | {} | []',
		'wait-ended/animations-panel': 'asking | {} | []',
		'wait-ended/frame-presence': 'asking | {} | []',
		'wait-ended/lazy': 'asking | {} | []',
		'wait-ended/frame-stale': 'asking | {} | []',
		'indicator-added': 'asking | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'asking | {"indicators":0,"box":null} | []',
		'layout-changed': 'asking | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'asking | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/same': 'asking | {} | []',
		'indicator-measured/none': 'asking | {"box":null} | []',
		'indicator-measured/stale': 'asking | {} | []',
		'indicator-measured/other-list': 'asking | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	destroyed: {
		'inputs-bound': 'destroyed | {} | []',
		'value-input-changed/c': 'destroyed | {} | []',
		'value-input-changed/unknown': 'destroyed | {} | []',
		'value-input-changed/origin': 'destroyed | {} | []',
		'value-input-changed/null': 'destroyed | {} | []',
		'value-input-unbound': 'destroyed | {} | []',
		'default-value-input-changed/c': 'destroyed | {} | []',
		'default-value-input-changed/null': 'destroyed | {} | []',
		'default-value-input-unbound': 'destroyed | {} | []',
		'orientation-input-changed': 'destroyed | {} | []',
		'activate-on-focus-input-changed/true': 'destroyed | {} | []',
		'activate-on-focus-input-changed/false': 'destroyed | {} | []',
		'list-added': 'destroyed | {} | []',
		'list-removed': 'destroyed | {} | []',
		'list-removed/other': 'destroyed | {} | []',
		'tab-added': 'destroyed | {} | []',
		'tab-added/awaited': 'destroyed | {} | []',
		'tab-added/selected': 'destroyed | {} | []',
		'tab-input-changed/disabled': 'destroyed | {} | []',
		'tab-input-changed/enabled': 'destroyed | {} | []',
		'tab-added/selected-disabled': 'destroyed | {} | []',
		'tab-input-changed/value': 'destroyed | {} | []',
		'tab-removed': 'destroyed | {} | []',
		'tab-removed/unknown': 'destroyed | {} | []',
		'parts-moved': 'destroyed | {} | []',
		'parts-settled': 'destroyed | {} | []',
		'tab-pointer-down': 'destroyed | {} | []',
		'tab-pointer-down/other': 'destroyed | {} | []',
		'tab-pointer-down/secondary': 'destroyed | {} | []',
		'pointer-ended': 'destroyed | {} | []',
		'pointer-ended/stale': 'destroyed | {} | []',
		'tab-focused': 'destroyed | {} | []',
		'tab-focused/disabled': 'destroyed | {} | []',
		'tab-focused/selected': 'destroyed | {} | []',
		'tab-pressed': 'destroyed | {} | []',
		'tab-pressed/key': 'destroyed | {} | []',
		'tab-pressed/key-modified': 'destroyed | {} | []',
		'tab-pressed/key-disabled': 'destroyed | {} | []',
		'tab-pressed/key-selected': 'destroyed | {} | []',
		'tab-pressed/script': 'destroyed | {} | []',
		'tab-pressed/disabled': 'destroyed | {} | []',
		'tab-pressed/selected': 'destroyed | {} | []',
		'program-select': 'destroyed | {} | []',
		'program-select/disabled': 'destroyed | {} | []',
		'program-select/unknown': 'destroyed | {} | []',
		'program-select/same': 'destroyed | {} | []',
		'change-cancelled': 'destroyed | {} | []',
		'change-cancelled/stale': 'destroyed | {} | []',
		'change-answered': 'destroyed | {} | []',
		'change-answered/stale': 'destroyed | {} | []',
		'panel-added': 'destroyed | {} | []',
		'panel-added/own-differs': 'destroyed | {} | []',
		'panel-added/inherited': 'destroyed | {} | []',
		'panel-added/inherited-unknown': 'destroyed | {} | []',
		'panel-added/bare-selected': 'destroyed | {} | []',
		'panel-input-changed': 'destroyed | {} | []',
		'panel-input-changed/inherited': 'destroyed | {} | []',
		'panel-input-changed/own-in-presence': 'destroyed | {} | []',
		'panel-input-changed/unknown': 'destroyed | {} | []',
		'panel-removed': 'destroyed | {} | []',
		'presence-added': 'destroyed | {} | []',
		'presence-added/always': 'destroyed | {} | []',
		'lazy-added': 'destroyed | {} | []',
		'lazy-added/selected': 'destroyed | {} | []',
		'lazy-added/unknown-panel': 'destroyed | {} | []',
		'presence-input-changed': 'destroyed | {} | []',
		'presence-input-changed/value': 'destroyed | {} | []',
		'presence-input-changed/lazy': 'destroyed | {} | []',
		'presence-removed': 'destroyed | {} | []',
		'mount-due': 'destroyed | {} | []',
		'mount-due/lazy': 'destroyed | {} | []',
		'mount-due/unknown': 'destroyed | {} | []',
		'unmount-due': 'destroyed | {} | []',
		'unmount-due/lazy': 'destroyed | {} | []',
		'unmount-due/unknown': 'destroyed | {} | []',
		'wait-ended/frame': 'destroyed | {} | []',
		'wait-ended/paint': 'destroyed | {} | []',
		'wait-ended/animations': 'destroyed | {} | []',
		'wait-ended/animations-stale': 'destroyed | {} | []',
		'wait-ended/animations-panel': 'destroyed | {} | []',
		'wait-ended/frame-presence': 'destroyed | {} | []',
		'wait-ended/lazy': 'destroyed | {} | []',
		'wait-ended/frame-stale': 'destroyed | {} | []',
		'indicator-added': 'destroyed | {} | []',
		'indicator-removed': 'destroyed | {} | []',
		'layout-changed': 'destroyed | {} | []',
		'indicator-measured': 'destroyed | {} | []',
		'indicator-measured/same': 'destroyed | {} | []',
		'indicator-measured/none': 'destroyed | {} | []',
		'indicator-measured/stale': 'destroyed | {} | []',
		'indicator-measured/other-list': 'destroyed | {} | []',
		destroyed: 'destroyed | {} | []',
	},
};

const STATE_KINDS: Record<BrnTabsState<Parts>['kind'], true> = {
	unbound: true,
	resting: true,
	asking: true,
	destroyed: true,
};

const EVENT_TYPES: Record<BrnTabsEvent<Parts>['type'], true> = {
	'inputs-bound': true,
	'value-input-changed': true,
	'value-input-unbound': true,
	'default-value-input-changed': true,
	'default-value-input-unbound': true,
	'orientation-input-changed': true,
	'activate-on-focus-input-changed': true,
	'list-added': true,
	'list-removed': true,
	'tab-added': true,
	'tab-input-changed': true,
	'tab-removed': true,
	'parts-moved': true,
	'parts-settled': true,
	'tab-pointer-down': true,
	'pointer-ended': true,
	'tab-focused': true,
	'tab-pressed': true,
	'program-select': true,
	'change-cancelled': true,
	'change-answered': true,
	'panel-added': true,
	'panel-input-changed': true,
	'panel-removed': true,
	'presence-added': true,
	'lazy-added': true,
	'presence-input-changed': true,
	'presence-removed': true,
	'mount-due': true,
	'unmount-due': true,
	'wait-ended': true,
	'indicator-added': true,
	'indicator-removed': true,
	'layout-changed': true,
	'indicator-measured': true,
	destroyed: true,
};

const rowNames = Object.keys(rows) as Row[];
const columnNames = Object.keys(columns) as ColumnName[];

function types(commands: readonly BrnTabsCommand<Parts>[]): string[] {
	return commands.map((command) => command.type);
}

describe('the tabs transition table', () => {
	describe.each(rowNames)('%s', (row) => {
		test.each(columnNames)('%s', (column) => {
			const before = rows[row];
			expect(outcomeOf(before, nextBrnTabsState<Parts>(before, columns[column]))).toBe(table[row][column]);
		});
	});

	it('has a row for every state kind', () => {
		expect(new Set(rowNames.map(rowKind))).toEqual(new Set(Object.keys(STATE_KINDS)));
	});

	it('has a column for every event type', () => {
		expect(new Set(columnNames.map(columnType))).toEqual(new Set(Object.keys(EVENT_TYPES)));
	});

	it('has an outcome for every pair', () => {
		for (const row of rowNames) expect(Object.keys(table[row]).sort()).toEqual([...columnNames].sort());
	});

	it('settles at once when no frame can be awaited: a refused frame wait is the wait-ended column', () => {
		const ended = columns['wait-ended/frame'];
		expect(brnTabsWaitEndEvent<Parts>(ended.wait, 'refused')).toEqual(ended);
		for (const row of rowNames) {
			const refused = nextBrnTabsState<Parts>(rows[row], brnTabsWaitEndEvent<Parts>(ended.wait, 'refused'));
			expect(outcomeOf(rows[row], refused)).toBe(table[row]['wait-ended/frame']);
		}
	});

	it('has a presence that is not rendered, one that is due, one that is rendered and one that is to be removed', () => {
		const views = Object.values<BrnTabsState<Parts>>(rows).flatMap((state) =>
			state.presences.map((entry) => entry.view),
		);
		expect(new Set(views)).toEqual(new Set(['absent', 'queued', 'created', 'removing']));
	});

	it('never changes the state it is given', () => {
		for (const row of rowNames) {
			const before = JSON.stringify(rows[row]);
			for (const column of columnNames) nextBrnTabsState<Parts>(rows[row], columns[column]);
			expect(JSON.stringify(rows[row])).toBe(before);
		}
	});
});

describe('the automatic selection', () => {
	const added = (state: BrnTabsState<Parts>, tab: string, value: string, disabled: boolean): BrnTabsState<Parts> =>
		nextBrnTabsState<Parts>(state, { type: 'tab-added', tab, value, disabled, id: `id-${tab}` }).state;
	const settle = { type: 'parts-settled', placements: PLACEMENTS, panels: [] } as const;

	it('waits for the registry to settle, then takes the first enabled tab with reason initial', () => {
		const bound = nextBrnTabsState<Parts>(rows.unbound, { type: 'inputs-bound' }).state;
		const first = added(bound, 'tab-a', 'a', true);
		expect(first.value).toBe(0);
		const second = added(first, 'tab-b', 'b', false);
		const settled = nextBrnTabsState<Parts>(second, settle);
		expect(settled.state.value).toBe('b');
		expect(settled.state.direction).toBe('none');
		expect(settled.commands).toContainEqual({ type: 'announce-change', value: 'b', reason: 'initial' });
		expect(nextBrnTabsState<Parts>(settled.state, settle).commands).toEqual([]);
	});

	it('removes the panel of the old value before it creates the new one and before the app hears of it', () => {
		const present = (state: BrnTabsState<Parts>, presence: string, value: Parts['value']): BrnTabsState<Parts> => {
			const step = nextBrnTabsState<Parts>(state, {
				type: 'presence-added',
				presence,
				value,
				policy: 'while-selected',
			});
			return step.commands.some((command) => command.type === 'queue-mount')
				? nextBrnTabsState<Parts>(step.state, { type: 'mount-due', presence }).state
				: step.state;
		};
		const bound = nextBrnTabsState<Parts>(rows.unbound, { type: 'inputs-bound' }).state;
		const empty = present({ ...bound, presences: [] }, 'presence-b', 'b');
		const shown = present(empty, 'presence-0', 0);
		const settled = nextBrnTabsState<Parts>(added(added(shown, 'tab-0', '0', true), 'tab-b', 'b', false), settle);
		expect(settled.commands.slice(0, 2)).toEqual([
			{ type: 'queue-unmount', presence: 'presence-0' },
			{ type: 'queue-mount', presence: 'presence-b' },
		]);
		expect(types(settled.commands)).toContain('announce-change');
	});

	it('honours an explicit default on a disabled tab until that tab has been enabled once', () => {
		const seeded = nextBrnTabsState<Parts>(rows.unbound, { type: 'default-value-input-changed', value: 'a' }).state;
		const bound = nextBrnTabsState<Parts>(seeded, { type: 'inputs-bound' }).state;
		const listed = added(added(bound, 'tab-a', 'a', true), 'tab-b', 'b', false);
		const honoured = nextBrnTabsState<Parts>(listed, settle);
		expect(honoured.state.value).toBe('a');
		expect(types(honoured.commands)).not.toContain('announce-change');

		const change = (state: BrnTabsState<Parts>, disabled: boolean): BrnTabsState<Parts> =>
			nextBrnTabsState<Parts>(state, { type: 'tab-input-changed', tab: 'tab-a', value: 'a', disabled, id: 'id-tab-a' })
				.state;
		const enabled = nextBrnTabsState<Parts>(change(honoured.state, false), settle).state;
		const again = nextBrnTabsState<Parts>(change(enabled, true), settle);
		expect(again.state.value).toBe('b');
		expect(again.commands).toContainEqual({ type: 'announce-change', value: 'b', reason: 'disabled' });
	});

	it('never falls back while the value is controlled', () => {
		const removed = nextBrnTabsState<Parts>(rows['resting/controlled'], { type: 'tab-removed', tab: 'tab-a' }).state;
		const settled = nextBrnTabsState<Parts>(removed, settle);
		expect(settled.state.value).toBe('a');
		expect(types(settled.commands)).not.toContain('announce-change');
	});
});

describe('the roving tab stop', () => {
	const marks = (commands: readonly BrnTabsCommand<Parts>[]): readonly BrnTabsCommand<Parts>[] =>
		commands.filter((command) => command.type === 'mark-active' || command.type === 'reveal-tab');

	it('is the selected tab only while that tab is enabled, wherever the mark comes from', () => {
		const added = nextBrnTabsState<Parts>(rows.resting, columns['tab-added/selected-disabled']);
		expect(marks(added.commands)).toEqual([]);
		const disabled = nextBrnTabsState<Parts>(rows.resting, columns['tab-input-changed/disabled']);
		expect(marks(disabled.commands)).toEqual([{ type: 'mark-active', tab: 'tab-a', active: false }]);
		const enabled = nextBrnTabsState<Parts>(disabled.state, {
			type: 'tab-input-changed',
			tab: 'tab-a',
			value: 'a',
			disabled: false,
			id: 'id-a',
		});
		expect(marks(enabled.commands)).toEqual([
			{ type: 'mark-active', tab: 'tab-a', active: true },
			{ type: 'reveal-tab', tab: 'tab-a', list: 'list' },
		]);
		const selected = nextBrnTabsState<Parts>(rows['resting/controlled'], columns['value-input-changed/c']);
		expect(marks(selected.commands)).toEqual([
			{ type: 'mark-active', tab: 'tab-a', active: false },
			{ type: 'mark-active', tab: 'tab-c', active: true },
			{ type: 'reveal-tab', tab: 'tab-c', list: 'list' },
		]);
		const onDisabled = nextBrnTabsState<Parts>(rows['resting/controlled'], {
			type: 'value-input-changed',
			value: 'b',
			placements: PLACEMENTS,
		});
		expect(marks(onDisabled.commands)).toEqual([{ type: 'mark-active', tab: 'tab-a', active: false }]);
	});
});

describe('a press', () => {
	const send = (state: BrnTabsState<Parts>, event: BrnTabsEvent<Parts>): BrnTabsState<Parts> =>
		nextBrnTabsState<Parts>(state, event).state;

	it('has its own number and listener, and swallows only the click that belongs to an activation by focus', () => {
		const down = nextBrnTabsState<Parts>(rows.resting, columns['tab-pointer-down']);
		expect(down.state.press).toEqual({ kind: 'primary-down', tab: 'tab-c' });
		expect(down.commands).toEqual([{ type: 'watch-pointer-end', press: 1 }]);
		const asked = send(down.state, columns['tab-focused']);
		const answered = send(asked, { type: 'change-answered', ask: 1 });
		expect(answered.press).toEqual({ kind: 'activated', tab: 'tab-c' });
		const released = send(answered, { type: 'pointer-ended', press: 1 });
		expect(released.press).toEqual({ kind: 'activated', tab: 'tab-c' });
		const clicked = nextBrnTabsState<Parts>(released, columns['tab-pressed']);
		expect(clicked.commands).toEqual([]);
		expect(clicked.state.press).toEqual({ kind: 'none' });
	});

	it.each(['resting', 'resting/controlled'] as const)(
		'of a touch tap, whose focus comes after the pointer has ended, is one activation (%s)',
		(row) => {
			const down = send(rows[row], columns['tab-pointer-down']);
			const up = send(down, { type: 'pointer-ended', press: 1 });
			expect(up.press).toEqual({ kind: 'primary-released', tab: 'tab-c' });
			const asked = nextBrnTabsState<Parts>(up, columns['tab-focused']);
			expect(types(asked.commands)).toEqual(['ask-change']);
			const answered = nextBrnTabsState<Parts>(asked.state, { type: 'change-answered', ask: 1 });
			expect(types(answered.commands).filter((type) => type === 'emit-activated')).toHaveLength(1);
			expect(types(answered.commands).filter((type) => type === 'emit-value-change')).toHaveLength(1);
			expect(answered.state.press).toEqual({ kind: 'activated', tab: 'tab-c' });
			const clicked = nextBrnTabsState<Parts>(answered.state, columns['tab-pressed']);
			expect(clicked.commands).toEqual([]);
			expect(clicked.state.kind).toBe('resting');
			expect(clicked.state.press).toEqual({ kind: 'none' });
		},
	);

	it('is not ended by the listener of an earlier press whose tab was removed', () => {
		const first = send(rows.resting, columns['tab-pointer-down']);
		const removed = send(first, { type: 'tab-removed', tab: 'tab-c' });
		expect(removed.press).toEqual({ kind: 'none' });
		const second = nextBrnTabsState<Parts>(removed, columns['tab-pointer-down/other']);
		expect(second.commands).toContainEqual({ type: 'watch-pointer-end', press: 2 });
		const stale = nextBrnTabsState<Parts>(second.state, { type: 'pointer-ended', press: 1 });
		expect(stale.state).toBe(second.state);
		expect(stale.state.press).toEqual({ kind: 'primary-down', tab: 'tab-a' });
		expect(send(second.state, { type: 'pointer-ended', press: 2 }).press).toEqual({
			kind: 'primary-released',
			tab: 'tab-a',
		});
	});

	it('that ends without a click does not swallow a later, separate click', () => {
		const released = rows['resting/activated-press'];
		const again = nextBrnTabsState<Parts>(released, columns['tab-pointer-down']);
		expect(again.state.press).toEqual({ kind: 'primary-down', tab: 'tab-c' });
		expect(again.commands).toEqual([{ type: 'watch-pointer-end', press: 2 }]);
		const up = send(again.state, { type: 'pointer-ended', press: 2 });
		expect(up.press).toEqual({ kind: 'primary-released', tab: 'tab-c' });
		expect(types(nextBrnTabsState<Parts>(up, columns['tab-pressed']).commands)).toEqual(['emit-activated']);
	});
});

describe('the indicator', () => {
	it('ignores a measurement that was asked for a tab that is no longer the active one', () => {
		const asked = nextBrnTabsState<Parts>(rows['resting/controlled'], columns['layout-changed']);
		expect(asked.commands).toEqual([{ type: 'measure-indicator', tab: 'tab-a', list: 'list' }]);
		const cleared = nextBrnTabsState<Parts>(asked.state, columns['value-input-changed/null']).state;
		expect(cleared.box).toBeNull();
		const late = nextBrnTabsState<Parts>(cleared, columns['indicator-measured']);
		expect(late.state).toEqual(cleared);
		expect(late.state.box).toBeNull();
		const moved = nextBrnTabsState<Parts>(asked.state, columns['value-input-changed/c']).state;
		expect(nextBrnTabsState<Parts>(moved, columns['indicator-measured']).state.box).toEqual(moved.box);
	});
});

describe('the first value', () => {
	const numbered = (state: BrnTabsState<Parts>, value: number): BrnTabsState<Parts> =>
		nextBrnTabsState<Parts>(state, {
			type: 'tab-added',
			tab: `tab-${value}`,
			value,
			disabled: false,
			id: `id-${value}`,
		}).state;
	const settle = {
		type: 'parts-settled',
		placements: [0, 1, 2].map((value) => ({ tab: `tab-${value}`, left: (value * 100) as BrnPx, top: 0 as BrnPx })),
		panels: [],
	} as const;

	it.each([
		['value-input-changed', { type: 'value-input-changed', value: 2, placements: [] }],
		['default-value-input-changed', { type: 'default-value-input-changed', value: 2 }],
	] as const)('given by %s is not a change away from the implicit 0', (_name, event) => {
		const given = nextBrnTabsState<Parts>(rows.unbound, event);
		expect(given.state.value).toBe(2);
		expect(given.state.direction).toBe('none');
		expect(given.state.basis).toEqual({ kind: 'settled' });
		const bound = nextBrnTabsState<Parts>(given.state, { type: 'inputs-bound' }).state;
		const listed = numbered(numbered(numbered(bound, 0), 1), 2);
		const settled = nextBrnTabsState<Parts>(listed, settle);
		expect(settled.state.value).toBe(2);
		expect(settled.state.direction).toBe('none');
	});
});

describe('a controlled value whose tab is not registered yet', () => {
	it('keeps the value it came from, and takes its direction from the layout once the tab has arrived', () => {
		const waiting = rows['resting/awaiting-tab'];
		const early = nextBrnTabsState<Parts>(waiting, columns['parts-settled']).state;
		expect(early.basis).toEqual({ kind: 'awaiting-tab', from: 'a' });
		const arrived = nextBrnTabsState<Parts>(waiting, columns['tab-added/awaited']).state;
		expect(arrived.basis).toEqual({ kind: 'awaiting-tab', from: 'a' });
		const settled = nextBrnTabsState<Parts>(arrived, {
			type: 'parts-settled',
			placements: [{ tab: 'tab-z', left: -100 as BrnPx, top: 0 as BrnPx }, ...PLACEMENTS],
			panels: [],
		}).state;
		expect(settled.basis).toEqual({ kind: 'settled' });
		expect(settled.direction).toBe('left');
		expect(settled.value).toBe('z');
	});
});

describe('a controlled value that returns to where it came from', () => {
	it('is a selection without a direction when the awaited tab never arrived', () => {
		const away = nextBrnTabsState<Parts>(rows['resting/controlled'], columns['value-input-changed/unknown']).state;
		expect(away.value).toBe('z');
		expect(away.direction).toBe('right');
		expect(away.basis).toEqual({ kind: 'awaiting-tab', from: 'a' });
		const back = nextBrnTabsState<Parts>(away, columns['value-input-changed/origin']);
		expect(back.state.value).toBe('a');
		expect(back.state.direction).toBe('none');
		expect(back.state.basis).toEqual({ kind: 'settled' });
		expect(back.commands).toContainEqual({ type: 'mark-active', tab: 'tab-a', active: true });
		const same = nextBrnTabsState<Parts>(away, columns['value-input-changed/unknown']);
		expect(same.state.direction).toBe('right');
		expect(same.state.basis).toEqual({ kind: 'awaiting-tab', from: 'a' });
	});
});

describe('a key that activates a tab', () => {
	const announced = (row: keyof typeof rows, column: keyof typeof columns): readonly BrnTabsCommand<Parts>[] =>
		nextBrnTabsState<Parts>(rows[row], columns[column]).commands.filter(
			(command) => command.type === 'announce-key-activation',
		);

	it('is announced to the list with the index of the tab, whatever element the tab is', () => {
		expect(announced('resting', 'tab-pressed/key')).toEqual([
			{ type: 'announce-key-activation', list: 'list', index: 2 },
		]);
		expect(announced('resting/controlled', 'tab-pressed/key')).toHaveLength(1);
		expect(announced('resting/list-manual', 'tab-pressed/key')).toHaveLength(1);
	});

	it('is not announced for the selected tab, a disabled tab, a pointer, a scripted click, a modifier or during an ask', () => {
		expect(announced('resting', 'tab-pressed/key-selected')).toEqual([]);
		expect(announced('resting', 'tab-pressed/script')).toEqual([]);
		expect(announced('resting/explicit-held', 'tab-pressed/selected')).toEqual([]);
		expect(announced('resting/explicit-held', 'tab-pressed/key-selected')).toHaveLength(1);
		expect(announced('resting', 'tab-pressed/key-disabled')).toEqual([]);
		expect(announced('resting', 'tab-pressed')).toEqual([]);
		expect(announced('resting', 'tab-pressed/key-modified')).toEqual([]);
		expect(announced('asking', 'tab-pressed/key')).toEqual([]);
		expect(nextBrnTabsState<Parts>(rows.resting, columns['tab-pressed/key-modified']).state.kind).toBe('asking');
	});
});

describe('a selection asked for by the program', () => {
	const selected = nextBrnTabsState<Parts>(rows.resting, columns['program-select']).state;
	const onC = nextBrnTabsState<Parts>(selected, { type: 'change-answered', ask: 1 }).state;

	it('leaves the selection alone for a disabled tab, as a press on that tab does', () => {
		expect(onC.value).toBe('c');
		const step = nextBrnTabsState<Parts>(onC, columns['program-select/disabled']);
		expect(step.state).toBe(onC);
		expect(step.commands).toEqual([]);
	});

	it('leaves the selection alone for a value without a tab while uncontrolled, and proposes it while controlled', () => {
		const step = nextBrnTabsState<Parts>(onC, columns['program-select/unknown']);
		expect(step.state).toBe(onC);
		expect(step.commands).toEqual([]);
		const controlled = nextBrnTabsState<Parts>(rows['resting/controlled'], columns['program-select/unknown']);
		expect(controlled.state.kind).toBe('asking');
		expect(types(controlled.commands)).toEqual(['ask-change']);
		const disabled = nextBrnTabsState<Parts>(rows['resting/controlled'], columns['program-select/disabled']);
		expect(disabled.state).toBe(rows['resting/controlled']);
	});
});

describe('a panel that takes its value from elsewhere', () => {
	it('follows its presence, and a lazy template follows its panel', () => {
		const moved = nextBrnTabsState<Parts>(rows['resting/linked'], columns['presence-input-changed/value']);
		expect(moved.state.panels.find((entry) => entry.panel === 'panel-c')?.value).toBe('a');
		expect(moved.state.presences.find((entry) => entry.presence === 'lazy-c')).toMatchObject({ view: 'queued' });
		expect(moved.commands).toContainEqual({ type: 'queue-mount', presence: 'lazy-c' });
		const mounted = nextBrnTabsState<Parts>(moved.state, columns['mount-due/lazy']);
		expect(mounted.commands).toEqual([{ type: 'mount-presence', presence: 'lazy-c' }]);
		expect(nextBrnTabsState<Parts>(mounted.state, columns['mount-due/lazy']).commands).toEqual([]);
		const changed = nextBrnTabsState<Parts>(rows['resting/linked'], columns['panel-input-changed']);
		expect(changed.state.presences.find((entry) => entry.presence === 'lazy-b')).toMatchObject({ view: 'queued' });
		expect(changed.commands).toEqual([{ type: 'queue-mount', presence: 'lazy-b' }]);
		const due = nextBrnTabsState<Parts>(changed.state, { type: 'mount-due', presence: 'lazy-b' });
		expect(due.commands).toEqual([{ type: 'mount-presence', presence: 'lazy-b' }]);
	});
});

describe('a panel that is due', () => {
	it('is queued before any command that could throw', () => {
		const step = nextBrnTabsState<Parts>(rows.asking, columns['change-answered']);
		expect(types(step.commands)[0]).toBe('queue-mount');
		expect(types(step.commands)).toContain('mark-active');
		expect(types(step.commands)).toContain('emit-value-change');
	});

	it('is dropped without an unmount when its presence moves to a tab that is not selected', () => {
		const moved = nextBrnTabsState<Parts>(rows['resting/queued'], {
			type: 'presence-input-changed',
			presence: 'presence-c',
			value: 'b',
			policy: 'while-selected',
		});
		expect(moved.commands).toEqual([]);
		expect(moved.state.presences[0]).toMatchObject({ view: 'absent' });
		expect(nextBrnTabsState<Parts>(moved.state, columns['mount-due']).commands).toEqual([]);
	});
});

describe('lazy content that is no longer wanted when it is due', () => {
	it('is not created, and is asked for again when its tab is selected again', () => {
		const left = nextBrnTabsState<Parts>(rows['resting/linked-queued'], columns['value-input-changed/origin']);
		const due = nextBrnTabsState<Parts>(left.state, columns['mount-due/lazy']);
		expect(due.commands).toEqual([]);
		expect(due.state).toEqual(left.state);
		const back = nextBrnTabsState<Parts>(left.state, columns['value-input-changed/c']);
		expect(back.commands).toContainEqual({ type: 'queue-mount', presence: 'lazy-c' });
	});
});

describe('the first automatic selection', () => {
	const send = (state: BrnTabsState<Parts>, event: BrnTabsEvent<Parts>): BrnTabsState<Parts> =>
		nextBrnTabsState<Parts>(state, event).state;
	const listed = (state: BrnTabsState<Parts>): BrnTabsState<Parts> =>
		[
			{ type: 'tab-added', tab: 'tab-a', value: 'a', disabled: false, id: 'id-a' } as const,
			{ type: 'tab-added', tab: 'tab-b', value: 'b', disabled: false, id: 'id-b' } as const,
			{
				type: 'panel-added',
				panel: 'panel-a',
				value: { kind: 'own', value: 'a' },
				id: 'pid-a',
				presence: null,
			} as const,
			{ type: 'presence-added', presence: 'presence-a', value: 'a', policy: 'while-selected' } as const,
		].reduce<BrnTabsState<Parts>>(send, state);
	const settle = { type: 'parts-settled', placements: PLACEMENTS, panels: ['panel-a'] } as const;

	it('is not a transition: the panel and the presence of the first tab are placed at rest', () => {
		const settled = nextBrnTabsState<Parts>(listed(send(rows.unbound, { type: 'inputs-bound' })), settle);
		expect(settled.state.value).toBe('a');
		expect(settled.state.panels[0]?.link).toEqual({ kind: 'own', slot: { kind: 'open' } });
		expect(settled.state.presences[0]).toMatchObject({ slot: { kind: 'open' } });
		expect(types(settled.commands)).toEqual(['queue-mount', 'mark-active', 'announce-change']);
		const mounted = nextBrnTabsState<Parts>(settled.state, { type: 'mount-due', presence: 'presence-a' });
		expect(mounted.commands).toEqual([{ type: 'mount-presence', presence: 'presence-a' }]);
		expect(settled.commands).toContainEqual({ type: 'announce-change', value: 'a', reason: 'initial' });
	});

	it('is a transition when an explicit default has no tab and the first tab replaces it', () => {
		const given = send(rows.unbound, { type: 'default-value-input-changed', value: 'zzz' });
		const settled = nextBrnTabsState<Parts>(listed(send(given, { type: 'inputs-bound' })), settle);
		expect(settled.state.value).toBe('a');
		expect(settled.state.panels[0]?.link).toEqual({
			kind: 'own',
			slot: { kind: 'starting', since: 2, painted: false },
		});
		expect(types(settled.commands)).toContain('await-frame');
		expect(settled.commands).toContainEqual({ type: 'announce-change', value: 'a', reason: 'missing' });
	});

	it('is settled again after the parts have moved', () => {
		const moved = nextBrnTabsState<Parts>(rows.resting, columns['parts-moved']);
		expect(moved.state.settled).toBe(false);
		expect(moved.commands).toEqual([{ type: 'settle-after-render' }]);
		expect(nextBrnTabsState<Parts>(moved.state, columns['parts-moved']).commands).toEqual([]);
		const resettled = nextBrnTabsState<Parts>(moved.state, {
			type: 'parts-settled',
			placements: [...PLACEMENTS].reverse(),
			panels: ['panel-b', 'panel-a'],
		});
		expect(resettled.state.tabs.map((entry) => entry.tab)).toEqual(['tab-c', 'tab-b', 'tab-a']);
		expect(resettled.state.panels.map((entry) => entry.panel)).toEqual(['panel-b', 'panel-a']);
		expect(types(resettled.commands)).toEqual(['measure-indicator']);
	});
});

describe('what a list says about activation on focus', () => {
	it('is off by default: focus selects only once the list says so', () => {
		const initial = brnInitialTabsState<Parts>(0);
		expect(initial.activateOnFocus).toBe(false);

		const byDefault: BrnTabsState<Parts> = { ...rows.resting, activateOnFocus: initial.activateOnFocus };
		expect(nextBrnTabsState<Parts>(byDefault, columns['tab-focused'])).toEqual({ state: byDefault, commands: [] });

		const listSays = nextBrnTabsState<Parts>(byDefault, columns['activate-on-focus-input-changed/true']).state;
		expect(nextBrnTabsState<Parts>(listSays, columns['tab-focused']).state.kind).toBe('asking');
	});

	it('ends with that list, so the next list starts from the default', () => {
		const automatic = rows.resting;
		expect(nextBrnTabsState<Parts>(automatic, columns['tab-focused']).state.kind).toBe('asking');
		const removed = nextBrnTabsState<Parts>(automatic, columns['list-removed']).state;
		expect(removed.activateOnFocus).toBe(false);
		const swapped = nextBrnTabsState<Parts>(removed, columns['list-added']).state;
		expect(swapped.activateOnFocus).toBe(false);
		expect(nextBrnTabsState<Parts>(swapped, columns['tab-focused']).state.kind).toBe('resting');

		const replaced = nextBrnTabsState<Parts>(automatic, columns['list-added']).state;
		expect(replaced.activateOnFocus).toBe(false);
		const late = nextBrnTabsState<Parts>(replaced, columns['list-removed']).state;
		expect(late.list).toBe('other-list');
		const bound = nextBrnTabsState<Parts>(replaced, { type: 'activate-on-focus-input-changed', value: true }).state;
		expect(nextBrnTabsState<Parts>(bound, columns['list-removed']).state.activateOnFocus).toBe(true);
	});
});

describe('an explicit choice', () => {
	const send = (state: BrnTabsState<Parts>, event: BrnTabsEvent<Parts>): BrnTabsState<Parts> =>
		nextBrnTabsState<Parts>(state, event).state;
	const announces = (commands: readonly BrnTabsCommand<Parts>[]): readonly BrnTabsCommand<Parts>[] =>
		commands.filter((command) => command.type === 'announce-change');

	it('of a controlled value from the start is not announced as initial when the binding goes away later', () => {
		const start = rows['resting/controlled-from-start'];
		expect(start.initial).toEqual({ kind: 'established' });
		const unbound = nextBrnTabsState<Parts>(start, columns['value-input-unbound']);
		expect(unbound.state.control).toBe('uncontrolled');
		expect(unbound.state.value).toBe('b');
		expect(unbound.commands).toEqual([]);
	});

	it('of a controlled value without a tab falls back as missing once the binding goes away', () => {
		const gone = [
			{ type: 'value-input-changed', value: 'gone', placements: [] } as const,
			{ type: 'inputs-bound' } as const,
			{ type: 'tab-added', tab: 'tab-a', value: 'a', disabled: false, id: 'id-a' } as const,
			{ type: 'parts-settled', placements: PLACEMENTS, panels: [] } as const,
		].reduce<BrnTabsState<Parts>>(send, rows.unbound);
		expect(gone.value).toBe('gone');
		const unbound = nextBrnTabsState<Parts>(gone, columns['value-input-unbound']);
		expect(unbound.state.value).toBe('a');
		expect(announces(unbound.commands)).toEqual([{ type: 'announce-change', value: 'a', reason: 'missing' }]);
	});

	it('by select() before the first settle is reported once and never announced as initial', () => {
		const asked = nextBrnTabsState<Parts>(rows['resting/implicit-unselected'], columns['program-select']);
		const answered = nextBrnTabsState<Parts>(asked.state, { type: 'change-answered', ask: 1 });
		expect(answered.state.value).toBe('c');
		expect(answered.state.initial).toEqual({ kind: 'established' });
		const settled = nextBrnTabsState<Parts>(answered.state, columns['parts-settled']);
		const all = [...answered.commands, ...settled.commands];
		expect(types(all).filter((type) => type === 'emit-value-change')).toHaveLength(1);
		expect(announces(all)).toEqual([]);
		expect(settled.state.value).toBe('c');
	});
});

describe('a change that is asked about', () => {
	it('is decided by the ask it belongs to', () => {
		const asked = nextBrnTabsState<Parts>(rows.resting, columns['tab-pressed']);
		expect(asked.state.kind).toBe('asking');
		const stale = nextBrnTabsState<Parts>(asked.state, { type: 'change-answered', ask: 7 });
		expect(stale.state).toBe(asked.state);
		const cancelled = nextBrnTabsState<Parts>(asked.state, { type: 'change-cancelled', ask: 1 });
		expect(cancelled.state.kind).toBe('resting');
		expect(cancelled.state.value).toBe('a');
		const late = nextBrnTabsState<Parts>(cancelled.state, { type: 'change-answered', ask: 1 });
		expect(late.state).toBe(cancelled.state);
	});

	it('leaves a controlled value alone and still reports the change', () => {
		const answered = nextBrnTabsState<Parts>(rows['asking/controlled'], columns['change-answered']);
		expect(answered.state.value).toBe('a');
		expect(types(answered.commands)).toEqual(['emit-value-change', 'emit-activated']);
	});
});

describe('a panel that is waiting to be removed', () => {
	it('stays when it is wanted again, and nothing is created', () => {
		const wanted = nextBrnTabsState<Parts>(rows['resting/removing'], columns['value-input-changed/c']);
		expect(wanted.commands.map((command) => command.type)).not.toContain('queue-mount');
		const due = nextBrnTabsState<Parts>(wanted.state, columns['unmount-due']);
		expect(due.state).toEqual(wanted.state);
		expect(due.commands).toEqual([]);
	});

	it('is asked to be removed one time', () => {
		const first = nextBrnTabsState<Parts>(rows['resting/removing'], columns['unmount-due']);
		expect(first.commands).toEqual([{ type: 'unmount-presence', presence: 'presence-c' }]);
		expect(nextBrnTabsState<Parts>(first.state, columns['unmount-due']).commands).toEqual([]);
	});
});

import { describe, expect, it, test } from 'vitest';
import type { BrnTabsCommand, BrnTabsEvent, BrnTabsState } from './brn-tabs-model';
import { nextBrnTabsState } from './brn-tabs-steps';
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
			'unbound | {"value":"c","control":"controlled","basis":{"kind":"awaiting-tab","from":0},"change":1} | []',
		'value-input-changed/unknown':
			'unbound | {"value":"z","control":"controlled","basis":{"kind":"awaiting-tab","from":0},"change":1} | []',
		'value-input-changed/null': 'unbound | {"value":null,"control":"controlled","change":1} | []',
		'value-input-changed/undefined': 'unbound | {} | []',
		'default-value-input-changed/c':
			'unbound | {"value":"c","initialDefault":"c","notifiesInitial":false,"honorsDisabledDefault":true,"basis":{"kind":"awaiting-tab","from":0},"change":1} | []',
		'default-value-input-changed/undefined': 'unbound | {} | []',
		'orientation-input-changed': 'unbound | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'unbound | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'unbound | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'unbound | {} | []',
		'list-added': 'unbound | {"list":"other-list"} | []',
		'list-removed': 'unbound | {} | []',
		'list-removed/other': 'unbound | {} | []',
		'tab-added':
			'unbound | {"tabs":[{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'unbound | {"tabs":[{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled': 'unbound | {} | []',
		'tab-input-changed/value': 'unbound | {} | []',
		'tab-removed': 'unbound | {} | []',
		'tab-removed/unknown': 'unbound | {} | []',
		'parts-settled': 'unbound | {} | []',
		'tab-pointer-down':
			'unbound | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'unbound | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'unbound | {} | []',
		'tab-focused': 'unbound | {} | []',
		'tab-focused/disabled': 'unbound | {} | []',
		'tab-focused/selected': 'unbound | {} | []',
		'tab-pressed': 'unbound | {} | []',
		'tab-pressed/disabled': 'unbound | {} | []',
		'tab-pressed/selected': 'unbound | {} | []',
		'program-select': 'unbound | {} | []',
		'program-select/same': 'unbound | {} | []',
		'change-cancelled': 'unbound | {} | []',
		'change-cancelled/stale': 'unbound | {} | []',
		'change-answered': 'unbound | {} | []',
		'change-answered/stale': 'unbound | {} | []',
		'panel-added':
			'unbound | {"settled":false,"panels":[{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'unbound | {"settled":false,"panels":[{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed': 'unbound | {} | []',
		'panel-removed': 'unbound | {} | []',
		'presence-added':
			'unbound | {"presences":[{"presence":"presence-a","value":"a","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added/lazy':
			'unbound | {"presences":[{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed': 'unbound | {} | []',
		'presence-removed': 'unbound | {} | []',
		'wait-ended/frame': 'unbound | {} | []',
		'wait-ended/paint': 'unbound | {} | []',
		'wait-ended/animations': 'unbound | {} | []',
		'indicator-added': 'unbound | {"indicators":1} | []',
		'indicator-removed': 'unbound | {} | []',
		'layout-changed': 'unbound | {} | []',
		'indicator-measured': 'unbound | {} | []',
		'indicator-measured/none': 'unbound | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	'unbound/controlled': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c': 'unbound | {"value":"c","basis":{"kind":"awaiting-tab","from":"b"},"change":1} | []',
		'value-input-changed/unknown': 'unbound | {"value":"z","basis":{"kind":"awaiting-tab","from":"b"},"change":1} | []',
		'value-input-changed/null': 'unbound | {"value":null,"change":1} | []',
		'value-input-changed/undefined': 'unbound | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c':
			'unbound | {"initialDefault":"c","notifiesInitial":false,"honorsDisabledDefault":true} | []',
		'default-value-input-changed/undefined': 'unbound | {} | []',
		'orientation-input-changed': 'unbound | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'unbound | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'unbound | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'unbound | {} | []',
		'list-added': 'unbound | {"list":"other-list"} | []',
		'list-removed': 'unbound | {} | []',
		'list-removed/other': 'unbound | {} | []',
		'tab-added':
			'unbound | {"tabs":[{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'unbound | {"tabs":[{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"hadTabs":true,"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled': 'unbound | {} | []',
		'tab-input-changed/value': 'unbound | {} | []',
		'tab-removed': 'unbound | {} | []',
		'tab-removed/unknown': 'unbound | {} | []',
		'parts-settled': 'unbound | {} | []',
		'tab-pointer-down':
			'unbound | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'unbound | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'unbound | {} | []',
		'tab-focused': 'unbound | {} | []',
		'tab-focused/disabled': 'unbound | {} | []',
		'tab-focused/selected': 'unbound | {} | []',
		'tab-pressed': 'unbound | {} | []',
		'tab-pressed/disabled': 'unbound | {} | []',
		'tab-pressed/selected': 'unbound | {} | []',
		'program-select': 'unbound | {} | []',
		'program-select/same': 'unbound | {} | []',
		'change-cancelled': 'unbound | {} | []',
		'change-cancelled/stale': 'unbound | {} | []',
		'change-answered': 'unbound | {} | []',
		'change-answered/stale': 'unbound | {} | []',
		'panel-added':
			'unbound | {"settled":false,"panels":[{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'unbound | {"settled":false,"panels":[{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed': 'unbound | {} | []',
		'panel-removed': 'unbound | {} | []',
		'presence-added':
			'unbound | {"presences":[{"presence":"presence-a","value":"a","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added/lazy':
			'unbound | {"presences":[{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"lazy-b"}]',
		'presence-input-changed': 'unbound | {} | []',
		'presence-removed': 'unbound | {} | []',
		'wait-ended/frame': 'unbound | {} | []',
		'wait-ended/paint': 'unbound | {} | []',
		'wait-ended/animations': 'unbound | {} | []',
		'indicator-added': 'unbound | {"indicators":1} | []',
		'indicator-removed': 'unbound | {} | []',
		'layout-changed': 'unbound | {} | []',
		'indicator-measured': 'unbound | {} | []',
		'indicator-measured/none': 'unbound | {} | []',
		destroyed: 'destroyed | {} | []',
	},
	resting: {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/undefined': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'resting | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'resting | {"presences":[]} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/controlled': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'resting | {"value":null,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/undefined': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'resting | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'resting | {"presences":[]} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/unsettled': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/undefined': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'resting | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}]} | []',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}]} | [{"type":"mark-active","tab":"tab-a2","active":true}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | []',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | [{"type":"mark-active","tab":"tab-a","active":false}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}]} | []',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-settled':
			'resting | {"settled":true,"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'panel-added/bare-selected':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'resting | {"presences":[]} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/manual': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/undefined': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'resting | {} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'resting | {"presences":[]} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/secondary-press': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/undefined': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'resting | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary': 'resting | {} | [{"type":"watch-pointer-end"}]',
		'pointer-ended':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":false,"primary":false,"activated":false}} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'resting | {"presences":[]} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/activated-press-unfollowed': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'resting | {"value":null,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'resting | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'resting | {} | []',
		'default-value-input-changed/undefined': 'resting | {} | []',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'resting | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/selected': 'resting | {"press":{"kind":"none"}} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'resting | {"presences":[]} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/activated-press': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c': 'resting | {"control":"controlled"} | []',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"c"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-c","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/undefined': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'resting | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-c","list":"other-list"}]',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-settled':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected':
			'asking | {"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"focus"}]',
		'tab-pressed': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/disabled': 'resting | {"press":{"kind":"none"}} | []',
		'tab-pressed/selected':
			'asking | {"press":{"kind":"none"},"asks":1,"proposal":{"value":"a","tab":"tab-a","direction":"left","source":"click"}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":"click"}]',
		'program-select': 'resting | {} | []',
		'program-select/same':
			'asking | {"asks":1,"proposal":{"value":"a","tab":null,"direction":"left","source":null}} | [{"type":"ask-change","ask":1,"value":"a","direction":"left","source":null}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'resting | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added/lazy':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'resting | {"presences":[]} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/starting': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'resting | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'resting | {} | []',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/undefined': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'resting | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'resting | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'resting | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'resting | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-settled': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'resting | {} | []',
		'tab-focused':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"focus"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"focus"}]',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed':
			'asking | {"asks":1,"proposal":{"value":"c","tab":"tab-c","direction":"right","source":"click"}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":"click"}]',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | [{"type":"emit-activated","value":"a"}]',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"right","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"right","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"starting","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"starting","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed': 'resting | {} | []',
		'panel-removed': 'resting | {"panels":[]} | []',
		'presence-added':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"ending","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"ending","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":true,"status":"ending","since":0}}]} | []',
		'presence-removed': 'resting | {"presences":[]} | []',
		'wait-ended/frame':
			'resting | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'wait-ended/paint':
			'resting | {} | [{"type":"await-frame","wait":{"kind":"starting-frame","change":0,"owner":{"kind":"panel","panel":"panel-a"}}}]',
		'wait-ended/animations':
			'resting | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"unmount-presence","presence":"presence-c"}]',
		'indicator-added': 'resting | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'resting/empty': {
		'inputs-bound': 'resting | {} | []',
		'value-input-changed/c':
			'resting | {"value":"c","control":"controlled","basis":{"kind":"awaiting-tab","from":"a"},"box":null,"change":1} | []',
		'value-input-changed/unknown':
			'resting | {"value":"z","control":"controlled","basis":{"kind":"awaiting-tab","from":"a"},"box":null,"change":1} | []',
		'value-input-changed/null': 'resting | {"value":null,"control":"controlled","box":null,"change":1} | []',
		'value-input-changed/undefined':
			'resting | {"value":null,"box":null,"change":1} | [{"type":"announce-change","value":null,"reason":"missing"}]',
		'default-value-input-changed/c': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/undefined': 'resting | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'resting | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'resting | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'resting | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'resting | {} | []',
		'list-added': 'resting | {"list":"other-list","box":null} | []',
		'list-removed': 'resting | {"list":null,"box":null} | []',
		'list-removed/other': 'resting | {} | []',
		'tab-added':
			'resting | {"tabs":[{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'resting | {"tabs":[{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled': 'resting | {} | []',
		'tab-input-changed/value': 'resting | {} | []',
		'tab-removed': 'resting | {} | []',
		'tab-removed/unknown': 'resting | {} | []',
		'parts-settled':
			'resting | {"value":null,"box":null,"change":1} | [{"type":"announce-change","value":null,"reason":"missing"}]',
		'tab-pointer-down':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'resting | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'resting | {} | []',
		'tab-focused': 'resting | {} | []',
		'tab-focused/disabled': 'resting | {} | []',
		'tab-focused/selected': 'resting | {} | []',
		'tab-pressed': 'resting | {} | []',
		'tab-pressed/disabled': 'resting | {} | []',
		'tab-pressed/selected': 'resting | {} | []',
		'program-select':
			'asking | {"asks":1,"proposal":{"value":"c","tab":null,"direction":"none","source":null}} | [{"type":"ask-change","ask":1,"value":"c","direction":"none","source":null}]',
		'program-select/same': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'panel-added':
			'resting | {"settled":false,"panels":[{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'resting | {"settled":false,"panels":[{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed': 'resting | {} | []',
		'panel-removed': 'resting | {} | []',
		'presence-added':
			'resting | {"presences":[{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'resting | {"presences":[{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed': 'resting | {} | []',
		'presence-removed': 'resting | {} | []',
		'wait-ended/frame': 'resting | {} | []',
		'wait-ended/paint': 'resting | {} | []',
		'wait-ended/animations': 'resting | {} | []',
		'indicator-added': 'resting | {"indicators":2,"box":null} | []',
		'indicator-removed': 'resting | {"indicators":0,"box":null} | []',
		'layout-changed': 'resting | {"box":null} | []',
		'indicator-measured': 'resting | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'resting | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	asking: {
		'inputs-bound': 'asking | {} | []',
		'value-input-changed/c':
			'asking | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'asking | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'asking | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'asking | {} | []',
		'default-value-input-changed/c': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/undefined': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'asking | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'asking | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'asking | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'asking | {} | []',
		'list-added': 'asking | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'asking | {"list":null,"box":null} | []',
		'list-removed/other': 'asking | {} | []',
		'tab-added':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'asking | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'asking | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'asking | {} | []',
		'parts-settled':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'asking | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'asking | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'asking | {} | []',
		'tab-focused': 'asking | {} | []',
		'tab-focused/disabled': 'asking | {} | []',
		'tab-focused/selected': 'asking | {} | []',
		'tab-pressed': 'asking | {} | []',
		'tab-pressed/disabled': 'asking | {} | []',
		'tab-pressed/selected': 'asking | {} | []',
		'program-select': 'asking | {} | []',
		'program-select/same': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"},{"type":"emit-value-change","value":"c"},{"type":"emit-activated","value":"c"}]',
		'change-answered/stale': 'asking | {} | []',
		'panel-added':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'asking | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'asking | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'asking | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'asking | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'asking | {"presences":[]} | []',
		'wait-ended/frame': 'asking | {} | []',
		'wait-ended/paint': 'asking | {} | []',
		'wait-ended/animations': 'asking | {} | []',
		'indicator-added': 'asking | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'asking | {"indicators":0,"box":null} | []',
		'layout-changed': 'asking | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'asking | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'asking | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'asking/controlled': {
		'inputs-bound': 'asking | {} | []',
		'value-input-changed/c':
			'asking | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'asking | {"value":"z","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'asking | {"value":null,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'asking | {"control":"uncontrolled"} | []',
		'default-value-input-changed/c': 'asking | {} | []',
		'default-value-input-changed/undefined': 'asking | {} | []',
		'orientation-input-changed': 'asking | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'asking | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'asking | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'asking | {} | []',
		'list-added': 'asking | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'asking | {"list":null,"box":null} | []',
		'list-removed/other': 'asking | {} | []',
		'tab-added':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'asking | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'asking | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'asking | {} | []',
		'parts-settled':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'asking | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'asking | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'asking | {} | []',
		'tab-focused': 'asking | {} | []',
		'tab-focused/disabled': 'asking | {} | []',
		'tab-focused/selected': 'asking | {} | []',
		'tab-pressed': 'asking | {} | []',
		'tab-pressed/disabled': 'asking | {} | []',
		'tab-pressed/selected': 'asking | {} | []',
		'program-select': 'asking | {} | []',
		'program-select/same': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered':
			'resting | {} | [{"type":"emit-value-change","value":"c"},{"type":"emit-activated","value":"c"}]',
		'change-answered/stale': 'asking | {} | []',
		'panel-added':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'asking | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'asking | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'asking | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'asking | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'asking | {"presences":[]} | []',
		'wait-ended/frame': 'asking | {} | []',
		'wait-ended/paint': 'asking | {} | []',
		'wait-ended/animations': 'asking | {} | []',
		'indicator-added': 'asking | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'asking | {"indicators":0,"box":null} | []',
		'layout-changed': 'asking | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'asking | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'asking | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	'asking/program': {
		'inputs-bound': 'asking | {} | []',
		'value-input-changed/c':
			'asking | {"value":"c","control":"controlled","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"}]',
		'value-input-changed/unknown':
			'asking | {"value":"z","control":"controlled","direction":"right","basis":{"kind":"awaiting-tab","from":"a"},"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/null':
			'asking | {"value":null,"control":"controlled","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"box":null,"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"}]',
		'value-input-changed/undefined': 'asking | {} | []',
		'default-value-input-changed/c': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'default-value-input-changed/undefined': 'asking | {} | [{"type":"warn-default-value-changed"}]',
		'orientation-input-changed': 'asking | {"orientation":"vertical"} | []',
		'activation-mode-input-changed': 'asking | {"activationMode":"manual"} | []',
		'activate-on-focus-input-changed/true': 'asking | {"activateOnFocus":true} | []',
		'activate-on-focus-input-changed/null': 'asking | {} | []',
		'list-added': 'asking | {"list":"other-list"} | [{"type":"measure-indicator","tab":"tab-a","list":"other-list"}]',
		'list-removed': 'asking | {"list":null,"box":null} | []',
		'list-removed/other': 'asking | {} | []',
		'tab-added':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-d","value":"d","disabled":false,"id":"id-d"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-added/selected':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"},{"tab":"tab-a2","value":"a","disabled":false,"id":"id-a2"}],"settled":false} | [{"type":"mark-active","tab":"tab-a2","active":true},{"type":"settle-after-render"}]',
		'tab-input-changed/disabled':
			'asking | {"tabs":[{"tab":"tab-a","value":"a","disabled":true,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-input-changed/value':
			'asking | {"tabs":[{"tab":"tab-a","value":"x","disabled":false,"id":"id-a"},{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"settle-after-render"}]',
		'tab-removed':
			'asking | {"tabs":[{"tab":"tab-b","value":"b","disabled":true,"id":"id-b"},{"tab":"tab-c","value":"c","disabled":false,"id":"id-c"}],"settled":false} | [{"type":"settle-after-render"}]',
		'tab-removed/unknown': 'asking | {} | []',
		'parts-settled':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'tab-pointer-down':
			'asking | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":true,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'tab-pointer-down/secondary':
			'asking | {"press":{"kind":"pointer","tab":"tab-c","held":true,"primary":false,"activated":false}} | [{"type":"watch-pointer-end"}]',
		'pointer-ended': 'asking | {} | []',
		'tab-focused': 'asking | {} | []',
		'tab-focused/disabled': 'asking | {} | []',
		'tab-focused/selected': 'asking | {} | []',
		'tab-pressed': 'asking | {} | []',
		'tab-pressed/disabled': 'asking | {} | []',
		'tab-pressed/selected': 'asking | {} | []',
		'program-select': 'asking | {} | []',
		'program-select/same': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered':
			'resting | {"value":"c","direction":"right","panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"ending","since":1}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}],"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"starting","since":1}}],"change":1} | [{"type":"mark-active","tab":"tab-a","active":false},{"type":"mark-active","tab":"tab-c","active":true},{"type":"mount-presence","presence":"presence-c"},{"type":"await-frame","wait":{"kind":"starting-paint","change":1,"owner":{"kind":"presence","presence":"presence-c"}}},{"type":"await-animations","wait":{"kind":"ending-animations","change":1,"owner":{"kind":"panel","panel":"panel-a"}},"panel":"panel-a"},{"type":"measure-indicator","tab":"tab-c","list":"list"},{"type":"emit-value-change","value":"c"}]',
		'change-answered/stale': 'asking | {} | []',
		'panel-added':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-c","value":"c","id":"pid-c","presence":"presence-c","slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-added/bare-selected':
			'asking | {"settled":false,"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}},{"panel":"panel-a2","value":"a","id":"pid-a2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"settle-after-render"}]',
		'panel-input-changed':
			'asking | {"panels":[{"panel":"panel-a","value":"a","id":"pid-a","presence":null,"slot":{"mounted":true,"status":"idle","since":0}},{"panel":"panel-b","value":"a","id":"pid-b2","presence":null,"slot":{"mounted":true,"status":"idle","since":0}}]} | []',
		'panel-removed':
			'asking | {"panels":[{"panel":"panel-b","value":"b","id":"pid-b","presence":null,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-added':
			'asking | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"presence-a","value":"a","policy":"while-selected","rendered":true,"slot":{"mounted":true,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-a"}]',
		'presence-added/lazy':
			'asking | {"presences":[{"presence":"presence-c","value":"c","policy":"while-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}},{"presence":"lazy-b","value":"b","policy":"once-selected","rendered":false,"slot":{"mounted":false,"status":"idle","since":0}}]} | []',
		'presence-input-changed':
			'asking | {"presences":[{"presence":"presence-c","value":"c","policy":"always","rendered":true,"slot":{"mounted":false,"status":"idle","since":0}}]} | [{"type":"mount-presence","presence":"presence-c"}]',
		'presence-removed': 'asking | {"presences":[]} | []',
		'wait-ended/frame': 'asking | {} | []',
		'wait-ended/paint': 'asking | {} | []',
		'wait-ended/animations': 'asking | {} | []',
		'indicator-added': 'asking | {"indicators":2} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-removed': 'asking | {"indicators":0,"box":null} | []',
		'layout-changed': 'asking | {} | [{"type":"measure-indicator","tab":"tab-a","list":"list"}]',
		'indicator-measured': 'asking | {"box":{"left":100,"right":100,"top":0,"bottom":0,"width":100,"height":40}} | []',
		'indicator-measured/none': 'asking | {"box":null} | []',
		destroyed: 'destroyed | {} | []',
	},
	destroyed: {
		'inputs-bound': 'destroyed | {} | []',
		'value-input-changed/c': 'destroyed | {} | []',
		'value-input-changed/unknown': 'destroyed | {} | []',
		'value-input-changed/null': 'destroyed | {} | []',
		'value-input-changed/undefined': 'destroyed | {} | []',
		'default-value-input-changed/c': 'destroyed | {} | []',
		'default-value-input-changed/undefined': 'destroyed | {} | []',
		'orientation-input-changed': 'destroyed | {} | []',
		'activation-mode-input-changed': 'destroyed | {} | []',
		'activate-on-focus-input-changed/true': 'destroyed | {} | []',
		'activate-on-focus-input-changed/null': 'destroyed | {} | []',
		'list-added': 'destroyed | {} | []',
		'list-removed': 'destroyed | {} | []',
		'list-removed/other': 'destroyed | {} | []',
		'tab-added': 'destroyed | {} | []',
		'tab-added/selected': 'destroyed | {} | []',
		'tab-input-changed/disabled': 'destroyed | {} | []',
		'tab-input-changed/value': 'destroyed | {} | []',
		'tab-removed': 'destroyed | {} | []',
		'tab-removed/unknown': 'destroyed | {} | []',
		'parts-settled': 'destroyed | {} | []',
		'tab-pointer-down': 'destroyed | {} | []',
		'tab-pointer-down/secondary': 'destroyed | {} | []',
		'pointer-ended': 'destroyed | {} | []',
		'tab-focused': 'destroyed | {} | []',
		'tab-focused/disabled': 'destroyed | {} | []',
		'tab-focused/selected': 'destroyed | {} | []',
		'tab-pressed': 'destroyed | {} | []',
		'tab-pressed/disabled': 'destroyed | {} | []',
		'tab-pressed/selected': 'destroyed | {} | []',
		'program-select': 'destroyed | {} | []',
		'program-select/same': 'destroyed | {} | []',
		'change-cancelled': 'destroyed | {} | []',
		'change-cancelled/stale': 'destroyed | {} | []',
		'change-answered': 'destroyed | {} | []',
		'change-answered/stale': 'destroyed | {} | []',
		'panel-added': 'destroyed | {} | []',
		'panel-added/bare-selected': 'destroyed | {} | []',
		'panel-input-changed': 'destroyed | {} | []',
		'panel-removed': 'destroyed | {} | []',
		'presence-added': 'destroyed | {} | []',
		'presence-added/lazy': 'destroyed | {} | []',
		'presence-input-changed': 'destroyed | {} | []',
		'presence-removed': 'destroyed | {} | []',
		'wait-ended/frame': 'destroyed | {} | []',
		'wait-ended/paint': 'destroyed | {} | []',
		'wait-ended/animations': 'destroyed | {} | []',
		'indicator-added': 'destroyed | {} | []',
		'indicator-removed': 'destroyed | {} | []',
		'layout-changed': 'destroyed | {} | []',
		'indicator-measured': 'destroyed | {} | []',
		'indicator-measured/none': 'destroyed | {} | []',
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
	'default-value-input-changed': true,
	'orientation-input-changed': true,
	'activation-mode-input-changed': true,
	'activate-on-focus-input-changed': true,
	'list-added': true,
	'list-removed': true,
	'tab-added': true,
	'tab-input-changed': true,
	'tab-removed': true,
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
	'presence-input-changed': true,
	'presence-removed': true,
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

import type { BRN_SLIDER_TABLE_COLUMNS } from './brn-slider-table-fixture.test';

type Rows =
	| 'live/pressed/touch-started'
	| 'live/pressed/touch-started/asking'
	| 'live/pressed/touch-dragged'
	| 'live/pressed/touch-dragged/asking';

export const BRN_SLIDER_TOUCH_ROWS: Record<Rows, Record<keyof typeof BRN_SLIDER_TABLE_COLUMNS, string>> = {
	'live/pressed/touch-started': {
		'thumb-registered': 'live/pressed/touch-started | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started | accepted | []',
		'label-registered': 'live/pressed/touch-started | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started | accepted | []',
		'label-id-changed': 'live/pressed/touch-started | accepted | []',
		'label-unregistered': 'live/pressed/touch-started | accepted | []',
		'label-clicked': 'live/pressed/touch-started | ignored | []',
		'thumb-resized': 'live/pressed/touch-started | accepted | []',
		'control-resized': 'live/pressed/touch-started | accepted | []',
		'direction-measured': 'live/pressed/touch-started | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","pointerId":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","pointerId":1}]',
		'pointer-moved': 'live/pressed/touch-started | ignored | []',
		'control-mouse-pressed': 'live/pressed/touch-started | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started | ignored | []',
		'pointer-released': 'live/pressed/touch-started | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started | ignored | []',
		'control-touched': 'live/pressed/touch-started | ignored | []',
		'control-touched/disabled-thumb': 'live/pressed/touch-started | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'thumb-key-pressed':
			'live/pressed/touch-started/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-disabled-changed': 'live/pressed/touch-started | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started | ignored | []',
		'thumb-focused': 'live/pressed/touch-started | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started | accepted | []',
		'change-cancelled': 'live/pressed/touch-started | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-started | ignored | []',
		'change-answered': 'live/pressed/touch-started | ignored | []',
		'change-answered/stale': 'live/pressed/touch-started | ignored | []',
		'change-settled': 'live/pressed/touch-started | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/asking': {
		'thumb-registered': 'live/pressed/touch-started/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/asking | accepted | []',
		'label-registered': 'live/pressed/touch-started/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-started/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/asking | accepted | []',
		'control-resized': 'live/pressed/touch-started/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-started/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","pointerId":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","pointerId":1}]',
		'pointer-moved': 'live/pressed/touch-started/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-started/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/asking | ignored | []',
		'control-touched': 'live/pressed/touch-started/asking | ignored | []',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'thumb-key-pressed':
			'live/pressed/touch-started/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-disabled-changed': 'live/pressed/touch-started/asking | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-started/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-started | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-started/asking | ignored | []',
		'change-settled': 'live/pressed/touch-started/asking | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-dragged': {
		'thumb-registered': 'live/pressed/touch-dragged | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-dragged | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-dragged | accepted | []',
		'label-registered': 'live/pressed/touch-dragged | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-dragged | accepted | []',
		'label-id-changed': 'live/pressed/touch-dragged | accepted | []',
		'label-unregistered': 'live/pressed/touch-dragged | accepted | []',
		'label-clicked': 'live/pressed/touch-dragged | ignored | []',
		'thumb-resized': 'live/pressed/touch-dragged | accepted | []',
		'control-resized': 'live/pressed/touch-dragged | accepted | []',
		'direction-measured': 'live/pressed/touch-dragged | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","pointerId":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","pointerId":1}]',
		'pointer-moved': 'live/pressed/touch-dragged | ignored | []',
		'control-mouse-pressed': 'live/pressed/touch-dragged | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-dragged | ignored | []',
		'pointer-released': 'live/pressed/touch-dragged | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-dragged | ignored | []',
		'control-touched': 'live/pressed/touch-dragged | ignored | []',
		'control-touched/disabled-thumb': 'live/pressed/touch-dragged | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'thumb-key-pressed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-disabled-changed': 'live/pressed/touch-dragged | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-dragged | ignored | []',
		'thumb-focused': 'live/pressed/touch-dragged | accepted | []',
		'thumb-blurred': 'live/pressed/touch-dragged | accepted | []',
		'change-cancelled': 'live/pressed/touch-dragged | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-dragged | ignored | []',
		'change-answered': 'live/pressed/touch-dragged | ignored | []',
		'change-answered/stale': 'live/pressed/touch-dragged | ignored | []',
		'change-settled': 'live/pressed/touch-dragged | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-dragged/asking': {
		'thumb-registered': 'live/pressed/touch-dragged/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-dragged/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-dragged/asking | accepted | []',
		'label-registered': 'live/pressed/touch-dragged/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-dragged/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-dragged/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-dragged/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-dragged/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-dragged/asking | accepted | []',
		'control-resized': 'live/pressed/touch-dragged/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-dragged/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","pointerId":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","pointerId":1}]',
		'pointer-moved': 'live/pressed/touch-dragged/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-dragged/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-dragged/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-dragged/asking | ignored | []',
		'control-touched': 'live/pressed/touch-dragged/asking | ignored | []',
		'control-touched/disabled-thumb': 'live/pressed/touch-dragged/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'thumb-key-pressed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-disabled-changed': 'live/pressed/touch-dragged/asking | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-dragged/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-dragged/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-dragged/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-dragged/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-dragged/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-dragged | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-dragged/asking | ignored | []',
		'change-settled': 'live/pressed/touch-dragged/asking | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
};

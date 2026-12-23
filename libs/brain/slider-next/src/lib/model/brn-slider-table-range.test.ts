import type { BRN_SLIDER_TABLE_COLUMNS, BRN_SLIDER_TABLE_STARTS } from './brn-slider-table-fixture.test';

type Rows = Extract<keyof typeof BRN_SLIDER_TABLE_STARTS, `${string}/range` | `${string}/range/asking`>;

export const BRN_SLIDER_RANGE_ROWS: Record<Rows, Record<keyof typeof BRN_SLIDER_TABLE_COLUMNS, string>> = {
	'live/pressed/range': {
		'thumb-registered': 'live/pressed/range | accepted | []',
		'thumb-unregistered': 'live/pressed/range | accepted | []',
		'thumb-unregistered/first': 'live/pressed/range | accepted | []',
		'label-registered': 'live/pressed/range | ignored | []',
		'label-registered/custom-id': 'live/pressed/range | accepted | []',
		'label-id-changed': 'live/pressed/range | accepted | []',
		'label-unregistered': 'live/pressed/range | accepted | []',
		'label-clicked': 'live/pressed/range | ignored | []',
		'thumb-resized': 'live/pressed/range | accepted | []',
		'control-resized': 'live/pressed/range | accepted | []',
		'direction-measured': 'live/pressed/range | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/range | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/range | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1}]',
		'pointer-moved':
			'live/pressed/range/asking | accepted | [{"type":"ask-change","cause":"move","ask":1,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'pointer-moved/some-disabled': 'live/pressed/range | ignored | []',
		'control-mouse-pressed': 'live/pressed/range | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/range | ignored | []',
		'pointer-released':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"cancel","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/range | ignored | []',
		'control-touched/on-track/only': 'live/pressed/range | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/range | ignored | []',
		'touch-moved': 'live/pressed/range | ignored | []',
		'touch-moved/some-disabled': 'live/pressed/range | ignored | []',
		'touch-moved/other-finger': 'live/pressed/range | ignored | []',
		'touch-ended': 'live/pressed/range | ignored | []',
		'touch-ended/other-finger': 'live/pressed/range | ignored | []',
		'thumb-key-pressed':
			'live/pressed/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/range | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/range | ignored | []',
		'thumb-disabled-changed': 'live/pressed/range | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/range | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/range | ignored | []',
		'thumb-focused': 'live/pressed/range | accepted | []',
		'thumb-blurred': 'live/pressed/range | accepted | []',
		'change-cancelled': 'live/pressed/range | ignored | []',
		'change-cancelled/stale': 'live/pressed/range | ignored | []',
		'change-answered': 'live/pressed/range | ignored | []',
		'change-answered/stale': 'live/pressed/range | ignored | []',
		'change-settled': 'live/pressed/range | accepted | []',
		'change-settled/repeated': 'live/pressed/range | ignored | []',
		'change-settled/equal': 'live/pressed/range | ignored | []',
		'change-settled/refused': 'live/pressed/range | ignored | []',
		'change-settled/failed': 'live/pressed/range | accepted | []',
		'change-settled/destroyed': 'live/pressed/range | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/range/asking': {
		'thumb-registered': 'live/pressed/range/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/range/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/range/asking | accepted | []',
		'label-registered': 'live/pressed/range/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/range/asking | accepted | []',
		'label-id-changed': 'live/pressed/range/asking | accepted | []',
		'label-unregistered': 'live/pressed/range/asking | accepted | []',
		'label-clicked': 'live/pressed/range/asking | ignored | []',
		'thumb-resized': 'live/pressed/range/asking | accepted | []',
		'control-resized': 'live/pressed/range/asking | accepted | []',
		'direction-measured': 'live/pressed/range/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/range/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/range/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1}]',
		'pointer-moved':
			'live/pressed/range/asking | accepted | [{"type":"ask-change","cause":"move","ask":2,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'pointer-moved/some-disabled': 'live/pressed/range/asking | ignored | []',
		'control-mouse-pressed': 'live/pressed/range/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/range/asking | ignored | []',
		'pointer-released':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"cancel","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/range/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/range/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/range/asking | ignored | []',
		'touch-moved': 'live/pressed/range/asking | ignored | []',
		'touch-moved/some-disabled': 'live/pressed/range/asking | ignored | []',
		'touch-moved/other-finger': 'live/pressed/range/asking | ignored | []',
		'touch-ended': 'live/pressed/range/asking | ignored | []',
		'touch-ended/other-finger': 'live/pressed/range/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/range/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/range/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/range/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/range/asking | ignored | []',
		'thumb-focused': 'live/pressed/range/asking | accepted | []',
		'thumb-blurred': 'live/pressed/range/asking | accepted | []',
		'change-cancelled': 'live/pressed/range/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/range/asking | ignored | []',
		'change-answered':
			'live/pressed/range | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/range/asking | ignored | []',
		'change-settled': 'live/pressed/range/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/range/asking | ignored | []',
		'change-settled/equal': 'live/pressed/range/asking | ignored | []',
		'change-settled/refused': 'live/pressed/range/asking | ignored | []',
		'change-settled/failed': 'live/pressed/range/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/range/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-pending/range': {
		'thumb-registered': 'live/pressed/touch-pending/range | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-pending/range | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-pending/range | accepted | []',
		'label-registered': 'live/pressed/touch-pending/range | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-pending/range | accepted | []',
		'label-id-changed': 'live/pressed/touch-pending/range | accepted | []',
		'label-unregistered': 'live/pressed/touch-pending/range | accepted | []',
		'label-clicked': 'live/pressed/touch-pending/range | ignored | []',
		'thumb-resized': 'live/pressed/touch-pending/range | accepted | []',
		'control-resized': 'live/pressed/touch-pending/range | accepted | []',
		'direction-measured': 'live/pressed/touch-pending/range | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-pending/range | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-pending/range | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1}]',
		'pointer-moved':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"ask-change","cause":"move","ask":1,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'pointer-moved/some-disabled': 'live/pressed/touch-pending/range | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-pending/range | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-pending/range | ignored | []',
		'pointer-released':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"cancel","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'control-touched':
			'live/pressed/touch-tracked/range | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-range/range':
			'live/pressed/touch-tracked/range | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-range/range/some-disabled':
			'live/pressed/touch-tracked/range | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-track/only':
			'live/pressed/touch-tracked/range | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-thumb/only':
			'live/pressed/touch-tracked/range | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/other-finger':
			'live/pressed/touch-tracked/range | accepted | [{"type":"watch-touch","identifier":4,"press":1}]',
		'control-touched/on-thumb':
			'live/pressed/touch-tracked/range | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/disabled-thumb':
			'live/pressed/touch-tracked/range | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'touch-moved': 'live/pressed/touch-pending/range | ignored | []',
		'touch-moved/some-disabled': 'live/pressed/touch-pending/range | ignored | []',
		'touch-moved/other-finger': 'live/pressed/touch-pending/range | ignored | []',
		'touch-ended': 'live/pressed/touch-pending/range | ignored | []',
		'touch-ended/other-finger': 'live/pressed/touch-pending/range | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-pending/range | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-pending/range | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-pending/range | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-pending/range | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-pending/range | ignored | []',
		'thumb-focused': 'live/pressed/touch-pending/range | accepted | []',
		'thumb-blurred': 'live/pressed/touch-pending/range | accepted | []',
		'change-cancelled': 'live/pressed/touch-pending/range | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-pending/range | ignored | []',
		'change-answered': 'live/pressed/touch-pending/range | ignored | []',
		'change-answered/stale': 'live/pressed/touch-pending/range | ignored | []',
		'change-settled': 'live/pressed/touch-pending/range | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-pending/range | ignored | []',
		'change-settled/equal': 'live/pressed/touch-pending/range | ignored | []',
		'change-settled/refused': 'live/pressed/touch-pending/range | ignored | []',
		'change-settled/failed': 'live/pressed/touch-pending/range | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-pending/range | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-pending/range/asking': {
		'thumb-registered': 'live/pressed/touch-pending/range/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-pending/range/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-pending/range/asking | accepted | []',
		'label-registered': 'live/pressed/touch-pending/range/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-pending/range/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-pending/range/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-pending/range/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-pending/range/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-pending/range/asking | accepted | []',
		'control-resized': 'live/pressed/touch-pending/range/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-pending/range/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-pending/range/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-pending/range/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1}]',
		'pointer-moved':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"ask-change","cause":"move","ask":2,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'pointer-moved/some-disabled': 'live/pressed/touch-pending/range/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-pending/range/asking | ignored | []',
		'pointer-released':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"cancel","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'control-touched':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-range/range':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-range/range/some-disabled':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-track/only':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-thumb/only':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/other-finger':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"watch-touch","identifier":4,"press":1}]',
		'control-touched/on-thumb':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/disabled-thumb':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'touch-moved': 'live/pressed/touch-pending/range/asking | ignored | []',
		'touch-moved/some-disabled': 'live/pressed/touch-pending/range/asking | ignored | []',
		'touch-moved/other-finger': 'live/pressed/touch-pending/range/asking | ignored | []',
		'touch-ended': 'live/pressed/touch-pending/range/asking | ignored | []',
		'touch-ended/other-finger': 'live/pressed/touch-pending/range/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-pending/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-pending/range/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-pending/range/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-pending/range/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-pending/range/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-pending/range/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-pending/range/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-pending/range/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-pending/range/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-pending/range | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-pending/range/asking | ignored | []',
		'change-settled': 'live/pressed/touch-pending/range/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-pending/range/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-pending/range/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-pending/range/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-pending/range/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-pending/range/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-tracked/range': {
		'thumb-registered': 'live/pressed/touch-tracked/range | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-tracked/range | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-tracked/range | accepted | []',
		'label-registered': 'live/pressed/touch-tracked/range | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-tracked/range | accepted | []',
		'label-id-changed': 'live/pressed/touch-tracked/range | accepted | []',
		'label-unregistered': 'live/pressed/touch-tracked/range | accepted | []',
		'label-clicked': 'live/pressed/touch-tracked/range | ignored | []',
		'thumb-resized': 'live/pressed/touch-tracked/range | accepted | []',
		'control-resized': 'live/pressed/touch-tracked/range | accepted | []',
		'direction-measured': 'live/pressed/touch-tracked/range | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-tracked/range | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-tracked/range | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"ask-change","cause":"move","ask":1,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'pointer-moved/some-disabled': 'live/pressed/touch-tracked/range | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-tracked/range | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-tracked/range | ignored | []',
		'pointer-released':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled': 'live/pressed/touch-tracked/range | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-tracked/range | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-tracked/range | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-tracked/range | ignored | []',
		'touch-moved':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-tracked/range | ignored | []',
		'touch-moved/other-finger': 'live/pressed/touch-tracked/range | ignored | []',
		'touch-ended':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'touch-ended/other-finger': 'live/pressed/touch-tracked/range | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-tracked/range | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-tracked/range | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-tracked/range | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-tracked/range | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-tracked/range | ignored | []',
		'thumb-focused': 'live/pressed/touch-tracked/range | accepted | []',
		'thumb-blurred': 'live/pressed/touch-tracked/range | accepted | []',
		'change-cancelled': 'live/pressed/touch-tracked/range | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-tracked/range | ignored | []',
		'change-answered': 'live/pressed/touch-tracked/range | ignored | []',
		'change-answered/stale': 'live/pressed/touch-tracked/range | ignored | []',
		'change-settled': 'live/pressed/touch-tracked/range | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-tracked/range | ignored | []',
		'change-settled/equal': 'live/pressed/touch-tracked/range | ignored | []',
		'change-settled/refused': 'live/pressed/touch-tracked/range | ignored | []',
		'change-settled/failed': 'live/pressed/touch-tracked/range | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-tracked/range | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-tracked/range/asking': {
		'thumb-registered': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'label-registered': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'control-resized': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"ask-change","cause":"move","ask":2,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'pointer-moved/some-disabled': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'pointer-released':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'touch-moved/other-finger': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'touch-ended/other-finger': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-tracked/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-tracked/range/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-tracked/range | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'change-settled': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-tracked/range/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-tracked/range/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-tracked/range/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-0/range': {
		'thumb-registered': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-0/range | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'change-answered': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'change-answered/stale': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-0/range | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-0/range | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-0/range | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-0/range/asking': {
		'thumb-registered': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-0/range/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-0/range/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-1/range': {
		'thumb-registered': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-1/range | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-1/range | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-1/range | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'change-answered': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'change-answered/stale': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-1/range | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-1/range | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-1/range | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-1/range/asking': {
		'thumb-registered': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-1/range/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-started/moves-1/range | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-1/range/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-1/range/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-2/range': {
		'thumb-registered': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-2/range | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-2/range | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-2/range | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'change-answered': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'change-answered/stale': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-2/range | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-2/range | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-2/range | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-2/range/asking': {
		'thumb-registered': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-2/range/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-started/moves-2/range | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-2/range/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-2/range/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-dragged/range': {
		'thumb-registered': 'live/pressed/touch-dragged/range | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-dragged/range | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-dragged/range | accepted | []',
		'label-registered': 'live/pressed/touch-dragged/range | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-dragged/range | accepted | []',
		'label-id-changed': 'live/pressed/touch-dragged/range | accepted | []',
		'label-unregistered': 'live/pressed/touch-dragged/range | accepted | []',
		'label-clicked': 'live/pressed/touch-dragged/range | ignored | []',
		'thumb-resized': 'live/pressed/touch-dragged/range | accepted | []',
		'control-resized': 'live/pressed/touch-dragged/range | accepted | []',
		'direction-measured': 'live/pressed/touch-dragged/range | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-dragged/range | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-dragged/range | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-dragged/range | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-dragged/range | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-dragged/range | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-dragged/range | ignored | []',
		'pointer-released': 'live/pressed/touch-dragged/range | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-dragged/range | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-dragged/range | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-dragged/range | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-dragged/range | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-dragged/range | ignored | []',
		'touch-moved/other-finger': 'live/pressed/touch-dragged/range | ignored | []',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-dragged/range | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-dragged/range | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-dragged/range | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-dragged/range | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-dragged/range | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-dragged/range | ignored | []',
		'thumb-focused': 'live/pressed/touch-dragged/range | accepted | []',
		'thumb-blurred': 'live/pressed/touch-dragged/range | accepted | []',
		'change-cancelled': 'live/pressed/touch-dragged/range | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-dragged/range | ignored | []',
		'change-answered': 'live/pressed/touch-dragged/range | ignored | []',
		'change-answered/stale': 'live/pressed/touch-dragged/range | ignored | []',
		'change-settled': 'live/pressed/touch-dragged/range | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-dragged/range | ignored | []',
		'change-settled/equal': 'live/pressed/touch-dragged/range | ignored | []',
		'change-settled/refused': 'live/pressed/touch-dragged/range | ignored | []',
		'change-settled/failed': 'live/pressed/touch-dragged/range | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-dragged/range | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-dragged/range/asking': {
		'thumb-registered': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'label-registered': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'control-resized': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[35,75],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'touch-moved/other-finger': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-dragged/range/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-dragged/range/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-dragged/range | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'change-settled': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-dragged/range/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-dragged/range/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-dragged/range/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
};

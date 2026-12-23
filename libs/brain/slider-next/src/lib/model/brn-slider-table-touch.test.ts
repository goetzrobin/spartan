import type { BRN_SLIDER_TABLE_COLUMNS } from './brn-slider-table-fixture.test';

type Rows =
	| 'live/pressed/touch-started/moves-0'
	| 'live/pressed/touch-started/moves-0/asking'
	| 'live/pressed/touch-started/moves-1'
	| 'live/pressed/touch-started/moves-1/asking'
	| 'live/pressed/touch-started/moves-2'
	| 'live/pressed/touch-started/moves-2/asking'
	| 'live/pressed/touch-dragged'
	| 'live/pressed/touch-dragged/asking';

export const BRN_SLIDER_TOUCH_ROWS: Record<Rows, Record<keyof typeof BRN_SLIDER_TABLE_COLUMNS, string>> = {
	'live/pressed/touch-started/moves-0': {
		'thumb-registered': 'live/pressed/touch-started/moves-0 | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-0 | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-0 | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-0 | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-0 | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-0 | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-0 | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-0 | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-0 | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-0 | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-0 | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-0 | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-0 | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-0 | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-0 | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-0 | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-0 | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-0 | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-0 | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-0 | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-0 | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-0 | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-0 | ignored | []',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-0 | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-0 | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-0 | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-0 | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-0 | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-0 | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-0 | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-0 | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-0 | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-0 | ignored | []',
		'change-answered': 'live/pressed/touch-started/moves-0 | ignored | []',
		'change-answered/stale': 'live/pressed/touch-started/moves-0 | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-0 | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-0 | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-0 | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-0 | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-0 | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-0 | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-1': {
		'thumb-registered': 'live/pressed/touch-started/moves-1 | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-1 | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-1 | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-1 | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-1 | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-1 | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-1 | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-1 | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-1 | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-1 | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-1 | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-1 | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-1 | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-1 | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-1 | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-1 | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-1 | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-1 | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-1 | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-1 | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-1 | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-1 | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-1 | ignored | []',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-1 | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-1 | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-1 | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-1 | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-1 | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-1 | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-1 | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-1 | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-1 | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-1 | ignored | []',
		'change-answered': 'live/pressed/touch-started/moves-1 | ignored | []',
		'change-answered/stale': 'live/pressed/touch-started/moves-1 | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-1 | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-1 | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-1 | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-1 | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-1 | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-1 | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-2': {
		'thumb-registered': 'live/pressed/touch-started/moves-2 | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-2 | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-2 | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-2 | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-2 | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-2 | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-2 | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-2 | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-2 | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-2 | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-2 | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-2 | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-2 | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-2 | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-2 | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-2 | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-2 | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-2 | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-2 | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-2 | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-2 | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-2 | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-2 | ignored | []',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-2 | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-2 | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-2 | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-2 | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-2 | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-2 | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-2 | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-2 | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-2 | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-2 | ignored | []',
		'change-answered': 'live/pressed/touch-started/moves-2 | ignored | []',
		'change-answered/stale': 'live/pressed/touch-started/moves-2 | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-2 | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-2 | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-2 | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-2 | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-2 | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-2 | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-0/asking': {
		'thumb-registered': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-started/moves-0 | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-0/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-0/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-1/asking': {
		'thumb-registered': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-1/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-started/moves-1 | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-1/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-1/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-started/moves-2/asking': {
		'thumb-registered': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'label-registered': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'control-resized': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-started/moves-2/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-started/moves-2 | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'change-settled': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-started/moves-2/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-started/moves-2/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-started/moves-2/asking | ignored | []',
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
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-dragged | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-dragged | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-dragged | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-dragged | ignored | []',
		'control-mouse-pressed': 'live/pressed/touch-dragged | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-dragged | ignored | []',
		'pointer-released': 'live/pressed/touch-dragged | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-dragged | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-dragged | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-dragged | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-dragged | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-dragged | ignored | []',
		'touch-ended': 'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-dragged | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-dragged | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-dragged | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-dragged | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-dragged | accepted | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-dragged | ignored | []',
		'thumb-focused': 'live/pressed/touch-dragged | accepted | []',
		'thumb-blurred': 'live/pressed/touch-dragged | accepted | []',
		'change-cancelled': 'live/pressed/touch-dragged | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-dragged | ignored | []',
		'change-answered': 'live/pressed/touch-dragged | ignored | []',
		'change-answered/stale': 'live/pressed/touch-dragged | ignored | []',
		'change-settled': 'live/pressed/touch-dragged | accepted | []',
		'change-settled/repeated': 'live/pressed/touch-dragged | ignored | []',
		'change-settled/equal': 'live/pressed/touch-dragged | ignored | []',
		'change-settled/refused': 'live/pressed/touch-dragged | ignored | []',
		'change-settled/failed': 'live/pressed/touch-dragged | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-dragged | ignored | []',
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
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/swap':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[10,20],"thumbIndex":0,"swapped":true,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range/some-disabled': 'live/pressed/touch-dragged/asking | ignored | []',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-dragged/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved': 'live/pressed/touch-dragged/asking | ignored | []',
		'pointer-moved/some-disabled': 'live/pressed/touch-dragged/asking | ignored | []',
		'control-mouse-pressed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-dragged/asking | ignored | []',
		'pointer-released': 'live/pressed/touch-dragged/asking | ignored | []',
		'pointer-cancelled': 'live/pressed/touch-dragged/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range/some-disabled': 'live/pressed/touch-dragged/asking | ignored | []',
		'control-touched/on-track/only': 'live/pressed/touch-dragged/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-dragged/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/some-disabled':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-dragged/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"}]',
		'touch-ended/other-finger': 'live/pressed/touch-dragged/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-dragged/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-dragged/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-dragged/asking | accepted | [{"type":"release-focus"}]',
		'thumb-disabled-changed/some-disabled': 'live/pressed/touch-dragged/asking | accepted | []',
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
		'change-settled/repeated': 'live/pressed/touch-dragged/asking | ignored | []',
		'change-settled/equal': 'live/pressed/touch-dragged/asking | ignored | []',
		'change-settled/refused': 'live/pressed/touch-dragged/asking | ignored | []',
		'change-settled/failed': 'live/pressed/touch-dragged/asking | accepted | []',
		'change-settled/destroyed': 'live/pressed/touch-dragged/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
};

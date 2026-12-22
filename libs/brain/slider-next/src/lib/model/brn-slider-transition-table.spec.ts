import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnSliderEvent, BrnSliderGrab, BrnSliderPressInput, BrnSliderState } from './brn-slider-model';
import { nextBrnSliderState } from './brn-slider-steps';
import {
	BRN_SLIDER_TABLE_COLUMNS,
	BRN_SLIDER_TABLE_STARTS,
	brnSliderTableContext,
} from './brn-slider-table-fixture.test';
import { BRN_SLIDER_TOUCH_ROWS } from './brn-slider-table-touch.test';

type Row = keyof typeof BRN_SLIDER_TABLE_STARTS;
type ColumnName = keyof typeof BRN_SLIDER_TABLE_COLUMNS;

const table: Record<Row, Record<ColumnName, string>> = {
	...BRN_SLIDER_TOUCH_ROWS,
	live: {
		'thumb-registered': 'live | accepted | []',
		'thumb-unregistered': 'live | accepted | []',
		'thumb-unregistered/first': 'live | accepted | []',
		'label-registered': 'live | accepted | []',
		'label-registered/custom-id': 'live | accepted | []',
		'label-id-changed': 'live | ignored | []',
		'label-unregistered': 'live | ignored | []',
		'label-clicked': 'live | ignored | []',
		'thumb-resized': 'live | accepted | []',
		'control-resized': 'live | accepted | []',
		'direction-measured': 'live | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-track/only': 'live | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":1}]',
		'pointer-moved': 'live | ignored | []',
		'control-mouse-pressed': 'live | ignored | []',
		'control-mouse-pressed/secondary': 'live | ignored | []',
		'pointer-released': 'live | ignored | []',
		'pointer-cancelled': 'live | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-track/only': 'live | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":1}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/disabled-thumb': 'live | ignored | []',
		'touch-moved': 'live | ignored | []',
		'touch-moved/other-finger': 'live | ignored | []',
		'touch-ended': 'live | ignored | []',
		'touch-ended/other-finger': 'live | ignored | []',
		'thumb-key-pressed':
			'live/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live | ignored | []',
		'thumb-disabled-changed': 'live | ignored | []',
		'disabled-changed': 'live | ignored | []',
		'disabled-changed/enabled': 'live | ignored | []',
		'thumb-focused': 'live | accepted | []',
		'thumb-blurred': 'live | ignored | []',
		'change-cancelled': 'live | ignored | []',
		'change-cancelled/stale': 'live | ignored | []',
		'change-answered': 'live | ignored | []',
		'change-answered/stale': 'live | ignored | []',
		'change-settled': 'live | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/asking': {
		'thumb-registered': 'live/asking | accepted | []',
		'thumb-unregistered': 'live/asking | accepted | []',
		'thumb-unregistered/first': 'live/asking | accepted | []',
		'label-registered': 'live/asking | accepted | []',
		'label-registered/custom-id': 'live/asking | accepted | []',
		'label-id-changed': 'live/asking | ignored | []',
		'label-unregistered': 'live/asking | ignored | []',
		'label-clicked': 'live/asking | ignored | []',
		'thumb-resized': 'live/asking | accepted | []',
		'control-resized': 'live/asking | accepted | []',
		'direction-measured': 'live/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/on-track/only': 'live/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":1}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":1}]',
		'pointer-moved': 'live/asking | ignored | []',
		'control-mouse-pressed': 'live/asking | ignored | []',
		'control-mouse-pressed/secondary': 'live/asking | ignored | []',
		'pointer-released': 'live/asking | ignored | []',
		'pointer-cancelled': 'live/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-track/only': 'live/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":1}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/disabled-thumb': 'live/asking | ignored | []',
		'touch-moved': 'live/asking | ignored | []',
		'touch-moved/other-finger': 'live/asking | ignored | []',
		'touch-ended': 'live/asking | ignored | []',
		'touch-ended/other-finger': 'live/asking | ignored | []',
		'thumb-key-pressed':
			'live/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/asking | ignored | []',
		'thumb-disabled-changed': 'live/asking | ignored | []',
		'disabled-changed': 'live | accepted | [{"type":"blur-thumb","index":1}]',
		'disabled-changed/enabled': 'live/asking | ignored | []',
		'thumb-focused': 'live/asking | ignored | []',
		'thumb-blurred': 'live/asking | accepted | []',
		'change-cancelled': 'live/asking | accepted | []',
		'change-cancelled/stale': 'live/asking | ignored | []',
		'change-answered':
			'live | accepted | [{"type":"propose-change","cause":"key","value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false}]',
		'change-answered/stale': 'live/asking | ignored | []',
		'change-settled': 'live/asking | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed': {
		'thumb-registered': 'live/pressed | accepted | []',
		'thumb-unregistered': 'live/pressed | accepted | []',
		'thumb-unregistered/first': 'live/pressed | accepted | []',
		'label-registered': 'live/pressed | ignored | []',
		'label-registered/custom-id': 'live/pressed | accepted | []',
		'label-id-changed': 'live/pressed | accepted | []',
		'label-unregistered': 'live/pressed | accepted | []',
		'label-clicked': 'live/pressed | ignored | []',
		'thumb-resized': 'live/pressed | accepted | []',
		'control-resized': 'live/pressed | accepted | []',
		'direction-measured': 'live/pressed | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1}]',
		'pointer-moved':
			'live/pressed/asking | accepted | [{"type":"ask-change","cause":"move","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'control-mouse-pressed': 'live/pressed | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed | ignored | []',
		'pointer-released':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"cancel","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-track/only': 'live/pressed | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed | ignored | []',
		'touch-moved': 'live/pressed | ignored | []',
		'touch-moved/other-finger': 'live/pressed | ignored | []',
		'touch-ended': 'live/pressed | ignored | []',
		'touch-ended/other-finger': 'live/pressed | ignored | []',
		'thumb-key-pressed':
			'live/pressed/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed | ignored | []',
		'thumb-disabled-changed': 'live/pressed | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed | ignored | []',
		'thumb-focused': 'live/pressed | accepted | []',
		'thumb-blurred': 'live/pressed | accepted | []',
		'change-cancelled': 'live/pressed | ignored | []',
		'change-cancelled/stale': 'live/pressed | ignored | []',
		'change-answered': 'live/pressed | ignored | []',
		'change-answered/stale': 'live/pressed | ignored | []',
		'change-settled': 'live/pressed | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/asking': {
		'thumb-registered': 'live/pressed/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/asking | accepted | []',
		'label-registered': 'live/pressed/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/asking | accepted | []',
		'label-id-changed': 'live/pressed/asking | accepted | []',
		'label-unregistered': 'live/pressed/asking | accepted | []',
		'label-clicked': 'live/pressed/asking | ignored | []',
		'thumb-resized': 'live/pressed/asking | accepted | []',
		'control-resized': 'live/pressed/asking | accepted | []',
		'direction-measured': 'live/pressed/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1}]',
		'pointer-moved':
			'live/pressed/asking | accepted | [{"type":"ask-change","cause":"move","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'control-mouse-pressed': 'live/pressed/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/asking | ignored | []',
		'pointer-released':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"cancel","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-track/only': 'live/pressed/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/asking | ignored | []',
		'touch-moved': 'live/pressed/asking | ignored | []',
		'touch-moved/other-finger': 'live/pressed/asking | ignored | []',
		'touch-ended': 'live/pressed/asking | ignored | []',
		'touch-ended/other-finger': 'live/pressed/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/asking | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/asking | ignored | []',
		'thumb-focused': 'live/pressed/asking | accepted | []',
		'thumb-blurred': 'live/pressed/asking | accepted | []',
		'change-cancelled': 'live/pressed/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/asking | ignored | []',
		'change-answered':
			'live/pressed | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/asking | ignored | []',
		'change-settled': 'live/pressed/asking | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-pending': {
		'thumb-registered': 'live/pressed/touch-pending | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-pending | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-pending | accepted | []',
		'label-registered': 'live/pressed/touch-pending | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-pending | accepted | []',
		'label-id-changed': 'live/pressed/touch-pending | accepted | []',
		'label-unregistered': 'live/pressed/touch-pending | accepted | []',
		'label-clicked': 'live/pressed/touch-pending | ignored | []',
		'thumb-resized': 'live/pressed/touch-pending | accepted | []',
		'control-resized': 'live/pressed/touch-pending | accepted | []',
		'direction-measured': 'live/pressed/touch-pending | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-pending | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1}]',
		'pointer-moved':
			'live/pressed/touch-pending/asking | accepted | [{"type":"ask-change","cause":"move","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'control-mouse-pressed': 'live/pressed/touch-pending | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-pending | ignored | []',
		'pointer-released':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"cancel","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'control-touched': 'live/pressed/touch-tracked | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-range/range':
			'live/pressed/touch-tracked | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-track/only':
			'live/pressed/touch-tracked | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-thumb/only':
			'live/pressed/touch-tracked | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/other-finger':
			'live/pressed/touch-tracked | accepted | [{"type":"watch-touch","identifier":4,"press":1}]',
		'control-touched/on-thumb':
			'live/pressed/touch-tracked | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/disabled-thumb':
			'live/pressed/touch-tracked | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'touch-moved': 'live/pressed/touch-pending | ignored | []',
		'touch-moved/other-finger': 'live/pressed/touch-pending | ignored | []',
		'touch-ended': 'live/pressed/touch-pending | ignored | []',
		'touch-ended/other-finger': 'live/pressed/touch-pending | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-pending/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-pending/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-pending | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-pending/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-pending/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-pending/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-pending | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-pending | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-pending | ignored | []',
		'thumb-focused': 'live/pressed/touch-pending | accepted | []',
		'thumb-blurred': 'live/pressed/touch-pending | accepted | []',
		'change-cancelled': 'live/pressed/touch-pending | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-pending | ignored | []',
		'change-answered': 'live/pressed/touch-pending | ignored | []',
		'change-answered/stale': 'live/pressed/touch-pending | ignored | []',
		'change-settled': 'live/pressed/touch-pending | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-pending/asking': {
		'thumb-registered': 'live/pressed/touch-pending/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-pending/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-pending/asking | accepted | []',
		'label-registered': 'live/pressed/touch-pending/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-pending/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-pending/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-pending/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-pending/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-pending/asking | accepted | []',
		'control-resized': 'live/pressed/touch-pending/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-pending/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-pending/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1}]',
		'pointer-moved':
			'live/pressed/touch-pending/asking | accepted | [{"type":"ask-change","cause":"move","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'control-mouse-pressed':
			'live/pressed/touch-pending/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-pending/asking | ignored | []',
		'pointer-released':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"cancel","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'control-touched':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-range/range':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-track/only':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/on-thumb/only':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/other-finger':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"watch-touch","identifier":4,"press":1}]',
		'control-touched/on-thumb':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'control-touched/disabled-thumb':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"watch-touch","identifier":3,"press":1}]',
		'touch-moved': 'live/pressed/touch-pending/asking | ignored | []',
		'touch-moved/other-finger': 'live/pressed/touch-pending/asking | ignored | []',
		'touch-ended': 'live/pressed/touch-pending/asking | ignored | []',
		'touch-ended/other-finger': 'live/pressed/touch-pending/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-pending/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-pending/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-pending/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-pending/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-pending/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-pending/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-pending/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-pending/asking | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-pending/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-pending/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-pending/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-pending/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-pending/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-pending | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-pending/asking | ignored | []',
		'change-settled': 'live/pressed/touch-pending/asking | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-tracked': {
		'thumb-registered': 'live/pressed/touch-tracked | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-tracked | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-tracked | accepted | []',
		'label-registered': 'live/pressed/touch-tracked | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-tracked | accepted | []',
		'label-id-changed': 'live/pressed/touch-tracked | accepted | []',
		'label-unregistered': 'live/pressed/touch-tracked | accepted | []',
		'label-clicked': 'live/pressed/touch-tracked | ignored | []',
		'thumb-resized': 'live/pressed/touch-tracked | accepted | []',
		'control-resized': 'live/pressed/touch-tracked | accepted | []',
		'direction-measured': 'live/pressed/touch-tracked | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-tracked | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"ask-change","cause":"move","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'control-mouse-pressed': 'live/pressed/touch-tracked | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-tracked | ignored | []',
		'pointer-released':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled': 'live/pressed/touch-tracked | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-track/only': 'live/pressed/touch-tracked | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-tracked | ignored | []',
		'touch-moved':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"ask-change","cause":"touch","ask":1,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-tracked | ignored | []',
		'touch-ended':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'touch-ended/other-finger': 'live/pressed/touch-tracked | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":1,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-tracked | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":1,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"ask-change","cause":"input","ask":1,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-tracked | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-tracked | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-tracked | ignored | []',
		'thumb-focused': 'live/pressed/touch-tracked | accepted | []',
		'thumb-blurred': 'live/pressed/touch-tracked | accepted | []',
		'change-cancelled': 'live/pressed/touch-tracked | ignored | []',
		'change-cancelled/stale': 'live/pressed/touch-tracked | ignored | []',
		'change-answered': 'live/pressed/touch-tracked | ignored | []',
		'change-answered/stale': 'live/pressed/touch-tracked | ignored | []',
		'change-settled': 'live/pressed/touch-tracked | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed/touch-tracked/asking': {
		'thumb-registered': 'live/pressed/touch-tracked/asking | accepted | []',
		'thumb-unregistered': 'live/pressed/touch-tracked/asking | accepted | []',
		'thumb-unregistered/first': 'live/pressed/touch-tracked/asking | accepted | []',
		'label-registered': 'live/pressed/touch-tracked/asking | ignored | []',
		'label-registered/custom-id': 'live/pressed/touch-tracked/asking | accepted | []',
		'label-id-changed': 'live/pressed/touch-tracked/asking | accepted | []',
		'label-unregistered': 'live/pressed/touch-tracked/asking | accepted | []',
		'label-clicked': 'live/pressed/touch-tracked/asking | ignored | []',
		'thumb-resized': 'live/pressed/touch-tracked/asking | accepted | []',
		'control-resized': 'live/pressed/touch-tracked/asking | accepted | []',
		'direction-measured': 'live/pressed/touch-tracked/asking | accepted | []',
		'control-pressed':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-track/only': 'live/pressed/touch-tracked/asking | ignored | []',
		'control-pressed/on-thumb/only':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/same-pointer':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":1},{"type":"watch-pointer","press":2}]',
		'pointer-moved':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"ask-change","cause":"move","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'control-mouse-pressed':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"prevent-default","cause":"mouse"}]',
		'control-mouse-pressed/secondary': 'live/pressed/touch-tracked/asking | ignored | []',
		'pointer-released':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled': 'live/pressed/touch-tracked/asking | ignored | []',
		'control-touched':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-range/range':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/on-track/only': 'live/pressed/touch-tracked/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/touch-tracked/asking | ignored | []',
		'touch-moved':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"ask-change","cause":"touch","ask":2,"value":[40,60],"thumbIndex":0,"swapped":false,"reason":"drag"}]',
		'touch-moved/other-finger': 'live/pressed/touch-tracked/asking | ignored | []',
		'touch-ended':
			'live/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1}]',
		'touch-ended/other-finger': 'live/pressed/touch-tracked/asking | ignored | []',
		'thumb-key-pressed':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[20,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"ask-change","cause":"key","ask":2,"value":[19,59],"reason":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/only/some-disabled':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"ask-change","cause":"key","ask":2,"value":[60,60],"reason":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,60],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only':
			'live/pressed/touch-tracked/asking | accepted | [{"type":"ask-change","cause":"input","ask":2,"value":[25,65],"reason":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-input-changed/only/some-disabled': 'live/pressed/touch-tracked/asking | ignored | []',
		'thumb-disabled-changed': 'live/pressed/touch-tracked/asking | accepted | [{"type":"release-focus"}]',
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/touch-tracked/asking | ignored | []',
		'thumb-focused': 'live/pressed/touch-tracked/asking | accepted | []',
		'thumb-blurred': 'live/pressed/touch-tracked/asking | accepted | []',
		'change-cancelled': 'live/pressed/touch-tracked/asking | accepted | []',
		'change-cancelled/stale': 'live/pressed/touch-tracked/asking | ignored | []',
		'change-answered':
			'live/pressed/touch-tracked | accepted | [{"type":"propose-change","cause":"key","value":[40,60],"reason":"drag","thumbIndex":0,"swapped":false}]',
		'change-answered/stale': 'live/pressed/touch-tracked/asking | ignored | []',
		'change-settled': 'live/pressed/touch-tracked/asking | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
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
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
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
		'control-touched/on-track/only': 'live/pressed/range | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":1,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/range | ignored | []',
		'touch-moved': 'live/pressed/range | ignored | []',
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
		'disabled-changed': 'live | accepted | [{"type":"release-pointer","pointerId":1},{"type":"blur-thumb","index":0}]',
		'disabled-changed/enabled': 'live/pressed/range | ignored | []',
		'thumb-focused': 'live/pressed/range | accepted | []',
		'thumb-blurred': 'live/pressed/range | accepted | []',
		'change-cancelled': 'live/pressed/range | ignored | []',
		'change-cancelled/stale': 'live/pressed/range | ignored | []',
		'change-answered': 'live/pressed/range | ignored | []',
		'change-answered/stale': 'live/pressed/range | ignored | []',
		'change-settled': 'live/pressed/range | accepted | []',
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
		'control-pressed/on-range':
			'live/pressed/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"down","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
		'control-pressed/on-range/range':
			'live/pressed/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"down","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"capture-pointer","pointerId":2},{"type":"watch-pointer","press":2}]',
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
		'control-touched/on-track/only': 'live/pressed/range/asking | ignored | []',
		'control-touched/on-thumb/only':
			'live/pressed/touch-started/moves-0/range/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":0,"visible":false},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/other-finger':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,50],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":4,"press":2}]',
		'control-touched/on-thumb':
			'live/pressed/touch-started/moves-0/asking | accepted | [{"type":"commit-change","value":[30,60],"cause":"touch","reason":"drag"},{"type":"release-pointer","pointerId":1},{"type":"focus-thumb","index":1,"visible":false},{"type":"ask-change","cause":"touch","ask":2,"value":[20,62],"thumbIndex":1,"swapped":false,"reason":"track-press"},{"type":"watch-touch","identifier":3,"press":2}]',
		'control-touched/disabled-thumb': 'live/pressed/range/asking | ignored | []',
		'touch-moved': 'live/pressed/range/asking | ignored | []',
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
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		'thumb-registered': 'destroyed | ignored | []',
		'thumb-unregistered': 'destroyed | ignored | []',
		'thumb-unregistered/first': 'destroyed | ignored | []',
		'label-registered': 'destroyed | ignored | []',
		'label-registered/custom-id': 'destroyed | ignored | []',
		'label-id-changed': 'destroyed | ignored | []',
		'label-unregistered': 'destroyed | ignored | []',
		'label-clicked': 'destroyed | ignored | []',
		'thumb-resized': 'destroyed | ignored | []',
		'control-resized': 'destroyed | ignored | []',
		'direction-measured': 'destroyed | ignored | []',
		'control-pressed': 'destroyed | ignored | []',
		'control-pressed/on-range': 'destroyed | ignored | []',
		'control-pressed/on-range/range': 'destroyed | ignored | []',
		'control-pressed/on-range/only': 'destroyed | ignored | []',
		'control-pressed/on-track/range': 'destroyed | ignored | []',
		'control-pressed/on-track/only': 'destroyed | ignored | []',
		'control-pressed/on-thumb/only': 'destroyed | ignored | []',
		'control-pressed/same-pointer': 'destroyed | ignored | []',
		'pointer-moved': 'destroyed | ignored | []',
		'control-mouse-pressed': 'destroyed | ignored | []',
		'control-mouse-pressed/secondary': 'destroyed | ignored | []',
		'pointer-released': 'destroyed | ignored | []',
		'pointer-cancelled': 'destroyed | ignored | []',
		'control-touched': 'destroyed | ignored | []',
		'control-touched/on-range/range': 'destroyed | ignored | []',
		'control-touched/on-track/only': 'destroyed | ignored | []',
		'control-touched/on-thumb/only': 'destroyed | ignored | []',
		'control-touched/other-finger': 'destroyed | ignored | []',
		'control-touched/on-thumb': 'destroyed | ignored | []',
		'control-touched/disabled-thumb': 'destroyed | ignored | []',
		'touch-moved': 'destroyed | ignored | []',
		'touch-moved/other-finger': 'destroyed | ignored | []',
		'touch-ended': 'destroyed | ignored | []',
		'touch-ended/other-finger': 'destroyed | ignored | []',
		'thumb-key-pressed': 'destroyed | ignored | []',
		'thumb-key-pressed/only': 'destroyed | ignored | []',
		'thumb-key-pressed/only/some-disabled': 'destroyed | ignored | []',
		'thumb-key-pressed/pointer-focus': 'destroyed | ignored | []',
		'thumb-input-changed': 'destroyed | ignored | []',
		'thumb-input-changed/only': 'destroyed | ignored | []',
		'thumb-input-changed/only/some-disabled': 'destroyed | ignored | []',
		'thumb-disabled-changed': 'destroyed | ignored | []',
		'disabled-changed': 'destroyed | ignored | []',
		'disabled-changed/enabled': 'destroyed | ignored | []',
		'thumb-focused': 'destroyed | ignored | []',
		'thumb-blurred': 'destroyed | ignored | []',
		'change-cancelled': 'destroyed | ignored | []',
		'change-cancelled/stale': 'destroyed | ignored | []',
		'change-answered': 'destroyed | ignored | []',
		'change-answered/stale': 'destroyed | ignored | []',
		'change-settled': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function rowOf(state: BrnSliderState): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			const pressed =
				state.gesture.kind === 'pressed'
					? ['pressed', ...inputOf(state.gesture.input), ...grabOf(state.gesture.grab)]
					: [];
			const asking = state.ask.kind === 'asking' ? ['asking'] : [];
			return ['live', ...pressed, ...asking].join('/');
		}
	}
}

function inputOf(input: BrnSliderPressInput): string[] {
	switch (input.kind) {
		case 'pointer': {
			return [];
		}
		case 'touch-pending':
		case 'touch-tracked':
		case 'touch-dragged': {
			return [input.kind];
		}
		case 'touch-started': {
			return [input.kind, `moves-${input.moves}`];
		}
	}
}

function grabOf(grab: BrnSliderGrab): string[] {
	switch (grab.kind) {
		case 'thumb': {
			return [];
		}
		case 'range': {
			return ['range'];
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const event: BrnSliderEvent<string> = BRN_SLIDER_TABLE_COLUMNS[column];
	const step = nextBrnSliderState(BRN_SLIDER_TABLE_STARTS[row], event, brnSliderTableContext(column));
	return [rowOf(step.state), step.result.decision, JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-slider-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function declaredNumbers(source: string, union: string): number[] {
	const [, members] = new RegExp(`export type ${union} = ([^;]+);`).exec(source) ?? [];
	if (members === undefined) throw new Error(`${union} is not declared in brn-slider-model.ts`);
	return members.split('|').map(Number);
}

function typeOf(name: string): string {
	return name.split('/')[0] ?? name;
}

function withoutMoves(row: string): string {
	return row.replace(/\/moves-\d+/, '');
}

describe('slider transition table', () => {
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
		let stateKinds: string[] = [];
		let gestureKinds: string[] = [];
		let askKinds: string[] = [];
		let grabKinds: string[] = [];
		let inputKinds: string[] = [];
		let eventTypes: string[] = [];
		let touchMoves: number[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('slider-next/src/lib/model/brn-slider-model.ts');
			stateKinds = declared(source, 'BrnSliderState', 'kind');
			gestureKinds = declared(source, 'BrnSliderGesture', 'kind');
			askKinds = declared(source, 'BrnSliderAsk', 'kind');
			grabKinds = declared(source, 'BrnSliderGrab', 'kind');
			inputKinds = declared(source, 'BrnSliderPressInput', 'kind');
			touchMoves = declaredNumbers(source, 'BrnSliderTouchMoves');
			expect(touchMoves.length).toBeGreaterThan(0);
			eventTypes = declared(source, 'BrnSliderEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, gesture kind, press input kind and ask kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			const live = Object.keys(table).filter((row) => row.startsWith('live'));
			const quiet = live.filter((row) => !row.includes('/asking'));
			const quietKinds = [...new Set(quiet.map(withoutMoves))];
			const moves = quiet.filter((row) => row !== withoutMoves(row)).map((row) => row.slice(-1));
			expect(moves.map(Number)).toEqual(touchMoves);
			expect(quietKinds).toHaveLength(gestureKinds.length - 1 + inputKinds.length + grabKinds.length - 1);
			expect(inputKinds).toContain('pointer');
			const pressedRows = inputKinds.map((kind) => (kind === 'pointer' ? 'live/pressed' : `live/pressed/${kind}`));
			const grabRows = grabKinds.filter((kind) => kind !== 'thumb').map((kind) => `live/pressed/${kind}`);
			expect(grabKinds).toContain('thumb');
			expect(quietKinds.filter((row) => row !== 'live').sort()).toEqual([...pressedRows, ...grabRows].sort());
			for (const row of quiet) expect(live).toContain(row === 'live' ? 'live/asking' : `${row}/asking`);
			expect(live.filter((row) => !row.includes('/pressed'))).toHaveLength(askKinds.length);
			expect(Object.entries(BRN_SLIDER_TABLE_STARTS).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(BRN_SLIDER_TABLE_STARTS).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(BRN_SLIDER_TABLE_COLUMNS).map(typeOf))].sort()).toEqual(eventTypes);
			for (const row of Object.keys(table) as Row[]) {
				expect(Object.keys(table[row])).toEqual(Object.keys(BRN_SLIDER_TABLE_COLUMNS));
			}
		});
	});
});

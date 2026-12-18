import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type ColumnName,
	columns,
	columnsByType,
	outcomeOf,
	type Row,
	rowOf,
	starts,
	stateKinds,
} from './brn-select-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	closed: {
		'item-added': 'closed v=banana anchor=b [a b c d e] | - | -',
		'item-added/first': 'closed v=banana anchor=b [0 a b c d] | - | -',
		'item-changed': 'same | - | -',
		'item-changed/disabled': 'same | - | -',
		'item-changed/unknown': 'same | ignored | -',
		'item-removed': 'closed v=banana anchor=b [b c d] | - | -',
		'item-removed/selected': 'closed v=banana anchor=- [a c d] | - | -',
		'item-removed/unknown': 'same | ignored | -',
		'value-changed': 'closed v=cherry anchor=c [a b c d] | - | -',
		'value-changed/cleared': 'closed v=null anchor=- [a b c d] | - | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed': 'closed v=[cherry] anchor=c [a b c d] | - | -',
		'mode-changed/same-kind': 'closed v=cherry anchor=c [a b c d] | - | -',
		'popup-opened':
			'open v=banana anchor=b [a b c d] wanted aligned lit=b anchored | - | start selection-guard 400, lit b@1 none, focus b',
		'popup-opened/touch':
			'open v=banana anchor=b [a b c d] wanted lit=b anchored | - | start selection-guard 400, lit b@1 none, focus b',
		'popup-closed': 'same | ignored | -',
		'popup-hidden': 'same | ignored | -',
		'selection-guard-elapsed': 'same | ignored | -',
		'trigger-focused': 'closed v=banana anchor=b [a b c d] wanted | - | keep items mounted',
		'focus-left': 'same | - | -',
		opening: 'closed v=banana anchor=b [a b c d] opening=last | - | -',
		'opening/none': 'same | - | -',
		'key-pressed': 'closed v=banana anchor=b [a b c d] typing="c" | - | propose cherry none by=keydown',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only': 'same | ignored | -',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'closed v=banana anchor=b [a b c d] opening=last | handled open | -',
		'key-pressed/popup-letter': 'same | ignored | -',
		'key-pressed/popup-end': 'same | ignored | -',
		'key-pressed/popup-arrow-down': 'same | ignored | -',
		'key-pressed/popup-home': 'same | ignored | -',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter': 'same | ignored | -',
		'key-pressed/item-space': 'same | ignored | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'key-released': 'same | ignored | -',
		'key-released/space': 'same | ignored | -',
		'key-released/other': 'same | ignored | -',
		'item-hovered': 'same | ignored | -',
		'item-hovered/still': 'same | ignored | -',
		'item-hovered/disabled-item': 'same | ignored | -',
		'item-hovered/no-hover-highlight': 'same | ignored | -',
		'items-left': 'same | ignored | -',
		'items-left/another-item': 'same | ignored | -',
		'items-left/touch': 'same | ignored | -',
		'item-pointer-down': 'same | ignored | -',
		'item-dragged': 'same | ignored | -',
		'item-released': 'same | ignored | -',
		'item-released/selected': 'same | ignored | -',
		'item-released/touch': 'same | ignored | -',
		'item-clicked': 'same | ignored | -',
		'item-clicked/touch': 'same | ignored | -',
		'item-clicked/disabled-item': 'same | ignored | -',
		'item-clicked/virtual': 'same | ignored | -',
		'item-clicked/virtual-highlighted': 'same | ignored | -',
		'item-clicked/virtual-elsewhere': 'same | ignored | -',
		'item-clicked/echo': 'same | ignored | -',
		'item-clicked/read-only': 'same | ignored | -',
		'list-measured': 'same | ignored | -',
		'arrow-hovered': 'same | ignored | -',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | ignored | -',
		'alignment-refused': 'same | ignored | -',
		autofilled: 'closed v=banana anchor=b [a b c d] wanted autofill="CHERRY" | - | keep items mounted',
		'autofilled/on-open': 'closed v=banana anchor=b [a b c d] wanted | - | propose cherry none by=change',
		'popup-mounted': 'same | ignored | -',
		'items-mounted-input': 'same | - | stop keeping items mounted',
		'items-mounted-input/always': 'same | - | keep items mounted',
		'trigger-focused/on-open': 'closed v=banana anchor=b [a b c d] wanted | - | -',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | -',
	},
	open: {
		'item-added': 'open v=banana anchor=b [a b c d e] wanted aligned lit=b anchored | - | -',
		'item-added/first': 'open v=banana anchor=b [0 a b c d] wanted aligned lit=b anchored | - | -',
		'item-changed': 'same | - | -',
		'item-changed/disabled': 'same | - | -',
		'item-changed/unknown': 'same | ignored | -',
		'item-removed': 'open v=banana anchor=b [b c d] wanted aligned lit=b anchored | - | -',
		'item-removed/selected':
			'open v=banana anchor=- [a c d] wanted aligned anchored | - | propose null none, lit none@-1 none, focus popup',
		'item-removed/unknown': 'same | ignored | -',
		'value-changed': 'open v=cherry anchor=b [a b c d] wanted aligned lit=b anchored | - | -',
		'value-changed/cleared': 'open v=null anchor=b [a b c d] wanted aligned lit=b anchored | - | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed': 'open v=[cherry] anchor=c [a b c d] wanted aligned lit=b anchored | - | -',
		'mode-changed/same-kind': 'open v=cherry anchor=b [a b c d] wanted aligned lit=b anchored | - | -',
		'popup-opened': 'same | ignored | -',
		'popup-opened/touch': 'same | ignored | -',
		'popup-closed': 'closing v=banana anchor=b [a b c d] wanted | - | cancel selection-guard, lit none@-1 none',
		'popup-hidden': 'closed v=banana anchor=b [a b c d] wanted | - | cancel selection-guard, lit none@-1 none',
		'selection-guard-elapsed':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		opening: 'same | ignored | -',
		'opening/none': 'same | ignored | -',
		'key-pressed':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | handled | -',
		'key-pressed/popup-letter':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned lit=c | handled stops | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/popup-end':
			'open v=banana anchor=b [a b c d] wanted aligned lit=d | handled | lit d@3 keyboard, reveal d, focus d',
		'key-pressed/popup-arrow-down':
			'open v=banana anchor=b [a b c d] wanted aligned lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/popup-home':
			'open v=banana anchor=b [a b c d] wanted aligned lit=a | handled | lit a@0 keyboard, reveal a, focus a',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter':
			'open v=banana anchor=b [a b c d] wanted aligned lit=b anchored activating=a | handled closes | propose apple item-press by=keydown, click a',
		'key-pressed/item-space':
			'open v=banana anchor=b [a b c d] wanted aligned lit=b anchored activating=a | handled closes | propose apple item-press by=keydown, click a',
		'key-pressed/disabled-item': 'same | ignored | -',
		'key-released': 'same | ignored | -',
		'key-released/space': 'same | ignored | -',
		'key-released/other': 'same | ignored | -',
		'item-hovered': 'open v=banana anchor=b [a b c d] wanted aligned lit=c | - | lit c@2 pointer, focus c still',
		'item-hovered/still': 'same | - | -',
		'item-hovered/disabled-item':
			'open v=banana anchor=b [a b c d] wanted aligned lit=d | - | lit d@3 pointer, focus d still',
		'item-hovered/no-hover-highlight': 'same | - | -',
		'items-left': 'open v=banana anchor=b [a b c d] wanted aligned | - | lit none@-1 pointer, focus popup',
		'items-left/another-item': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pointer-down': 'open v=banana anchor=b [a b c d] wanted aligned pressed=a lit=b anchored | - | -',
		'item-dragged': 'open v=banana anchor=b [a b c d] wanted aligned unselected-ok drag=8 lit=b anchored | - | -',
		'item-released': 'same | - | -',
		'item-released/selected': 'same | - | -',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/virtual': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/virtual-highlighted': 'same | handled closes | propose banana item-press by=click',
		'item-clicked/virtual-elsewhere': 'same | - | -',
		'item-clicked/echo': 'same | handled closes | propose cherry item-press by=click',
		'item-clicked/read-only': 'same | handled | -',
		'list-measured': 'open v=banana anchor=b [a b c d] wanted up down aligned lit=b anchored | - | -',
		'arrow-hovered':
			'open v=banana anchor=b [a b c d] wanted aligned scrolling=down | - | lit none@-1 none, focus popup, start scroll-tick 40',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused': 'open v=banana anchor=b [a b c d] wanted refused lit=b anchored | - | -',
		autofilled: 'same | - | propose cherry none by=change',
		'autofilled/on-open': 'same | - | propose cherry none by=change',
		'popup-mounted': 'same | ignored | -',
		'items-mounted-input': 'same | - | keep items mounted',
		'items-mounted-input/always': 'same | - | keep items mounted',
		'trigger-focused/on-open': 'same | - | -',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	'open/ready': {
		'item-added': 'open v=banana anchor=b [a b c d e] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'item-added/first':
			'open v=banana anchor=b [0 a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'item-changed': 'same | - | -',
		'item-changed/disabled': 'same | - | -',
		'item-changed/unknown': 'same | ignored | -',
		'item-removed': 'open v=banana anchor=b [b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'item-removed/selected':
			'open v=banana anchor=- [a c d] wanted aligned selected-ok unselected-ok anchored | - | propose null none, lit none@-1 none, focus popup',
		'item-removed/unknown': 'same | ignored | -',
		'value-changed': 'open v=cherry anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'value-changed/cleared':
			'open v=null anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed':
			'open v=[cherry] anchor=c [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'mode-changed/same-kind':
			'open v=cherry anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'popup-opened': 'same | ignored | -',
		'popup-opened/touch': 'same | ignored | -',
		'popup-closed': 'closing v=banana anchor=b [a b c d] wanted | - | cancel selection-guard, lit none@-1 none',
		'popup-hidden': 'closed v=banana anchor=b [a b c d] wanted | - | cancel selection-guard, lit none@-1 none',
		'selection-guard-elapsed': 'same | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		opening: 'same | ignored | -',
		'opening/none': 'same | ignored | -',
		'key-pressed':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | handled | -',
		'key-pressed/popup-letter':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok lit=c | handled stops | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/popup-end':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=d | handled | lit d@3 keyboard, reveal d, focus d',
		'key-pressed/popup-arrow-down':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/popup-home':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=a | handled | lit a@0 keyboard, reveal a, focus a',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored activating=a | handled closes | propose apple item-press by=keydown, click a',
		'key-pressed/item-space':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored activating=a | handled closes | propose apple item-press by=keydown, click a',
		'key-pressed/disabled-item': 'same | ignored | -',
		'key-released': 'same | ignored | -',
		'key-released/space': 'same | ignored | -',
		'key-released/other': 'same | ignored | -',
		'item-hovered':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=c | - | lit c@2 pointer, focus c still',
		'item-hovered/still': 'same | - | -',
		'item-hovered/disabled-item':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=d | - | lit d@3 pointer, focus d still',
		'item-hovered/no-hover-highlight': 'same | - | -',
		'items-left':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | lit none@-1 pointer, focus popup',
		'items-left/another-item': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pointer-down':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok pressed=a lit=b anchored | - | -',
		'item-dragged':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok drag=8 lit=b anchored | - | -',
		'item-released': 'same | handled closes | focus a still, propose apple item-press by=mouseup',
		'item-released/selected': 'same | handled closes | focus b still, propose banana item-press by=mouseup',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/virtual': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/virtual-highlighted': 'same | handled closes | propose banana item-press by=click',
		'item-clicked/virtual-elsewhere': 'same | - | -',
		'item-clicked/echo': 'same | handled closes | propose cherry item-press by=click',
		'item-clicked/read-only': 'same | handled | -',
		'list-measured':
			'open v=banana anchor=b [a b c d] wanted up down aligned selected-ok unselected-ok lit=b anchored | - | -',
		'arrow-hovered':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down | - | lit none@-1 none, focus popup, start scroll-tick 40',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused':
			'open v=banana anchor=b [a b c d] wanted refused selected-ok unselected-ok lit=b anchored | - | -',
		autofilled: 'same | - | propose cherry none by=change',
		'autofilled/on-open': 'same | - | propose cherry none by=change',
		'popup-mounted': 'same | ignored | -',
		'items-mounted-input': 'same | - | keep items mounted',
		'items-mounted-input/always': 'same | - | keep items mounted',
		'trigger-focused/on-open': 'same | - | -',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	'open/scrolling': {
		'item-added': 'open v=banana anchor=b [a b c d e] wanted aligned selected-ok unselected-ok scrolling=down | - | -',
		'item-added/first':
			'open v=banana anchor=b [0 a b c d] wanted aligned selected-ok unselected-ok scrolling=down | - | -',
		'item-changed': 'same | - | -',
		'item-changed/disabled': 'same | - | -',
		'item-changed/unknown': 'same | ignored | -',
		'item-removed': 'open v=banana anchor=b [b c d] wanted aligned selected-ok unselected-ok scrolling=down | - | -',
		'item-removed/selected':
			'open v=banana anchor=- [a c d] wanted aligned selected-ok unselected-ok scrolling=down | - | propose null none',
		'item-removed/unknown': 'same | ignored | -',
		'value-changed': 'open v=cherry anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down | - | -',
		'value-changed/cleared':
			'open v=null anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down | - | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed':
			'open v=[cherry] anchor=c [a b c d] wanted aligned selected-ok unselected-ok scrolling=down | - | -',
		'mode-changed/same-kind':
			'open v=cherry anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down | - | -',
		'popup-opened': 'same | ignored | -',
		'popup-opened/touch': 'same | ignored | -',
		'popup-closed': 'closing v=banana anchor=b [a b c d] wanted | - | cancel selection-guard, cancel scroll-tick',
		'popup-hidden': 'closed v=banana anchor=b [a b c d] wanted | - | cancel selection-guard, cancel scroll-tick',
		'selection-guard-elapsed': 'same | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		opening: 'same | ignored | -',
		'opening/none': 'same | ignored | -',
		'key-pressed':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok scrolling=down lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok scrolling=down lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | handled | -',
		'key-pressed/popup-letter':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok scrolling=down lit=c | handled stops | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/popup-end':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down lit=d | handled | lit d@3 keyboard, reveal d, focus d',
		'key-pressed/popup-arrow-down':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down lit=a | handled | lit a@0 keyboard, reveal a, focus a',
		'key-pressed/popup-home':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down lit=a | handled | lit a@0 keyboard, reveal a, focus a',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down activating=a | handled closes | propose apple item-press by=keydown, click a',
		'key-pressed/item-space':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down activating=a | handled closes | propose apple item-press by=keydown, click a',
		'key-pressed/disabled-item': 'same | ignored | -',
		'key-released': 'same | ignored | -',
		'key-released/space': 'same | ignored | -',
		'key-released/other': 'same | ignored | -',
		'item-hovered':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down lit=c | - | lit c@2 pointer, focus c still',
		'item-hovered/still': 'same | - | -',
		'item-hovered/disabled-item':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down lit=d | - | lit d@3 pointer, focus d still',
		'item-hovered/no-hover-highlight': 'same | - | -',
		'items-left': 'same | - | -',
		'items-left/another-item': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pointer-down':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok pressed=a scrolling=down | - | -',
		'item-dragged':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok drag=8 scrolling=down | - | -',
		'item-released': 'same | handled closes | focus a still, propose apple item-press by=mouseup',
		'item-released/selected': 'same | handled closes | focus b still, propose banana item-press by=mouseup',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/virtual': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/virtual-highlighted': 'same | - | -',
		'item-clicked/virtual-elsewhere': 'same | - | -',
		'item-clicked/echo': 'same | handled closes | propose cherry item-press by=click',
		'item-clicked/read-only': 'same | handled | -',
		'list-measured':
			'open v=banana anchor=b [a b c d] wanted up down aligned selected-ok unselected-ok scrolling=down | - | -',
		'arrow-hovered': 'same | ignored | -',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | cancel scroll-tick',
		'scroll-tick-elapsed':
			'open v=banana anchor=b [a b c d] wanted up down aligned selected-ok unselected-ok scrolling=down | - | scroll 40, start scroll-tick 40',
		'scroll-tick-elapsed/edge':
			'open v=banana anchor=b [a b c d] wanted up aligned selected-ok unselected-ok | - | scroll 60',
		'scroll-tick-elapsed/no-scroller':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused':
			'open v=banana anchor=b [a b c d] wanted refused selected-ok unselected-ok scrolling=down | - | -',
		autofilled: 'same | - | propose cherry none by=change',
		'autofilled/on-open': 'same | - | propose cherry none by=change',
		'popup-mounted': 'same | ignored | -',
		'items-mounted-input': 'same | - | keep items mounted',
		'items-mounted-input/always': 'same | - | keep items mounted',
		'trigger-focused/on-open': 'same | - | -',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard, cancel scroll-tick',
	},
	'open/multiple': {
		'item-added': 'open v=[banana] anchor=b [a b c d e] wanted aligned lit=b anchored | - | -',
		'item-added/first': 'open v=[banana] anchor=b [0 a b c d] wanted aligned lit=b anchored | - | -',
		'item-changed': 'same | - | -',
		'item-changed/disabled': 'same | - | -',
		'item-changed/unknown': 'same | ignored | -',
		'item-removed': 'open v=[banana] anchor=b [b c d] wanted aligned lit=b anchored | - | -',
		'item-removed/selected':
			'open v=[banana] anchor=- [a c d] wanted aligned anchored | - | propose [] none, lit none@-1 none, focus popup',
		'item-removed/unknown': 'same | ignored | -',
		'value-changed': 'same | ignored | -',
		'value-changed/cleared': 'same | ignored | -',
		'value-changed/multiple': 'open v=[cherry] anchor=c [a b c d] wanted aligned lit=b anchored | - | -',
		'mode-changed': 'open v=[cherry] anchor=c [a b c d] wanted aligned lit=b anchored | - | -',
		'mode-changed/same-kind': 'open v=cherry anchor=b [a b c d] wanted aligned lit=b anchored | - | -',
		'popup-opened': 'same | ignored | -',
		'popup-opened/touch': 'same | ignored | -',
		'popup-closed': 'closing v=[banana] anchor=b [a b c d] wanted | - | cancel selection-guard, lit none@-1 none',
		'popup-hidden': 'closed v=[banana] anchor=b [a b c d] wanted | - | cancel selection-guard, lit none@-1 none',
		'selection-guard-elapsed':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		opening: 'same | ignored | -',
		'opening/none': 'same | ignored | -',
		'key-pressed':
			'open v=[banana] anchor=b [a b c d] wanted typing="c" aligned lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only':
			'open v=[banana] anchor=b [a b c d] wanted typing="c" aligned lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | handled | -',
		'key-pressed/popup-letter':
			'open v=[banana] anchor=b [a b c d] wanted typing="c" aligned lit=c | handled stops | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/popup-end':
			'open v=[banana] anchor=b [a b c d] wanted aligned lit=d | handled | lit d@3 keyboard, reveal d, focus d',
		'key-pressed/popup-arrow-down':
			'open v=[banana] anchor=b [a b c d] wanted aligned lit=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/popup-home':
			'open v=[banana] anchor=b [a b c d] wanted aligned lit=a | handled | lit a@0 keyboard, reveal a, focus a',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter':
			'open v=[banana] anchor=b [a b c d] wanted aligned lit=b anchored activating=a | handled | propose [banana apple] item-press toggled=a by=keydown, click a',
		'key-pressed/item-space':
			'open v=[banana] anchor=b [a b c d] wanted aligned lit=b anchored activating=a | handled | propose [banana apple] item-press toggled=a by=keydown, click a',
		'key-pressed/disabled-item': 'same | ignored | -',
		'key-released': 'same | ignored | -',
		'key-released/space': 'same | ignored | -',
		'key-released/other': 'same | ignored | -',
		'item-hovered': 'open v=[banana] anchor=b [a b c d] wanted aligned lit=c | - | lit c@2 pointer, focus c still',
		'item-hovered/still': 'same | - | -',
		'item-hovered/disabled-item':
			'open v=[banana] anchor=b [a b c d] wanted aligned lit=d | - | lit d@3 pointer, focus d still',
		'item-hovered/no-hover-highlight': 'same | - | -',
		'items-left': 'open v=[banana] anchor=b [a b c d] wanted aligned | - | lit none@-1 pointer, focus popup',
		'items-left/another-item': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pointer-down': 'open v=[banana] anchor=b [a b c d] wanted aligned pressed=a lit=b anchored | - | -',
		'item-dragged': 'open v=[banana] anchor=b [a b c d] wanted aligned unselected-ok drag=8 lit=b anchored | - | -',
		'item-released': 'same | - | -',
		'item-released/selected': 'same | - | -',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled | propose [banana apple] item-press toggled=a by=click',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/virtual': 'same | handled | propose [banana apple] item-press toggled=a by=click',
		'item-clicked/virtual-highlighted': 'same | handled | propose [] item-press toggled=b by=click',
		'item-clicked/virtual-elsewhere': 'same | - | -',
		'item-clicked/echo': 'same | handled | propose [banana cherry] item-press toggled=c by=click',
		'item-clicked/read-only': 'same | handled | -',
		'list-measured': 'open v=[banana] anchor=b [a b c d] wanted up down aligned lit=b anchored | - | -',
		'arrow-hovered':
			'open v=[banana] anchor=b [a b c d] wanted aligned scrolling=down | - | lit none@-1 none, focus popup, start scroll-tick 40',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused': 'open v=[banana] anchor=b [a b c d] wanted refused lit=b anchored | - | -',
		autofilled: 'same | - | -',
		'autofilled/on-open': 'same | - | -',
		'popup-mounted': 'same | ignored | -',
		'items-mounted-input': 'same | - | keep items mounted',
		'items-mounted-input/always': 'same | - | keep items mounted',
		'trigger-focused/on-open': 'same | - | -',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	'open/activating': {
		'item-added':
			'open v=[banana] anchor=b [a b c d e] wanted aligned selected-ok unselected-ok lit=b anchored activating=c | - | -',
		'item-added/first':
			'open v=[banana] anchor=b [0 a b c d] wanted aligned selected-ok unselected-ok lit=b anchored activating=c | - | -',
		'item-changed': 'same | - | -',
		'item-changed/disabled': 'same | - | -',
		'item-changed/unknown': 'same | ignored | -',
		'item-removed':
			'open v=[banana] anchor=b [b c d] wanted aligned selected-ok unselected-ok lit=b anchored activating=c | - | -',
		'item-removed/selected':
			'open v=[banana] anchor=- [a c d] wanted aligned selected-ok unselected-ok anchored activating=c | - | propose [] none, lit none@-1 none, focus popup',
		'item-removed/unknown': 'same | ignored | -',
		'value-changed': 'same | ignored | -',
		'value-changed/cleared': 'same | ignored | -',
		'value-changed/multiple':
			'open v=[cherry] anchor=c [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored activating=c | - | -',
		'mode-changed':
			'open v=[cherry] anchor=c [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored activating=c | - | -',
		'mode-changed/same-kind':
			'open v=cherry anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored activating=c | - | -',
		'popup-opened': 'same | ignored | -',
		'popup-opened/touch': 'same | ignored | -',
		'popup-closed': 'closing v=[banana] anchor=b [a b c d] wanted | - | cancel selection-guard, lit none@-1 none',
		'popup-hidden': 'closed v=[banana] anchor=b [a b c d] wanted | - | cancel selection-guard, lit none@-1 none',
		'selection-guard-elapsed': 'same | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		opening: 'same | ignored | -',
		'opening/none': 'same | ignored | -',
		'key-pressed':
			'open v=[banana] anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok lit=c activating=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only':
			'open v=[banana] anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok lit=c activating=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | handled | -',
		'key-pressed/popup-letter':
			'open v=[banana] anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok lit=c activating=c | handled stops | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/popup-end':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=d activating=c | handled | lit d@3 keyboard, reveal d, focus d',
		'key-pressed/popup-arrow-down':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=c activating=c | handled | lit c@2 keyboard, reveal c, focus c',
		'key-pressed/popup-home':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=a activating=c | handled | lit a@0 keyboard, reveal a, focus a',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter': 'same | handled | -',
		'key-pressed/item-space': 'same | handled | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'key-released':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'key-released/space':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=b anchored | - | -',
		'key-released/other': 'same | ignored | -',
		'item-hovered':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=c activating=c | - | lit c@2 pointer, focus c still',
		'item-hovered/still': 'same | - | -',
		'item-hovered/disabled-item':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok lit=d activating=c | - | lit d@3 pointer, focus d still',
		'item-hovered/no-hover-highlight': 'same | - | -',
		'items-left':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok activating=c | - | lit none@-1 pointer, focus popup',
		'items-left/another-item': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pointer-down':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok pressed=a lit=b anchored activating=c | - | -',
		'item-dragged':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok drag=8 lit=b anchored activating=c | - | -',
		'item-released': 'same | handled | focus a still, propose [banana apple] item-press toggled=a by=mouseup',
		'item-released/selected': 'same | handled | focus b still, propose [] item-press toggled=b by=mouseup',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled | propose [banana apple] item-press toggled=a by=click',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/virtual': 'same | handled | propose [banana apple] item-press toggled=a by=click',
		'item-clicked/virtual-highlighted': 'same | handled | propose [] item-press toggled=b by=click',
		'item-clicked/virtual-elsewhere': 'same | - | -',
		'item-clicked/echo': 'same | handled | -',
		'item-clicked/read-only': 'same | handled | -',
		'list-measured':
			'open v=[banana] anchor=b [a b c d] wanted up down aligned selected-ok unselected-ok lit=b anchored activating=c | - | -',
		'arrow-hovered':
			'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down activating=c | - | lit none@-1 none, focus popup, start scroll-tick 40',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused':
			'open v=[banana] anchor=b [a b c d] wanted refused selected-ok unselected-ok lit=b anchored activating=c | - | -',
		autofilled: 'same | - | -',
		'autofilled/on-open': 'same | - | -',
		'popup-mounted': 'same | ignored | -',
		'items-mounted-input': 'same | - | keep items mounted',
		'items-mounted-input/always': 'same | - | keep items mounted',
		'trigger-focused/on-open': 'same | - | -',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	closing: {
		'item-added': 'closing v=banana anchor=b [a b c d e] wanted | - | -',
		'item-added/first': 'closing v=banana anchor=b [0 a b c d] wanted | - | -',
		'item-changed': 'same | - | -',
		'item-changed/disabled': 'same | - | -',
		'item-changed/unknown': 'same | ignored | -',
		'item-removed': 'closing v=banana anchor=b [b c d] wanted | - | -',
		'item-removed/selected': 'closing v=banana anchor=- [a c d] wanted | - | -',
		'item-removed/unknown': 'same | ignored | -',
		'value-changed': 'closing v=cherry anchor=c [a b c d] wanted | - | -',
		'value-changed/cleared': 'closing v=null anchor=- [a b c d] wanted | - | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed': 'closing v=[cherry] anchor=c [a b c d] wanted | - | -',
		'mode-changed/same-kind': 'closing v=cherry anchor=c [a b c d] wanted | - | -',
		'popup-opened':
			'open v=banana anchor=b [a b c d] wanted aligned lit=b anchored | - | start selection-guard 400, lit b@1 none, focus b',
		'popup-opened/touch':
			'open v=banana anchor=b [a b c d] wanted lit=b anchored | - | start selection-guard 400, lit b@1 none, focus b',
		'popup-closed': 'same | ignored | -',
		'popup-hidden': 'closed v=banana anchor=b [a b c d] wanted | - | -',
		'selection-guard-elapsed': 'same | ignored | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		opening: 'closing v=banana anchor=b [a b c d] wanted opening=last | - | -',
		'opening/none': 'same | - | -',
		'key-pressed': 'closing v=banana anchor=b [a b c d] wanted typing="c" | - | propose cherry none by=keydown',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only': 'same | ignored | -',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'closing v=banana anchor=b [a b c d] wanted opening=last | handled open | -',
		'key-pressed/popup-letter': 'same | ignored | -',
		'key-pressed/popup-end': 'same | ignored | -',
		'key-pressed/popup-arrow-down': 'same | ignored | -',
		'key-pressed/popup-home': 'same | ignored | -',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter': 'same | ignored | -',
		'key-pressed/item-space': 'same | ignored | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'key-released': 'same | ignored | -',
		'key-released/space': 'same | ignored | -',
		'key-released/other': 'same | ignored | -',
		'item-hovered': 'same | ignored | -',
		'item-hovered/still': 'same | ignored | -',
		'item-hovered/disabled-item': 'same | ignored | -',
		'item-hovered/no-hover-highlight': 'same | ignored | -',
		'items-left': 'same | ignored | -',
		'items-left/another-item': 'same | ignored | -',
		'items-left/touch': 'same | ignored | -',
		'item-pointer-down': 'same | ignored | -',
		'item-dragged': 'same | ignored | -',
		'item-released': 'same | ignored | -',
		'item-released/selected': 'same | ignored | -',
		'item-released/touch': 'same | ignored | -',
		'item-clicked': 'same | ignored | -',
		'item-clicked/touch': 'same | ignored | -',
		'item-clicked/disabled-item': 'same | ignored | -',
		'item-clicked/virtual': 'same | ignored | -',
		'item-clicked/virtual-highlighted': 'same | ignored | -',
		'item-clicked/virtual-elsewhere': 'same | ignored | -',
		'item-clicked/echo': 'same | ignored | -',
		'item-clicked/read-only': 'same | ignored | -',
		'list-measured': 'same | ignored | -',
		'arrow-hovered': 'same | ignored | -',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | ignored | -',
		'alignment-refused': 'same | ignored | -',
		autofilled: 'same | - | propose cherry none by=change',
		'autofilled/on-open': 'same | - | propose cherry none by=change',
		'popup-mounted': 'same | ignored | -',
		'items-mounted-input': 'same | - | keep items mounted',
		'items-mounted-input/always': 'same | - | keep items mounted',
		'trigger-focused/on-open': 'same | - | -',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | -',
	},
	destroyed: {
		'item-added': 'same | ignored | -',
		'item-added/first': 'same | ignored | -',
		'item-changed': 'same | ignored | -',
		'item-changed/disabled': 'same | ignored | -',
		'item-changed/unknown': 'same | ignored | -',
		'item-removed': 'same | ignored | -',
		'item-removed/selected': 'same | ignored | -',
		'item-removed/unknown': 'same | ignored | -',
		'value-changed': 'same | ignored | -',
		'value-changed/cleared': 'same | ignored | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed': 'same | ignored | -',
		'mode-changed/same-kind': 'same | ignored | -',
		'popup-opened': 'same | ignored | -',
		'popup-opened/touch': 'same | ignored | -',
		'popup-closed': 'same | ignored | -',
		'popup-hidden': 'same | ignored | -',
		'selection-guard-elapsed': 'same | ignored | -',
		'trigger-focused': 'same | ignored | -',
		'focus-left': 'same | ignored | -',
		opening: 'same | ignored | -',
		'opening/none': 'same | ignored | -',
		'key-pressed': 'same | ignored | -',
		'key-pressed/space': 'same | ignored | -',
		'key-pressed/read-only': 'same | ignored | -',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | ignored | -',
		'key-pressed/popup-letter': 'same | ignored | -',
		'key-pressed/popup-end': 'same | ignored | -',
		'key-pressed/popup-arrow-down': 'same | ignored | -',
		'key-pressed/popup-home': 'same | ignored | -',
		'key-pressed/popup-shift-tab': 'same | ignored | -',
		'key-pressed/item-enter': 'same | ignored | -',
		'key-pressed/item-space': 'same | ignored | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'key-released': 'same | ignored | -',
		'key-released/space': 'same | ignored | -',
		'key-released/other': 'same | ignored | -',
		'item-hovered': 'same | ignored | -',
		'item-hovered/still': 'same | ignored | -',
		'item-hovered/disabled-item': 'same | ignored | -',
		'item-hovered/no-hover-highlight': 'same | ignored | -',
		'items-left': 'same | ignored | -',
		'items-left/another-item': 'same | ignored | -',
		'items-left/touch': 'same | ignored | -',
		'item-pointer-down': 'same | ignored | -',
		'item-dragged': 'same | ignored | -',
		'item-released': 'same | ignored | -',
		'item-released/selected': 'same | ignored | -',
		'item-released/touch': 'same | ignored | -',
		'item-clicked': 'same | ignored | -',
		'item-clicked/touch': 'same | ignored | -',
		'item-clicked/disabled-item': 'same | ignored | -',
		'item-clicked/virtual': 'same | ignored | -',
		'item-clicked/virtual-highlighted': 'same | ignored | -',
		'item-clicked/virtual-elsewhere': 'same | ignored | -',
		'item-clicked/echo': 'same | ignored | -',
		'item-clicked/read-only': 'same | ignored | -',
		'list-measured': 'same | ignored | -',
		'arrow-hovered': 'same | ignored | -',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | ignored | -',
		'alignment-refused': 'same | ignored | -',
		autofilled: 'same | ignored | -',
		'autofilled/on-open': 'same | ignored | -',
		'popup-mounted': 'same | ignored | -',
		'items-mounted-input': 'same | ignored | -',
		'items-mounted-input/always': 'same | ignored | -',
		'trigger-focused/on-open': 'same | ignored | -',
		'hidden-input-focused': 'same | ignored | -',
		destroyed: 'same | ignored | -',
	},
};

const EXTRA_ROWS = ['open/ready', 'open/scrolling', 'open/multiple', 'open/activating'];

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

function referenced(modelSource: string, typeName: string): string[] {
	const start = modelSource.indexOf(`export type ${typeName}`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	return block
		.split('\n')
		.slice(1)
		.filter((line) => /^\t\| /.test(line) && !/^\t\| \(?\{/.test(line));
}

describe('select transition table', () => {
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
			source = await commands.readFile('select-next/src/lib/model/brn-select-model.ts');
			expect(source).toContain('export type BrnSelectEvent');
		});

		it('declares every event inline, so no event type hides behind an alias', () => {
			expect(referenced(source, 'BrnSelectEvent')).toEqual([]);
		});

		it('has a row for every state kind, for an unguarded popup, for auto-scrolling, for multiple selection and for a held activation key', () => {
			expect([...stateKinds].sort()).toEqual(declared(source, 'BrnSelectState', 'kind'));
			expect(Object.keys(table).sort()).toEqual([...stateKinds, ...EXTRA_ROWS].sort());
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('lists every declared event type, including the members of a union discriminant', () => {
			expect(Object.keys(columnsByType).sort()).toEqual(declared(source, 'BrnSelectEvent', 'type'));
		});

		it('has at least one column for every event type and sends that type in each of them', () => {
			for (const [type, names] of Object.entries(columnsByType)) {
				expect(names.length, type).toBeGreaterThan(0);
				for (const name of names) expect(columns[name].event.type, name).toBe(type);
			}
		});

		it('lists every column under its event type, and every row has every column', () => {
			expect(Object.values(columnsByType).flat().sort()).toEqual(Object.keys(columns).sort());
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

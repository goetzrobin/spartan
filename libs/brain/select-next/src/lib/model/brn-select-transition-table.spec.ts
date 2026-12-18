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
		'items-changed': 'closed v=banana anchor=b [a b c d e] | - | -',
		'items-changed/orphaned': 'closed v=banana anchor=- [a c] | - | -',
		'value-changed': 'closed v=cherry anchor=c [a b c d] | - | -',
		'value-changed/cleared': 'closed v=null anchor=- [a b c d] | - | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed': 'closed v=[cherry] anchor=c [a b c d] | - | -',
		'mode-changed/same-kind': 'closed v=cherry anchor=c [a b c d] | - | -',
		'popup-opened': 'open v=banana anchor=b [a b c d] wanted aligned | - | start selection-guard 400',
		'popup-opened/touch': 'open v=banana anchor=b [a b c d] wanted | - | start selection-guard 400',
		'popup-closed': 'same | ignored | -',
		'popup-hidden': 'same | ignored | -',
		'selection-guard-elapsed': 'same | ignored | -',
		'trigger-focused': 'closed v=banana anchor=b [a b c d] wanted | - | -',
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
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter': 'same | ignored | -',
		'key-pressed/item-space': 'same | ignored | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'highlight-reported': 'same | ignored | -',
		'highlight-reported/none': 'same | ignored | -',
		'item-pointer-down': 'same | ignored | -',
		'item-dragged': 'same | ignored | -',
		'item-released': 'same | ignored | -',
		'item-released/selected': 'same | ignored | -',
		'item-released/touch': 'same | ignored | -',
		'item-clicked': 'same | ignored | -',
		'item-clicked/touch': 'same | ignored | -',
		'item-clicked/disabled-item': 'same | ignored | -',
		'item-clicked/virtual': 'same | ignored | -',
		'item-clicked/read-only': 'same | ignored | -',
		'list-scrolled': 'same | ignored | -',
		'arrow-hovered': 'same | ignored | -',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | ignored | -',
		'alignment-refused': 'same | ignored | -',
		autofilled: 'closed v=banana anchor=b [a b c d] wanted | - | propose cherry none by=change',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | -',
	},
	open: {
		'items-changed': 'open v=banana anchor=b [a b c d e] wanted aligned | - | -',
		'items-changed/orphaned': 'open v=banana anchor=- [a c] wanted aligned | - | propose null none',
		'value-changed': 'open v=cherry anchor=b [a b c d] wanted aligned | - | -',
		'value-changed/cleared': 'open v=null anchor=b [a b c d] wanted aligned | - | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed': 'open v=[cherry] anchor=c [a b c d] wanted aligned | - | -',
		'mode-changed/same-kind': 'open v=cherry anchor=b [a b c d] wanted aligned | - | -',
		'popup-opened': 'same | ignored | -',
		'popup-opened/touch': 'same | ignored | -',
		'popup-closed': 'closing v=banana anchor=b [a b c d] wanted | - | cancel selection-guard',
		'popup-hidden': 'closed v=banana anchor=b [a b c d] wanted | - | cancel selection-guard',
		'selection-guard-elapsed': 'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		opening: 'same | ignored | -',
		'opening/none': 'same | ignored | -',
		'key-pressed': 'open v=banana anchor=b [a b c d] wanted typing="c" aligned | handled | highlight c keyboard',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned | handled | highlight c keyboard',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | handled | -',
		'key-pressed/popup-letter':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned | handled stops | highlight c keyboard',
		'key-pressed/popup-end': 'same | handled | move last',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter': 'same | handled click | -',
		'key-pressed/item-space': 'same | handled click | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'highlight-reported': 'same | - | focus c still',
		'highlight-reported/none': 'same | - | focus popup',
		'item-pointer-down': 'open v=banana anchor=b [a b c d] wanted aligned pressed=a | - | -',
		'item-dragged': 'open v=banana anchor=b [a b c d] wanted aligned unselected-ok drag=8 | - | -',
		'item-released': 'same | - | -',
		'item-released/selected': 'same | - | -',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/virtual': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/read-only': 'same | handled | -',
		'list-scrolled': 'open v=banana anchor=b [a b c d] wanted up down aligned | - | -',
		'arrow-hovered':
			'open v=banana anchor=b [a b c d] wanted aligned scrolling=down | - | highlight none none, start scroll-tick 40',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused': 'open v=banana anchor=b [a b c d] wanted refused | - | -',
		autofilled: 'same | - | propose cherry none by=change',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	'open/ready': {
		'items-changed': 'open v=banana anchor=b [a b c d e] wanted aligned selected-ok unselected-ok | - | -',
		'items-changed/orphaned':
			'open v=banana anchor=- [a c] wanted aligned selected-ok unselected-ok | - | propose null none',
		'value-changed': 'open v=cherry anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | -',
		'value-changed/cleared': 'open v=null anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed': 'open v=[cherry] anchor=c [a b c d] wanted aligned selected-ok unselected-ok | - | -',
		'mode-changed/same-kind': 'open v=cherry anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | -',
		'popup-opened': 'same | ignored | -',
		'popup-opened/touch': 'same | ignored | -',
		'popup-closed': 'closing v=banana anchor=b [a b c d] wanted | - | cancel selection-guard',
		'popup-hidden': 'closed v=banana anchor=b [a b c d] wanted | - | cancel selection-guard',
		'selection-guard-elapsed': 'same | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		opening: 'same | ignored | -',
		'opening/none': 'same | ignored | -',
		'key-pressed':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok | handled | highlight c keyboard',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok | handled | highlight c keyboard',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | handled | -',
		'key-pressed/popup-letter':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok | handled stops | highlight c keyboard',
		'key-pressed/popup-end': 'same | handled | move last',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter': 'same | handled click | -',
		'key-pressed/item-space': 'same | handled click | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'highlight-reported': 'same | - | focus c still',
		'highlight-reported/none': 'same | - | focus popup',
		'item-pointer-down': 'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok pressed=a | - | -',
		'item-dragged': 'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok drag=8 | - | -',
		'item-released': 'same | handled closes | focus a still, propose apple item-press by=mouseup',
		'item-released/selected': 'same | handled closes | focus b still, propose banana item-press by=mouseup',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/virtual': 'same | handled closes | propose apple item-press by=click',
		'item-clicked/read-only': 'same | handled | -',
		'list-scrolled': 'open v=banana anchor=b [a b c d] wanted up down aligned selected-ok unselected-ok | - | -',
		'arrow-hovered':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok scrolling=down | - | highlight none none, start scroll-tick 40',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused': 'open v=banana anchor=b [a b c d] wanted refused selected-ok unselected-ok | - | -',
		autofilled: 'same | - | propose cherry none by=change',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	'open/scrolling': {
		'items-changed':
			'open v=banana anchor=b [a b c d e] wanted aligned selected-ok unselected-ok scrolling=down | - | -',
		'items-changed/orphaned':
			'open v=banana anchor=- [a c] wanted aligned selected-ok unselected-ok scrolling=down | - | propose null none',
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
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok scrolling=down | handled | highlight c keyboard',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok scrolling=down | handled | highlight c keyboard',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | handled | -',
		'key-pressed/popup-letter':
			'open v=banana anchor=b [a b c d] wanted typing="c" aligned selected-ok unselected-ok scrolling=down | handled stops | highlight c keyboard',
		'key-pressed/popup-end': 'same | handled | move last',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter': 'same | handled click | -',
		'key-pressed/item-space': 'same | handled click | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'highlight-reported': 'same | - | focus c still',
		'highlight-reported/none': 'same | - | focus popup',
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
		'item-clicked/read-only': 'same | handled | -',
		'list-scrolled':
			'open v=banana anchor=b [a b c d] wanted up down aligned selected-ok unselected-ok scrolling=down | - | -',
		'arrow-hovered': 'same | ignored | -',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | cancel scroll-tick',
		'scroll-tick-elapsed':
			'open v=banana anchor=b [a b c d] wanted up down aligned selected-ok unselected-ok scrolling=down | - | highlight none none, scroll 40, start scroll-tick 40',
		'scroll-tick-elapsed/edge':
			'open v=banana anchor=b [a b c d] wanted up aligned selected-ok unselected-ok | - | highlight none none, scroll 60',
		'scroll-tick-elapsed/no-scroller':
			'open v=banana anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused':
			'open v=banana anchor=b [a b c d] wanted refused selected-ok unselected-ok scrolling=down | - | -',
		autofilled: 'same | - | propose cherry none by=change',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard, cancel scroll-tick',
	},
	'open/multiple': {
		'items-changed': 'open v=[banana] anchor=b [a b c d e] wanted aligned | - | -',
		'items-changed/orphaned': 'open v=[banana] anchor=- [a c] wanted aligned | - | propose [] none',
		'value-changed': 'same | ignored | -',
		'value-changed/cleared': 'same | ignored | -',
		'value-changed/multiple': 'open v=[cherry] anchor=c [a b c d] wanted aligned | - | -',
		'mode-changed': 'open v=[cherry] anchor=c [a b c d] wanted aligned | - | -',
		'mode-changed/same-kind': 'open v=cherry anchor=b [a b c d] wanted aligned | - | -',
		'popup-opened': 'same | ignored | -',
		'popup-opened/touch': 'same | ignored | -',
		'popup-closed': 'closing v=[banana] anchor=b [a b c d] wanted | - | cancel selection-guard',
		'popup-hidden': 'closed v=[banana] anchor=b [a b c d] wanted | - | cancel selection-guard',
		'selection-guard-elapsed': 'open v=[banana] anchor=b [a b c d] wanted aligned selected-ok unselected-ok | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		opening: 'same | ignored | -',
		'opening/none': 'same | ignored | -',
		'key-pressed': 'open v=[banana] anchor=b [a b c d] wanted typing="c" aligned | handled | highlight c keyboard',
		'key-pressed/space': 'same | - | -',
		'key-pressed/read-only':
			'open v=[banana] anchor=b [a b c d] wanted typing="c" aligned | handled | highlight c keyboard',
		'key-pressed/disabled': 'same | ignored | -',
		'key-pressed/modified': 'same | ignored | -',
		'key-pressed/arrow-up': 'same | handled | -',
		'key-pressed/popup-letter':
			'open v=[banana] anchor=b [a b c d] wanted typing="c" aligned | handled stops | highlight c keyboard',
		'key-pressed/popup-end': 'same | handled | move last',
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter': 'same | handled click | -',
		'key-pressed/item-space': 'same | handled click | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'highlight-reported': 'same | - | focus c still',
		'highlight-reported/none': 'same | - | focus popup',
		'item-pointer-down': 'open v=[banana] anchor=b [a b c d] wanted aligned pressed=a | - | -',
		'item-dragged': 'open v=[banana] anchor=b [a b c d] wanted aligned unselected-ok drag=8 | - | -',
		'item-released': 'same | - | -',
		'item-released/selected': 'same | - | -',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled | propose [banana apple] item-press toggled=a by=click',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/virtual': 'same | handled | propose [banana apple] item-press toggled=a by=click',
		'item-clicked/read-only': 'same | handled | -',
		'list-scrolled': 'open v=[banana] anchor=b [a b c d] wanted up down aligned | - | -',
		'arrow-hovered':
			'open v=[banana] anchor=b [a b c d] wanted aligned scrolling=down | - | highlight none none, start scroll-tick 40',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused': 'open v=[banana] anchor=b [a b c d] wanted refused | - | -',
		autofilled: 'same | - | -',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	closing: {
		'items-changed': 'closing v=banana anchor=b [a b c d e] wanted | - | -',
		'items-changed/orphaned': 'closing v=banana anchor=- [a c] wanted | - | -',
		'value-changed': 'closing v=cherry anchor=c [a b c d] wanted | - | -',
		'value-changed/cleared': 'closing v=null anchor=- [a b c d] wanted | - | -',
		'value-changed/multiple': 'same | ignored | -',
		'mode-changed': 'closing v=[cherry] anchor=c [a b c d] wanted | - | -',
		'mode-changed/same-kind': 'closing v=cherry anchor=c [a b c d] wanted | - | -',
		'popup-opened': 'open v=banana anchor=b [a b c d] wanted aligned | - | start selection-guard 400',
		'popup-opened/touch': 'open v=banana anchor=b [a b c d] wanted | - | start selection-guard 400',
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
		'key-pressed/popup-shift-tab': 'same | handled tab-backward | -',
		'key-pressed/item-enter': 'same | ignored | -',
		'key-pressed/item-space': 'same | ignored | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'highlight-reported': 'same | ignored | -',
		'highlight-reported/none': 'same | ignored | -',
		'item-pointer-down': 'same | ignored | -',
		'item-dragged': 'same | ignored | -',
		'item-released': 'same | ignored | -',
		'item-released/selected': 'same | ignored | -',
		'item-released/touch': 'same | ignored | -',
		'item-clicked': 'same | ignored | -',
		'item-clicked/touch': 'same | ignored | -',
		'item-clicked/disabled-item': 'same | ignored | -',
		'item-clicked/virtual': 'same | ignored | -',
		'item-clicked/read-only': 'same | ignored | -',
		'list-scrolled': 'same | ignored | -',
		'arrow-hovered': 'same | ignored | -',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | ignored | -',
		'alignment-refused': 'same | ignored | -',
		autofilled: 'same | - | propose cherry none by=change',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | -',
	},
	destroyed: {
		'items-changed': 'same | ignored | -',
		'items-changed/orphaned': 'same | ignored | -',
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
		'key-pressed/popup-shift-tab': 'same | ignored | -',
		'key-pressed/item-enter': 'same | ignored | -',
		'key-pressed/item-space': 'same | ignored | -',
		'key-pressed/disabled-item': 'same | ignored | -',
		'highlight-reported': 'same | ignored | -',
		'highlight-reported/none': 'same | ignored | -',
		'item-pointer-down': 'same | ignored | -',
		'item-dragged': 'same | ignored | -',
		'item-released': 'same | ignored | -',
		'item-released/selected': 'same | ignored | -',
		'item-released/touch': 'same | ignored | -',
		'item-clicked': 'same | ignored | -',
		'item-clicked/touch': 'same | ignored | -',
		'item-clicked/disabled-item': 'same | ignored | -',
		'item-clicked/virtual': 'same | ignored | -',
		'item-clicked/read-only': 'same | ignored | -',
		'list-scrolled': 'same | ignored | -',
		'arrow-hovered': 'same | ignored | -',
		'arrow-hovered/still': 'same | ignored | -',
		'arrow-left': 'same | ignored | -',
		'scroll-tick-elapsed': 'same | ignored | -',
		'scroll-tick-elapsed/edge': 'same | ignored | -',
		'scroll-tick-elapsed/no-scroller': 'same | ignored | -',
		'popup-aligned': 'same | ignored | -',
		'alignment-refused': 'same | ignored | -',
		autofilled: 'same | ignored | -',
		'hidden-input-focused': 'same | ignored | -',
		destroyed: 'same | ignored | -',
	},
};

const EXTRA_ROWS = ['open/ready', 'open/scrolling', 'open/multiple'];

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

		it('has a row for every state kind, for an unguarded popup, for auto-scrolling and for multiple selection', () => {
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

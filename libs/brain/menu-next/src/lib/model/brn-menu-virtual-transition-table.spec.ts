import { describe, expect, it } from 'vitest';
import { outcomeFrom } from './brn-menu-table-outcome.test';
import {
	columns,
	starts,
	storedLoop,
	type VirtualColumn,
	type VirtualRow,
} from './brn-menu-virtual-table-fixture.test';

const table: { readonly [R in VirtualRow]: { readonly [C in VirtualColumn]: string } } = {
	'idle/closed': {
		'item-registered': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-unregistered': 'idle items=ab hl=- dir=ltr filter=closed q=- in=box | ',
		'item-unregistered/other': 'idle items=ac hl=- dir=ltr filter=closed q=- in=box | ',
		'item-unregistered/rested': 'idle items=bc hl=- dir=ltr filter=closed q=- in=box | ',
		opening: 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		'opening/none': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		'popup-mounted': 'opening/none items=abc hl=- dir=rtl filter=closed q=- in=box | await-render',
		'popup-mounted/no-direction': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		rendered: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rendered/closed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rendered/focus-inside': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rendered/closed-focus-inside': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rendered/unreachable': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rendered/unreachable-focus-inside': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'key-moved': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'key-moved/skip-disabled': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'key-moved/disabled': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		typed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'typed/no-match': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'typed/disabled': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-focused': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | items-unhighlighted(ac)',
		'item-focused/rested': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | items-unhighlighted(bc)',
		'item-focused/highlighted': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | items-unhighlighted(ab)',
		'item-blurred': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-blurred/rested': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-blurred/requested': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/to-item': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/submenu-open': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/rested': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/requested': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left/to-submenu': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left/no-popup': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left/reversal-closes': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-entered': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/outside': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/waits': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/reversed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(c)',
		'pointer-moved': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-moved/outside': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-moved/focusable': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box |  | highlight',
		'pointer-moved/stationary': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box |  | highlight',
		'pointer-moved/reversed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box |  | highlight',
		'popup-pointer-moved': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-moved/beside-row': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-moved/outside': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-moved/reversed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-left': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-pointer-entered': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-pointer-entered/other-item': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-pointer-entered/no-item': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-activated': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-activated/by-key': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-entered': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-opened': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box sub=a shown=a kept=a | ',
		'submenu-hidden': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-hidden/other-item': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-left': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-left/by-key': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed/other-item': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed/without-focus': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed/by-key': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focused-submenu-trigger-pointed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-key-closed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-key-closed/outside': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-key-closed/across': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-unmounted': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rest-elapsed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rest-elapsed/other-item': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'idle-elapsed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		opened: 'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		filter: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-rendered': 'idle items=abc hl=- dir=ltr filter=closed q=- in=new | ',
		'input-removed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=- | ',
		'input-removed/other': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/popup-focused-with-list': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/pointer-moved': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/pointer-moved-disabled': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/parent-input-key': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box:returning | return-focus',
		'input-key-pressed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/from-list': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/from-trigger': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-focus-returned': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-return-rendered': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/up-reannounced': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/down-reannounced': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-focused': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box:held | ',
		'item-hidden': 'idle items=ab hl=- dir=ltr filter=closed q=- in=box hidden=c | ',
		'auto-highlight-changed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'items-changed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'content-mutated': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | read-items',
		'items-settled': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'items-settled/auto-highlight': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/item-changed/auto-highlight': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/value-changed/auto-highlight':
			'idle items=abc hl=- dir=ltr filter=closed q=pp in=box pending | await-items',
		'filter/input-edited/auto-highlight': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'item-unregistered/auto-highlight': 'idle items=ac hl=- dir=ltr filter=closed q=- in=box | ',
		'opened/pointer': 'idle items=abc hl=- dir=ltr filter=open:pointer q=- in=box | ',
		'opened/program': 'idle items=abc hl=- dir=ltr filter=open:pointer q=- in=box | ',
		'opened/touch': 'idle items=abc hl=- dir=ltr filter=open:pointer q=- in=box | ',
		'opened/auto-highlight':
			'idle items=abc hl=a dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'filter/item-registered': 'idle items=abcd hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/item-changed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/items-ordered': 'idle items=cba hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/items-input-changed': 'idle items=a hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/group-registered': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/group-removed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/matching-input-changed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/value-changed': 'idle items=abc hl=- dir=ltr filter=closed q=pp in=box pending | await-items',
		'filter/value-changed/empty': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/change-accepted': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-edited': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/input-edited/composing': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box draft=pp | ',
		'filter/composition-ended': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'input-key-pressed/up': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/enter': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/text': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/composing': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/unreachable': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/none-reachable': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-edited/unchanged': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'input-focused/elsewhere': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box:held | ',
		'item-hidden/highlighted-by-key': 'idle items=ac hl=- dir=ltr filter=closed q=- in=box hidden=b | ',
		'filter/item-registered/hidden': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/input-blurred': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-pressed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-hovered': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/list-pointed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/item-hovered': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/item-hovered/no-hover-highlight': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/items-left': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/clear-pressed':
			'idle items=abc hl=- dir=ltr filter=closed q=- in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/move-requested': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
	},
	'idle/open': {
		'item-registered': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered': 'idle items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered/other': 'idle items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered/rested': 'idle items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		opening: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		rendered: 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/closed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/focus-inside': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/closed-focus-inside': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/unreachable': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/unreachable-focus-inside':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'key-moved': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'key-moved/skip-disabled':
			'idle items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		typed: 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'typed/no-match': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'typed/disabled': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-focused':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac)',
		'item-focused/rested':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ab)',
		'item-blurred': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-blurred/rested': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-blurred/requested': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/to-item': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/submenu-open': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/rested': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/requested': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/to-submenu':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/no-popup': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/reversal-closes':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-entered': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/outside':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/waits':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/reversed':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(c)',
		'pointer-moved': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-moved/outside': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-moved/focusable':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'pointer-moved/stationary':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'pointer-moved/reversed':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'popup-pointer-moved': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/beside-row': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/outside': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/reversed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-left': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered/other-item':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered/no-item':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-activated': 'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-activated/by-key': 'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-entered': 'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-opened':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a | ',
		'submenu-hidden': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-hidden/other-item': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-left':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-left/by-key':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-closed':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-closed/other-item': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-closed/without-focus': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-closed/by-key': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focused-submenu-trigger-pointed':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-key-closed':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-key-closed/outside': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-key-closed/across': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-unmounted': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rest-elapsed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rest-elapsed/other-item': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'idle-elapsed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		opened: 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		filter: 'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-rendered': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new | ',
		'input-removed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- | ',
		'input-removed/other': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focus-off-input':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused-with-list':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/pointer-moved':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focus-off-input/parent-input-key':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'input-key-pressed':
			'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-focus-returned': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-return-rendered': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-key-pressed/up-reannounced':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | await-input-return | key=navigate:prevent:stop',
		'input-focused': 'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held | ',
		'item-hidden': 'idle items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c | ',
		'auto-highlight-changed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'items-changed':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'content-mutated': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | read-items',
		'items-settled': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'items-settled/auto-highlight': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/item-changed/auto-highlight':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/value-changed/auto-highlight':
			'idle items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box pending | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'idle items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'opened/pointer': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/program': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/touch': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/auto-highlight': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/item-registered':
			'idle items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/item-changed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/items-ordered': 'idle items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/items-input-changed': 'idle items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/group-registered': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/group-removed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/matching-input-changed':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/value-changed': 'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box pending | await-items',
		'filter/value-changed/empty':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/change-accepted': 'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/input-edited':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp | ',
		'filter/composition-ended':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=activate:prevent',
		'input-key-pressed/text':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=edit:stop',
		'input-key-pressed/composing':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=ignore',
		'input-key-pressed/unreachable':
			'idle items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held | ',
		'item-hidden/highlighted-by-key': 'idle items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=b | ',
		'filter/item-registered/hidden':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/input-blurred': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box | ',
		'filter/input-pressed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/input-hovered':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning | return-focus',
		'filter/list-pointed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/item-hovered':
			'idle items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/items-left': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/clear-pressed':
			'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'idle items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'filter/move-requested':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'idle/closing': {
		'item-registered': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-unregistered': 'idle items=ab hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-unregistered/other': 'idle items=ac hl=- dir=ltr filter=closing q=an held=an in=box | ',
		'item-unregistered/rested': 'idle items=bc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		opening: 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=rtl filter=closing q=an held=an in=box | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		rendered: 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rendered/closed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rendered/focus-inside': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rendered/closed-focus-inside': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rendered/unreachable': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rendered/unreachable-focus-inside':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'key-moved': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'key-moved/skip-disabled': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'key-moved/disabled': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		typed: 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'typed/no-match': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'typed/disabled': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-focused':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | items-unhighlighted(ac)',
		'item-focused/rested':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | items-unhighlighted(ab)',
		'item-blurred': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-blurred/rested': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-blurred/requested': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/to-item': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/submenu-open': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/rested': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/requested': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left/to-submenu': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left/no-popup': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left/reversal-closes':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-entered': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/outside':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/waits':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/reversed':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(c)',
		'pointer-moved': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-moved/outside': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-moved/focusable':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box |  | highlight',
		'pointer-moved/stationary':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box |  | highlight',
		'pointer-moved/reversed':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box |  | highlight',
		'popup-pointer-moved': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-moved/beside-row': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-moved/outside': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-moved/reversed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-left': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-pointer-entered': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-pointer-entered/other-item':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-pointer-entered/no-item': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-activated': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-activated/by-key': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-entered': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-opened':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item':
			'idle items=abc hl=- dir=ltr filter=closing q=an held=an in=box sub=a shown=a kept=a | ',
		'submenu-hidden': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-hidden/other-item': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-left': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-left/by-key': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed/other-item': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed/without-focus': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed/by-key': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focused-submenu-trigger-pointed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-key-closed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-key-closed/outside': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-key-closed/across': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-unmounted': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rest-elapsed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rest-elapsed/other-item': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'idle-elapsed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		opened: 'idle items=abc hl=- dir=ltr filter=open:keyboard:ring q=an in=box | propose-value(-,popup-close)',
		closed: 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		hidden: 'idle items=abc hl=- dir=ltr filter=closed q=an in=box | propose-value(-,popup-close)',
		filter: 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-rendered': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=new | ',
		'input-removed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=- | ',
		'input-removed/other': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning | return-focus',
		'focus-off-input/popup-focused': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/popup-focused-with-list':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/pointer-moved': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/pointer-moved-disabled':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/parent-input-key':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning | return-focus',
		'input-key-pressed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/from-list': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/from-trigger': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-focus-returned': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-return-rendered': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/up-reannounced': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/down-reannounced':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-focused': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:held | ',
		'item-hidden': 'idle items=ab hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box hidden=c | ',
		'auto-highlight-changed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'items-changed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'content-mutated': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | read-items',
		'items-settled': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		destroyed: 'destroyed | propose-value(-,popup-close)',
		'rendered/auto-highlight': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'items-settled/auto-highlight': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/item-changed/auto-highlight':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/value-changed/auto-highlight':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=pp held=an in=box pending | await-items',
		'filter/input-edited/auto-highlight':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'item-unregistered/auto-highlight': 'idle items=ac hl=- dir=ltr filter=closing q=an held=an in=box | ',
		'opened/pointer': 'idle items=abc hl=- dir=ltr filter=open:pointer q=an in=box | propose-value(-,popup-close)',
		'opened/program': 'idle items=abc hl=- dir=ltr filter=open:pointer q=an in=box | propose-value(-,popup-close)',
		'opened/touch': 'idle items=abc hl=- dir=ltr filter=open:pointer q=an in=box | propose-value(-,popup-close)',
		'opened/auto-highlight':
			'idle items=abc hl=b dir=ltr filter=open:keyboard:ring q=an in=box | propose-value(-,popup-close)',
		'filter/item-registered':
			'idle items=abcd hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/item-changed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/items-ordered': 'idle items=cba hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/items-input-changed': 'idle items=a hl=- dir=ltr filter=closing q=an held=an in=box | ',
		'filter/group-registered': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/group-removed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/matching-input-changed':
			'idle items=abc hl=- dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/value-changed':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=pp held=an in=box pending | await-items',
		'filter/value-changed/empty':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=- held=an in=box pending | await-items',
		'filter/change-accepted': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-edited':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/input-edited/composing':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box draft=pp | ',
		'filter/composition-ended':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'input-key-pressed/up': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/enter': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/text': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/composing': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/unreachable': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/none-reachable': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-edited/unchanged':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'input-focused/elsewhere': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:held | ',
		'item-hidden/highlighted-by-key': 'idle items=ac hl=- dir=ltr filter=closing q=an held=an in=box hidden=b | ',
		'filter/item-registered/hidden':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/input-blurred': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-pressed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-hovered': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/list-pointed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/item-hovered': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/item-hovered/no-hover-highlight':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/items-left': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/clear-pressed':
			'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/move-requested': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
	},
	'opening/first/closed': {
		'item-registered': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-unregistered': 'opening/first items=ab hl=- dir=ltr filter=closed q=- in=box | ',
		'item-unregistered/other': 'opening/first items=ac hl=- dir=ltr filter=closed q=- in=box | ',
		'item-unregistered/rested': 'opening/first items=bc hl=- dir=ltr filter=closed q=- in=box | ',
		opening: 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		'opening/none': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		'popup-mounted': 'opening/first items=abc hl=- dir=rtl filter=closed q=- in=box | await-render',
		'popup-mounted/no-direction': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		rendered: 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/closed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rendered/focus-inside': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/closed-focus-inside': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rendered/unreachable': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'key-moved': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'key-moved/skip-disabled': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'key-moved/disabled': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		typed: 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'typed/no-match': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'typed/disabled': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-focused': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | items-unhighlighted(ac)',
		'item-focused/rested': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | items-unhighlighted(ab)',
		'item-blurred': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-blurred/rested': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-blurred/requested': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/to-item': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/submenu-open': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/rested': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/requested': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left/to-submenu': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left/no-popup': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left/reversal-closes': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-entered': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/outside': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/waits': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/reversed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(c)',
		'pointer-moved': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-moved/outside': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-moved/focusable': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box |  | highlight',
		'pointer-moved/stationary': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box |  | highlight',
		'pointer-moved/reversed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box |  | highlight',
		'popup-pointer-moved': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-moved/beside-row': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-moved/outside': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-moved/reversed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-left': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-pointer-entered': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-pointer-entered/other-item': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-pointer-entered/no-item': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-activated': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-activated/by-key': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-entered': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-opened': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item':
			'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box sub=a shown=a kept=a | ',
		'submenu-hidden': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-hidden/other-item': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-left': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-left/by-key': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed/other-item': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed/without-focus': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed/by-key': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focused-submenu-trigger-pointed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-key-closed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-key-closed/outside': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-key-closed/across': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-unmounted': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rest-elapsed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rest-elapsed/other-item': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'idle-elapsed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		opened: 'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		filter: 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-rendered': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=new | ',
		'input-removed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=- | ',
		'input-removed/other': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/popup-focused-with-list': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/pointer-moved': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/pointer-moved-disabled': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/parent-input-key':
			'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box:returning | return-focus',
		'input-key-pressed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/from-list': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/from-trigger': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-focus-returned': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-return-rendered': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/up-reannounced': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/down-reannounced': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-focused': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box:held | ',
		'item-hidden': 'opening/first items=ab hl=- dir=ltr filter=closed q=- in=box hidden=c | ',
		'auto-highlight-changed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'items-changed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'content-mutated': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | read-items',
		'items-settled': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'items-settled/auto-highlight': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/item-changed/auto-highlight': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/value-changed/auto-highlight':
			'opening/first items=abc hl=- dir=ltr filter=closed q=pp in=box pending | await-items',
		'filter/input-edited/auto-highlight':
			'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'item-unregistered/auto-highlight': 'opening/first items=ac hl=- dir=ltr filter=closed q=- in=box | ',
		'opened/pointer': 'opening/first items=abc hl=- dir=ltr filter=open:pointer q=- in=box | ',
		'opened/program': 'opening/first items=abc hl=- dir=ltr filter=open:pointer q=- in=box | ',
		'opened/touch': 'opening/first items=abc hl=- dir=ltr filter=open:pointer q=- in=box | ',
		'opened/auto-highlight':
			'opening/first items=abc hl=a dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'filter/item-registered': 'opening/first items=abcd hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/item-changed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/items-ordered': 'opening/first items=cba hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/items-input-changed': 'opening/first items=a hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/group-registered': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/group-removed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/matching-input-changed':
			'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/value-changed': 'opening/first items=abc hl=- dir=ltr filter=closed q=pp in=box pending | await-items',
		'filter/value-changed/empty': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/change-accepted': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-edited': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/input-edited/composing': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box draft=pp | ',
		'filter/composition-ended': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'input-key-pressed/up': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/enter': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/text': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/composing': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/unreachable': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/none-reachable': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-edited/unchanged':
			'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'input-focused/elsewhere': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box:held | ',
		'item-hidden/highlighted-by-key': 'opening/first items=ac hl=- dir=ltr filter=closed q=- in=box hidden=b | ',
		'filter/item-registered/hidden':
			'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/input-blurred': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-pressed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-hovered': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/list-pointed': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/item-hovered': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/item-hovered/no-hover-highlight': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/items-left': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/clear-pressed':
			'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/move-requested': 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | ',
	},
	'opening/first/open': {
		'item-registered': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered': 'opening/first items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered/other': 'opening/first items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered/rested': 'opening/first items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		opening: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted':
			'opening/first items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted/no-direction':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		rendered:
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'rendered/closed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'rendered/closed-focus-inside': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'key-moved': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'key-moved/skip-disabled':
			'opening/first items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		typed: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'typed/no-match': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'typed/disabled': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-focused':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac)',
		'item-focused/rested':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ab)',
		'item-blurred': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-blurred/rested': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-blurred/requested':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/to-item':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/submenu-open':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/rested':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/requested':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/to-submenu':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/no-popup':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/reversal-closes':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-entered':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/outside':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/waits':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/reversed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(c)',
		'pointer-moved': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-moved/outside': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-moved/focusable':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'pointer-moved/stationary':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'pointer-moved/reversed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'popup-pointer-moved': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/beside-row':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/outside':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/reversed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-left': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered/other-item':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered/no-item':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-activated': 'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-activated/by-key': 'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-entered': 'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-opened':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a | ',
		'submenu-hidden': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-hidden/other-item':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-left':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-left/by-key':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-closed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-closed/other-item':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-closed/without-focus':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-closed/by-key': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focused-submenu-trigger-pointed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-key-closed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-key-closed/outside':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-key-closed/across':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-unmounted': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rest-elapsed': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rest-elapsed/other-item':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'idle-elapsed': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		opened: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		filter: 'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-rendered': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new | ',
		'input-removed': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- | ',
		'input-removed/other': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focus-off-input':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused-with-list':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/pointer-moved':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focus-off-input/parent-input-key':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'input-key-pressed':
			'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-focus-returned': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-return-rendered': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-key-pressed/up-reannounced':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | await-input-return | key=navigate:prevent:stop',
		'input-focused': 'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held | ',
		'item-hidden': 'opening/first items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c | ',
		'auto-highlight-changed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'items-changed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'content-mutated':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | read-items',
		'items-settled': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'items-settled/auto-highlight':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/item-changed/auto-highlight':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/value-changed/auto-highlight':
			'opening/first items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box pending | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'opening/first items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'opened/pointer': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/program': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/touch': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/auto-highlight': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/item-registered':
			'opening/first items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/item-changed': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/items-ordered': 'opening/first items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/items-input-changed': 'opening/first items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/group-registered':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/group-removed': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/matching-input-changed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/value-changed':
			'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box pending | await-items',
		'filter/value-changed/empty':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/change-accepted': 'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/input-edited':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp | ',
		'filter/composition-ended':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=activate:prevent',
		'input-key-pressed/text':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=edit:stop',
		'input-key-pressed/composing':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=ignore',
		'input-key-pressed/unreachable':
			'opening/first items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held | ',
		'item-hidden/highlighted-by-key':
			'opening/first items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=b | ',
		'filter/item-registered/hidden':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/input-blurred': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box | ',
		'filter/input-pressed': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/input-hovered':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning | return-focus',
		'filter/list-pointed': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/item-hovered':
			'opening/first items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/items-left': 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/clear-pressed':
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'opening/first items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'filter/move-requested':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'opening/first/closing': {
		'item-registered': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-unregistered': 'opening/first items=ab hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-unregistered/other': 'opening/first items=ac hl=- dir=ltr filter=closing q=an held=an in=box | ',
		'item-unregistered/rested': 'opening/first items=bc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		opening: 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		'popup-mounted':
			'opening/first items=abc hl=b hr=keyboard dir=rtl filter=closing q=an held=an in=box | await-render',
		'popup-mounted/no-direction':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		rendered: 'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/closed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/closed-focus-inside': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'key-moved': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'key-moved/skip-disabled': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'key-moved/disabled': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		typed: 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'typed/no-match': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'typed/disabled': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-focused':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | items-unhighlighted(ac)',
		'item-focused/rested':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | items-unhighlighted(ab)',
		'item-blurred': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-blurred/rested': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-blurred/requested': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/to-item':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/submenu-open':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/rested':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/requested':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left/to-submenu':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left/no-popup':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left/reversal-closes':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-entered':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/outside':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/waits':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/reversed':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(c)',
		'pointer-moved': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-moved/outside': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-moved/focusable':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box |  | highlight',
		'pointer-moved/stationary':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box |  | highlight',
		'pointer-moved/reversed':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box |  | highlight',
		'popup-pointer-moved': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-moved/beside-row':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-moved/outside':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-moved/reversed':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-left': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-pointer-entered': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-pointer-entered/other-item':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-pointer-entered/no-item':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-activated': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-activated/by-key':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-entered': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-opened':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item':
			'opening/first items=abc hl=- dir=ltr filter=closing q=an held=an in=box sub=a shown=a kept=a | ',
		'submenu-hidden': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-hidden/other-item':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-left': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-left/by-key': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed/other-item':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed/without-focus':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed/by-key': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focused-submenu-trigger-pointed':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-key-closed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-key-closed/outside':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-key-closed/across':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-unmounted': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rest-elapsed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rest-elapsed/other-item': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'idle-elapsed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		opened: 'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=an in=box | propose-value(-,popup-close)',
		closed: 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		hidden: 'opening/first items=abc hl=- dir=ltr filter=closed q=an in=box | propose-value(-,popup-close)',
		filter: 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-rendered': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=new | ',
		'input-removed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=- | ',
		'input-removed/other': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning | return-focus',
		'focus-off-input/popup-focused':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/popup-focused-with-list':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/pointer-moved':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/pointer-moved-disabled':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/parent-input-key':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning | return-focus',
		'input-key-pressed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/from-list':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/from-trigger':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-focus-returned': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-return-rendered': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/up-reannounced':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/down-reannounced':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-focused': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:held | ',
		'item-hidden': 'opening/first items=ab hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box hidden=c | ',
		'auto-highlight-changed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'items-changed':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'content-mutated':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | read-items',
		'items-settled': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		destroyed: 'destroyed | propose-value(-,popup-close)',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'items-settled/auto-highlight':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/item-changed/auto-highlight':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/value-changed/auto-highlight':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=pp held=an in=box pending | await-items',
		'filter/input-edited/auto-highlight':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'item-unregistered/auto-highlight': 'opening/first items=ac hl=- dir=ltr filter=closing q=an held=an in=box | ',
		'opened/pointer':
			'opening/first items=abc hl=- dir=ltr filter=open:pointer q=an in=box | propose-value(-,popup-close)',
		'opened/program':
			'opening/first items=abc hl=- dir=ltr filter=open:pointer q=an in=box | propose-value(-,popup-close)',
		'opened/touch':
			'opening/first items=abc hl=- dir=ltr filter=open:pointer q=an in=box | propose-value(-,popup-close)',
		'opened/auto-highlight':
			'opening/first items=abc hl=b dir=ltr filter=open:keyboard:ring q=an in=box | propose-value(-,popup-close)',
		'filter/item-registered':
			'opening/first items=abcd hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/item-changed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/items-ordered': 'opening/first items=cba hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/items-input-changed': 'opening/first items=a hl=- dir=ltr filter=closing q=an held=an in=box | ',
		'filter/group-registered': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/group-removed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/matching-input-changed':
			'opening/first items=abc hl=- dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/value-changed':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=pp held=an in=box pending | await-items',
		'filter/value-changed/empty':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=- held=an in=box pending | await-items',
		'filter/change-accepted': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-edited':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/input-edited/composing':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box draft=pp | ',
		'filter/composition-ended':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'input-key-pressed/up': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/enter': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/text': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/composing':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/unreachable':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/none-reachable':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-edited/unchanged':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'input-focused/elsewhere':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:held | ',
		'item-hidden/highlighted-by-key':
			'opening/first items=ac hl=- dir=ltr filter=closing q=an held=an in=box hidden=b | ',
		'filter/item-registered/hidden':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/input-blurred': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-pressed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-hovered': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/list-pointed': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/item-hovered': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/item-hovered/no-hover-highlight':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/items-left': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/clear-pressed':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/move-requested': 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
	},
	'opening/last/open': {
		'item-registered': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered': 'opening/last items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered/other': 'opening/last items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered/rested': 'opening/last items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		opening: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted':
			'opening/last items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted/no-direction':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		rendered: 'browsing/none items=abc hl=c dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/closed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/focus-inside': 'browsing/none items=abc hl=c dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/closed-focus-inside': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'key-moved': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'key-moved/skip-disabled':
			'opening/last items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		typed: 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'typed/no-match': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'typed/disabled': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-focused':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac)',
		'item-focused/rested':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ab)',
		'item-blurred': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-blurred/rested': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-blurred/requested': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/to-item':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/submenu-open':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/rested':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/requested':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/to-submenu':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/no-popup':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/reversal-closes':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-entered':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/outside':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/waits':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/reversed':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(c)',
		'pointer-moved': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-moved/outside': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-moved/focusable':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'pointer-moved/stationary':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'pointer-moved/reversed':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'popup-pointer-moved': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/beside-row':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/outside':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/reversed':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-left': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered/other-item':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered/no-item':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-activated': 'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-activated/by-key': 'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-entered': 'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-opened':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a | ',
		'submenu-hidden': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-hidden/other-item':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-left':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-left/by-key':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-closed':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-closed/other-item':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-closed/without-focus':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-closed/by-key': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focused-submenu-trigger-pointed':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-key-closed':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-key-closed/outside':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-key-closed/across':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-unmounted': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rest-elapsed': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rest-elapsed/other-item':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'idle-elapsed': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		opened: 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		filter: 'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-rendered': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new | ',
		'input-removed': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- | ',
		'input-removed/other': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focus-off-input':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused-with-list':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/pointer-moved':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focus-off-input/parent-input-key':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'input-key-pressed':
			'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-focus-returned': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-return-rendered': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-key-pressed/up-reannounced':
			'opening/last items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | await-input-return | key=navigate:prevent:stop',
		'input-focused': 'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held | ',
		'item-hidden': 'opening/last items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c | ',
		'auto-highlight-changed': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'items-changed':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'content-mutated':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | read-items',
		'items-settled': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'items-settled/auto-highlight':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/item-changed/auto-highlight':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/value-changed/auto-highlight':
			'opening/last items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box pending | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'opening/last items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'opened/pointer': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/program': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/touch': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/auto-highlight': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/item-registered':
			'opening/last items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/item-changed': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/items-ordered': 'opening/last items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/items-input-changed': 'opening/last items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/group-registered':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/group-removed': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/matching-input-changed':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/value-changed':
			'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box pending | await-items',
		'filter/value-changed/empty':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/change-accepted': 'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/input-edited':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp | ',
		'filter/composition-ended':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'opening/last items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=activate:prevent',
		'input-key-pressed/text':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=edit:stop',
		'input-key-pressed/composing':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=ignore',
		'input-key-pressed/unreachable':
			'opening/last items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'opening/last items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held | ',
		'item-hidden/highlighted-by-key':
			'opening/last items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=b | ',
		'filter/item-registered/hidden':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/input-blurred': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box | ',
		'filter/input-pressed': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/input-hovered':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning | return-focus',
		'filter/list-pointed': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/item-hovered':
			'opening/last items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/items-left': 'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/clear-pressed':
			'opening/last items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'opening/last items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'filter/move-requested':
			'opening/last items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'opening/none/closed': {
		'item-registered': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-unregistered': 'opening/none items=ab hl=- dir=ltr filter=closed q=- in=box | ',
		'item-unregistered/other': 'opening/none items=ac hl=- dir=ltr filter=closed q=- in=box | ',
		'item-unregistered/rested': 'opening/none items=bc hl=- dir=ltr filter=closed q=- in=box | ',
		opening: 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		'opening/none': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		'popup-mounted': 'opening/none items=abc hl=- dir=rtl filter=closed q=- in=box | await-render',
		'popup-mounted/no-direction': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		rendered: 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/closed': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rendered/focus-inside': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/closed-focus-inside': 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rendered/unreachable': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'key-moved': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'key-moved/skip-disabled': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'key-moved/disabled': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		typed: 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'typed/no-match': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'typed/disabled': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-focused': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | items-unhighlighted(ac)',
		'item-focused/rested': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | items-unhighlighted(ab)',
		'item-blurred': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-blurred/rested': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'item-blurred/requested': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/to-item': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/submenu-open': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/rested': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-left-item/requested': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left/to-submenu': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left/no-popup': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'trigger-pointer-left/reversal-closes': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-entered': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/outside': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/waits': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/reversed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | item-rested(c)',
		'pointer-moved': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-moved/outside': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'pointer-moved/focusable': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box |  | highlight',
		'pointer-moved/stationary': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box |  | highlight',
		'pointer-moved/reversed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box |  | highlight',
		'popup-pointer-moved': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-moved/beside-row': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-moved/outside': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-moved/reversed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-pointer-left': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-pointer-entered': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-pointer-entered/other-item': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-pointer-entered/no-item': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-activated': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-activated/by-key': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-entered': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-opened': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box sub=a shown=a kept=a | ',
		'submenu-hidden': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-hidden/other-item': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-left': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-left/by-key': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed/other-item': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed/without-focus': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-closed/by-key': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focused-submenu-trigger-pointed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-key-closed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-key-closed/outside': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'submenu-key-closed/across': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'popup-unmounted': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rest-elapsed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'rest-elapsed/other-item': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'idle-elapsed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		opened: 'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		filter: 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-rendered': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=new | ',
		'input-removed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=- | ',
		'input-removed/other': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/popup-focused-with-list': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/pointer-moved': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/pointer-moved-disabled': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'focus-off-input/parent-input-key':
			'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box:returning | return-focus',
		'input-key-pressed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/from-list': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/from-trigger': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-focus-returned': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-return-rendered': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/up-reannounced': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/down-reannounced': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-focused': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box:held | ',
		'item-hidden': 'opening/none items=ab hl=- dir=ltr filter=closed q=- in=box hidden=c | ',
		'auto-highlight-changed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'items-changed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'content-mutated': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | read-items',
		'items-settled': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'items-settled/auto-highlight': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/item-changed/auto-highlight': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/value-changed/auto-highlight':
			'opening/none items=abc hl=- dir=ltr filter=closed q=pp in=box pending | await-items',
		'filter/input-edited/auto-highlight':
			'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'item-unregistered/auto-highlight': 'opening/none items=ac hl=- dir=ltr filter=closed q=- in=box | ',
		'opened/pointer': 'opening/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box | ',
		'opened/program': 'opening/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box | ',
		'opened/touch': 'opening/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box | ',
		'opened/auto-highlight':
			'opening/none/highlighted items=abc hl=a dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'filter/item-registered': 'opening/none items=abcd hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/item-changed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/items-ordered': 'opening/none items=cba hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/items-input-changed': 'opening/none items=a hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/group-registered': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/group-removed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/matching-input-changed':
			'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/value-changed': 'opening/none items=abc hl=- dir=ltr filter=closed q=pp in=box pending | await-items',
		'filter/value-changed/empty': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/change-accepted': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-edited': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/input-edited/composing': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box draft=pp | ',
		'filter/composition-ended': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'input-key-pressed/up': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/enter': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/text': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/composing': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/unreachable': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'input-key-pressed/none-reachable': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-edited/unchanged':
			'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'input-focused/elsewhere': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box:held | ',
		'item-hidden/highlighted-by-key': 'opening/none items=ac hl=- dir=ltr filter=closed q=- in=box hidden=b | ',
		'filter/item-registered/hidden':
			'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box pending | await-items',
		'filter/input-blurred': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-pressed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/input-hovered': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/list-pointed': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/item-hovered': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/item-hovered/no-hover-highlight': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/items-left': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/clear-pressed':
			'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		'filter/move-requested': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | ',
	},
	'opening/none/open': {
		'item-registered':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered': 'opening/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered/other': 'opening/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-unregistered/rested': 'opening/none items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		opening: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		rendered: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/closed': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/closed-focus-inside': 'idle items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'key-moved': 'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'key-moved/skip-disabled':
			'opening/none/highlighted items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		typed: 'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'typed/no-match':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'typed/disabled':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-focused':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac)',
		'item-focused/rested':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ab)',
		'item-blurred':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-blurred/rested':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'item-blurred/requested':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/to-item':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/submenu-open':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/rested':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-left-item/requested':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/to-submenu':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/no-popup':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'trigger-pointer-left/reversal-closes':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-entered':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/outside':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/waits':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/reversed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | item-rested(c)',
		'pointer-moved':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-moved/outside':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'pointer-moved/focusable':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'pointer-moved/stationary':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'pointer-moved/reversed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | highlight',
		'popup-pointer-moved':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/beside-row':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/outside':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-moved/reversed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-pointer-left':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered/other-item':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-pointer-entered/no-item':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-activated': 'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-activated/by-key': 'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-entered': 'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-opened':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a | ',
		'submenu-hidden':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-hidden/other-item':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-left':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-left/by-key':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-closed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-closed/other-item':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-closed/without-focus':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-closed/by-key':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focused-submenu-trigger-pointed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-key-closed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'submenu-key-closed/outside':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'submenu-key-closed/across':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'popup-unmounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rest-elapsed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'rest-elapsed/other-item':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'idle-elapsed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		opened: 'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		filter: 'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-rendered': 'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new | ',
		'input-removed': 'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- | ',
		'input-removed/other':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focus-off-input':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/popup-focused-with-list':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/pointer-moved':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'focus-off-input/parent-input-key':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus',
		'input-key-pressed':
			'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-return-rendered':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'input-key-pressed/up-reannounced':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | await-input-return | key=navigate:prevent:stop',
		'input-focused': 'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held | ',
		'item-hidden': 'opening/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c | ',
		'auto-highlight-changed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'items-changed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'content-mutated':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | read-items',
		'items-settled':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'items-settled/auto-highlight':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/item-changed/auto-highlight':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/value-changed/auto-highlight':
			'opening/none/highlighted items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box pending | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'opening/none/highlighted items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'opened/pointer':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/program':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/touch':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'opened/auto-highlight':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/item-registered':
			'opening/none/highlighted items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/item-changed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/items-ordered': 'opening/none items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/items-input-changed': 'opening/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/group-registered':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/group-removed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/matching-input-changed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/value-changed':
			'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box pending | await-items',
		'filter/value-changed/empty':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/change-accepted': 'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/input-edited':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp | ',
		'filter/composition-ended':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=activate:prevent',
		'input-key-pressed/text':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=edit:stop',
		'input-key-pressed/composing':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box |  | key=ignore',
		'input-key-pressed/unreachable':
			'opening/none/highlighted items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held | ',
		'item-hidden/highlighted-by-key':
			'opening/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=b | ',
		'filter/item-registered/hidden':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-items',
		'filter/input-blurred':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box | ',
		'filter/input-pressed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/input-hovered':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning | return-focus',
		'filter/list-pointed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/item-hovered':
			'opening/none/highlighted items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box | ',
		'filter/items-left':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | ',
		'filter/clear-pressed':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'opening/none/highlighted items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(bc)',
		'filter/move-requested':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'opening/none/closing': {
		'item-registered':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-unregistered':
			'opening/none/highlighted items=ab hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-unregistered/other': 'opening/none items=ac hl=- dir=ltr filter=closing q=an held=an in=box | ',
		'item-unregistered/rested':
			'opening/none/highlighted items=bc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		opening: 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=rtl filter=closing q=an held=an in=box | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		rendered: 'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/closed': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/closed-focus-inside': 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'key-moved': 'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'key-moved/skip-disabled':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'key-moved/disabled':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		typed: 'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'typed/no-match':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'typed/disabled':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-focused':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | items-unhighlighted(ac)',
		'item-focused/rested':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | items-unhighlighted(ab)',
		'item-blurred': 'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-blurred/rested':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'item-blurred/requested':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/to-item':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/submenu-open':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/rested':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-left-item/requested':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left/to-submenu':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left/no-popup':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'trigger-pointer-left/reversal-closes':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-entered':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/outside':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/waits':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/reversed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | item-rested(c)',
		'pointer-moved':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-moved/outside':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'pointer-moved/focusable':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box |  | highlight',
		'pointer-moved/stationary':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box |  | highlight',
		'pointer-moved/reversed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box |  | highlight',
		'popup-pointer-moved':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-moved/beside-row':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-moved/outside':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-moved/reversed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-pointer-left':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-pointer-entered':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-pointer-entered/other-item':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-pointer-entered/no-item':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-activated':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-activated/by-key':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-entered':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-opened':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box sub=c shown=c kept=c | ',
		'submenu-opened/other-item':
			'opening/none items=abc hl=- dir=ltr filter=closing q=an held=an in=box sub=a shown=a kept=a | ',
		'submenu-hidden':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-hidden/other-item':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-left': 'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-left/by-key':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed/other-item':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed/without-focus':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-closed/by-key':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focused-submenu-trigger-pointed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-key-closed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-key-closed/outside':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'submenu-key-closed/across':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'popup-unmounted':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rest-elapsed': 'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'rest-elapsed/other-item':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'idle-elapsed': 'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		opened: 'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=an in=box | propose-value(-,popup-close)',
		closed: 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		hidden: 'opening/none items=abc hl=- dir=ltr filter=closed q=an in=box | propose-value(-,popup-close)',
		filter: 'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-rendered':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=new | ',
		'input-removed': 'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=- | ',
		'input-removed/other':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning | return-focus',
		'focus-off-input/popup-focused':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/popup-focused-with-list':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/pointer-moved':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/pointer-moved-disabled':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'focus-off-input/parent-input-key':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning | return-focus',
		'input-key-pressed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/from-list':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/from-trigger':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-focus-returned':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-return-rendered':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/up-reannounced':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/down-reannounced':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-focused':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:held | ',
		'item-hidden':
			'opening/none/highlighted items=ab hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box hidden=c | ',
		'auto-highlight-changed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'items-changed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'content-mutated':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | read-items',
		'items-settled':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		destroyed: 'destroyed | propose-value(-,popup-close)',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'items-settled/auto-highlight':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/item-changed/auto-highlight':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/value-changed/auto-highlight':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=pp held=an in=box pending | await-items',
		'filter/input-edited/auto-highlight':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'item-unregistered/auto-highlight': 'opening/none items=ac hl=- dir=ltr filter=closing q=an held=an in=box | ',
		'opened/pointer':
			'opening/none items=abc hl=- dir=ltr filter=open:pointer q=an in=box | propose-value(-,popup-close)',
		'opened/program':
			'opening/none items=abc hl=- dir=ltr filter=open:pointer q=an in=box | propose-value(-,popup-close)',
		'opened/touch':
			'opening/none items=abc hl=- dir=ltr filter=open:pointer q=an in=box | propose-value(-,popup-close)',
		'opened/auto-highlight':
			'opening/none/highlighted items=abc hl=b dir=ltr filter=open:keyboard:ring q=an in=box | propose-value(-,popup-close)',
		'filter/item-registered':
			'opening/none/highlighted items=abcd hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/item-changed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/items-ordered':
			'opening/none/highlighted items=cba hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/items-input-changed': 'opening/none items=a hl=- dir=ltr filter=closing q=an held=an in=box | ',
		'filter/group-registered':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/group-removed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/matching-input-changed':
			'opening/none items=abc hl=- dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/value-changed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=pp held=an in=box pending | await-items',
		'filter/value-changed/empty':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=- held=an in=box pending | await-items',
		'filter/change-accepted':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-edited':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/input-edited/composing':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box draft=pp | ',
		'filter/composition-ended':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'input-key-pressed/up':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/enter':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/text':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/composing':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/unreachable':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'input-key-pressed/none-reachable':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-edited/unchanged':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'input-focused/elsewhere':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:held | ',
		'item-hidden/highlighted-by-key':
			'opening/none items=ac hl=- dir=ltr filter=closing q=an held=an in=box hidden=b | ',
		'filter/item-registered/hidden':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending | await-items',
		'filter/input-blurred':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-pressed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/input-hovered':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/list-pointed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/item-hovered':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/item-hovered/no-hover-highlight':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/items-left':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/clear-pressed':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		'filter/move-requested':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
	},
	'browsing/none/closed': {
		'item-registered': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'item-unregistered': 'browsing/none items=ab hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'item-unregistered/other': 'browsing/none items=ac hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'item-unregistered/rested': 'browsing/none items=bc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		opening: 'opening/first items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		'opening/none': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		'popup-mounted': 'opening/none items=abc hl=- dir=rtl filter=closed q=- in=box | await-render',
		'popup-mounted/no-direction': 'opening/none items=abc hl=- dir=ltr filter=closed q=- in=box | await-render',
		rendered: 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/closed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/focus-inside': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/closed-focus-inside': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/unreachable': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'key-moved': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'key-moved/skip-disabled': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'key-moved/disabled': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		typed: 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'typed/no-match': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'typed/disabled': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'item-blurred/rested': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'item-blurred/requested': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'pointer-left-item': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'pointer-left-item/to-item': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'pointer-left-item/submenu-open': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'pointer-left-item/rested': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'pointer-left-item/requested': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'trigger-pointer-left/no-popup': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | item-rested(c)',
		'pointer-moved': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box at=97,75 ptr=moved | ',
		'popup-pointer-left': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered/no-item': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-activated': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-activated/by-key': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-entered': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box sub=a shown=a kept=a ptr=unmoved | ',
		'submenu-hidden': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-hidden/other-item': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-left': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-left/by-key': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-closed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-closed/other-item': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-closed/without-focus': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-closed/by-key': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'focused-submenu-trigger-pointed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-key-closed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-key-closed/outside': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'submenu-key-closed/across': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'popup-unmounted': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rest-elapsed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'rest-elapsed/other-item': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'idle-elapsed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		opened: 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-rendered': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=new ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=- ptr=unmoved | ',
		'input-removed/other': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'focus-off-input/pointer-moved': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box:returning ptr=unmoved | return-focus',
		'input-key-pressed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-key-pressed/from-list': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-key-pressed/from-trigger': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-focus-returned': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-return-rendered': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-key-pressed/up-reannounced': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-focused': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box:held ptr=unmoved | ',
		'item-hidden': 'browsing/none items=ab hl=- dir=ltr filter=closed q=- in=box hidden=c ptr=unmoved | ',
		'auto-highlight-changed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'items-changed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box pending ptr=unmoved | await-items',
		'content-mutated': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | read-items',
		'items-settled': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'items-settled/auto-highlight': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=pp in=box pending ptr=unmoved | await-items',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box pending ptr=unmoved | await-items',
		'item-unregistered/auto-highlight': 'browsing/none items=ac hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'opened/pointer': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'opened/program': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'opened/touch': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-registered':
			'browsing/none items=abcd hl=- dir=ltr filter=closed q=- in=box pending ptr=unmoved | await-items',
		'filter/item-changed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/items-ordered': 'browsing/none items=cba hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/items-input-changed': 'browsing/none items=a hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/group-registered': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/group-removed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=pp in=box pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box pending ptr=unmoved | await-items',
		'filter/change-accepted': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box pending ptr=unmoved | await-items',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box pending ptr=unmoved | await-items',
		'input-key-pressed/up': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-key-pressed/enter': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-key-pressed/text': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-key-pressed/composing': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-key-pressed/unreachable': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'input-key-pressed/none-reachable': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box pending ptr=unmoved | await-items',
		'input-focused/elsewhere': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box:held ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=closed q=- in=box hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box pending ptr=unmoved | await-items',
		'filter/input-blurred': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/input-pressed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/input-hovered': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/list-pointed': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/item-hovered': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/items-left': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
		'filter/move-requested': 'browsing/none items=abc hl=- dir=ltr filter=closed q=- in=box ptr=unmoved | ',
	},
	'browsing/none/open': {
		'item-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-unregistered': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-unregistered/other':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		opening: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		rendered: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'key-moved': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-activated': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-entered': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a ptr=unmoved | ',
		'submenu-hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rest-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		opened: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'input-rendered': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-focused': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | read-items',
		'items-settled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'opened/program':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'opened/touch':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/items-ordered': 'browsing/none items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/none/closing': {
		'item-registered':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'item-unregistered':
			'browsing/none items=ab hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'item-unregistered/other': 'browsing/none items=ac hl=- dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=bc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		opening: 'opening/first items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=rtl filter=closing q=an held=an in=box | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | await-render',
		rendered: 'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'key-moved': 'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'key-moved/disabled':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		typed: 'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'typed/no-match':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-activated':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-entered':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=closing q=an held=an in=box sub=a shown=a kept=a ptr=unmoved | ',
		'submenu-hidden':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-left/by-key':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-closed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-key-closed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rest-elapsed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		opened:
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=an in=box ptr=unmoved | propose-value(-,popup-close)',
		closed: 'idle items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box | ',
		hidden: 'browsing/none items=abc hl=- dir=ltr filter=closed q=an in=box ptr=unmoved | propose-value(-,popup-close)',
		filter: 'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-rendered':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=new ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=- ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-focus-returned':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-focused':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:held ptr=unmoved | ',
		'item-hidden':
			'browsing/none items=ab hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | read-items',
		'items-settled':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		destroyed: 'destroyed | propose-value(-,popup-close)',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=pp held=an in=box pending ptr=unmoved | await-items',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending ptr=unmoved | await-items',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=- dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'opened/pointer':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=an in=box ptr=unmoved | propose-value(-,popup-close)',
		'opened/program':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=an in=box ptr=unmoved | propose-value(-,popup-close)',
		'opened/touch':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=an in=box ptr=unmoved | propose-value(-,popup-close)',
		'opened/auto-highlight':
			'browsing/none items=abc hl=b dir=ltr filter=open:keyboard:ring q=an in=box ptr=unmoved | propose-value(-,popup-close)',
		'filter/item-registered':
			'browsing/none items=abcd hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/none items=cba hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=- dir=ltr filter=closing q=an held=an in=box pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=pp held=an in=box pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=- held=an in=box pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending ptr=unmoved | await-items',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending ptr=unmoved | await-items',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-key-pressed/text':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending ptr=unmoved | await-items',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:held ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=closing q=an held=an in=box hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/list-pointed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=closing q=an held=an in=box ptr=unmoved | ',
	},
	'browsing/idling/open': {
		'item-registered':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-unregistered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle)',
		'item-unregistered/other':
			'browsing/idling items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/idling items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		opening:
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | cancel-timer(grace-idle), await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | cancel-timer(grace-idle), await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box | cancel-timer(grace-idle), await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | cancel-timer(grace-idle), await-render',
		rendered: 'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/closed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'key-moved':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/idling items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		typed:
			'browsing/idling items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'typed/disabled':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-focused':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle), start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle)',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle)',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved rev=right@100,50 | cancel-timer(grace-idle), start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle), start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle), item-rested(b)',
		'pointer-entered/waits':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle), start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/reversed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle), start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/reversed-to-trigger':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle), start-timer(grace-rest,c,100) | blocked',
		'pointer-moved':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=151,50 ptr=moved | cancel-timer(grace-idle), start-timer(grace-rest,b,100) | blocked',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=50,10 ptr=moved(b) | cancel-timer(grace-idle)',
		'pointer-moved/focusable':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=151,50 ptr=moved | cancel-timer(grace-idle), start-timer(grace-rest,b,100) | blocked',
		'pointer-moved/stationary':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-idle), start-timer(grace-rest,b,100) | blocked',
		'pointer-moved/reversed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=97,75 ptr=moved | cancel-timer(grace-idle), start-timer(grace-rest,b,100) | blocked',
		'popup-pointer-moved':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-idle), start-timer(grace-idle,c,150)',
		'popup-pointer-moved/beside-row':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | cancel-timer(grace-idle)',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=50,10 ptr=moved | cancel-timer(grace-idle), item-abandoned(c)',
		'popup-pointer-moved/reversed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=97,75 ptr=moved | cancel-timer(grace-idle), start-timer(grace-idle,c,150)',
		'popup-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle), start-timer(grace-idle,c,150)',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle)',
		'submenu-pointer-entered/other-item':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-activated': 'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-entered': 'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-opened':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a ptr=unmoved | ',
		'submenu-hidden':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | cancel-timer(grace-idle)',
		'rest-elapsed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | item-abandoned(c)',
		opened: 'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | cancel-timer(grace-idle)',
		hidden: 'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		filter: 'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'input-rendered':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new ptr=unmoved | ',
		'input-removed': 'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-removed/other':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'focus-off-input':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'input-return-rendered':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/idling items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-focused': 'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden': 'browsing/idling items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'items-changed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | read-items',
		'items-settled':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		destroyed: 'destroyed | cancel-timer(grace-idle)',
		'rendered/auto-highlight':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/idling items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/idling items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'opened/program':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'opened/touch':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/item-registered':
			'browsing/idling items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/idling items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/idling items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/group-registered':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/group-removed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/input-edited':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/idling items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/idling items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/idling items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/idling items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | ',
		'filter/items-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/idling items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/idling items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/armed/open': {
		'item-registered':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'item-unregistered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'item-unregistered/other':
			'browsing/armed items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'item-unregistered/rested':
			'browsing/armed items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		opening: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | await-render',
		rendered:
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'rendered/closed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'rendered/focus-inside':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'rendered/closed-focus-inside':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'rendered/unreachable':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'rendered/unreachable-focus-inside':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'key-moved':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'key-moved/skip-disabled':
			'browsing/armed items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		typed:
			'browsing/armed items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'typed/disabled':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'item-focused':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'item-blurred/rested':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'item-blurred/requested':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'pointer-left-item':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'pointer-left-item/to-item':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'pointer-left-item/submenu-open':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'pointer-left-item/rested':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'pointer-left-item/requested':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/reversed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/reversed-to-trigger':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | start-timer(grace-rest,c,100) | blocked',
		'pointer-moved':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=151,50 ptr=moved | start-timer(grace-rest,b,100) | blocked',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=151,50 ptr=moved | start-timer(grace-rest,b,100) | blocked',
		'pointer-moved/stationary':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | start-timer(grace-rest,b,100) | blocked',
		'pointer-moved/reversed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=97,75 ptr=moved | start-timer(grace-rest,b,100) | blocked',
		'popup-pointer-moved':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | start-timer(grace-idle,c,150)',
		'popup-pointer-moved/beside-row':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=50,10 ptr=moved | item-abandoned(c)',
		'popup-pointer-moved/reversed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=97,75 ptr=moved | start-timer(grace-idle,c,150)',
		'popup-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | start-timer(grace-idle,c,150)',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-pointer-entered/other-item':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-pointer-entered/no-item':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-activated':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-activated/by-key':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-entered':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-opened':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=104,50 ptr=moved | ',
		'submenu-opened/other-item':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a at=104,50 ptr=moved | ',
		'submenu-hidden':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-hidden/other-item':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-left':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'submenu-left/by-key':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'submenu-closed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'submenu-closed/other-item':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-closed/without-focus':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-closed/by-key':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'focused-submenu-trigger-pointed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'submenu-key-closed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'submenu-key-closed/outside':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'submenu-key-closed/across':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'rest-elapsed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'rest-elapsed/other-item':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'idle-elapsed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		opened:
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden:
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		filter: 'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'input-rendered':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new at=104,50 ptr=moved | ',
		'input-removed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=104,50 ptr=moved | ',
		'input-removed/other':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'focus-off-input':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'focus-off-input/parent-input-key':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'input-key-pressed':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'input-return-rendered':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'input-key-pressed/up-reannounced':
			'browsing/armed items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | await-input-return | key=navigate:prevent:stop',
		'input-focused':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held at=104,50 ptr=moved | ',
		'item-hidden':
			'browsing/armed items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=104,50 ptr=moved | ',
		'auto-highlight-changed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'items-changed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=104,50 ptr=moved | await-items',
		'content-mutated':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | read-items',
		'items-settled':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'items-settled/auto-highlight':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/item-changed/auto-highlight':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/value-changed/auto-highlight':
			'browsing/armed items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box pending at=104,50 ptr=moved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=104,50 ptr=moved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/armed items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'opened/program':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'opened/touch':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'opened/auto-highlight':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/item-registered':
			'browsing/armed items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=104,50 ptr=moved | await-items',
		'filter/item-changed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/items-ordered':
			'browsing/armed items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/items-input-changed':
			'browsing/armed items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/group-registered':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/group-removed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/matching-input-changed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=104,50 ptr=moved | await-items',
		'filter/value-changed':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box pending at=104,50 ptr=moved | await-items',
		'filter/value-changed/empty':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=104,50 ptr=moved | await-items',
		'filter/change-accepted':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/input-edited':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=104,50 ptr=moved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp at=104,50 ptr=moved | ',
		'filter/composition-ended':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending at=104,50 ptr=moved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/armed items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/armed items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/armed items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=104,50 ptr=moved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=104,50 ptr=moved | ',
		'item-hidden/highlighted-by-key':
			'browsing/armed items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=b at=104,50 ptr=moved | ',
		'filter/item-registered/hidden':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=104,50 ptr=moved | await-items',
		'filter/input-blurred':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box at=104,50 ptr=moved | ',
		'filter/input-pressed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/input-hovered':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning at=104,50 ptr=moved | return-focus',
		'filter/list-pointed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/item-hovered':
			'browsing/armed items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/items-left':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | ',
		'filter/clear-pressed':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/armed items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/armed items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/resting/open': {
		'item-registered':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'item-unregistered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest)',
		'item-unregistered/other':
			'browsing/resting items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'item-unregistered/rested':
			'browsing/resting items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		opening:
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | cancel-timer(grace-rest), await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | cancel-timer(grace-rest), await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box | cancel-timer(grace-rest), await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box | cancel-timer(grace-rest), await-render',
		rendered:
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'rendered/closed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'rendered/focus-inside':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'rendered/closed-focus-inside':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'rendered/unreachable':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'rendered/unreachable-focus-inside':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'key-moved':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'key-moved/skip-disabled':
			'browsing/resting items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		typed:
			'browsing/resting items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'typed/disabled':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'item-focused':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'item-blurred/rested':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'item-blurred/requested':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'pointer-left-item':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'pointer-left-item/to-item':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'pointer-left-item/submenu-open':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'pointer-left-item/rested':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest)',
		'pointer-left-item/requested':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest), start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest)',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest)',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved rev=right@100,50 | cancel-timer(grace-rest), start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest), start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest), item-rested(b)',
		'pointer-entered/waits':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest), start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/reversed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest), start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/reversed-to-trigger':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest), start-timer(grace-rest,c,100) | blocked',
		'pointer-moved':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=151,50 ptr=moved | cancel-timer(grace-rest), start-timer(grace-rest,b,100) | blocked',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=50,10 ptr=moved(b) | cancel-timer(grace-rest)',
		'pointer-moved/focusable':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=151,50 ptr=moved | cancel-timer(grace-rest), start-timer(grace-rest,b,100) | blocked',
		'pointer-moved/stationary':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'pointer-moved/reversed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=97,75 ptr=moved | cancel-timer(grace-rest), start-timer(grace-rest,b,100) | blocked',
		'popup-pointer-moved':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest), start-timer(grace-idle,c,150)',
		'popup-pointer-moved/beside-row':
			'browsing/armed items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=104,50 ptr=moved | cancel-timer(grace-rest)',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=50,10 ptr=moved | cancel-timer(grace-rest), item-abandoned(c)',
		'popup-pointer-moved/reversed':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=97,75 ptr=moved | cancel-timer(grace-rest), start-timer(grace-idle,c,150)',
		'popup-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest), start-timer(grace-idle,c,150)',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest)',
		'submenu-pointer-entered/other-item':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-pointer-entered/no-item':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-activated':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-activated/by-key':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-entered':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-opened':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=150,50 ptr=moved | ',
		'submenu-opened/other-item':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a at=150,50 ptr=moved | ',
		'submenu-hidden':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-hidden/other-item':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-left':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'submenu-left/by-key':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'submenu-closed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'submenu-closed/other-item':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-closed/without-focus':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-closed/by-key':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'focused-submenu-trigger-pointed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'submenu-key-closed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'submenu-key-closed/outside':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'submenu-key-closed/across':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | cancel-timer(grace-rest)',
		'rest-elapsed':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | item-rested(a), items-unhighlighted(bc)',
		'rest-elapsed/other-item':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'idle-elapsed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		opened:
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | cancel-timer(grace-rest)',
		hidden:
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		filter: 'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'input-rendered':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new at=150,50 ptr=moved | ',
		'input-removed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=150,50 ptr=moved | ',
		'input-removed/other':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'focus-off-input':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'focus-off-input/parent-input-key':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'input-key-pressed':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'input-return-rendered':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'input-key-pressed/up-reannounced':
			'browsing/resting items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | await-input-return | key=navigate:prevent:stop',
		'input-focused':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held at=150,50 ptr=moved | ',
		'item-hidden':
			'browsing/resting items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=150,50 ptr=moved | ',
		'auto-highlight-changed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'items-changed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved | await-items',
		'content-mutated':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | read-items',
		'items-settled':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		destroyed: 'destroyed | cancel-timer(grace-rest)',
		'rendered/auto-highlight':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'items-settled/auto-highlight':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/item-changed/auto-highlight':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/value-changed/auto-highlight':
			'browsing/resting items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box pending at=150,50 ptr=moved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/resting items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'opened/program':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'opened/touch':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'opened/auto-highlight':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/item-registered':
			'browsing/resting items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved | await-items',
		'filter/item-changed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/items-ordered':
			'browsing/resting items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/items-input-changed':
			'browsing/resting items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/group-registered':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/group-removed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/matching-input-changed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved | await-items',
		'filter/value-changed':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box pending at=150,50 ptr=moved | await-items',
		'filter/value-changed/empty':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved | await-items',
		'filter/change-accepted':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/input-edited':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp at=150,50 ptr=moved | ',
		'filter/composition-ended':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending at=150,50 ptr=moved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/resting items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/resting items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/resting items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=150,50 ptr=moved | ',
		'item-hidden/highlighted-by-key':
			'browsing/resting items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=b at=150,50 ptr=moved | ',
		'filter/item-registered/hidden':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved | await-items',
		'filter/input-blurred':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box at=150,50 ptr=moved | ',
		'filter/input-pressed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/input-hovered':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning at=150,50 ptr=moved | return-focus',
		'filter/list-pointed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/item-hovered':
			'browsing/resting items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/items-left':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | ',
		'filter/clear-pressed':
			'browsing/resting items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/resting items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/resting items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box at=150,50 ptr=moved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/none/open/no-input': {
		'item-registered': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'item-unregistered': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'item-unregistered/other': 'browsing/none items=ac hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'item-unregistered/rested': 'browsing/none items=bc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		opening: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard q=- in=- | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- | await-render',
		rendered: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'rendered/closed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'key-moved': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'typed/disabled': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-activated': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-activated/by-key': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-entered': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- sub=a shown=a kept=a ptr=unmoved | ',
		'submenu-hidden': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-left': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-closed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'popup-unmounted': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'rest-elapsed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'idle-elapsed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		opened: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=- | ',
		hidden: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-rendered': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'focus-off-input': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-key-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-focused': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=-:held ptr=unmoved | ',
		'item-hidden': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard q=- in=- hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | read-items',
		'items-settled': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard q=pp in=- pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'opened/program': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'opened/touch': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/items-ordered': 'browsing/none items=cba hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/items-input-changed': 'browsing/none items=a hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=pp in=- pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- pending ptr=unmoved | await-items',
		'filter/change-accepted': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=-:held ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard q=- in=- hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=- ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=- ptr=unmoved | ',
		'filter/list-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=- ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer q=- in=- ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=- ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/none/open/pending': {
		'item-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'item-unregistered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'item-unregistered/other':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		opening:
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box pending | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending | await-render',
		rendered:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'key-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-activated':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-entered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c pending ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a pending ptr=unmoved | ',
		'submenu-hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'rest-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		opened:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box pending | ',
		hidden:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'input-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new pending ptr=unmoved | ',
		'input-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- pending ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-focused':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | ',
		'item-hidden':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c pending ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'content-mutated':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | read-items',
		'items-settled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | read-items, write-input',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | read-items, write-input',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box pending ptr=unmoved | items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'opened/program':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'opened/touch':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/item-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/none items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box pending ptr=unmoved | ',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/change-accepted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp pending ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=b pending ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/input-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box pending ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box pending ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning pending ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box pending ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box pending ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box pending ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/none/open/returning': {
		'item-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'item-unregistered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'item-unregistered/other':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		opening:
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box:returning | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning | await-render',
		rendered:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'key-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-activated':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-entered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=a shown=a kept=a ptr=unmoved | ',
		'submenu-hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'rest-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		opened:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box:returning | ',
		hidden:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'input-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new:returning ptr=unmoved | ',
		'input-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=-:returning ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | ',
		'item-hidden':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | read-items',
		'items-settled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box:returning pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'opened/program':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'opened/touch':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/none items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box:returning pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box:returning ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/none/open/submenu-open': {
		'item-registered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'item-unregistered': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-unregistered/other':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		opening:
			'opening/first items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c | await-render',
		'opening/none':
			'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c | await-render',
		'popup-mounted':
			'opening/none items=abc hl=- dir=rtl filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c | await-render',
		'popup-mounted/no-direction':
			'opening/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c | await-render',
		rendered:
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'key-moved':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c)',
		'key-moved/disabled':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-activated':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-entered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=ca kept=ac ptr=unmoved | ',
		'submenu-hidden': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus, items-unhighlighted(ab), scroll-into-view(c)',
		'submenu-closed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning shown=c kept=c ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box shown=c kept=c ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box shown=c kept=c ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus, items-unhighlighted(ab), scroll-into-view(c)',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'rest-elapsed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		opened:
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box sub=c shown=c kept=c | ',
		hidden:
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		filter:
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'input-rendered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=new sub=c shown=c kept=c ptr=unmoved | ',
		'input-removed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=- sub=c shown=c kept=c ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-focused':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held sub=c shown=c kept=c ptr=unmoved | ',
		'item-hidden':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | read-items',
		'items-settled':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box sub=c shown=c kept=c pending ptr=unmoved | await-items, items-unhighlighted(bc), items-unhighlighted(c)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'opened/pointer':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'opened/program':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'opened/touch':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/none items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box sub=c shown=c kept=c pending ptr=unmoved | await-items, items-unhighlighted(c)',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved |  | key=block:prevent:stop',
		'input-key-pressed/text':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held sub=c shown=c kept=c ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning sub=c shown=c kept=c ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c)',
	},
	'browsing/none/open/unhighlighted': {
		'item-registered': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-unregistered': 'browsing/none items=ab hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-unregistered/other': 'browsing/none items=ac hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-unregistered/rested': 'browsing/none items=bc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		opening: 'opening/first items=abc hl=- dir=ltr filter=open:pointer q=- in=box | await-render',
		'opening/none': 'opening/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box | await-render',
		'popup-mounted': 'opening/none items=abc hl=- dir=rtl filter=open:pointer q=- in=box | await-render',
		'popup-mounted/no-direction': 'opening/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box | await-render',
		rendered: 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/closed': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/focus-inside': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/unreachable': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'key-moved':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c)',
		'key-moved/disabled': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'typed/disabled': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-blurred/rested': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-blurred/requested': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item/to-item': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item/rested': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item/requested': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | item-rested(c)',
		'pointer-moved': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box at=97,75 ptr=moved | ',
		'popup-pointer-left': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-activated': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-activated/by-key': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-entered': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box sub=a shown=a kept=a ptr=unmoved | ',
		'submenu-hidden': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-hidden/other-item': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus, items-unhighlighted(ab), scroll-into-view(c)',
		'submenu-closed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-closed/other-item': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-closed/by-key': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus, items-unhighlighted(ab), scroll-into-view(c)',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'submenu-key-closed/across': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'popup-unmounted': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rest-elapsed': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rest-elapsed/other-item': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'idle-elapsed': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		opened: 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		filter:
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'input-rendered': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=new ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=- ptr=unmoved | ',
		'input-removed/other': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-focus-returned': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'input-return-rendered': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-focused': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden': 'browsing/none items=ab hl=- dir=ltr filter=open:pointer q=- in=box hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=a dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'items-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'content-mutated': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | read-items',
		'items-settled': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:pointer q=pp in=box pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'opened/program': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'opened/touch': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'opened/auto-highlight': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=- dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'filter/item-changed': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/items-ordered': 'browsing/none items=cba hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/items-input-changed': 'browsing/none items=a hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/group-registered': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/group-removed': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=pp in=box pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'filter/change-accepted': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=block:prevent:stop',
		'input-key-pressed/text':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:pointer q=- in=box hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'filter/input-blurred': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/input-pressed': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'filter/list-pointed': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/items-left': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(ab), scroll-into-view(c)',
	},
	'browsing/none/open/by-touch': {
		'item-registered': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-unregistered': 'browsing/none items=ab hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-unregistered/other': 'browsing/none items=ac hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-unregistered/rested': 'browsing/none items=bc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		opening: 'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:pointer q=- in=box | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box | await-render',
		rendered: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/closed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'key-moved': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'typed/disabled': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-activated': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-activated/by-key': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-entered': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box sub=a shown=a kept=a ptr=unmoved | ',
		'submenu-hidden': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'popup-unmounted': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rest-elapsed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'idle-elapsed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		opened: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'input-rendered': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=new ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=- ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-focused': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden': 'browsing/none items=ab hl=- dir=ltr filter=open:pointer q=- in=box hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | read-items',
		'items-settled': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:pointer q=pp in=box pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'opened/program': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'opened/touch': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/items-ordered': 'browsing/none items=cba hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/items-input-changed': 'browsing/none items=a hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=pp in=box pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'filter/change-accepted': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:pointer q=- in=box hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/items-left': 'browsing/none items=abc hl=- dir=ltr filter=open:pointer q=- in=box ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer q=- in=box:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:pointer q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},

	'browsing/none/open/composing': {
		'item-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'item-unregistered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'item-unregistered/other':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		opening:
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box draft=にほ | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ | await-render',
		rendered:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'key-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-activated':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-entered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c draft=にほ ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a draft=にほ ptr=unmoved | ',
		'submenu-hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'rest-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		opened:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box draft=にほ | ',
		hidden: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'input-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new draft=にほ ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-focused':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held draft=にほ ptr=unmoved | ',
		'item-hidden':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | read-items',
		'items-settled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box draft=にほ pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'opened/program':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'opened/touch':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/none items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box draft=にほ pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held draft=にほ ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box draft=にほ ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning draft=にほ ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=にほ ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/none/open/composed': {
		'item-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'item-unregistered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'item-unregistered/other':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		opening:
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box composed=pp | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp | await-render',
		rendered:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'key-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-activated':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-entered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c composed=pp ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a composed=pp ptr=unmoved | ',
		'submenu-hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'rest-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		opened:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'input-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new composed=pp ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-focused':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held composed=pp ptr=unmoved | ',
		'item-hidden':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | read-items',
		'items-settled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box composed=pp pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'opened/program':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'opened/touch':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/none items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box composed=pp pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held composed=pp ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box composed=pp ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning composed=pp ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box composed=pp ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/none/open/composed/emptied': {
		'item-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'item-unregistered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'item-unregistered/other':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		opening:
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box composed= | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= | await-render',
		rendered:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'key-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-activated':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-entered':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c kept=c composed= ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a composed= ptr=unmoved | ',
		'submenu-hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'rest-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		opened:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box | ',
		hidden: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'input-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new composed= ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-focused':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held composed= ptr=unmoved | ',
		'item-hidden':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | read-items',
		'items-settled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box composed= pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'opened/program':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'opened/touch':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/none items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box composed= pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held composed= ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed= hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box composed= ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:returning composed= ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box composed= ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box composed= ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box composed= ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box composed= ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/none/open/input-held': {
		'item-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-unregistered': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-unregistered/other':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=bc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		opening:
			'opening/first items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held | await-render',
		'opening/none':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held | await-render',
		'popup-mounted':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=rtl filter=open:keyboard:ring q=- in=box:held | await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held | await-render',
		rendered:
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'key-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'key-moved/skip-disabled':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a)',
		'key-moved/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		typed:
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
		'typed/no-match':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(ac)',
		'item-focused/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(bc)',
		'item-focused/highlighted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-activated':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-entered': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held sub=c shown=c kept=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held sub=a shown=a kept=a ptr=unmoved | ',
		'submenu-hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'submenu-key-closed/across':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'rest-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'idle-elapsed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		opened: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		closed: 'idle items=abc hl=- dir=ltr filter=closed q=- in=box:held | ',
		hidden: 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		filter: 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'input-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=new:held ptr=unmoved | ',
		'input-removed': 'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=- ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved |  | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved |  | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'input-focused': 'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'items-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | read-items',
		'items-settled':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/value-changed/auto-highlight':
			'browsing/none items=abc hl=a dir=ltr filter=open:keyboard:ring q=pp in=box:held pending ptr=unmoved | await-items, items-unhighlighted(bc)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=ac hl=a dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(bc)',
		'opened/pointer':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'opened/program':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'opened/touch':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abcd hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/none items=cba hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=pp in=box:held pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held draft=pp ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held composed=pp pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/up-reannounced':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | await-input-return | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved |  | key=activate:prevent',
		'input-key-pressed/text':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=abc hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(bc), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=ac hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held hidden=b ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard q=- in=box ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:held ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:held:returning ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:held ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box:held ptr=unmoved | items-unhighlighted(bc)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:pointer:ring q=- in=box:held ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=abc hl=c hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held:returning ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=abc hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(bc)',
		'filter/move-requested':
			'browsing/none items=abc hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box:held ptr=unmoved | items-unhighlighted(ac), scroll-into-view(b)',
	},
	'browsing/none/open/hidden-item': {
		'item-registered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'item-unregistered': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box ptr=unmoved | ',
		'item-unregistered/other':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'item-unregistered/rested':
			'browsing/none items=b hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		opening: 'opening/first items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c | await-render',
		'opening/none': 'opening/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c | await-render',
		'popup-mounted': 'opening/none items=ab hl=- dir=rtl filter=open:keyboard:ring q=- in=box hidden=c | await-render',
		'popup-mounted/no-direction':
			'opening/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c | await-render',
		rendered: 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'rendered/closed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'rendered/focus-inside':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'rendered/closed-focus-inside':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'rendered/unreachable':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'rendered/unreachable-focus-inside':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'key-moved':
			'browsing/none items=ab hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b), scroll-into-view(a)',
		'key-moved/skip-disabled':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'key-moved/disabled':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		typed:
			'browsing/none items=ab hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(a), scroll-into-view(b)',
		'typed/no-match':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'typed/disabled':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'item-focused':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(a)',
		'item-focused/rested':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b)',
		'item-focused/highlighted':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(ab)',
		'item-blurred': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'item-blurred/rested':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'item-blurred/requested':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'pointer-left-item':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'pointer-left-item/to-item':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'pointer-left-item/submenu-open':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'pointer-left-item/rested':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'pointer-left-item/requested':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'trigger-pointer-left':
			'browsing/idling items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | start-timer(grace-idle,c,150)',
		'trigger-pointer-left/to-submenu':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'trigger-pointer-left/no-popup':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'trigger-pointer-left/reversal-closes':
			'browsing/idling items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved rev=right@100,50 | start-timer(grace-idle,c,150)',
		'pointer-entered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | item-rested(b)',
		'pointer-entered/outside':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | item-rested(b)',
		'pointer-entered/waits':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=deferred(b) |  | deferred',
		'pointer-entered/reversed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | item-rested(b)',
		'pointer-entered/reversed-to-trigger':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | item-rested(c)',
		'pointer-moved':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=151,50 ptr=moved(b) | ',
		'pointer-moved/outside':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=50,10 ptr=moved(b) | ',
		'pointer-moved/focusable':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=151,50 ptr=moved(b) |  | highlight',
		'pointer-moved/stationary':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=150,50 ptr=moved(b) |  | highlight',
		'pointer-moved/reversed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=97,75 ptr=moved(b) |  | highlight',
		'popup-pointer-moved':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=150,50 ptr=moved | ',
		'popup-pointer-moved/beside-row':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=104,50 ptr=moved | ',
		'popup-pointer-moved/outside':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=50,10 ptr=moved | ',
		'popup-pointer-moved/reversed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c at=97,75 ptr=moved | ',
		'popup-pointer-left':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-pointer-entered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-pointer-entered/other-item':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-pointer-entered/no-item':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-activated':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-activated/by-key':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-entered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-opened':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=c shown=c hidden=c ptr=unmoved | ',
		'submenu-opened/other-item':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box sub=a shown=a kept=a hidden=c ptr=unmoved | ',
		'submenu-hidden':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-hidden/other-item':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-left':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'submenu-left/by-key':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'submenu-closed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'submenu-closed/other-item':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-closed/without-focus':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'submenu-closed/by-key':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'focused-submenu-trigger-pointed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'submenu-key-closed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'submenu-key-closed/outside':
			'browsing/none items=ab hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b), scroll-into-view(a)',
		'submenu-key-closed/across':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'popup-unmounted':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'rest-elapsed': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'rest-elapsed/other-item':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'idle-elapsed': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		opened: 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		closed: 'idle items=ab hl=- dir=ltr filter=closed q=- in=box hidden=c | ',
		hidden: 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		filter:
			'browsing/none items=ab hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b), scroll-into-view(a)',
		'input-rendered': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard q=- in=new hidden=c ptr=unmoved | ',
		'input-removed': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard q=- in=- hidden=c ptr=unmoved | ',
		'input-removed/other':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'focus-off-input':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'focus-off-input/popup-focused':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'focus-off-input/popup-focused-with-list':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'focus-off-input/pointer-moved-disabled':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'focus-off-input/parent-input-key':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'input-key-pressed':
			'browsing/none items=ab hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/from-list':
			'browsing/none items=ab hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/from-trigger':
			'browsing/none items=ab hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-focus-returned':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'input-return-rendered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'input-key-pressed/up-reannounced':
			'browsing/none items=ab hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(a), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/down-reannounced':
			'browsing/none items=ab hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-focused':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held hidden=c ptr=unmoved | ',
		'item-hidden': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'auto-highlight-changed':
			'browsing/none items=ab hl=a dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b)',
		'items-changed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c pending ptr=unmoved | await-items',
		'content-mutated':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | read-items',
		'items-settled': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'items-settled/auto-highlight':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/item-changed/auto-highlight':
			'browsing/none items=ab hl=a dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b)',
		'filter/value-changed/auto-highlight':
			'browsing/none items=ab hl=a dir=ltr filter=open:keyboard:ring q=pp in=box hidden=c pending ptr=unmoved | await-items, items-unhighlighted(b)',
		'filter/input-edited/auto-highlight':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'item-unregistered/auto-highlight':
			'browsing/none items=a hl=a dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b)',
		'opened/pointer':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'opened/program':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'opened/touch': 'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'opened/auto-highlight':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/item-registered':
			'browsing/none items=abd hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c pending ptr=unmoved | await-items',
		'filter/item-changed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/items-ordered':
			'browsing/none items=ba hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/items-input-changed':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/group-registered':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/group-removed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/matching-input-changed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c pending ptr=unmoved | await-items',
		'filter/value-changed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=pp in=box hidden=c pending ptr=unmoved | await-items',
		'filter/value-changed/empty':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c pending ptr=unmoved | await-items',
		'filter/change-accepted':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/input-edited':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'filter/input-edited/composing':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box draft=pp hidden=c ptr=unmoved | ',
		'filter/composition-ended':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box composed=pp hidden=c pending ptr=unmoved | await-items, propose-value(pp,input-change)',
		'input-key-pressed/up':
			'browsing/none items=ab hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(a), scroll-into-view(b) | key=navigate:prevent:stop',
		'input-key-pressed/enter':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved |  | key=block:prevent:stop',
		'input-key-pressed/text':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved |  | key=edit:stop',
		'input-key-pressed/composing':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved |  | key=ignore',
		'input-key-pressed/unreachable':
			'browsing/none items=ab hl=a hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b), scroll-into-view(a) | key=navigate:prevent:stop',
		'input-key-pressed/none-reachable':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved |  | key=navigate:prevent:stop',
		'filter/input-edited/unchanged':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c pending ptr=unmoved | await-items, propose-value(-,input-clear)',
		'input-focused/elsewhere':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:held hidden=c ptr=unmoved | ',
		'item-hidden/highlighted-by-key':
			'browsing/none items=a hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=cb ptr=unmoved | ',
		'filter/item-registered/hidden':
			'browsing/none items=abc hl=- dir=ltr filter=open:keyboard:ring q=- in=box pending ptr=unmoved | await-items',
		'filter/input-blurred':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard q=- in=box hidden=c ptr=unmoved | ',
		'filter/input-pressed':
			'browsing/none items=ab hl=- dir=ltr filter=open:pointer:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/input-hovered':
			'browsing/none items=ab hl=- dir=ltr filter=open:pointer:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus',
		'filter/list-pointed':
			'browsing/none items=ab hl=- dir=ltr filter=open:pointer:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/item-hovered':
			'browsing/none items=ab hl=a hr=pointer dir=ltr filter=open:pointer:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b)',
		'filter/item-hovered/no-hover-highlight':
			'browsing/none items=ab hl=- dir=ltr filter=open:pointer:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/items-left':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | ',
		'filter/clear-pressed':
			'browsing/none items=ab hl=- dir=ltr filter=open:keyboard:ring q=- in=box:returning hidden=c ptr=unmoved | return-focus, propose-value(-,clear-press)',
		'filter/highlight-requested':
			'browsing/none items=ab hl=a hr=pointer dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(b)',
		'filter/move-requested':
			'browsing/none items=ab hl=b hr=keyboard dir=ltr filter=open:keyboard:ring q=- in=box hidden=c ptr=unmoved | items-unhighlighted(a), scroll-into-view(b)',
	},
	destroyed: {
		'item-registered': 'destroyed | ',
		'item-unregistered': 'destroyed | ',
		'item-unregistered/other': 'destroyed | ',
		'item-unregistered/rested': 'destroyed | ',
		opening: 'destroyed | ',
		'opening/none': 'destroyed | ',
		'popup-mounted': 'destroyed | ',
		'popup-mounted/no-direction': 'destroyed | ',
		rendered: 'destroyed | ',
		'rendered/closed': 'destroyed | ',
		'rendered/focus-inside': 'destroyed | ',
		'rendered/closed-focus-inside': 'destroyed | ',
		'rendered/unreachable': 'destroyed | ',
		'rendered/unreachable-focus-inside': 'destroyed | ',
		'key-moved': 'destroyed | ',
		'key-moved/skip-disabled': 'destroyed | ',
		'key-moved/disabled': 'destroyed | ',
		typed: 'destroyed | ',
		'typed/no-match': 'destroyed | ',
		'typed/disabled': 'destroyed | ',
		'item-focused': 'destroyed | ',
		'item-focused/rested': 'destroyed | ',
		'item-focused/highlighted': 'destroyed | ',
		'item-blurred': 'destroyed | ',
		'item-blurred/rested': 'destroyed | ',
		'item-blurred/requested': 'destroyed | ',
		'pointer-left-item': 'destroyed | ',
		'pointer-left-item/to-item': 'destroyed | ',
		'pointer-left-item/submenu-open': 'destroyed | ',
		'pointer-left-item/rested': 'destroyed | ',
		'pointer-left-item/requested': 'destroyed | ',
		'trigger-pointer-left': 'destroyed | ',
		'trigger-pointer-left/to-submenu': 'destroyed | ',
		'trigger-pointer-left/no-popup': 'destroyed | ',
		'trigger-pointer-left/reversal-closes': 'destroyed | ',
		'pointer-entered': 'destroyed | ',
		'pointer-entered/outside': 'destroyed | ',
		'pointer-entered/waits': 'destroyed | ',
		'pointer-entered/reversed': 'destroyed | ',
		'pointer-entered/reversed-to-trigger': 'destroyed | ',
		'pointer-moved': 'destroyed | ',
		'pointer-moved/outside': 'destroyed | ',
		'pointer-moved/focusable': 'destroyed | ',
		'pointer-moved/stationary': 'destroyed | ',
		'pointer-moved/reversed': 'destroyed | ',
		'popup-pointer-moved': 'destroyed | ',
		'popup-pointer-moved/beside-row': 'destroyed | ',
		'popup-pointer-moved/outside': 'destroyed | ',
		'popup-pointer-moved/reversed': 'destroyed | ',
		'popup-pointer-left': 'destroyed | ',
		'submenu-pointer-entered': 'destroyed | ',
		'submenu-pointer-entered/other-item': 'destroyed | ',
		'submenu-pointer-entered/no-item': 'destroyed | ',
		'submenu-activated': 'destroyed | ',
		'submenu-activated/by-key': 'destroyed | ',
		'submenu-entered': 'destroyed | ',
		'submenu-opened': 'destroyed | ',
		'submenu-opened/other-item': 'destroyed | ',
		'submenu-hidden': 'destroyed | ',
		'submenu-hidden/other-item': 'destroyed | ',
		'submenu-left': 'destroyed | ',
		'submenu-left/by-key': 'destroyed | ',
		'submenu-closed': 'destroyed | ',
		'submenu-closed/other-item': 'destroyed | ',
		'submenu-closed/without-focus': 'destroyed | ',
		'submenu-closed/by-key': 'destroyed | ',
		'focused-submenu-trigger-pointed': 'destroyed | ',
		'submenu-key-closed': 'destroyed | ',
		'submenu-key-closed/outside': 'destroyed | ',
		'submenu-key-closed/across': 'destroyed | ',
		'popup-unmounted': 'destroyed | ',
		'rest-elapsed': 'destroyed | ',
		'rest-elapsed/other-item': 'destroyed | ',
		'idle-elapsed': 'destroyed | ',
		opened: 'destroyed | ',
		closed: 'destroyed | ',
		hidden: 'destroyed | ',
		filter: 'destroyed | ',
		'input-rendered': 'destroyed | ',
		'input-removed': 'destroyed | ',
		'input-removed/other': 'destroyed | ',
		'focus-off-input': 'destroyed | ',
		'focus-off-input/popup-focused': 'destroyed | ',
		'focus-off-input/popup-focused-with-list': 'destroyed | ',
		'focus-off-input/pointer-moved': 'destroyed | ',
		'focus-off-input/pointer-moved-disabled': 'destroyed | ',
		'focus-off-input/parent-input-key': 'destroyed | ',
		'input-key-pressed': 'destroyed | ',
		'input-key-pressed/from-list': 'destroyed | ',
		'input-key-pressed/from-trigger': 'destroyed | ',
		'input-focus-returned': 'destroyed | ',
		'input-return-rendered': 'destroyed | ',
		'input-key-pressed/up-reannounced': 'destroyed | ',
		'input-key-pressed/down-reannounced': 'destroyed | ',
		'input-focused': 'destroyed | ',
		'item-hidden': 'destroyed | ',
		'auto-highlight-changed': 'destroyed | ',
		'items-changed': 'destroyed | ',
		'content-mutated': 'destroyed | ',
		'items-settled': 'destroyed | ',
		destroyed: 'destroyed | ',
		'rendered/auto-highlight': 'destroyed | ',
		'items-settled/auto-highlight': 'destroyed | ',
		'filter/item-changed/auto-highlight': 'destroyed | ',
		'filter/value-changed/auto-highlight': 'destroyed | ',
		'filter/input-edited/auto-highlight': 'destroyed | ',
		'item-unregistered/auto-highlight': 'destroyed | ',
		'opened/pointer': 'destroyed | ',
		'opened/program': 'destroyed | ',
		'opened/touch': 'destroyed | ',
		'opened/auto-highlight': 'destroyed | ',
		'filter/item-registered': 'destroyed | ',
		'filter/item-changed': 'destroyed | ',
		'filter/items-ordered': 'destroyed | ',
		'filter/items-input-changed': 'destroyed | ',
		'filter/group-registered': 'destroyed | ',
		'filter/group-removed': 'destroyed | ',
		'filter/matching-input-changed': 'destroyed | ',
		'filter/value-changed': 'destroyed | ',
		'filter/value-changed/empty': 'destroyed | ',
		'filter/change-accepted': 'destroyed | ',
		'filter/input-edited': 'destroyed | ',
		'filter/input-edited/composing': 'destroyed | ',
		'filter/composition-ended': 'destroyed | ',
		'input-key-pressed/up': 'destroyed | ',
		'input-key-pressed/enter': 'destroyed | ',
		'input-key-pressed/text': 'destroyed | ',
		'input-key-pressed/composing': 'destroyed | ',
		'input-key-pressed/unreachable': 'destroyed | ',
		'input-key-pressed/none-reachable': 'destroyed | ',
		'filter/input-edited/unchanged': 'destroyed | ',
		'input-focused/elsewhere': 'destroyed | ',
		'item-hidden/highlighted-by-key': 'destroyed | ',
		'filter/item-registered/hidden': 'destroyed | ',
		'filter/input-blurred': 'destroyed | ',
		'filter/input-pressed': 'destroyed | ',
		'filter/input-hovered': 'destroyed | ',
		'filter/list-pointed': 'destroyed | ',
		'filter/item-hovered': 'destroyed | ',
		'filter/item-hovered/no-hover-highlight': 'destroyed | ',
		'filter/items-left': 'destroyed | ',
		'filter/clear-pressed': 'destroyed | ',
		'filter/highlight-requested': 'destroyed | ',
		'filter/move-requested': 'destroyed | ',
	},
};

describe('menu transition table under virtual focus: every menu phase with every filter phase', () => {
	it('lists every row of the fixture and every column in every row', () => {
		expect(Object.keys(table).sort()).toEqual(Object.keys(starts).sort());
		for (const row of Object.values(table)) expect(Object.keys(row).sort()).toEqual(Object.keys(columns).sort());
	});

	it('has a row for each live menu phase with each live filter phase, and starts in the phases it names', () => {
		const pairs = Object.values(starts).map((state) => {
			if (state.kind === 'destroyed') return 'destroyed';
			return state.focus.kind === 'virtual' ? `${state.kind}/${state.focus.filter.kind}` : 'roving';
		});
		const live = ['idle', 'opening', 'browsing'].flatMap((menu) =>
			['closed', 'open', 'closing'].map((filter) => `${menu}/${filter}`),
		);
		expect([...new Set(pairs)].sort()).toEqual([...live, 'destroyed'].sort());
		for (const [row, state] of Object.entries(starts)) {
			if (state.kind === 'destroyed' || state.focus.kind === 'roving') continue;
			expect(row.split('/')[0]).toBe(state.kind);
			expect(row.split('/')).toContain(state.focus.filter.kind);
		}
	});

	it('never asks an item or the popup to take focus', () => {
		for (const cells of Object.values(table)) {
			for (const cell of Object.values(cells)) expect(cell).not.toMatch(/focus-item|focus-popup| fx=/);
		}
	});

	for (const row of Object.keys(table) as VirtualRow[]) {
		describe(row, () => {
			for (const column of Object.keys(columns) as VirtualColumn[]) {
				it(`${column} gives ${table[row][column]}`, () => {
					expect(outcomeFrom(starts[row], storedLoop(columns[column]))).toBe(table[row][column]);
				});
			}
		});
	}
});

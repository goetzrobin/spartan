import { beforeAll, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { type Column, columns, outcome, type Row, starts } from './brn-menu-table-fixture.test';

const table: { readonly [R in Row]: { readonly [C in Column]: string } } = {
	idle: {
		'item-registered': 'idle items=abcd hl=- dir=ltr | ',
		'item-unregistered': 'idle items=ab hl=- dir=ltr | ',
		'item-unregistered/other': 'idle items=ac hl=- dir=ltr | ',
		'item-unregistered/rested': 'idle items=bc hl=- dir=ltr | ',
		opening: 'opening/first items=abc hl=- dir=ltr | await-render',
		'opening/none': 'opening/none items=abc hl=- dir=ltr | await-render',
		'popup-mounted': 'opening/none items=abc hl=- dir=rtl | await-render',
		'popup-mounted/no-direction': 'opening/none items=abc hl=- dir=ltr | await-render',
		rendered: 'idle items=abc hl=- dir=ltr | ',
		'rendered/closed': 'idle items=abc hl=- dir=ltr | ',
		'rendered/unreachable': 'idle items=abc hl=- dir=ltr | ',
		'key-moved': 'idle items=abc hl=- dir=ltr | focus-item(a,browser)',
		'key-moved/skip-disabled': 'idle items=abc hl=- dir=ltr | focus-item(c,browser)',
		'key-moved/disabled': 'idle items=abc hl=- dir=ltr | ',
		typed: 'idle items=abc hl=- dir=ltr | ',
		'typed/no-match': 'idle items=abc hl=- dir=ltr | ',
		'typed/disabled': 'idle items=abc hl=- dir=ltr | ',
		'item-focused': 'idle items=abc hl=b dir=ltr | items-unhighlighted(ac)',
		'item-focused/rested': 'idle items=abc hl=a dir=ltr | items-unhighlighted(bc)',
		'item-blurred': 'idle items=abc hl=- dir=ltr | ',
		'item-blurred/rested': 'idle items=abc hl=- dir=ltr | ',
		'pointer-left-item': 'idle items=abc hl=- dir=ltr | ',
		'pointer-left-item/to-item': 'idle items=abc hl=- dir=ltr | ',
		'pointer-left-item/submenu-open': 'idle items=abc hl=- dir=ltr | ',
		'trigger-pointer-left': 'idle items=abc hl=- dir=ltr | ',
		'trigger-pointer-left/no-popup': 'idle items=abc hl=- dir=ltr | ',
		'pointer-entered': 'idle items=abc hl=- dir=ltr | ',
		'pointer-moved': 'idle items=abc hl=- dir=ltr | ',
		'pointer-entered/outside': 'idle items=abc hl=- dir=ltr | ',
		'pointer-moved/outside': 'idle items=abc hl=- dir=ltr | ',
		'popup-pointer-left': 'idle items=abc hl=- dir=ltr | ',
		'popup-unmounted': 'idle items=abc hl=- dir=ltr | ',
		'rest-elapsed': 'idle items=abc hl=- dir=ltr | ',
		'rest-elapsed/not-hovered': 'idle items=abc hl=- dir=ltr | ',
		'rest-elapsed/other-item': 'idle items=abc hl=- dir=ltr | ',
		closed: 'idle items=abc hl=- dir=ltr | ',
		destroyed: 'destroyed | ',
	},
	'opening/first': {
		'item-registered': 'opening/first items=abcd hl=- dir=ltr | ',
		'item-unregistered': 'opening/first items=ab hl=- dir=ltr | ',
		'item-unregistered/other': 'opening/first items=ac hl=- dir=ltr | ',
		'item-unregistered/rested': 'opening/first items=bc hl=- dir=ltr | ',
		opening: 'opening/first items=abc hl=- dir=ltr | await-render',
		'opening/none': 'opening/none items=abc hl=- dir=ltr | await-render',
		'popup-mounted': 'opening/first items=abc hl=- dir=rtl | await-render',
		'popup-mounted/no-direction': 'opening/first items=abc hl=- dir=ltr | await-render',
		rendered: 'browsing/none items=abc hl=- dir=ltr | focus-item(a,reveal)',
		'rendered/closed': 'idle items=abc hl=- dir=ltr | ',
		'rendered/unreachable': 'browsing/none items=abc hl=- dir=ltr | focus-popup',
		'key-moved': 'opening/first items=abc hl=- dir=ltr | focus-item(a,browser)',
		'key-moved/skip-disabled': 'opening/first items=abc hl=- dir=ltr | focus-item(c,browser)',
		'key-moved/disabled': 'opening/first items=abc hl=- dir=ltr | ',
		typed: 'opening/first items=abc hl=- dir=ltr | ',
		'typed/no-match': 'opening/first items=abc hl=- dir=ltr | ',
		'typed/disabled': 'opening/first items=abc hl=- dir=ltr | ',
		'item-focused': 'opening/first items=abc hl=b dir=ltr | items-unhighlighted(ac)',
		'item-focused/rested': 'opening/first items=abc hl=a dir=ltr | items-unhighlighted(bc)',
		'item-blurred': 'opening/first items=abc hl=- dir=ltr | ',
		'item-blurred/rested': 'opening/first items=abc hl=- dir=ltr | ',
		'pointer-left-item': 'opening/first items=abc hl=- dir=ltr | ',
		'pointer-left-item/to-item': 'opening/first items=abc hl=- dir=ltr | ',
		'pointer-left-item/submenu-open': 'opening/first items=abc hl=- dir=ltr | ',
		'trigger-pointer-left': 'opening/first items=abc hl=- dir=ltr | ',
		'trigger-pointer-left/no-popup': 'opening/first items=abc hl=- dir=ltr | ',
		'pointer-entered': 'opening/first items=abc hl=- dir=ltr | ',
		'pointer-moved': 'opening/first items=abc hl=- dir=ltr | ',
		'pointer-entered/outside': 'opening/first items=abc hl=- dir=ltr | ',
		'pointer-moved/outside': 'opening/first items=abc hl=- dir=ltr | ',
		'popup-pointer-left': 'opening/first items=abc hl=- dir=ltr | ',
		'popup-unmounted': 'opening/first items=abc hl=- dir=ltr | ',
		'rest-elapsed': 'opening/first items=abc hl=- dir=ltr | ',
		'rest-elapsed/not-hovered': 'opening/first items=abc hl=- dir=ltr | ',
		'rest-elapsed/other-item': 'opening/first items=abc hl=- dir=ltr | ',
		closed: 'idle items=abc hl=- dir=ltr | ',
		destroyed: 'destroyed | ',
	},
	'opening/last': {
		'item-registered': 'opening/last items=abcd hl=- dir=ltr | ',
		'item-unregistered': 'opening/last items=ab hl=- dir=ltr | ',
		'item-unregistered/other': 'opening/last items=ac hl=- dir=ltr | ',
		'item-unregistered/rested': 'opening/last items=bc hl=- dir=ltr | ',
		opening: 'opening/first items=abc hl=- dir=ltr | await-render',
		'opening/none': 'opening/none items=abc hl=- dir=ltr | await-render',
		'popup-mounted': 'opening/last items=abc hl=- dir=rtl | await-render',
		'popup-mounted/no-direction': 'opening/last items=abc hl=- dir=ltr | await-render',
		rendered: 'browsing/none items=abc hl=- dir=ltr | focus-item(c,reveal)',
		'rendered/closed': 'idle items=abc hl=- dir=ltr | ',
		'rendered/unreachable': 'browsing/none items=abc hl=- dir=ltr | focus-popup',
		'key-moved': 'opening/last items=abc hl=- dir=ltr | focus-item(a,browser)',
		'key-moved/skip-disabled': 'opening/last items=abc hl=- dir=ltr | focus-item(c,browser)',
		'key-moved/disabled': 'opening/last items=abc hl=- dir=ltr | ',
		typed: 'opening/last items=abc hl=- dir=ltr | ',
		'typed/no-match': 'opening/last items=abc hl=- dir=ltr | ',
		'typed/disabled': 'opening/last items=abc hl=- dir=ltr | ',
		'item-focused': 'opening/last items=abc hl=b dir=ltr | items-unhighlighted(ac)',
		'item-focused/rested': 'opening/last items=abc hl=a dir=ltr | items-unhighlighted(bc)',
		'item-blurred': 'opening/last items=abc hl=- dir=ltr | ',
		'item-blurred/rested': 'opening/last items=abc hl=- dir=ltr | ',
		'pointer-left-item': 'opening/last items=abc hl=- dir=ltr | ',
		'pointer-left-item/to-item': 'opening/last items=abc hl=- dir=ltr | ',
		'pointer-left-item/submenu-open': 'opening/last items=abc hl=- dir=ltr | ',
		'trigger-pointer-left': 'opening/last items=abc hl=- dir=ltr | ',
		'trigger-pointer-left/no-popup': 'opening/last items=abc hl=- dir=ltr | ',
		'pointer-entered': 'opening/last items=abc hl=- dir=ltr | ',
		'pointer-moved': 'opening/last items=abc hl=- dir=ltr | ',
		'pointer-entered/outside': 'opening/last items=abc hl=- dir=ltr | ',
		'pointer-moved/outside': 'opening/last items=abc hl=- dir=ltr | ',
		'popup-pointer-left': 'opening/last items=abc hl=- dir=ltr | ',
		'popup-unmounted': 'opening/last items=abc hl=- dir=ltr | ',
		'rest-elapsed': 'opening/last items=abc hl=- dir=ltr | ',
		'rest-elapsed/not-hovered': 'opening/last items=abc hl=- dir=ltr | ',
		'rest-elapsed/other-item': 'opening/last items=abc hl=- dir=ltr | ',
		closed: 'idle items=abc hl=- dir=ltr | ',
		destroyed: 'destroyed | ',
	},
	'opening/none': {
		'item-registered': 'opening/none items=abcd hl=- dir=ltr | ',
		'item-unregistered': 'opening/none items=ab hl=- dir=ltr | ',
		'item-unregistered/other': 'opening/none items=ac hl=- dir=ltr | ',
		'item-unregistered/rested': 'opening/none items=bc hl=- dir=ltr | ',
		opening: 'opening/first items=abc hl=- dir=ltr | await-render',
		'opening/none': 'opening/none items=abc hl=- dir=ltr | await-render',
		'popup-mounted': 'opening/none items=abc hl=- dir=rtl | await-render',
		'popup-mounted/no-direction': 'opening/none items=abc hl=- dir=ltr | await-render',
		rendered: 'browsing/none items=abc hl=- dir=ltr | ',
		'rendered/closed': 'idle items=abc hl=- dir=ltr | ',
		'rendered/unreachable': 'browsing/none items=abc hl=- dir=ltr | ',
		'key-moved': 'opening/none items=abc hl=- dir=ltr | focus-item(a,browser)',
		'key-moved/skip-disabled': 'opening/none items=abc hl=- dir=ltr | focus-item(c,browser)',
		'key-moved/disabled': 'opening/none items=abc hl=- dir=ltr | ',
		typed: 'opening/none items=abc hl=- dir=ltr | ',
		'typed/no-match': 'opening/none items=abc hl=- dir=ltr | ',
		'typed/disabled': 'opening/none items=abc hl=- dir=ltr | ',
		'item-focused': 'opening/none/highlighted items=abc hl=b dir=ltr | items-unhighlighted(ac)',
		'item-focused/rested': 'opening/none/highlighted items=abc hl=a dir=ltr | items-unhighlighted(bc)',
		'item-blurred': 'opening/none items=abc hl=- dir=ltr | ',
		'item-blurred/rested': 'opening/none items=abc hl=- dir=ltr | ',
		'pointer-left-item': 'opening/none items=abc hl=- dir=ltr | ',
		'pointer-left-item/to-item': 'opening/none items=abc hl=- dir=ltr | ',
		'pointer-left-item/submenu-open': 'opening/none items=abc hl=- dir=ltr | ',
		'trigger-pointer-left': 'opening/none items=abc hl=- dir=ltr | ',
		'trigger-pointer-left/no-popup': 'opening/none items=abc hl=- dir=ltr | ',
		'pointer-entered': 'opening/none items=abc hl=- dir=ltr | ',
		'pointer-moved': 'opening/none items=abc hl=- dir=ltr | ',
		'pointer-entered/outside': 'opening/none items=abc hl=- dir=ltr | ',
		'pointer-moved/outside': 'opening/none items=abc hl=- dir=ltr | ',
		'popup-pointer-left': 'opening/none items=abc hl=- dir=ltr | ',
		'popup-unmounted': 'opening/none items=abc hl=- dir=ltr | ',
		'rest-elapsed': 'opening/none items=abc hl=- dir=ltr | ',
		'rest-elapsed/not-hovered': 'opening/none items=abc hl=- dir=ltr | ',
		'rest-elapsed/other-item': 'opening/none items=abc hl=- dir=ltr | ',
		closed: 'idle items=abc hl=- dir=ltr | ',
		destroyed: 'destroyed | ',
	},
	'opening/none/highlighted': {
		'item-registered': 'opening/none/highlighted items=abcd hl=c dir=ltr | ',
		'item-unregistered': 'opening/none items=ab hl=- dir=ltr | ',
		'item-unregistered/other': 'opening/none/highlighted items=ac hl=c dir=ltr | ',
		'item-unregistered/rested': 'opening/none/highlighted items=bc hl=c dir=ltr | ',
		opening: 'opening/first items=abc hl=c dir=ltr | await-render',
		'opening/none': 'opening/none/highlighted items=abc hl=c dir=ltr | await-render',
		'popup-mounted': 'opening/none/highlighted items=abc hl=c dir=rtl | await-render',
		'popup-mounted/no-direction': 'opening/none/highlighted items=abc hl=c dir=ltr | await-render',
		rendered: 'browsing/none items=abc hl=c dir=ltr | focus-popup',
		'rendered/closed': 'idle items=abc hl=c dir=ltr | ',
		'rendered/unreachable': 'browsing/none items=abc hl=c dir=ltr | focus-popup',
		'key-moved': 'opening/none/highlighted items=abc hl=c dir=ltr | focus-item(a,browser)',
		'key-moved/skip-disabled': 'opening/none/highlighted items=abc hl=c dir=ltr | focus-item(a,browser)',
		'key-moved/disabled': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		typed: 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'typed/no-match': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'typed/disabled': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'item-focused': 'opening/none/highlighted items=abc hl=b dir=ltr | items-unhighlighted(ac)',
		'item-focused/rested': 'opening/none/highlighted items=abc hl=a dir=ltr | items-unhighlighted(bc)',
		'item-blurred': 'opening/none items=abc hl=- dir=ltr | ',
		'item-blurred/rested': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'pointer-left-item': 'opening/none/highlighted items=abc hl=c dir=ltr | focus-popup',
		'pointer-left-item/to-item': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'pointer-left-item/submenu-open': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'trigger-pointer-left': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'trigger-pointer-left/no-popup': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'pointer-entered': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'pointer-moved': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'pointer-entered/outside': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'pointer-moved/outside': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'popup-pointer-left': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'popup-unmounted': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'rest-elapsed': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'rest-elapsed/not-hovered': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		'rest-elapsed/other-item': 'opening/none/highlighted items=abc hl=c dir=ltr | ',
		closed: 'idle items=abc hl=c dir=ltr | ',
		destroyed: 'destroyed | ',
	},
	'browsing/none': {
		'item-registered': 'browsing/none items=abcd hl=c dir=ltr | ',
		'item-unregistered': 'browsing/none items=ab hl=- dir=ltr | ',
		'item-unregistered/other': 'browsing/none items=ac hl=c dir=ltr | ',
		'item-unregistered/rested': 'browsing/none items=bc hl=c dir=ltr | ',
		opening: 'opening/first items=abc hl=c dir=ltr | await-render',
		'opening/none': 'opening/none/highlighted items=abc hl=c dir=ltr | await-render',
		'popup-mounted': 'opening/none/highlighted items=abc hl=c dir=rtl | await-render',
		'popup-mounted/no-direction': 'opening/none/highlighted items=abc hl=c dir=ltr | await-render',
		rendered: 'browsing/none items=abc hl=c dir=ltr | ',
		'rendered/closed': 'browsing/none items=abc hl=c dir=ltr | ',
		'rendered/unreachable': 'browsing/none items=abc hl=c dir=ltr | ',
		'key-moved': 'browsing/none items=abc hl=c dir=ltr | focus-item(a,browser)',
		'key-moved/skip-disabled': 'browsing/none items=abc hl=c dir=ltr | focus-item(a,browser)',
		'key-moved/disabled': 'browsing/none items=abc hl=c dir=ltr | ',
		typed: 'browsing/none items=abc hl=c dir=ltr | focus-item(b,browser)',
		'typed/no-match': 'browsing/none items=abc hl=c dir=ltr | ',
		'typed/disabled': 'browsing/none items=abc hl=c dir=ltr | ',
		'item-focused': 'browsing/none items=abc hl=b dir=ltr | items-unhighlighted(ac)',
		'item-focused/rested': 'browsing/none items=abc hl=a dir=ltr | items-unhighlighted(bc)',
		'item-blurred': 'browsing/none items=abc hl=- dir=ltr | ',
		'item-blurred/rested': 'browsing/none items=abc hl=c dir=ltr | ',
		'pointer-left-item': 'browsing/none items=abc hl=c dir=ltr | focus-popup',
		'pointer-left-item/to-item': 'browsing/none items=abc hl=c dir=ltr | ',
		'pointer-left-item/submenu-open': 'browsing/none items=abc hl=c dir=ltr | ',
		'trigger-pointer-left': 'browsing/armed items=abc hl=c dir=ltr | ',
		'trigger-pointer-left/no-popup': 'browsing/none items=abc hl=c dir=ltr | ',
		'pointer-entered': 'browsing/none items=abc hl=c dir=ltr | ',
		'pointer-moved': 'browsing/none items=abc hl=c dir=ltr | ',
		'pointer-entered/outside': 'browsing/none items=abc hl=c dir=ltr | ',
		'pointer-moved/outside': 'browsing/none items=abc hl=c dir=ltr | ',
		'popup-pointer-left': 'browsing/none items=abc hl=c dir=ltr | ',
		'popup-unmounted': 'browsing/none items=abc hl=c dir=ltr | ',
		'rest-elapsed': 'browsing/none items=abc hl=c dir=ltr | ',
		'rest-elapsed/not-hovered': 'browsing/none items=abc hl=c dir=ltr | ',
		'rest-elapsed/other-item': 'browsing/none items=abc hl=c dir=ltr | ',
		closed: 'idle items=abc hl=c dir=ltr | ',
		destroyed: 'destroyed | ',
	},
	'browsing/armed': {
		'item-registered': 'browsing/armed items=abcd hl=c dir=ltr | ',
		'item-unregistered': 'browsing/armed items=ab hl=- dir=ltr | ',
		'item-unregistered/other': 'browsing/armed items=ac hl=c dir=ltr | ',
		'item-unregistered/rested': 'browsing/armed items=bc hl=c dir=ltr | ',
		opening: 'opening/first items=abc hl=c dir=ltr | await-render',
		'opening/none': 'opening/none/highlighted items=abc hl=c dir=ltr | await-render',
		'popup-mounted': 'opening/none/highlighted items=abc hl=c dir=rtl | await-render',
		'popup-mounted/no-direction': 'opening/none/highlighted items=abc hl=c dir=ltr | await-render',
		rendered: 'browsing/armed items=abc hl=c dir=ltr | ',
		'rendered/closed': 'browsing/armed items=abc hl=c dir=ltr | ',
		'rendered/unreachable': 'browsing/armed items=abc hl=c dir=ltr | ',
		'key-moved': 'browsing/armed items=abc hl=c dir=ltr | focus-item(a,browser)',
		'key-moved/skip-disabled': 'browsing/armed items=abc hl=c dir=ltr | focus-item(a,browser)',
		'key-moved/disabled': 'browsing/armed items=abc hl=c dir=ltr | ',
		typed: 'browsing/armed items=abc hl=c dir=ltr | focus-item(b,browser)',
		'typed/no-match': 'browsing/armed items=abc hl=c dir=ltr | ',
		'typed/disabled': 'browsing/armed items=abc hl=c dir=ltr | ',
		'item-focused': 'browsing/armed items=abc hl=b dir=ltr | items-unhighlighted(ac)',
		'item-focused/rested': 'browsing/armed items=abc hl=a dir=ltr | items-unhighlighted(bc)',
		'item-blurred': 'browsing/armed items=abc hl=- dir=ltr | ',
		'item-blurred/rested': 'browsing/armed items=abc hl=c dir=ltr | ',
		'pointer-left-item': 'browsing/armed items=abc hl=c dir=ltr | focus-popup',
		'pointer-left-item/to-item': 'browsing/armed items=abc hl=c dir=ltr | ',
		'pointer-left-item/submenu-open': 'browsing/armed items=abc hl=c dir=ltr | ',
		'trigger-pointer-left': 'browsing/armed items=abc hl=c dir=ltr | ',
		'trigger-pointer-left/no-popup': 'browsing/none items=abc hl=c dir=ltr | ',
		'pointer-entered': 'browsing/resting items=abc hl=c dir=ltr | start-timer(grace-rest,b,100) | blocked',
		'pointer-moved': 'browsing/resting items=abc hl=c dir=ltr | start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/outside': 'browsing/none items=abc hl=c dir=ltr | ',
		'pointer-moved/outside': 'browsing/none items=abc hl=c dir=ltr | ',
		'popup-pointer-left': 'browsing/none items=abc hl=c dir=ltr | ',
		'popup-unmounted': 'browsing/none items=abc hl=c dir=ltr | ',
		'rest-elapsed': 'browsing/armed items=abc hl=c dir=ltr | ',
		'rest-elapsed/not-hovered': 'browsing/armed items=abc hl=c dir=ltr | ',
		'rest-elapsed/other-item': 'browsing/armed items=abc hl=c dir=ltr | ',
		closed: 'idle items=abc hl=c dir=ltr | ',
		destroyed: 'destroyed | ',
	},
	'browsing/resting': {
		'item-registered': 'browsing/resting items=abcd hl=c dir=ltr | ',
		'item-unregistered': 'browsing/resting items=ab hl=- dir=ltr | ',
		'item-unregistered/other': 'browsing/resting items=ac hl=c dir=ltr | ',
		'item-unregistered/rested': 'browsing/resting items=bc hl=c dir=ltr | ',
		opening: 'opening/first items=abc hl=c dir=ltr | cancel-timer(grace-rest), await-render',
		'opening/none': 'opening/none/highlighted items=abc hl=c dir=ltr | cancel-timer(grace-rest), await-render',
		'popup-mounted': 'opening/none/highlighted items=abc hl=c dir=rtl | cancel-timer(grace-rest), await-render',
		'popup-mounted/no-direction':
			'opening/none/highlighted items=abc hl=c dir=ltr | cancel-timer(grace-rest), await-render',
		rendered: 'browsing/resting items=abc hl=c dir=ltr | ',
		'rendered/closed': 'browsing/resting items=abc hl=c dir=ltr | ',
		'rendered/unreachable': 'browsing/resting items=abc hl=c dir=ltr | ',
		'key-moved': 'browsing/resting items=abc hl=c dir=ltr | focus-item(a,browser)',
		'key-moved/skip-disabled': 'browsing/resting items=abc hl=c dir=ltr | focus-item(a,browser)',
		'key-moved/disabled': 'browsing/resting items=abc hl=c dir=ltr | ',
		typed: 'browsing/resting items=abc hl=c dir=ltr | focus-item(b,browser)',
		'typed/no-match': 'browsing/resting items=abc hl=c dir=ltr | ',
		'typed/disabled': 'browsing/resting items=abc hl=c dir=ltr | ',
		'item-focused': 'browsing/resting items=abc hl=b dir=ltr | items-unhighlighted(ac)',
		'item-focused/rested': 'browsing/resting items=abc hl=a dir=ltr | items-unhighlighted(bc)',
		'item-blurred': 'browsing/resting items=abc hl=- dir=ltr | ',
		'item-blurred/rested': 'browsing/resting items=abc hl=c dir=ltr | ',
		'pointer-left-item': 'browsing/resting items=abc hl=c dir=ltr | focus-popup',
		'pointer-left-item/to-item': 'browsing/resting items=abc hl=c dir=ltr | ',
		'pointer-left-item/submenu-open': 'browsing/resting items=abc hl=c dir=ltr | ',
		'trigger-pointer-left': 'browsing/armed items=abc hl=c dir=ltr | cancel-timer(grace-rest)',
		'trigger-pointer-left/no-popup': 'browsing/none items=abc hl=c dir=ltr | cancel-timer(grace-rest)',
		'pointer-entered':
			'browsing/resting items=abc hl=c dir=ltr | cancel-timer(grace-rest), start-timer(grace-rest,b,100) | blocked',
		'pointer-moved':
			'browsing/resting items=abc hl=c dir=ltr | cancel-timer(grace-rest), start-timer(grace-rest,b,100) | blocked',
		'pointer-entered/outside': 'browsing/none items=abc hl=c dir=ltr | cancel-timer(grace-rest)',
		'pointer-moved/outside': 'browsing/none items=abc hl=c dir=ltr | cancel-timer(grace-rest)',
		'popup-pointer-left': 'browsing/none items=abc hl=c dir=ltr | cancel-timer(grace-rest)',
		'popup-unmounted': 'browsing/none items=abc hl=c dir=ltr | cancel-timer(grace-rest)',
		'rest-elapsed': 'browsing/none items=abc hl=c dir=ltr | focus-item(a,none), item-rested(a)',
		'rest-elapsed/not-hovered': 'browsing/none items=abc hl=c dir=ltr | ',
		'rest-elapsed/other-item': 'browsing/resting items=abc hl=c dir=ltr | ',
		closed: 'idle items=abc hl=c dir=ltr | cancel-timer(grace-rest)',
		destroyed: 'destroyed | cancel-timer(grace-rest)',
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
		'rendered/unreachable': 'destroyed | ',
		'key-moved': 'destroyed | ',
		'key-moved/skip-disabled': 'destroyed | ',
		'key-moved/disabled': 'destroyed | ',
		typed: 'destroyed | ',
		'typed/no-match': 'destroyed | ',
		'typed/disabled': 'destroyed | ',
		'item-focused': 'destroyed | ',
		'item-focused/rested': 'destroyed | ',
		'item-blurred': 'destroyed | ',
		'item-blurred/rested': 'destroyed | ',
		'pointer-left-item': 'destroyed | ',
		'pointer-left-item/to-item': 'destroyed | ',
		'pointer-left-item/submenu-open': 'destroyed | ',
		'trigger-pointer-left': 'destroyed | ',
		'trigger-pointer-left/no-popup': 'destroyed | ',
		'pointer-entered': 'destroyed | ',
		'pointer-moved': 'destroyed | ',
		'pointer-entered/outside': 'destroyed | ',
		'pointer-moved/outside': 'destroyed | ',
		'popup-pointer-left': 'destroyed | ',
		'popup-unmounted': 'destroyed | ',
		'rest-elapsed': 'destroyed | ',
		'rest-elapsed/not-hovered': 'destroyed | ',
		'rest-elapsed/other-item': 'destroyed | ',
		closed: 'destroyed | ',
		destroyed: 'destroyed | ',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-menu-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function literals(source: string, union: string): string[] {
	const line = new RegExp(`export type ${union} = ([^;]+);`).exec(source);
	if (line === null) throw new Error(`${union} is not declared`);
	return [...(line[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1] ?? '').sort();
}

const segment = (row: string, index: number): string => row.split('/')[index] ?? '';

describe('menu transition table', () => {
	let stateKinds: string[] = [];
	let graceKinds: string[] = [];
	let eventTypes: string[] = [];
	let edges: string[] = [];

	beforeAll(async () => {
		const source = await commands.readFile('menu-next/src/lib/model/brn-menu-model.ts');
		stateKinds = declared(source, 'BrnMenuState', 'kind');
		graceKinds = declared(source, 'BrnMenuGrace', 'kind');
		eventTypes = declared(source, 'BrnMenuEvent', 'type');
		edges = literals(await commands.readFile('menu-next/src/lib/model/brn-menu-navigation.ts'), 'BrnMenuEdge');
	});

	it('has a row for every state kind declared in BrnMenuState, and no other row', () => {
		expect(stateKinds).toEqual(['browsing', 'destroyed', 'idle', 'opening']);
		expect([...new Set(Object.keys(table).map((row) => segment(row, 0)))].sort()).toEqual(stateKinds);
	});

	it('has an opening row for every BrnMenuPending and a browsing row for every grace kind', () => {
		const rows = Object.keys(table);
		const pending = ['none', ...edges].sort();
		const opening = rows.filter((row) => row.startsWith('opening/')).map((row) => segment(row, 1));
		expect([...new Set(opening)].sort()).toEqual(pending);
		const browsing = rows.filter((row) => row.startsWith('browsing/')).map((row) => segment(row, 1));
		expect(graceKinds).toEqual(['armed', 'none', 'resting']);
		expect([...new Set(browsing)].sort()).toEqual(graceKinds);
	});

	it('has a column for every event type declared in BrnMenuEvent, and no other column', () => {
		expect([...new Set(Object.keys(columns).map((column) => segment(column, 0)))].sort()).toEqual(eventTypes);
		expect(eventTypes.length).toBe(18);
	});

	it('lists every row of the fixture and every column in every row', () => {
		expect(Object.keys(table).sort()).toEqual(Object.keys(starts).sort());
		for (const row of Object.values(table)) expect(Object.keys(row).sort()).toEqual(Object.keys(columns).sort());
	});

	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(columns) as Column[]) {
				it(`${column} gives ${table[row][column]}`, () => {
					expect(outcome(row, column)).toBe(table[row][column]);
				});
			}
		});
	}
});

import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { brnRadioWaitEnded, nextBrnRadioState } from './brn-radio-steps';
import {
	CHANGE,
	radioColumns,
	radioOutcomeOf,
	radioStarts,
	type RadioColumn,
	type RadioRow,
} from './brn-radio-table-fixture.test';

const table: Record<RadioRow, Record<RadioColumn, string>> = {
	configuring: {
		initialised: 'checked | accepted | {"kind":"checked"} | []',
		'initialised/unchecked': 'unchecked | accepted | {"disabled":true,"kind":"unchecked"} | []',
		'display-changed': 'checked | accepted | {"kind":"checked"} | []',
		'display-changed/unchecked': 'unchecked | accepted | {"kind":"unchecked"} | []',
		'display-changed/disabled': 'checked | accepted | {"disabled":true,"kind":"checked"} | []',
		'button-attached': 'configuring | accepted | {"buttons":["other-knob"]} | []',
		'button-attached/known': 'configuring | accepted | {"buttons":["knob"]} | []',
		'button-detached': 'configuring | ignored | {} | []',
		'button-detached/unknown': 'configuring | ignored | {} | []',
		'indicator-attached': 'configuring | accepted | {"indicators":["ring"]} | []',
		'indicator-attached/known': 'configuring | accepted | {"indicators":["dot"]} | []',
		'indicator-detached': 'configuring | ignored | {} | []',
		'indicator-detached/unknown': 'configuring | ignored | {} | []',
		'presence-attached': 'configuring | accepted | {"presences":[{"presence":"other-slot","keepMounted":false}]} | []',
		'presence-attached/known': 'configuring | accepted | {"presences":[{"presence":"slot","keepMounted":false}]} | []',
		'presence-attached/keep-mounted':
			'configuring | accepted | {"presences":[{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'configuring | ignored | {} | []',
		'presence-detached/unknown': 'configuring | ignored | {} | []',
		'keep-mounted-input-changed': 'configuring | ignored | {} | []',
		'keep-mounted-input-changed/off': 'configuring | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'configuring | ignored | {} | []',
		'wait-ended/frame': 'configuring | ignored | {} | []',
		'wait-ended/animations': 'configuring | ignored | {} | []',
		'wait-ended/stale': 'configuring | ignored | {} | []',
		'id-changed': 'configuring | ignored | {} | []',
		'item-disabled-changed': 'configuring | accepted | {"itemDisabled":true} | []',
		'item-disabled-changed/off': 'configuring | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'configuring/parts': {
		initialised:
			'checked | accepted | {"kind":"checked"} | [{"type":"mount-indicator","presence":"slot"},{"type":"sync-button","button":"knob","checked":true,"disabled":false}]',
		'initialised/unchecked':
			'unchecked | accepted | {"disabled":true,"kind":"unchecked"} | [{"type":"sync-button","button":"knob","checked":false,"disabled":true}]',
		'display-changed':
			'checked | accepted | {"kind":"checked"} | [{"type":"mount-indicator","presence":"slot"},{"type":"sync-button","button":"knob","checked":true,"disabled":false}]',
		'display-changed/unchecked':
			'unchecked | accepted | {"kind":"unchecked"} | [{"type":"sync-button","button":"knob","checked":false,"disabled":false}]',
		'display-changed/disabled':
			'checked | accepted | {"disabled":true,"kind":"checked"} | [{"type":"mount-indicator","presence":"slot"},{"type":"sync-button","button":"knob","checked":true,"disabled":true}]',
		'button-attached': 'configuring | accepted | {"buttons":["knob","other-knob"]} | []',
		'button-attached/known': 'configuring | ignored | {} | []',
		'button-detached': 'configuring | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'configuring | ignored | {} | []',
		'indicator-attached': 'configuring | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'configuring | ignored | {} | []',
		'indicator-detached': 'configuring | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'configuring | ignored | {} | []',
		'presence-attached':
			'configuring | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":false}]} | []',
		'presence-attached/known': 'configuring | ignored | {} | []',
		'presence-attached/keep-mounted':
			'configuring | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'configuring | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'configuring | ignored | {} | []',
		'keep-mounted-input-changed':
			'configuring | accepted | {"presences":[{"presence":"slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"slot"}]',
		'keep-mounted-input-changed/off': 'configuring | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'configuring | ignored | {} | []',
		'wait-ended/frame': 'configuring | ignored | {} | []',
		'wait-ended/animations': 'configuring | ignored | {} | []',
		'wait-ended/stale': 'configuring | ignored | {} | []',
		'id-changed': 'configuring | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed': 'configuring | accepted | {"itemDisabled":true} | []',
		'item-disabled-changed/off': 'configuring | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'configuring/keep-mounted': {
		initialised:
			'checked | accepted | {"kind":"checked"} | [{"type":"sync-button","button":"knob","checked":true,"disabled":false}]',
		'initialised/unchecked':
			'unchecked | accepted | {"disabled":true,"kind":"unchecked"} | [{"type":"sync-button","button":"knob","checked":false,"disabled":true}]',
		'display-changed':
			'checked | accepted | {"kind":"checked"} | [{"type":"sync-button","button":"knob","checked":true,"disabled":false}]',
		'display-changed/unchecked':
			'unchecked | accepted | {"kind":"unchecked"} | [{"type":"sync-button","button":"knob","checked":false,"disabled":false}]',
		'display-changed/disabled':
			'checked | accepted | {"disabled":true,"kind":"checked"} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true}]',
		'button-attached': 'configuring | accepted | {"buttons":["knob","other-knob"]} | []',
		'button-attached/known': 'configuring | ignored | {} | []',
		'button-detached': 'configuring | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'configuring | ignored | {} | []',
		'indicator-attached': 'configuring | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'configuring | ignored | {} | []',
		'indicator-detached': 'configuring | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'configuring | ignored | {} | []',
		'presence-attached':
			'configuring | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":false}]} | []',
		'presence-attached/known': 'configuring | ignored | {} | []',
		'presence-attached/keep-mounted':
			'configuring | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'configuring | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'configuring | ignored | {} | []',
		'keep-mounted-input-changed': 'configuring | ignored | {} | []',
		'keep-mounted-input-changed/off':
			'configuring | accepted | {"presences":[{"presence":"slot","keepMounted":false}]} | [{"type":"unmount-indicator","presence":"slot"}]',
		'keep-mounted-input-changed/unknown': 'configuring | ignored | {} | []',
		'wait-ended/frame': 'configuring | ignored | {} | []',
		'wait-ended/animations': 'configuring | ignored | {} | []',
		'wait-ended/stale': 'configuring | ignored | {} | []',
		'id-changed': 'configuring | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed': 'configuring | accepted | {"itemDisabled":true} | []',
		'item-disabled-changed/off': 'configuring | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	unchecked: {
		initialised: 'unchecked | ignored | {} | []',
		'initialised/unchecked': 'unchecked | ignored | {} | []',
		'display-changed':
			'entering | accepted | {"change":4,"kind":"entering"} | [{"type":"mount-indicator","presence":"slot"},{"type":"await-frame","wait":{"kind":"frame","change":4}},{"type":"sync-button","button":"knob","checked":true,"disabled":false}]',
		'display-changed/unchecked': 'unchecked | ignored | {} | []',
		'display-changed/disabled':
			'entering | accepted | {"change":4,"disabled":true,"kind":"entering"} | [{"type":"mount-indicator","presence":"slot"},{"type":"await-frame","wait":{"kind":"frame","change":4}},{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'button-attached':
			'unchecked | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":false,"disabled":false}]',
		'button-attached/known': 'unchecked | ignored | {} | []',
		'button-detached': 'unchecked | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'unchecked | ignored | {} | []',
		'indicator-attached': 'unchecked | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'unchecked | ignored | {} | []',
		'indicator-detached': 'unchecked | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'unchecked | ignored | {} | []',
		'presence-attached':
			'unchecked | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":false}]} | []',
		'presence-attached/known': 'unchecked | ignored | {} | []',
		'presence-attached/keep-mounted':
			'unchecked | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'unchecked | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'unchecked | ignored | {} | []',
		'keep-mounted-input-changed':
			'unchecked | accepted | {"presences":[{"presence":"slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"slot"}]',
		'keep-mounted-input-changed/off': 'unchecked | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'unchecked | ignored | {} | []',
		'wait-ended/frame': 'unchecked | ignored | {} | []',
		'wait-ended/animations': 'unchecked | ignored | {} | []',
		'wait-ended/stale': 'unchecked | ignored | {} | []',
		'id-changed': 'unchecked | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed':
			'unchecked | accepted | {"itemDisabled":true} | [{"type":"sync-button","button":"knob","checked":false,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'item-disabled-changed/off': 'unchecked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'unchecked/keep-mounted': {
		initialised: 'unchecked | ignored | {} | []',
		'initialised/unchecked': 'unchecked | ignored | {} | []',
		'display-changed':
			'entering | accepted | {"change":4,"kind":"entering"} | [{"type":"await-frame","wait":{"kind":"frame","change":4}},{"type":"sync-button","button":"knob","checked":true,"disabled":false}]',
		'display-changed/unchecked': 'unchecked | ignored | {} | []',
		'display-changed/disabled':
			'entering | accepted | {"change":4,"disabled":true,"kind":"entering"} | [{"type":"await-frame","wait":{"kind":"frame","change":4}},{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'button-attached':
			'unchecked | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":false,"disabled":false}]',
		'button-attached/known': 'unchecked | ignored | {} | []',
		'button-detached': 'unchecked | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'unchecked | ignored | {} | []',
		'indicator-attached': 'unchecked | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'unchecked | ignored | {} | []',
		'indicator-detached': 'unchecked | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'unchecked | ignored | {} | []',
		'presence-attached':
			'unchecked | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":false}]} | []',
		'presence-attached/known': 'unchecked | ignored | {} | []',
		'presence-attached/keep-mounted':
			'unchecked | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'unchecked | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'unchecked | ignored | {} | []',
		'keep-mounted-input-changed': 'unchecked | ignored | {} | []',
		'keep-mounted-input-changed/off':
			'unchecked | accepted | {"presences":[{"presence":"slot","keepMounted":false}]} | [{"type":"unmount-indicator","presence":"slot"}]',
		'keep-mounted-input-changed/unknown': 'unchecked | ignored | {} | []',
		'wait-ended/frame': 'unchecked | ignored | {} | []',
		'wait-ended/animations': 'unchecked | ignored | {} | []',
		'wait-ended/stale': 'unchecked | ignored | {} | []',
		'id-changed': 'unchecked | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed':
			'unchecked | accepted | {"itemDisabled":true} | [{"type":"sync-button","button":"knob","checked":false,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'item-disabled-changed/off': 'unchecked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	entering: {
		initialised: 'entering | ignored | {} | []',
		'initialised/unchecked': 'entering | ignored | {} | []',
		'display-changed': 'entering | ignored | {} | []',
		'display-changed/unchecked':
			'leaving | accepted | {"change":4,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":"dot"},{"type":"sync-button","button":"knob","checked":false,"disabled":false}]',
		'display-changed/disabled':
			'entering | accepted | {"disabled":true} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'button-attached':
			'entering | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":true,"disabled":false}]',
		'button-attached/known': 'entering | ignored | {} | []',
		'button-detached': 'entering | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'entering | ignored | {} | []',
		'indicator-attached': 'entering | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'entering | ignored | {} | []',
		'indicator-detached': 'entering | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'entering | ignored | {} | []',
		'presence-attached':
			'entering | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'entering | ignored | {} | []',
		'presence-attached/keep-mounted':
			'entering | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'entering | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'entering | ignored | {} | []',
		'keep-mounted-input-changed': 'entering | accepted | {"presences":[{"presence":"slot","keepMounted":true}]} | []',
		'keep-mounted-input-changed/off': 'entering | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'entering | ignored | {} | []',
		'wait-ended/frame': 'checked | accepted | {"kind":"checked"} | []',
		'wait-ended/animations': 'entering | ignored | {} | []',
		'wait-ended/stale': 'entering | ignored | {} | []',
		'id-changed': 'entering | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed':
			'entering | accepted | {"itemDisabled":true} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'item-disabled-changed/off': 'entering | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'entering/keep-mounted': {
		initialised: 'entering | ignored | {} | []',
		'initialised/unchecked': 'entering | ignored | {} | []',
		'display-changed': 'entering | ignored | {} | []',
		'display-changed/unchecked':
			'leaving | accepted | {"change":4,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":"dot"},{"type":"sync-button","button":"knob","checked":false,"disabled":false}]',
		'display-changed/disabled':
			'entering | accepted | {"disabled":true} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'button-attached':
			'entering | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":true,"disabled":false}]',
		'button-attached/known': 'entering | ignored | {} | []',
		'button-detached': 'entering | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'entering | ignored | {} | []',
		'indicator-attached': 'entering | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'entering | ignored | {} | []',
		'indicator-detached': 'entering | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'entering | ignored | {} | []',
		'presence-attached':
			'entering | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'entering | ignored | {} | []',
		'presence-attached/keep-mounted':
			'entering | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'entering | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'entering | ignored | {} | []',
		'keep-mounted-input-changed': 'entering | ignored | {} | []',
		'keep-mounted-input-changed/off':
			'entering | accepted | {"presences":[{"presence":"slot","keepMounted":false}]} | []',
		'keep-mounted-input-changed/unknown': 'entering | ignored | {} | []',
		'wait-ended/frame': 'checked | accepted | {"kind":"checked"} | []',
		'wait-ended/animations': 'entering | ignored | {} | []',
		'wait-ended/stale': 'entering | ignored | {} | []',
		'id-changed': 'entering | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed':
			'entering | accepted | {"itemDisabled":true} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'item-disabled-changed/off': 'entering | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	checked: {
		initialised: 'checked | ignored | {} | []',
		'initialised/unchecked': 'checked | ignored | {} | []',
		'display-changed': 'checked | ignored | {} | []',
		'display-changed/unchecked':
			'leaving | accepted | {"change":4,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":"dot"},{"type":"sync-button","button":"knob","checked":false,"disabled":false}]',
		'display-changed/disabled':
			'checked | accepted | {"disabled":true} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'button-attached':
			'checked | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":true,"disabled":false}]',
		'button-attached/known': 'checked | ignored | {} | []',
		'button-detached': 'checked | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'checked | ignored | {} | []',
		'indicator-attached': 'checked | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'checked | ignored | {} | []',
		'indicator-detached': 'checked | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'checked | ignored | {} | []',
		'presence-attached':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'checked | ignored | {} | []',
		'presence-attached/keep-mounted':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'checked | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'checked | ignored | {} | []',
		'keep-mounted-input-changed': 'checked | accepted | {"presences":[{"presence":"slot","keepMounted":true}]} | []',
		'keep-mounted-input-changed/off': 'checked | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'checked | ignored | {} | []',
		'wait-ended/frame': 'checked | ignored | {} | []',
		'wait-ended/animations': 'checked | ignored | {} | []',
		'wait-ended/stale': 'checked | ignored | {} | []',
		'id-changed': 'checked | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed':
			'checked | accepted | {"itemDisabled":true} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'item-disabled-changed/off': 'checked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'checked/keep-mounted': {
		initialised: 'checked | ignored | {} | []',
		'initialised/unchecked': 'checked | ignored | {} | []',
		'display-changed': 'checked | ignored | {} | []',
		'display-changed/unchecked':
			'leaving | accepted | {"change":4,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":"dot"},{"type":"sync-button","button":"knob","checked":false,"disabled":false}]',
		'display-changed/disabled':
			'checked | accepted | {"disabled":true} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'button-attached':
			'checked | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":true,"disabled":false}]',
		'button-attached/known': 'checked | ignored | {} | []',
		'button-detached': 'checked | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'checked | ignored | {} | []',
		'indicator-attached': 'checked | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'checked | ignored | {} | []',
		'indicator-detached': 'checked | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'checked | ignored | {} | []',
		'presence-attached':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'checked | ignored | {} | []',
		'presence-attached/keep-mounted':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'checked | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'checked | ignored | {} | []',
		'keep-mounted-input-changed': 'checked | ignored | {} | []',
		'keep-mounted-input-changed/off':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":false}]} | []',
		'keep-mounted-input-changed/unknown': 'checked | ignored | {} | []',
		'wait-ended/frame': 'checked | ignored | {} | []',
		'wait-ended/animations': 'checked | ignored | {} | []',
		'wait-ended/stale': 'checked | ignored | {} | []',
		'id-changed': 'checked | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed':
			'checked | accepted | {"itemDisabled":true} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'item-disabled-changed/off': 'checked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'checked/bare': {
		initialised: 'checked | ignored | {} | []',
		'initialised/unchecked': 'checked | ignored | {} | []',
		'display-changed': 'checked | ignored | {} | []',
		'display-changed/unchecked':
			'leaving | accepted | {"change":4,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":null}]',
		'display-changed/disabled':
			'checked | accepted | {"disabled":true} | [{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'button-attached':
			'checked | accepted | {"buttons":["other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":true,"disabled":false}]',
		'button-attached/known':
			'checked | accepted | {"buttons":["knob"]} | [{"type":"sync-button","button":"knob","checked":true,"disabled":false}]',
		'button-detached': 'checked | ignored | {} | []',
		'button-detached/unknown': 'checked | ignored | {} | []',
		'indicator-attached': 'checked | accepted | {"indicators":["ring"]} | []',
		'indicator-attached/known': 'checked | accepted | {"indicators":["dot"]} | []',
		'indicator-detached': 'checked | ignored | {} | []',
		'indicator-detached/unknown': 'checked | ignored | {} | []',
		'presence-attached':
			'checked | accepted | {"presences":[{"presence":"other-slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"slot"}]',
		'presence-attached/keep-mounted':
			'checked | accepted | {"presences":[{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'checked | ignored | {} | []',
		'presence-detached/unknown': 'checked | ignored | {} | []',
		'keep-mounted-input-changed': 'checked | ignored | {} | []',
		'keep-mounted-input-changed/off': 'checked | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'checked | ignored | {} | []',
		'wait-ended/frame': 'checked | ignored | {} | []',
		'wait-ended/animations': 'checked | ignored | {} | []',
		'wait-ended/stale': 'checked | ignored | {} | []',
		'id-changed': 'checked | ignored | {} | []',
		'item-disabled-changed':
			'checked | accepted | {"itemDisabled":true} | [{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'item-disabled-changed/off': 'checked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'checked/disabled': {
		initialised: 'checked | ignored | {} | []',
		'initialised/unchecked': 'checked | ignored | {} | []',
		'display-changed':
			'checked | accepted | {"disabled":false} | [{"type":"sync-button","button":"knob","checked":true,"disabled":false},{"type":"sync-tab-stop"}]',
		'display-changed/unchecked':
			'leaving | accepted | {"change":4,"disabled":false,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":"dot"},{"type":"sync-button","button":"knob","checked":false,"disabled":false},{"type":"sync-tab-stop"}]',
		'display-changed/disabled': 'checked | ignored | {} | []',
		'button-attached':
			'checked | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":true,"disabled":true}]',
		'button-attached/known': 'checked | ignored | {} | []',
		'button-detached': 'checked | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'checked | ignored | {} | []',
		'indicator-attached': 'checked | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'checked | ignored | {} | []',
		'indicator-detached': 'checked | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'checked | ignored | {} | []',
		'presence-attached':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'checked | ignored | {} | []',
		'presence-attached/keep-mounted':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'checked | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'checked | ignored | {} | []',
		'keep-mounted-input-changed': 'checked | accepted | {"presences":[{"presence":"slot","keepMounted":true}]} | []',
		'keep-mounted-input-changed/off': 'checked | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'checked | ignored | {} | []',
		'wait-ended/frame': 'checked | ignored | {} | []',
		'wait-ended/animations': 'checked | ignored | {} | []',
		'wait-ended/stale': 'checked | ignored | {} | []',
		'id-changed': 'checked | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed': 'checked | accepted | {"itemDisabled":true} | []',
		'item-disabled-changed/off': 'checked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'checked/item-disabled': {
		initialised: 'checked | ignored | {} | []',
		'initialised/unchecked': 'checked | ignored | {} | []',
		'display-changed': 'checked | ignored | {} | []',
		'display-changed/unchecked':
			'leaving | accepted | {"change":4,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":"dot"},{"type":"sync-button","button":"knob","checked":false,"disabled":true}]',
		'display-changed/disabled': 'checked | accepted | {"disabled":true} | []',
		'button-attached':
			'checked | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":true,"disabled":true}]',
		'button-attached/known': 'checked | ignored | {} | []',
		'button-detached': 'checked | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'checked | ignored | {} | []',
		'indicator-attached': 'checked | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'checked | ignored | {} | []',
		'indicator-detached': 'checked | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'checked | ignored | {} | []',
		'presence-attached':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'checked | ignored | {} | []',
		'presence-attached/keep-mounted':
			'checked | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'checked | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'checked | ignored | {} | []',
		'keep-mounted-input-changed': 'checked | accepted | {"presences":[{"presence":"slot","keepMounted":true}]} | []',
		'keep-mounted-input-changed/off': 'checked | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'checked | ignored | {} | []',
		'wait-ended/frame': 'checked | ignored | {} | []',
		'wait-ended/animations': 'checked | ignored | {} | []',
		'wait-ended/stale': 'checked | ignored | {} | []',
		'id-changed': 'checked | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed': 'checked | ignored | {} | []',
		'item-disabled-changed/off':
			'checked | accepted | {"itemDisabled":false} | [{"type":"sync-button","button":"knob","checked":true,"disabled":false},{"type":"sync-tab-stop"}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	leaving: {
		initialised: 'leaving | ignored | {} | []',
		'initialised/unchecked': 'leaving | ignored | {} | []',
		'display-changed':
			'checked | accepted | {"change":4,"kind":"checked"} | [{"type":"sync-button","button":"knob","checked":true,"disabled":false}]',
		'display-changed/unchecked': 'leaving | ignored | {} | []',
		'display-changed/disabled':
			'checked | accepted | {"change":4,"disabled":true,"kind":"checked"} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'button-attached':
			'leaving | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":false,"disabled":false}]',
		'button-attached/known': 'leaving | ignored | {} | []',
		'button-detached': 'leaving | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'leaving | ignored | {} | []',
		'indicator-attached': 'leaving | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'leaving | ignored | {} | []',
		'indicator-detached': 'leaving | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'leaving | ignored | {} | []',
		'presence-attached':
			'leaving | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'leaving | ignored | {} | []',
		'presence-attached/keep-mounted':
			'leaving | accepted | {"presences":[{"presence":"slot","keepMounted":false},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'leaving | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'leaving | ignored | {} | []',
		'keep-mounted-input-changed': 'leaving | accepted | {"presences":[{"presence":"slot","keepMounted":true}]} | []',
		'keep-mounted-input-changed/off': 'leaving | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'leaving | ignored | {} | []',
		'wait-ended/frame': 'leaving | ignored | {} | []',
		'wait-ended/animations':
			'unchecked | accepted | {"kind":"unchecked"} | [{"type":"unmount-indicator","presence":"slot"}]',
		'wait-ended/stale': 'leaving | ignored | {} | []',
		'id-changed': 'leaving | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed':
			'leaving | accepted | {"itemDisabled":true} | [{"type":"sync-button","button":"knob","checked":false,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'item-disabled-changed/off': 'leaving | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'leaving/keep-mounted': {
		initialised: 'leaving | ignored | {} | []',
		'initialised/unchecked': 'leaving | ignored | {} | []',
		'display-changed':
			'checked | accepted | {"change":4,"kind":"checked"} | [{"type":"sync-button","button":"knob","checked":true,"disabled":false}]',
		'display-changed/unchecked': 'leaving | ignored | {} | []',
		'display-changed/disabled':
			'checked | accepted | {"change":4,"disabled":true,"kind":"checked"} | [{"type":"sync-button","button":"knob","checked":true,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'button-attached':
			'leaving | accepted | {"buttons":["knob","other-knob"]} | [{"type":"sync-button","button":"other-knob","checked":false,"disabled":false}]',
		'button-attached/known': 'leaving | ignored | {} | []',
		'button-detached': 'leaving | accepted | {"buttons":[]} | []',
		'button-detached/unknown': 'leaving | ignored | {} | []',
		'indicator-attached': 'leaving | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'leaving | ignored | {} | []',
		'indicator-detached': 'leaving | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'leaving | ignored | {} | []',
		'presence-attached':
			'leaving | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":false}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'leaving | ignored | {} | []',
		'presence-attached/keep-mounted':
			'leaving | accepted | {"presences":[{"presence":"slot","keepMounted":true},{"presence":"other-slot","keepMounted":true}]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-detached': 'leaving | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'leaving | ignored | {} | []',
		'keep-mounted-input-changed': 'leaving | ignored | {} | []',
		'keep-mounted-input-changed/off':
			'leaving | accepted | {"presences":[{"presence":"slot","keepMounted":false}]} | []',
		'keep-mounted-input-changed/unknown': 'leaving | ignored | {} | []',
		'wait-ended/frame': 'leaving | ignored | {} | []',
		'wait-ended/animations': 'unchecked | accepted | {"kind":"unchecked"} | []',
		'wait-ended/stale': 'leaving | ignored | {} | []',
		'id-changed': 'leaving | accepted | {} | [{"type":"announce-button-id","button":"knob"}]',
		'item-disabled-changed':
			'leaving | accepted | {"itemDisabled":true} | [{"type":"sync-button","button":"knob","checked":false,"disabled":true},{"type":"sync-tab-stop"},{"type":"report-disabled"}]',
		'item-disabled-changed/off': 'leaving | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		initialised: 'destroyed | ignored | {} | []',
		'initialised/unchecked': 'destroyed | ignored | {} | []',
		'display-changed': 'destroyed | ignored | {} | []',
		'display-changed/unchecked': 'destroyed | ignored | {} | []',
		'display-changed/disabled': 'destroyed | ignored | {} | []',
		'button-attached': 'destroyed | ignored | {} | []',
		'button-attached/known': 'destroyed | ignored | {} | []',
		'button-detached': 'destroyed | ignored | {} | []',
		'button-detached/unknown': 'destroyed | ignored | {} | []',
		'indicator-attached': 'destroyed | ignored | {} | []',
		'indicator-attached/known': 'destroyed | ignored | {} | []',
		'indicator-detached': 'destroyed | ignored | {} | []',
		'indicator-detached/unknown': 'destroyed | ignored | {} | []',
		'presence-attached': 'destroyed | ignored | {} | []',
		'presence-attached/known': 'destroyed | ignored | {} | []',
		'presence-attached/keep-mounted': 'destroyed | ignored | {} | []',
		'presence-detached': 'destroyed | ignored | {} | []',
		'presence-detached/unknown': 'destroyed | ignored | {} | []',
		'keep-mounted-input-changed': 'destroyed | ignored | {} | []',
		'keep-mounted-input-changed/off': 'destroyed | ignored | {} | []',
		'keep-mounted-input-changed/unknown': 'destroyed | ignored | {} | []',
		'wait-ended/frame': 'destroyed | ignored | {} | []',
		'wait-ended/animations': 'destroyed | ignored | {} | []',
		'wait-ended/stale': 'destroyed | ignored | {} | []',
		'id-changed': 'destroyed | ignored | {} | []',
		'item-disabled-changed': 'destroyed | ignored | {} | []',
		'item-disabled-changed/off': 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-radio-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('radio transition table', () => {
	for (const row of Object.keys(table) as RadioRow[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as RadioColumn[]) {
				test(column, () => {
					expect(radioOutcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	test('settles at once when no frame can be awaited: a refused frame wait checks the radio', () => {
		const refused = brnRadioWaitEnded<string, string, string>({ kind: 'frame', change: CHANGE }, 'refused');
		expect(refused).toEqual(radioColumns['wait-ended/frame']);
		expect(nextBrnRadioState<string, string, string>(radioStarts.entering, refused).state.kind).toBe('checked');
		expect(
			(['completed', 'interrupted'] as const).map((outcome) =>
				brnRadioWaitEnded<string, string, string>({ kind: 'animations', change: CHANGE }, outcome),
			),
		).toEqual([radioColumns['wait-ended/animations'], radioColumns['wait-ended/animations']]);
	});

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('radio-group-next/src/lib/model/brn-radio-model.ts');
			stateKinds = declared(source, 'BrnRadioState', 'kind');
			eventTypes = declared(source, 'BrnRadioEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			expect(Object.entries(radioStarts).map(([row, state]) => [row, state.kind])).toEqual(
				Object.keys(radioStarts).map((row) => [row, typeOf(row)]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(radioColumns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(radioColumns).map(([column, event]) => [column, event.type])).toEqual(
				Object.keys(radioColumns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as RadioRow[]) {
				expect(Object.keys(table[row])).toEqual(Object.keys(radioColumns));
			}
		});
	});
});

import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { brnDatePickerText } from './brn-date-picker-text-derived';
import type { BrnDatePickerTextEvent, BrnDatePickerTextState } from './brn-date-picker-text-model';
import { nextBrnDatePickerText } from './brn-date-picker-text-steps';
import {
	BRN_DATE_PICKER_TEXT_COLUMNS,
	BRN_DATE_PICKER_TEXT_STARTS,
	type TextColumn,
	textContext,
	textOutcomeOf,
	type TextRow,
} from './brn-date-picker-text-table.test';

const table: Record<TextRow, Record<TextColumn, string>> = {
	showing: {
		'input-focused': 'focused | accepted |',
		'input-focused/read-only': 'focused | accepted |',
		'hidden-input-focused': 'showing | accepted | focus-control',
		'field-disabled': 'showing | ignored |',
		'field-disabled/only-the-field': 'showing | ignored |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'showing | ignored |',
		'input-edited/read-only': 'showing | ignored |',
		'input-pressed': 'showing | ignored |',
		'input-pressed/open-on-click': 'showing | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'showing | ignored |',
		'input-pressed/open-on-click-read-only': 'showing | ignored |',
		'arrow-down-pressed': 'showing | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value': 'showing | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid': 'showing | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'showing | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty': 'showing | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value': 'showing | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range': 'showing | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'showing | ignored |',
		'arrow-down-pressed/read-only': 'showing | ignored |',
		'enter-pressed': 'showing | accepted | prevent-default for enter | close',
		'enter-pressed/over-a-value': 'showing | accepted | prevent-default for enter | close',
		'enter-pressed/empty-over-a-value': 'showing | accepted | prevent-default for enter | close',
		'enter-pressed/invalid': 'showing | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value': 'showing | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range': 'showing | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted': 'showing | accepted | prevent-default for enter | close',
		'enter-pressed/empty': 'showing | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'showing | ignored |',
		'enter-pressed/disabled': 'showing | ignored |',
		'input-blurred': 'showing | ignored |',
		'input-blurred/over-a-value': 'showing | ignored |',
		'input-blurred/empty-over-a-value': 'showing | ignored |',
		'input-blurred/invalid': 'showing | ignored |',
		'input-blurred/invalid-over-a-value': 'showing | ignored |',
		'input-blurred/out-of-range': 'showing | ignored |',
		'input-blurred/out-of-range-accepted': 'showing | ignored |',
		'input-blurred/read-only': 'showing | ignored |',
		'input-blurred/disabled': 'showing | ignored |',
		'value-changed': 'showing | ignored |',
		'value-changed/cleared': 'showing | ignored |',
		'proposal-settled/taken': 'showing | ignored |',
		'proposal-settled/refused': 'showing | ignored |',
		'proposal-settled/refused-over-nothing': 'showing | ignored |',
		'render-passed/kept': 'showing | ignored |',
		'render-passed/cleared': 'showing | ignored |',
		'clear-pressed': 'showing | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'showing | accepted | focus-control',
		'clear-pressed/disabled': 'showing | ignored |',
		'clear-pressed/read-only': 'showing | ignored |',
		'date-picked': 'showing | accepted | | propose-pick',
		'date-picked/disabled': 'showing | ignored |',
		'date-picked/read-only': 'showing | ignored |',
		'pick-kept': 'showing | accepted |',
		'pick-kept/closing': 'showing | accepted | | close-after-pick',
		'pick-kept/disabled': 'showing | ignored |',
		'pick-kept/read-only': 'showing | ignored |',
		'pick-kept/incomplete': 'showing | accepted |',
		'pick-settled/taken': 'showing | accepted |',
		'pick-settled/taken-closing': 'showing | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'showing | accepted |',
		'pick-settled/refused': 'showing | ignored |',
	},
	focused: {
		'input-focused': 'focused | ignored |',
		'input-focused/read-only': 'focused | ignored |',
		'hidden-input-focused': 'focused | accepted | focus-control',
		'field-disabled': 'showing | accepted |',
		'field-disabled/only-the-field': 'showing | accepted |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'focused | ignored |',
		'input-edited/read-only': 'focused | ignored |',
		'input-pressed': 'focused | ignored |',
		'input-pressed/open-on-click': 'focused | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'focused | ignored |',
		'input-pressed/open-on-click-read-only': 'focused | ignored |',
		'arrow-down-pressed': 'focused | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value': 'focused | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid': 'focused | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'focused | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty': 'focused | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value': 'focused | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range': 'focused | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'focused | ignored |',
		'arrow-down-pressed/read-only': 'focused | ignored |',
		'enter-pressed': 'focused | accepted | prevent-default for enter | close',
		'enter-pressed/over-a-value': 'focused | accepted | prevent-default for enter | close',
		'enter-pressed/empty-over-a-value': 'focused | accepted | prevent-default for enter | close',
		'enter-pressed/invalid': 'focused | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value': 'focused | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range': 'focused | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted': 'focused | accepted | prevent-default for enter | close',
		'enter-pressed/empty': 'focused | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'focused | ignored |',
		'enter-pressed/disabled': 'focused | ignored |',
		'input-blurred': 'showing | accepted |',
		'input-blurred/over-a-value': 'showing | accepted |',
		'input-blurred/empty-over-a-value': 'showing | accepted |',
		'input-blurred/invalid': 'showing | accepted |',
		'input-blurred/invalid-over-a-value': 'showing | accepted |',
		'input-blurred/out-of-range': 'showing | accepted |',
		'input-blurred/out-of-range-accepted': 'showing | accepted |',
		'input-blurred/read-only': 'showing | accepted |',
		'input-blurred/disabled': 'showing | accepted |',
		'value-changed': 'focused | ignored |',
		'value-changed/cleared': 'focused | ignored |',
		'proposal-settled/taken': 'focused | ignored |',
		'proposal-settled/refused': 'focused | ignored |',
		'proposal-settled/refused-over-nothing': 'focused | ignored |',
		'render-passed/kept': 'focused | ignored |',
		'render-passed/cleared': 'focused | ignored |',
		'clear-pressed': 'focused | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'focused | accepted | focus-control',
		'clear-pressed/disabled': 'focused | ignored |',
		'clear-pressed/read-only': 'focused | ignored |',
		'date-picked': 'focused | accepted | | propose-pick',
		'date-picked/disabled': 'focused | ignored |',
		'date-picked/read-only': 'focused | ignored |',
		'pick-kept': 'focused | accepted |',
		'pick-kept/closing': 'focused | accepted | | close-after-pick',
		'pick-kept/disabled': 'focused | ignored |',
		'pick-kept/read-only': 'focused | ignored |',
		'pick-kept/incomplete': 'focused | accepted |',
		'pick-settled/taken': 'focused | accepted |',
		'pick-settled/taken-closing': 'focused | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'focused | accepted |',
		'pick-settled/refused': 'focused | ignored |',
	},
	editing: {
		'input-focused': 'editing "june" | ignored |',
		'input-focused/read-only': 'editing "june" | ignored |',
		'hidden-input-focused': 'editing "june" | accepted | focus-control',
		'field-disabled': 'showing | accepted |',
		'field-disabled/only-the-field': 'showing | accepted |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'editing "june" | ignored |',
		'input-edited/read-only': 'editing "june" | ignored |',
		'input-pressed': 'editing "june" | ignored |',
		'input-pressed/open-on-click': 'editing "june" | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'editing "june" | ignored |',
		'input-pressed/open-on-click-read-only': 'editing "june" | ignored |',
		'arrow-down-pressed':
			'editing/asked "june" | accepted | propose june by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value':
			'editing/asked "june" | accepted | propose june by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid':
			'rejected/focused "june" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'proposing/focused "june" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty': 'editing "june" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value':
			'editing/asked "june" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range':
			'rejected/focused "june" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'editing "june" | ignored |',
		'arrow-down-pressed/read-only': 'editing "june" | ignored |',
		'enter-pressed':
			'editing/asked "june" | accepted | propose june by input-change for enter, prevent-default for enter | close',
		'enter-pressed/over-a-value':
			'editing/asked "june" | accepted | propose june by input-change for enter, prevent-default for enter | close',
		'enter-pressed/empty-over-a-value':
			'editing/asked "june" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/invalid': 'rejected/focused "june" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value':
			'proposing/focused "june" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/out-of-range': 'rejected/focused "june" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted':
			'editing/asked "june" | accepted | propose june by input-change for enter, prevent-default for enter | close',
		'enter-pressed/empty': 'editing "june" | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'editing "june" | ignored |',
		'enter-pressed/disabled': 'editing "june" | ignored |',
		'input-blurred': 'proposing "june" | accepted | propose june by input-change for blur',
		'input-blurred/over-a-value': 'proposing "june" | accepted | propose june by input-change for blur',
		'input-blurred/empty-over-a-value': 'proposing "june" | accepted | propose none by input-change for blur',
		'input-blurred/invalid': 'rejected "june" | accepted |',
		'input-blurred/invalid-over-a-value': 'proposing "june" | accepted | propose none by input-change for blur',
		'input-blurred/out-of-range': 'rejected "june" | accepted |',
		'input-blurred/out-of-range-accepted': 'proposing "june" | accepted | propose june by input-change for blur',
		'input-blurred/read-only': 'showing | accepted |',
		'input-blurred/disabled': 'showing | accepted |',
		'value-changed': 'focused | accepted |',
		'value-changed/cleared': 'editing "june" | ignored |',
		'proposal-settled/taken': 'editing "june" | ignored |',
		'proposal-settled/refused': 'editing "june" | ignored |',
		'proposal-settled/refused-over-nothing': 'editing "june" | ignored |',
		'render-passed/kept': 'editing "june" | ignored |',
		'render-passed/cleared': 'editing "june" | ignored |',
		'clear-pressed': 'focused | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'focused | accepted | focus-control',
		'clear-pressed/disabled': 'editing "june" | ignored |',
		'clear-pressed/read-only': 'editing "june" | ignored |',
		'date-picked': 'editing "june" | accepted | | propose-pick',
		'date-picked/disabled': 'editing "june" | ignored |',
		'date-picked/read-only': 'editing "june" | ignored |',
		'pick-kept': 'focused | accepted |',
		'pick-kept/closing': 'focused | accepted | | close-after-pick',
		'pick-kept/disabled': 'editing "june" | ignored |',
		'pick-kept/read-only': 'editing "june" | ignored |',
		'pick-kept/incomplete': 'focused | accepted |',
		'pick-settled/taken': 'focused | accepted |',
		'pick-settled/taken-closing': 'focused | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'focused | accepted |',
		'pick-settled/refused': 'editing "june" | ignored |',
	},
	'editing/asked': {
		'input-focused': 'editing/asked "june" | ignored |',
		'input-focused/read-only': 'editing/asked "june" | ignored |',
		'hidden-input-focused': 'editing/asked "june" | accepted | focus-control',
		'field-disabled': 'showing | accepted |',
		'field-disabled/only-the-field': 'showing | accepted |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'editing/asked "june" | ignored |',
		'input-edited/read-only': 'editing/asked "june" | ignored |',
		'input-pressed': 'editing/asked "june" | ignored |',
		'input-pressed/open-on-click': 'editing/asked "june" | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'editing/asked "june" | ignored |',
		'input-pressed/open-on-click-read-only': 'editing/asked "june" | ignored |',
		'arrow-down-pressed':
			'editing/asked "june" | accepted | propose june by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value':
			'editing/asked "june" | accepted | propose june by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid':
			'rejected/focused "june" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'proposing/focused "june" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty': 'editing "june" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value':
			'editing/asked "june" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range':
			'rejected/focused "june" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'editing/asked "june" | ignored |',
		'arrow-down-pressed/read-only': 'editing/asked "june" | ignored |',
		'enter-pressed':
			'editing/asked "june" | accepted | propose june by input-change for enter, prevent-default for enter | close',
		'enter-pressed/over-a-value':
			'editing/asked "june" | accepted | propose june by input-change for enter, prevent-default for enter | close',
		'enter-pressed/empty-over-a-value':
			'editing/asked "june" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/invalid': 'rejected/focused "june" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value':
			'proposing/focused "june" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/out-of-range': 'rejected/focused "june" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted':
			'editing/asked "june" | accepted | propose june by input-change for enter, prevent-default for enter | close',
		'enter-pressed/empty': 'editing "june" | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'editing/asked "june" | ignored |',
		'enter-pressed/disabled': 'editing/asked "june" | ignored |',
		'input-blurred': 'awaiting-owner "june" | accepted | await-owner',
		'input-blurred/over-a-value': 'awaiting-owner "june" | accepted | await-owner',
		'input-blurred/empty-over-a-value': 'awaiting-owner "june" | accepted | await-owner',
		'input-blurred/invalid': 'awaiting-owner "june" | accepted | await-owner',
		'input-blurred/invalid-over-a-value': 'awaiting-owner "june" | accepted | await-owner',
		'input-blurred/out-of-range': 'awaiting-owner "june" | accepted | await-owner',
		'input-blurred/out-of-range-accepted': 'awaiting-owner "june" | accepted | await-owner',
		'input-blurred/read-only': 'showing | accepted |',
		'input-blurred/disabled': 'showing | accepted |',
		'value-changed': 'focused | accepted |',
		'value-changed/cleared': 'editing "june" | accepted |',
		'proposal-settled/taken': 'editing/asked "june" | ignored |',
		'proposal-settled/refused': 'editing/asked "june" | ignored |',
		'proposal-settled/refused-over-nothing': 'editing/asked "june" | ignored |',
		'render-passed/kept': 'editing/asked "june" | ignored |',
		'render-passed/cleared': 'editing/asked "june" | ignored |',
		'clear-pressed': 'focused | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'focused | accepted | focus-control',
		'clear-pressed/disabled': 'editing/asked "june" | ignored |',
		'clear-pressed/read-only': 'editing/asked "june" | ignored |',
		'date-picked': 'editing/asked "june" | accepted | | propose-pick',
		'date-picked/disabled': 'editing/asked "june" | ignored |',
		'date-picked/read-only': 'editing/asked "june" | ignored |',
		'pick-kept': 'focused | accepted |',
		'pick-kept/closing': 'focused | accepted | | close-after-pick',
		'pick-kept/disabled': 'editing/asked "june" | ignored |',
		'pick-kept/read-only': 'editing/asked "june" | ignored |',
		'pick-kept/incomplete': 'focused | accepted |',
		'pick-settled/taken': 'focused | accepted |',
		'pick-settled/taken-closing': 'focused | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'focused | accepted |',
		'pick-settled/refused': 'editing/asked "june" | ignored |',
	},
	proposing: {
		'input-focused': 'editing/asked "nope" | accepted |',
		'input-focused/read-only': 'proposing/focused "nope" | accepted |',
		'hidden-input-focused': 'proposing "nope" | accepted | focus-control',
		'field-disabled': 'proposing "nope" | ignored |',
		'field-disabled/only-the-field': 'proposing "nope" | ignored |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'proposing "nope" | ignored |',
		'input-edited/read-only': 'proposing "nope" | ignored |',
		'input-pressed': 'proposing "nope" | ignored |',
		'input-pressed/open-on-click': 'proposing "nope" | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'proposing "nope" | ignored |',
		'input-pressed/open-on-click-read-only': 'proposing "nope" | ignored |',
		'arrow-down-pressed': 'proposing "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value':
			'proposing "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid': 'proposing "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'proposing "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty': 'proposing "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value':
			'proposing "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range':
			'proposing "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'proposing "nope" | ignored |',
		'arrow-down-pressed/read-only': 'proposing "nope" | ignored |',
		'enter-pressed': 'proposing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/over-a-value': 'proposing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty-over-a-value': 'proposing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid': 'proposing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value': 'proposing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range': 'proposing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted': 'proposing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty': 'proposing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'proposing "nope" | ignored |',
		'enter-pressed/disabled': 'proposing "nope" | ignored |',
		'input-blurred': 'proposing "nope" | ignored |',
		'input-blurred/over-a-value': 'proposing "nope" | ignored |',
		'input-blurred/empty-over-a-value': 'proposing "nope" | ignored |',
		'input-blurred/invalid': 'proposing "nope" | ignored |',
		'input-blurred/invalid-over-a-value': 'proposing "nope" | ignored |',
		'input-blurred/out-of-range': 'proposing "nope" | ignored |',
		'input-blurred/out-of-range-accepted': 'proposing "nope" | ignored |',
		'input-blurred/read-only': 'proposing "nope" | ignored |',
		'input-blurred/disabled': 'proposing "nope" | ignored |',
		'value-changed': 'showing | accepted |',
		'value-changed/cleared': 'rejected "nope" | accepted |',
		'proposal-settled/taken': 'awaiting-owner "nope" | accepted | await-owner',
		'proposal-settled/refused': 'showing | accepted |',
		'proposal-settled/refused-over-nothing': 'rejected "nope" | accepted |',
		'render-passed/kept': 'proposing "nope" | ignored |',
		'render-passed/cleared': 'proposing "nope" | ignored |',
		'clear-pressed': 'showing | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'showing | accepted | focus-control',
		'clear-pressed/disabled': 'proposing "nope" | ignored |',
		'clear-pressed/read-only': 'proposing "nope" | ignored |',
		'date-picked': 'proposing "nope" | accepted | | propose-pick',
		'date-picked/disabled': 'proposing "nope" | ignored |',
		'date-picked/read-only': 'proposing "nope" | ignored |',
		'pick-kept': 'showing | accepted |',
		'pick-kept/closing': 'showing | accepted | | close-after-pick',
		'pick-kept/disabled': 'proposing "nope" | ignored |',
		'pick-kept/read-only': 'proposing "nope" | ignored |',
		'pick-kept/incomplete': 'showing | accepted |',
		'pick-settled/taken': 'showing | accepted |',
		'pick-settled/taken-closing': 'showing | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'showing | accepted |',
		'pick-settled/refused': 'proposing "nope" | ignored |',
	},
	'proposing/focused': {
		'input-focused': 'editing/asked "nope" | accepted |',
		'input-focused/read-only': 'proposing/focused "nope" | ignored |',
		'hidden-input-focused': 'proposing/focused "nope" | accepted | focus-control',
		'field-disabled': 'proposing "nope" | accepted |',
		'field-disabled/only-the-field': 'proposing "nope" | accepted |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'proposing/focused "nope" | ignored |',
		'input-edited/read-only': 'proposing/focused "nope" | ignored |',
		'input-pressed': 'proposing/focused "nope" | ignored |',
		'input-pressed/open-on-click': 'proposing/focused "nope" | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'proposing/focused "nope" | ignored |',
		'input-pressed/open-on-click-read-only': 'proposing/focused "nope" | ignored |',
		'arrow-down-pressed': 'proposing/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value':
			'proposing/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid':
			'proposing/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'proposing/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty':
			'proposing/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value':
			'proposing/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range':
			'proposing/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'proposing/focused "nope" | ignored |',
		'arrow-down-pressed/read-only': 'proposing/focused "nope" | ignored |',
		'enter-pressed': 'proposing/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/over-a-value': 'proposing/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty-over-a-value': 'proposing/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid': 'proposing/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value': 'proposing/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range': 'proposing/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted': 'proposing/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty': 'proposing/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'proposing/focused "nope" | ignored |',
		'enter-pressed/disabled': 'proposing/focused "nope" | ignored |',
		'input-blurred': 'proposing "nope" | accepted |',
		'input-blurred/over-a-value': 'proposing "nope" | accepted |',
		'input-blurred/empty-over-a-value': 'proposing "nope" | accepted |',
		'input-blurred/invalid': 'proposing "nope" | accepted |',
		'input-blurred/invalid-over-a-value': 'proposing "nope" | accepted |',
		'input-blurred/out-of-range': 'proposing "nope" | accepted |',
		'input-blurred/out-of-range-accepted': 'proposing "nope" | accepted |',
		'input-blurred/read-only': 'proposing "nope" | accepted |',
		'input-blurred/disabled': 'proposing "nope" | accepted |',
		'value-changed': 'focused | accepted |',
		'value-changed/cleared': 'rejected/focused "nope" | accepted |',
		'proposal-settled/taken': 'awaiting-owner/focused "nope" | accepted | await-owner',
		'proposal-settled/refused': 'editing/asked "nope" | accepted |',
		'proposal-settled/refused-over-nothing': 'rejected/focused "nope" | accepted |',
		'render-passed/kept': 'proposing/focused "nope" | ignored |',
		'render-passed/cleared': 'proposing/focused "nope" | ignored |',
		'clear-pressed': 'focused | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'focused | accepted | focus-control',
		'clear-pressed/disabled': 'proposing/focused "nope" | ignored |',
		'clear-pressed/read-only': 'proposing/focused "nope" | ignored |',
		'date-picked': 'proposing/focused "nope" | accepted | | propose-pick',
		'date-picked/disabled': 'proposing/focused "nope" | ignored |',
		'date-picked/read-only': 'proposing/focused "nope" | ignored |',
		'pick-kept': 'focused | accepted |',
		'pick-kept/closing': 'focused | accepted | | close-after-pick',
		'pick-kept/disabled': 'proposing/focused "nope" | ignored |',
		'pick-kept/read-only': 'proposing/focused "nope" | ignored |',
		'pick-kept/incomplete': 'focused | accepted |',
		'pick-settled/taken': 'focused | accepted |',
		'pick-settled/taken-closing': 'focused | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'focused | accepted |',
		'pick-settled/refused': 'proposing/focused "nope" | ignored |',
	},
	'awaiting-owner': {
		'input-focused': 'editing/asked "nope" | accepted |',
		'input-focused/read-only': 'awaiting-owner/focused "nope" | accepted |',
		'hidden-input-focused': 'awaiting-owner "nope" | accepted | focus-control',
		'field-disabled': 'awaiting-owner "nope" | ignored |',
		'field-disabled/only-the-field': 'awaiting-owner "nope" | ignored |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'awaiting-owner "nope" | ignored |',
		'input-edited/read-only': 'awaiting-owner "nope" | ignored |',
		'input-pressed': 'awaiting-owner "nope" | ignored |',
		'input-pressed/open-on-click': 'awaiting-owner "nope" | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'awaiting-owner "nope" | ignored |',
		'input-pressed/open-on-click-read-only': 'awaiting-owner "nope" | ignored |',
		'arrow-down-pressed': 'awaiting-owner "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value':
			'awaiting-owner "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid':
			'awaiting-owner "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'awaiting-owner "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty': 'awaiting-owner "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value':
			'awaiting-owner "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range':
			'awaiting-owner "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'awaiting-owner "nope" | ignored |',
		'arrow-down-pressed/read-only': 'awaiting-owner "nope" | ignored |',
		'enter-pressed': 'awaiting-owner "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/over-a-value': 'awaiting-owner "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty-over-a-value': 'awaiting-owner "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid': 'awaiting-owner "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value': 'awaiting-owner "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range': 'awaiting-owner "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted': 'awaiting-owner "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty': 'awaiting-owner "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'awaiting-owner "nope" | ignored |',
		'enter-pressed/disabled': 'awaiting-owner "nope" | ignored |',
		'input-blurred': 'awaiting-owner "nope" | ignored |',
		'input-blurred/over-a-value': 'awaiting-owner "nope" | ignored |',
		'input-blurred/empty-over-a-value': 'awaiting-owner "nope" | ignored |',
		'input-blurred/invalid': 'awaiting-owner "nope" | ignored |',
		'input-blurred/invalid-over-a-value': 'awaiting-owner "nope" | ignored |',
		'input-blurred/out-of-range': 'awaiting-owner "nope" | ignored |',
		'input-blurred/out-of-range-accepted': 'awaiting-owner "nope" | ignored |',
		'input-blurred/read-only': 'awaiting-owner "nope" | ignored |',
		'input-blurred/disabled': 'awaiting-owner "nope" | ignored |',
		'value-changed': 'showing | accepted |',
		'value-changed/cleared': 'rejected "nope" | accepted |',
		'proposal-settled/taken': 'awaiting-owner "nope" | ignored |',
		'proposal-settled/refused': 'awaiting-owner "nope" | ignored |',
		'proposal-settled/refused-over-nothing': 'awaiting-owner "nope" | ignored |',
		'render-passed/kept': 'showing | accepted |',
		'render-passed/cleared': 'rejected "nope" | accepted |',
		'clear-pressed': 'showing | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'showing | accepted | focus-control',
		'clear-pressed/disabled': 'awaiting-owner "nope" | ignored |',
		'clear-pressed/read-only': 'awaiting-owner "nope" | ignored |',
		'date-picked': 'awaiting-owner "nope" | accepted | | propose-pick',
		'date-picked/disabled': 'awaiting-owner "nope" | ignored |',
		'date-picked/read-only': 'awaiting-owner "nope" | ignored |',
		'pick-kept': 'showing | accepted |',
		'pick-kept/closing': 'showing | accepted | | close-after-pick',
		'pick-kept/disabled': 'awaiting-owner "nope" | ignored |',
		'pick-kept/read-only': 'awaiting-owner "nope" | ignored |',
		'pick-kept/incomplete': 'showing | accepted |',
		'pick-settled/taken': 'showing | accepted |',
		'pick-settled/taken-closing': 'showing | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'showing | accepted |',
		'pick-settled/refused': 'awaiting-owner "nope" | ignored |',
	},
	'awaiting-owner/focused': {
		'input-focused': 'editing/asked "nope" | accepted |',
		'input-focused/read-only': 'awaiting-owner/focused "nope" | ignored |',
		'hidden-input-focused': 'awaiting-owner/focused "nope" | accepted | focus-control',
		'field-disabled': 'awaiting-owner "nope" | accepted |',
		'field-disabled/only-the-field': 'awaiting-owner "nope" | accepted |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'awaiting-owner/focused "nope" | ignored |',
		'input-edited/read-only': 'awaiting-owner/focused "nope" | ignored |',
		'input-pressed': 'awaiting-owner/focused "nope" | ignored |',
		'input-pressed/open-on-click': 'awaiting-owner/focused "nope" | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'awaiting-owner/focused "nope" | ignored |',
		'input-pressed/open-on-click-read-only': 'awaiting-owner/focused "nope" | ignored |',
		'arrow-down-pressed':
			'awaiting-owner/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value':
			'awaiting-owner/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid':
			'awaiting-owner/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'awaiting-owner/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty':
			'awaiting-owner/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value':
			'awaiting-owner/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range':
			'awaiting-owner/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'awaiting-owner/focused "nope" | ignored |',
		'arrow-down-pressed/read-only': 'awaiting-owner/focused "nope" | ignored |',
		'enter-pressed': 'awaiting-owner/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/over-a-value': 'awaiting-owner/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty-over-a-value': 'awaiting-owner/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid': 'awaiting-owner/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value':
			'awaiting-owner/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range': 'awaiting-owner/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted':
			'awaiting-owner/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty': 'awaiting-owner/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'awaiting-owner/focused "nope" | ignored |',
		'enter-pressed/disabled': 'awaiting-owner/focused "nope" | ignored |',
		'input-blurred': 'awaiting-owner "nope" | accepted |',
		'input-blurred/over-a-value': 'awaiting-owner "nope" | accepted |',
		'input-blurred/empty-over-a-value': 'awaiting-owner "nope" | accepted |',
		'input-blurred/invalid': 'awaiting-owner "nope" | accepted |',
		'input-blurred/invalid-over-a-value': 'awaiting-owner "nope" | accepted |',
		'input-blurred/out-of-range': 'awaiting-owner "nope" | accepted |',
		'input-blurred/out-of-range-accepted': 'awaiting-owner "nope" | accepted |',
		'input-blurred/read-only': 'awaiting-owner "nope" | accepted |',
		'input-blurred/disabled': 'awaiting-owner "nope" | accepted |',
		'value-changed': 'focused | accepted |',
		'value-changed/cleared': 'rejected/focused "nope" | accepted |',
		'proposal-settled/taken': 'awaiting-owner/focused "nope" | ignored |',
		'proposal-settled/refused': 'awaiting-owner/focused "nope" | ignored |',
		'proposal-settled/refused-over-nothing': 'awaiting-owner/focused "nope" | ignored |',
		'render-passed/kept': 'focused | accepted |',
		'render-passed/cleared': 'rejected/focused "nope" | accepted |',
		'clear-pressed': 'focused | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'focused | accepted | focus-control',
		'clear-pressed/disabled': 'awaiting-owner/focused "nope" | ignored |',
		'clear-pressed/read-only': 'awaiting-owner/focused "nope" | ignored |',
		'date-picked': 'awaiting-owner/focused "nope" | accepted | | propose-pick',
		'date-picked/disabled': 'awaiting-owner/focused "nope" | ignored |',
		'date-picked/read-only': 'awaiting-owner/focused "nope" | ignored |',
		'pick-kept': 'focused | accepted |',
		'pick-kept/closing': 'focused | accepted | | close-after-pick',
		'pick-kept/disabled': 'awaiting-owner/focused "nope" | ignored |',
		'pick-kept/read-only': 'awaiting-owner/focused "nope" | ignored |',
		'pick-kept/incomplete': 'focused | accepted |',
		'pick-settled/taken': 'focused | accepted |',
		'pick-settled/taken-closing': 'focused | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'focused | accepted |',
		'pick-settled/refused': 'awaiting-owner/focused "nope" | ignored |',
	},
	rejected: {
		'input-focused': 'rejected/focused "nope" | accepted |',
		'input-focused/read-only': 'rejected/focused "nope" | accepted |',
		'hidden-input-focused': 'rejected "nope" | accepted | focus-control',
		'field-disabled': 'rejected "nope" | ignored |',
		'field-disabled/only-the-field': 'rejected "nope" | ignored |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'rejected "nope" | ignored |',
		'input-edited/read-only': 'rejected "nope" | ignored |',
		'input-pressed': 'rejected "nope" | ignored |',
		'input-pressed/open-on-click': 'rejected "nope" | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'rejected "nope" | ignored |',
		'input-pressed/open-on-click-read-only': 'rejected "nope" | ignored |',
		'arrow-down-pressed': 'rejected/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value':
			'proposing/focused "nope" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid':
			'rejected/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'proposing/focused "nope" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty': 'editing "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value':
			'editing/asked "nope" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range':
			'rejected/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'rejected "nope" | ignored |',
		'arrow-down-pressed/read-only': 'rejected "nope" | ignored |',
		'enter-pressed': 'rejected/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/over-a-value':
			'proposing/focused "nope" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/empty-over-a-value':
			'editing/asked "nope" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/invalid': 'rejected/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value':
			'proposing/focused "nope" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/out-of-range': 'rejected/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted': 'rejected/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty': 'editing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'rejected "nope" | ignored |',
		'enter-pressed/disabled': 'rejected "nope" | ignored |',
		'input-blurred': 'rejected "nope" | ignored |',
		'input-blurred/over-a-value': 'rejected "nope" | ignored |',
		'input-blurred/empty-over-a-value': 'rejected "nope" | ignored |',
		'input-blurred/invalid': 'rejected "nope" | ignored |',
		'input-blurred/invalid-over-a-value': 'rejected "nope" | ignored |',
		'input-blurred/out-of-range': 'rejected "nope" | ignored |',
		'input-blurred/out-of-range-accepted': 'rejected "nope" | ignored |',
		'input-blurred/read-only': 'rejected "nope" | ignored |',
		'input-blurred/disabled': 'rejected "nope" | ignored |',
		'value-changed': 'showing | accepted |',
		'value-changed/cleared': 'rejected "nope" | ignored |',
		'proposal-settled/taken': 'rejected "nope" | ignored |',
		'proposal-settled/refused': 'rejected "nope" | ignored |',
		'proposal-settled/refused-over-nothing': 'rejected "nope" | ignored |',
		'render-passed/kept': 'rejected "nope" | ignored |',
		'render-passed/cleared': 'rejected "nope" | ignored |',
		'clear-pressed': 'showing | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'showing | accepted | focus-control',
		'clear-pressed/disabled': 'rejected "nope" | ignored |',
		'clear-pressed/read-only': 'rejected "nope" | ignored |',
		'date-picked': 'rejected "nope" | accepted | | propose-pick',
		'date-picked/disabled': 'rejected "nope" | ignored |',
		'date-picked/read-only': 'rejected "nope" | ignored |',
		'pick-kept': 'showing | accepted |',
		'pick-kept/closing': 'showing | accepted | | close-after-pick',
		'pick-kept/disabled': 'rejected "nope" | ignored |',
		'pick-kept/read-only': 'rejected "nope" | ignored |',
		'pick-kept/incomplete': 'showing | accepted |',
		'pick-settled/taken': 'showing | accepted |',
		'pick-settled/taken-closing': 'showing | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'showing | accepted |',
		'pick-settled/refused': 'rejected "nope" | ignored |',
	},
	'rejected/focused': {
		'input-focused': 'rejected/focused "nope" | ignored |',
		'input-focused/read-only': 'rejected/focused "nope" | ignored |',
		'hidden-input-focused': 'rejected/focused "nope" | accepted | focus-control',
		'field-disabled': 'rejected "nope" | accepted |',
		'field-disabled/only-the-field': 'rejected "nope" | accepted |',
		'input-edited': 'editing "jun" | accepted |',
		'input-edited/disabled': 'rejected/focused "nope" | ignored |',
		'input-edited/read-only': 'rejected/focused "nope" | ignored |',
		'input-pressed': 'rejected/focused "nope" | ignored |',
		'input-pressed/open-on-click': 'rejected/focused "nope" | accepted | | open by input-press',
		'input-pressed/open-on-click-disabled': 'rejected/focused "nope" | ignored |',
		'input-pressed/open-on-click-read-only': 'rejected/focused "nope" | ignored |',
		'arrow-down-pressed': 'rejected/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/over-a-value':
			'proposing/focused "nope" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid':
			'rejected/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/invalid-over-a-value':
			'proposing/focused "nope" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty': 'editing "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/empty-over-a-value':
			'editing/asked "nope" | accepted | propose none by input-change for down, prevent-default for down | open by list-navigation',
		'arrow-down-pressed/out-of-range':
			'rejected/focused "nope" | accepted | prevent-default for down | open by list-navigation',
		'arrow-down-pressed/disabled': 'rejected/focused "nope" | ignored |',
		'arrow-down-pressed/read-only': 'rejected/focused "nope" | ignored |',
		'enter-pressed': 'rejected/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/over-a-value':
			'proposing/focused "nope" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/empty-over-a-value':
			'editing/asked "nope" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/invalid': 'rejected/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/invalid-over-a-value':
			'proposing/focused "nope" | accepted | propose none by input-change for enter, prevent-default for enter | close',
		'enter-pressed/out-of-range': 'rejected/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/out-of-range-accepted': 'rejected/focused "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/empty': 'editing "nope" | accepted | prevent-default for enter | close',
		'enter-pressed/read-only': 'rejected/focused "nope" | ignored |',
		'enter-pressed/disabled': 'rejected/focused "nope" | ignored |',
		'input-blurred': 'rejected "nope" | accepted |',
		'input-blurred/over-a-value': 'rejected "nope" | accepted |',
		'input-blurred/empty-over-a-value': 'rejected "nope" | accepted |',
		'input-blurred/invalid': 'rejected "nope" | accepted |',
		'input-blurred/invalid-over-a-value': 'rejected "nope" | accepted |',
		'input-blurred/out-of-range': 'rejected "nope" | accepted |',
		'input-blurred/out-of-range-accepted': 'rejected "nope" | accepted |',
		'input-blurred/read-only': 'rejected "nope" | accepted |',
		'input-blurred/disabled': 'rejected "nope" | accepted |',
		'value-changed': 'focused | accepted |',
		'value-changed/cleared': 'rejected/focused "nope" | ignored |',
		'proposal-settled/taken': 'rejected/focused "nope" | ignored |',
		'proposal-settled/refused': 'rejected/focused "nope" | ignored |',
		'proposal-settled/refused-over-nothing': 'rejected/focused "nope" | ignored |',
		'render-passed/kept': 'rejected/focused "nope" | ignored |',
		'render-passed/cleared': 'rejected/focused "nope" | ignored |',
		'clear-pressed': 'focused | accepted | propose none by clear-press for clear, focus-control',
		'clear-pressed/over-nothing': 'focused | accepted | focus-control',
		'clear-pressed/disabled': 'rejected/focused "nope" | ignored |',
		'clear-pressed/read-only': 'rejected/focused "nope" | ignored |',
		'date-picked': 'rejected/focused "nope" | accepted | | propose-pick',
		'date-picked/disabled': 'rejected/focused "nope" | ignored |',
		'date-picked/read-only': 'rejected/focused "nope" | ignored |',
		'pick-kept': 'focused | accepted |',
		'pick-kept/closing': 'focused | accepted | | close-after-pick',
		'pick-kept/disabled': 'rejected/focused "nope" | ignored |',
		'pick-kept/read-only': 'rejected/focused "nope" | ignored |',
		'pick-kept/incomplete': 'focused | accepted |',
		'pick-settled/taken': 'focused | accepted |',
		'pick-settled/taken-closing': 'focused | accepted | | close-after-pick',
		'pick-settled/taken-incomplete': 'focused | accepted |',
		'pick-settled/refused': 'rejected/focused "nope" | ignored |',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.search(new RegExp(`export type ${union}\\b`));
	if (start === -1) throw new Error(`${union} is not declared in brn-date-picker-text-model.ts`);
	const block = source.slice(start, source.indexOf('\n\n', start));
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

const typeOf = (column: string): string => column.split('/')[0] ?? column;

describe('date picker text transition table', () => {
	for (const row of Object.keys(table) as TextRow[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as TextColumn[]) {
				test(column, () => {
					expect(textOutcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	it('has a row for every state kind and a column for every event type', async () => {
		const source = await commands.readFile('date-picker-next/src/lib/model/brn-date-picker-text-model.ts');
		expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(
			declared(source, 'BrnDatePickerTextState', 'kind'),
		);
		expect(Object.entries(BRN_DATE_PICKER_TEXT_STARTS).map(([row, state]) => [row, state.kind])).toEqual(
			Object.keys(table).map((row) => [row, typeOf(row)]),
		);
		expect([...new Set(Object.keys(BRN_DATE_PICKER_TEXT_COLUMNS).map(typeOf))].sort()).toEqual(
			declared(source, 'BrnDatePickerTextEvent', 'type'),
		);
		for (const row of Object.keys(table) as TextRow[]) {
			expect(Object.keys(table[row])).toEqual(Object.keys(BRN_DATE_PICKER_TEXT_COLUMNS));
		}
	});
});

type Seen = readonly [event: BrnDatePickerTextEvent<string>, value: string | null];

function after(...seen: readonly Seen[]): string {
	const state = seen.reduce<BrnDatePickerTextState>(
		(current, [event, value]) => nextBrnDatePickerText(current, event, textContext({ value })).state,
		{ kind: 'showing' },
	);
	return brnDatePickerText(state, textContext({ value: seen.at(-1)?.[1] ?? null }));
}

const focus = { type: 'input-focused' } as const;
const type = (text: string) => ({ type: 'input-edited', text }) as const;
const enter = { type: 'enter-pressed', cause: 'enter' } as const;
const blur = { type: 'input-blurred', cause: 'blur' } as const;
const changed = { type: 'value-changed' } as const;
const refusal = { type: 'proposal-settled', taken: false } as const;
const taken = { type: 'proposal-settled', taken: true } as const;
const rendered = { type: 'render-passed' } as const;

describe('the text of the date picker field', () => {
	it('is the display format of the value, and the edit format while the field is focused', () => {
		expect(after([changed, 'may'])).toBe('display may');
		expect(after([focus, 'may'])).toBe('edit may');
		expect(after([focus, 'may'], [blur, 'may'])).toBe('display may');
		expect(after([focus, null])).toBe('');
	});

	it('keeps the edit format after Enter and shows the display format after the blur that follows', () => {
		expect(after([focus, null], [type('june'), null], [enter, null], [changed, 'june'])).toBe('edit june');
		expect(after([focus, null], [type('june'), null], [enter, null], [changed, 'june'], [blur, 'june'])).toBe(
			'display june',
		);
	});

	it('keeps a text that is not a date when the value is emptied for it', () => {
		expect(after([focus, 'may'], [type('nope'), 'may'], [blur, 'may'], [changed, null])).toBe('nope');
		expect(after([focus, null], [type('nope'), null], [blur, null])).toBe('nope');
	});

	it('shows the kept value when the owner refuses to empty it', () => {
		expect(after([focus, 'may'], [type('nope'), 'may'], [blur, 'may'], [refusal, 'may'])).toBe('display may');
	});

	it('shows the kept value when the owner takes note of the clear and keeps its value', () => {
		const left: readonly Seen[] = [
			[focus, 'may'],
			[type('nope'), 'may'],
			[blur, 'may'],
		];
		expect(after(...left)).toBe('nope');
		expect(after(...left, [taken, 'may'])).toBe('nope');
		expect(after(...left, [taken, 'may'], [rendered, 'may'])).toBe('display may');
	});

	it('keeps the text when the owner writes the clear back after it was settled, before or after the next render', () => {
		const left: readonly Seen[] = [
			[focus, 'may'],
			[type('nope'), 'may'],
			[blur, 'may'],
			[taken, 'may'],
		];
		expect(after(...left, [changed, null], [rendered, null])).toBe('nope');
		expect(after(...left, [rendered, null], [changed, null])).toBe('nope');
	});

	it('shows the kept value and then nothing when the owner empties it only after the render', () => {
		const late: readonly Seen[] = [
			[focus, 'may'],
			[type('nope'), 'may'],
			[blur, 'may'],
			[taken, 'may'],
			[rendered, 'may'],
		];
		expect(after(...late)).toBe('display may');
		expect(after(...late, [changed, null])).toBe('');
	});

	it('keeps a typed date that the owner refuses, or shows the date the owner kept instead', () => {
		expect(after([focus, null], [type('june'), null], [blur, null], [refusal, null])).toBe('june');
		expect(after([focus, 'may'], [type('june'), 'may'], [blur, 'may'], [refusal, 'may'])).toBe('display may');
		expect(after([focus, null], [type('june'), null], [blur, null], [taken, null], [rendered, null])).toBe('june');
	});

	it('leaves a typed date in the field to be corrected when the owner refuses it on Enter', () => {
		expect(after([focus, 'may'], [type('june'), 'may'], [enter, 'may'], [refusal, 'may'])).toBe('june');
	});

	it('shows the edit format when a date arrives while a locked field has focus', () => {
		const locked = textContext({ readOnly: true });
		const rejected: BrnDatePickerTextState = { kind: 'rejected', text: 'nope', focused: false };
		const visited = nextBrnDatePickerText(rejected, focus, locked).state;
		const held = textContext({ readOnly: true, value: 'may' });
		expect(brnDatePickerText(nextBrnDatePickerText(visited, changed, held).state, held)).toBe('edit may');
		const gone = nextBrnDatePickerText(visited, blur, locked).state;
		expect(brnDatePickerText(nextBrnDatePickerText(gone, changed, held).state, held)).toBe('display may');
	});

	it('asks the owner again about a refused text when the date was emptied meanwhile', () => {
		const held = [focus, type('june'), enter, refusal].reduce<BrnDatePickerTextState>(
			(state, event) => nextBrnDatePickerText(state, event, textContext({ value: 'may' })).state,
			{ kind: 'showing' },
		);
		const emptied = nextBrnDatePickerText(held, changed, textContext()).state;
		const { commands: asked } = nextBrnDatePickerText(emptied, blur, textContext());
		expect(asked).toEqual([expect.objectContaining({ type: 'propose-value', value: 'june' })]);
	});

	it('asks the owner once about a text: the blur after Enter or the down arrow does not ask again', () => {
		const down = { type: 'arrow-down-pressed', cause: 'down' } as const;
		for (const [text, press] of [
			['june', enter],
			['june', down],
			['nope', enter],
			['nope', down],
		] as const) {
			const held = textContext({ value: 'may' });
			const asked = [focus, type(text), press, refusal, blur, rendered].reduce<{
				state: BrnDatePickerTextState;
				proposals: number;
			}>(
				({ state, proposals }, event) => {
					const step = nextBrnDatePickerText(state, event, held);
					return {
						state: step.state,
						proposals: proposals + step.commands.filter((command) => command.type === 'propose-value').length,
					};
				},
				{ state: { kind: 'showing' }, proposals: 0 },
			);
			expect(asked).toEqual({ state: { kind: 'showing' }, proposals: 1 });
		}
	});

	it('leaves the text to be corrected when Enter is refused', () => {
		expect(after([focus, 'may'], [type('nope'), 'may'], [enter, 'may'], [refusal, 'may'])).toBe('nope');
	});

	it('does not bring a rejected or replaced text back when the value changes back', () => {
		const rejected: readonly Seen[] = [
			[focus, null],
			[type('nope'), null],
			[blur, null],
		];
		expect(after(...rejected, [changed, 'june'], [changed, null])).toBe('');
		const editing: readonly Seen[] = [
			[focus, 'may'],
			[type('nope'), 'may'],
		];
		expect(after(...editing, [changed, 'june'], [changed, 'may'])).toBe('edit may');
	});

	it('keeps a rejected text while a read-only field is visited', () => {
		const locked = textContext({ readOnly: true });
		const rejected: BrnDatePickerTextState = { kind: 'rejected', text: 'nope', focused: false };
		const visited = nextBrnDatePickerText(rejected, focus, locked).state;
		expect(brnDatePickerText(nextBrnDatePickerText(visited, blur, locked).state, locked)).toBe('nope');
	});
});

import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	otpColumns,
	otpContext,
	otpOutcomeOf,
	otpRowOf,
	otpStarts,
	type OtpColumnName,
	type OtpRow,
} from './brn-input-otp-table-fixture.test';

const table: Record<OtpRow, Record<OtpColumnName, string>> = {
	idle: {
		'slot-added': 'idle | slots s0,s4,s1,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'slot-added/known': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-removed': 'idle | slots s0,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'slot-removed/unknown': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-pressed':
			'idle | slots s0,s1,s2,s3 | focus moving to s3 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s3"}]',
		'slot-pressed/prevented':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-pressed/disabled': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-focused':
			'idle | slots s0,s1,s2,s3 | focus s0 | composing none | pending none | - | accepted | [{"type":"select-slot","slot":"s0"}]',
		'slot-focused/later':
			'idle | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'slot-focused/moved':
			'idle | slots s0,s1,s2,s3 | focus s2 | composing none | pending none | - | accepted | [{"type":"select-slot","slot":"s2"}]',
		'slot-focused/disabled': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-blurred': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-blurred/inside': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-typed':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"propose-value","value":"123","reason":"input-change","cause":"input","focus":3,"complete":"none"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/many':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/invalid':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"emit-invalid","value":"a","reason":"input-change","cause":"input"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/cleared':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1","reason":"input-clear","cause":"input","focus":null,"complete":"none"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/completing':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s3"}]',
		'slot-typed/readonly':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'slot-pasted':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"emit-invalid","value":"9 8-7","reason":"input-paste","cause":"paste"},{"type":"propose-value","value":"987","reason":"input-paste","cause":"paste","focus":3,"complete":"none"}]',
		'slot-pasted/unreadable':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"warn","warning":"unreadable-clipboard","length":4,"count":4}]',
		'slot-pasted/empty': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | []',
		'slot-pasted/same-complete':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"emit-complete","value":"1234","reason":"input-paste"},{"type":"submit-form"}]',
		'slot-pasted/disabled': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-key-pressed':
			'idle | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/rtl':
			'idle | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s0"}]',
		'slot-key-pressed/end':
			'idle | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/boundary':
			'idle | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/backspace':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/backspace-empty':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":1,"complete":"none"}]',
		'slot-key-pressed/clear':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"propose-value","value":"","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/delete':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"propose-value","value":"2","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/same':
			'idle | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/other':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-key-pressed/readonly':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-key-pressed/disabled':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'composition-started': 'idle | slots s0,s1,s2,s3 | focus none | composing s2: | pending none | - | accepted | []',
		'composition-started/android':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'composition-ended': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'composition-ended/disabled':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'hidden-input-added':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | []',
		'hidden-input-removed': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'hidden-input-focused':
			'idle | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'hidden-input-invalid':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden input grown | accepted | []',
		'hidden-input-typed':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"restore-hidden-input"},{"type":"propose-value","value":"1234","reason":"input-change","cause":"autofill","focus":3,"complete":"input-change"}]',
		'hidden-input-typed/prevented':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"restore-hidden-input"}]',
		'proposal-settled':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending 123>3:none | - | accepted | []',
		'proposal-settled/refused':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'value-changed': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'value-changed/shrunk': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'render-passed': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'disabled-changed': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'disabled-changed/enabled':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'length-changed': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'pointer-entered': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover | accepted | []',
		'pointer-left': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'pointer-pressed':
			'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - press | accepted | [{"type":"watch-release"}]',
		'pointer-released': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'pointer-cancelled': 'idle | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		rendered: 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'rendered/autofocus':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'focus-requested':
			'idle | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		destroyed: 'destroyed | accepted | []',
	},
	rendered: {
		'slot-added': 'rendered | slots s0,s4,s1,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'slot-added/known': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-removed': 'rendered | slots s0,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'slot-removed/unknown':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s3 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s3"}]',
		'slot-pressed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-focused':
			'rendered | slots s0,s1,s2,s3 | focus s0 | composing none | pending none | - | accepted | [{"type":"select-slot","slot":"s0"}]',
		'slot-focused/later':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'slot-focused/moved':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing none | pending none | - | accepted | [{"type":"select-slot","slot":"s2"}]',
		'slot-focused/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-blurred': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-blurred/inside':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-typed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"propose-value","value":"123","reason":"input-change","cause":"input","focus":3,"complete":"none"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/many':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/invalid':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"emit-invalid","value":"a","reason":"input-change","cause":"input"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/cleared':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1","reason":"input-clear","cause":"input","focus":null,"complete":"none"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/completing':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s3"}]',
		'slot-typed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'slot-pasted':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"emit-invalid","value":"9 8-7","reason":"input-paste","cause":"paste"},{"type":"propose-value","value":"987","reason":"input-paste","cause":"paste","focus":3,"complete":"none"}]',
		'slot-pasted/unreadable':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"warn","warning":"unreadable-clipboard","length":4,"count":4}]',
		'slot-pasted/empty': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | []',
		'slot-pasted/same-complete':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"emit-complete","value":"1234","reason":"input-paste"},{"type":"submit-form"}]',
		'slot-pasted/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-key-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/rtl':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s0"}]',
		'slot-key-pressed/end':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/boundary':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/backspace':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/backspace-empty':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":1,"complete":"none"}]',
		'slot-key-pressed/clear':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"propose-value","value":"","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/delete':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | handled | [{"type":"propose-value","value":"2","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/same':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/other':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-key-pressed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'slot-key-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'composition-started':
			'rendered | slots s0,s1,s2,s3 | focus none | composing s2: | pending none | - | accepted | []',
		'composition-started/android':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'composition-ended': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'composition-ended/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'hidden-input-added':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | []',
		'hidden-input-removed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'hidden-input-focused':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'hidden-input-invalid':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden input grown | accepted | []',
		'hidden-input-typed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"restore-hidden-input"},{"type":"propose-value","value":"1234","reason":"input-change","cause":"autofill","focus":3,"complete":"input-change"}]',
		'hidden-input-typed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"restore-hidden-input"}]',
		'proposal-settled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending 123>3:none | - | accepted | []',
		'proposal-settled/refused':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'value-changed': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'value-changed/shrunk':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'render-passed': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'disabled-changed': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'disabled-changed/enabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'length-changed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"warn","warning":"slot-count","length":6,"count":4}]',
		'pointer-entered':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover | accepted | []',
		'pointer-left': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'pointer-pressed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - press | accepted | [{"type":"watch-release"}]',
		'pointer-released': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'pointer-cancelled': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		rendered: 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'rendered/autofocus':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | ignored | []',
		'focus-requested':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'rendered/focused': {
		'slot-added': 'rendered | slots s0,s4,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | []',
		'slot-added/known': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'slot-removed':
			'rendered | slots s0,s2,s3 | focus none | composing none | pending none | - | accepted | [{"type":"report-focus-lost"}]',
		'slot-removed/unknown':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'slot-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s3 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s3"}]',
		'slot-pressed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'slot-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'slot-focused':
			'rendered | slots s0,s1,s2,s3 | focus s0 | composing none | pending none | - | accepted | [{"type":"select-slot","slot":"s0"}]',
		'slot-focused/later':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'slot-focused/moved':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing none | pending none | - | accepted | [{"type":"select-slot","slot":"s2"}]',
		'slot-focused/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'slot-blurred': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'slot-blurred/inside': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'slot-typed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"propose-value","value":"123","reason":"input-change","cause":"input","focus":3,"complete":"none"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/many':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/invalid':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"emit-invalid","value":"a","reason":"input-change","cause":"input"},{"type":"select-slot","slot":"s1"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/cleared':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1","reason":"input-clear","cause":"input","focus":null,"complete":"none"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/completing':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s3"}]',
		'slot-typed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'slot-pasted':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | handled | [{"type":"emit-invalid","value":"9 8-7","reason":"input-paste","cause":"paste"},{"type":"propose-value","value":"987","reason":"input-paste","cause":"paste","focus":3,"complete":"none"}]',
		'slot-pasted/unreadable':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"warn","warning":"unreadable-clipboard","length":4,"count":4}]',
		'slot-pasted/empty': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | handled | []',
		'slot-pasted/same-complete':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | handled | [{"type":"emit-complete","value":"1234","reason":"input-paste"},{"type":"submit-form"}]',
		'slot-pasted/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'slot-key-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/rtl':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s0"}]',
		'slot-key-pressed/end':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/boundary':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/backspace':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/backspace-empty':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":1,"complete":"none"}]',
		'slot-key-pressed/clear':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | handled | [{"type":"propose-value","value":"","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/delete':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | handled | [{"type":"propose-value","value":"2","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/same':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/other':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'slot-key-pressed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'slot-key-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'composition-started': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing s2: | pending none | - | accepted | []',
		'composition-started/android':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'composition-ended': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'composition-ended/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'hidden-input-added':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | hidden h0 | accepted | []',
		'hidden-input-removed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'hidden-input-focused':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'hidden-input-invalid':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | hidden input grown | accepted | []',
		'hidden-input-typed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"restore-hidden-input"},{"type":"propose-value","value":"1234","reason":"input-change","cause":"autofill","focus":3,"complete":"input-change"}]',
		'hidden-input-typed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"restore-hidden-input"}]',
		'proposal-settled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 123>3:none | - | accepted | []',
		'proposal-settled/refused':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"restore-slot","slot":"s1"}]',
		'value-changed': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'value-changed/shrunk':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | refocus after render | accepted | [{"type":"await-render"}]',
		'render-passed': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'disabled-changed': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'disabled-changed/enabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'length-changed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | accepted | [{"type":"warn","warning":"slot-count","length":6,"count":4}]',
		'pointer-entered':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | hover | accepted | []',
		'pointer-left': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'pointer-pressed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - press | accepted | [{"type":"watch-release"}]',
		'pointer-released': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'pointer-cancelled': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		rendered: 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'rendered/autofocus': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | ignored | []',
		'focus-requested':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'rendered/composing': {
		'slot-added': 'rendered | slots s0,s4,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | []',
		'slot-added/known': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-removed': 'rendered | slots s0,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | []',
		'slot-removed/unknown': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s3 | composing s2: | pending none | - | handled | [{"type":"focus-slot","slot":"s3"}]',
		'slot-pressed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-focused':
			'rendered | slots s0,s1,s2,s3 | focus s0 | composing s2: | pending none | - | accepted | [{"type":"select-slot","slot":"s0"}]',
		'slot-focused/later':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing s2: | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'slot-focused/moved':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"select-slot","slot":"s2"}]',
		'slot-focused/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-blurred': 'rendered | slots s0,s1,s2,s3 | focus none | composing s2: | pending none | - | accepted | []',
		'slot-blurred/inside': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-typed': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2:3 | pending none | - | accepted | []',
		'slot-typed/many': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2:3456 | pending none | - | accepted | []',
		'slot-typed/invalid':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"emit-invalid","value":"a","reason":"input-change","cause":"input"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/cleared':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"propose-value","value":"1","reason":"input-clear","cause":"input","focus":null,"complete":"none"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/completing':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s3"}]',
		'slot-typed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'slot-pasted':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | handled | [{"type":"emit-invalid","value":"9 8-7","reason":"input-paste","cause":"paste"},{"type":"propose-value","value":"987","reason":"input-paste","cause":"paste","focus":3,"complete":"none"}]',
		'slot-pasted/unreadable':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"warn","warning":"unreadable-clipboard","length":4,"count":4}]',
		'slot-pasted/empty': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | handled | []',
		'slot-pasted/same-complete':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | handled | [{"type":"emit-complete","value":"1234","reason":"input-paste"},{"type":"submit-form"}]',
		'slot-pasted/disabled': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/rtl': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/end': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/boundary':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/backspace':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/backspace-empty':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/clear':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/delete':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/same':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/other':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'slot-key-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'composition-started': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | []',
		'composition-started/android':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'composition-ended':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"compose","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s2"}]',
		'composition-ended/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing none | pending none | - | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'hidden-input-added':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | hidden h0 | accepted | []',
		'hidden-input-removed': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'hidden-input-focused':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing s2: | pending none | - | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'hidden-input-invalid':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | hidden input grown | accepted | []',
		'hidden-input-typed':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"restore-hidden-input"},{"type":"propose-value","value":"1234","reason":"input-change","cause":"autofill","focus":3,"complete":"input-change"}]',
		'hidden-input-typed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"restore-hidden-input"}]',
		'proposal-settled':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending 123>3:none | - | accepted | []',
		'proposal-settled/refused':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'value-changed': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'value-changed/shrunk':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | refocus after render | accepted | [{"type":"await-render"}]',
		'render-passed': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'disabled-changed': 'rendered | slots s0,s1,s2,s3 | focus none | composing s2: | pending none | - | accepted | []',
		'disabled-changed/enabled':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'length-changed':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | accepted | [{"type":"warn","warning":"slot-count","length":6,"count":4}]',
		'pointer-entered': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | hover | accepted | []',
		'pointer-left': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'pointer-pressed':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - press | accepted | [{"type":"watch-release"}]',
		'pointer-released': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'pointer-cancelled': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		rendered: 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'rendered/autofocus': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing s2: | pending none | - | ignored | []',
		'focus-requested':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing s2: | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'rendered/awaiting': {
		'slot-added': 'rendered | slots s0,s4,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | []',
		'slot-added/known':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'slot-removed':
			'rendered | slots s0,s2,s3 | focus none | composing none | pending 12>2:none | - | accepted | [{"type":"report-focus-lost"}]',
		'slot-removed/unknown':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'slot-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s3 | composing none | pending 12>2:none | - | handled | [{"type":"focus-slot","slot":"s3"}]',
		'slot-pressed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'slot-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'slot-focused':
			'rendered | slots s0,s1,s2,s3 | focus s0 | composing none | pending 12>2:none | - | accepted | [{"type":"select-slot","slot":"s0"}]',
		'slot-focused/later':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending 12>2:none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'slot-focused/moved':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing none | pending 12>2:none | - | accepted | [{"type":"select-slot","slot":"s2"}]',
		'slot-focused/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'slot-blurred':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending 12>2:none | - | accepted | []',
		'slot-blurred/inside':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'slot-typed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"propose-value","value":"123","reason":"input-change","cause":"input","focus":3,"complete":"none"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/many':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/invalid':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"emit-invalid","value":"a","reason":"input-change","cause":"input"},{"type":"select-slot","slot":"s1"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/cleared':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"propose-value","value":"1","reason":"input-clear","cause":"input","focus":null,"complete":"none"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/completing':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s3"}]',
		'slot-typed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'slot-pasted':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | handled | [{"type":"emit-invalid","value":"9 8-7","reason":"input-paste","cause":"paste"},{"type":"propose-value","value":"987","reason":"input-paste","cause":"paste","focus":3,"complete":"none"}]',
		'slot-pasted/unreadable':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"warn","warning":"unreadable-clipboard","length":4,"count":4}]',
		'slot-pasted/empty':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | handled | []',
		'slot-pasted/same-complete':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | handled | [{"type":"emit-complete","value":"1234","reason":"input-paste"},{"type":"submit-form"}]',
		'slot-pasted/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'slot-key-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending 12>2:none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/rtl':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending 12>2:none | - | handled | [{"type":"focus-slot","slot":"s0"}]',
		'slot-key-pressed/end':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending 12>2:none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/boundary':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending 12>2:none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/backspace':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/backspace-empty':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":1,"complete":"none"}]',
		'slot-key-pressed/clear':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | handled | [{"type":"propose-value","value":"","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/delete':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | handled | [{"type":"propose-value","value":"2","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/same':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending 12>2:none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/other':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'slot-key-pressed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'slot-key-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'composition-started':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing s2: | pending 12>2:none | - | accepted | []',
		'composition-started/android':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'composition-ended':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'composition-ended/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'hidden-input-added':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | hidden h0 | accepted | []',
		'hidden-input-removed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'hidden-input-focused':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending 12>2:none | - | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'hidden-input-invalid':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | hidden input grown | accepted | []',
		'hidden-input-typed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"restore-hidden-input"},{"type":"propose-value","value":"1234","reason":"input-change","cause":"autofill","focus":3,"complete":"input-change"}]',
		'hidden-input-typed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"restore-hidden-input"}]',
		'proposal-settled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 123>3:none | - | accepted | []',
		'proposal-settled/refused':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"restore-slot","slot":"s1"}]',
		'value-changed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'value-changed/shrunk':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending none | - | refocus after render | accepted | [{"type":"await-render"}]',
		'render-passed': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'disabled-changed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending 12>2:none | - | accepted | []',
		'disabled-changed/enabled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'length-changed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | accepted | [{"type":"warn","warning":"slot-count","length":6,"count":4}]',
		'pointer-entered':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | hover | accepted | []',
		'pointer-left': 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'pointer-pressed':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - press | accepted | [{"type":"watch-release"}]',
		'pointer-released':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'pointer-cancelled':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		rendered: 'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'rendered/autofocus':
			'rendered | slots s0,s1,s2,s3 | focus s1 | composing none | pending 12>2:none | - | ignored | []',
		'focus-requested':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending 12>2:none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'rendered/moving': {
		'slot-added':
			'rendered | slots s0,s4,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | []',
		'slot-added/known':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'slot-removed':
			'rendered | slots s0,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | []',
		'slot-removed/unknown':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'slot-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s3 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s3"}]',
		'slot-pressed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'slot-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'slot-focused':
			'rendered | slots s0,s1,s2,s3 | focus s0 | composing none | pending none | - | accepted | [{"type":"select-slot","slot":"s0"}]',
		'slot-focused/later':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'slot-focused/moved': 'rendered | slots s0,s1,s2,s3 | focus s2 | composing none | pending none | - | accepted | []',
		'slot-focused/disabled':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'slot-blurred': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'slot-blurred/inside':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'slot-typed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"propose-value","value":"123","reason":"input-change","cause":"input","focus":3,"complete":"none"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/many':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/invalid':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"emit-invalid","value":"a","reason":"input-change","cause":"input"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/cleared':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1","reason":"input-clear","cause":"input","focus":null,"complete":"none"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/completing':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s3"}]',
		'slot-typed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'slot-pasted':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"emit-invalid","value":"9 8-7","reason":"input-paste","cause":"paste"},{"type":"propose-value","value":"987","reason":"input-paste","cause":"paste","focus":3,"complete":"none"}]',
		'slot-pasted/unreadable':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"warn","warning":"unreadable-clipboard","length":4,"count":4}]',
		'slot-pasted/empty':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | []',
		'slot-pasted/same-complete':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"emit-complete","value":"1234","reason":"input-paste"},{"type":"submit-form"}]',
		'slot-pasted/disabled':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'slot-key-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/rtl':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s0"}]',
		'slot-key-pressed/end':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/boundary':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/backspace':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/backspace-empty':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":1,"complete":"none"}]',
		'slot-key-pressed/clear':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"propose-value","value":"","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/delete':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"propose-value","value":"2","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/same':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/other':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'slot-key-pressed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'slot-key-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'composition-started':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing s2: | pending none | - | accepted | []',
		'composition-started/android':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'composition-ended':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'composition-ended/disabled':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'hidden-input-added':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | hidden h0 | accepted | []',
		'hidden-input-removed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'hidden-input-focused':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'hidden-input-invalid':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | hidden input grown | accepted | []',
		'hidden-input-typed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"restore-hidden-input"},{"type":"propose-value","value":"1234","reason":"input-change","cause":"autofill","focus":3,"complete":"input-change"}]',
		'hidden-input-typed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"restore-hidden-input"}]',
		'proposal-settled':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending 123>3:none | - | accepted | []',
		'proposal-settled/refused':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'value-changed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'value-changed/shrunk':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | refocus after render | accepted | [{"type":"await-render"}]',
		'render-passed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'disabled-changed': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'disabled-changed/enabled':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'length-changed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"warn","warning":"slot-count","length":6,"count":4}]',
		'pointer-entered':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | hover | accepted | []',
		'pointer-left':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'pointer-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - press | accepted | [{"type":"watch-release"}]',
		'pointer-released':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'pointer-cancelled':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		rendered: 'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'rendered/autofocus':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | ignored | []',
		'focus-requested':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s2"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'rendered/hidden': {
		'slot-added':
			'rendered | slots s0,s4,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | []',
		'slot-added/known':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-removed':
			'rendered | slots s0,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | []',
		'slot-removed/unknown':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s3 | composing none | pending none | - | hidden h0 | handled | [{"type":"focus-slot","slot":"s3"}]',
		'slot-pressed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-focused':
			'rendered | slots s0,s1,s2,s3 | focus s0 | composing none | pending none | - | hidden h0 | accepted | [{"type":"select-slot","slot":"s0"}]',
		'slot-focused/later':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | hidden h0 | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'slot-focused/moved':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing none | pending none | - | hidden h0 | accepted | [{"type":"select-slot","slot":"s2"}]',
		'slot-focused/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-blurred':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-blurred/inside':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-typed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"propose-value","value":"123","reason":"input-change","cause":"input","focus":3,"complete":"none"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/many':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/invalid':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"emit-invalid","value":"a","reason":"input-change","cause":"input"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/cleared':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"propose-value","value":"1","reason":"input-clear","cause":"input","focus":null,"complete":"none"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/completing':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s3"}]',
		'slot-typed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'slot-pasted':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | handled | [{"type":"emit-invalid","value":"9 8-7","reason":"input-paste","cause":"paste"},{"type":"propose-value","value":"987","reason":"input-paste","cause":"paste","focus":3,"complete":"none"}]',
		'slot-pasted/unreadable':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"warn","warning":"unreadable-clipboard","length":4,"count":4}]',
		'slot-pasted/empty':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | handled | []',
		'slot-pasted/same-complete':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | handled | [{"type":"emit-complete","value":"1234","reason":"input-paste"},{"type":"submit-form"}]',
		'slot-pasted/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-key-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | hidden h0 | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/rtl':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | hidden h0 | handled | [{"type":"focus-slot","slot":"s0"}]',
		'slot-key-pressed/end':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | hidden h0 | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/boundary':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | hidden h0 | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/backspace':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/backspace-empty':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":1,"complete":"none"}]',
		'slot-key-pressed/clear':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | handled | [{"type":"propose-value","value":"","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/delete':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | handled | [{"type":"propose-value","value":"2","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/same':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | hidden h0 | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/other':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-key-pressed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'slot-key-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'composition-started':
			'rendered | slots s0,s1,s2,s3 | focus none | composing s2: | pending none | - | hidden h0 | accepted | []',
		'composition-started/android':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'composition-ended':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'composition-ended/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'hidden-input-added':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'hidden-input-removed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'hidden-input-focused':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | hidden h0 | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'hidden-input-invalid':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden input grown | hidden h0 | accepted | []',
		'hidden-input-typed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"restore-hidden-input"},{"type":"propose-value","value":"1234","reason":"input-change","cause":"autofill","focus":3,"complete":"input-change"}]',
		'hidden-input-typed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"restore-hidden-input"}]',
		'proposal-settled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending 123>3:none | - | hidden h0 | accepted | []',
		'proposal-settled/refused':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'value-changed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'value-changed/shrunk':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'render-passed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'disabled-changed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'disabled-changed/enabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'length-changed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | accepted | [{"type":"warn","warning":"slot-count","length":6,"count":4}]',
		'pointer-entered':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover | hidden h0 | accepted | []',
		'pointer-left':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'pointer-pressed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - press | hidden h0 | accepted | [{"type":"watch-release"}]',
		'pointer-released':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'pointer-cancelled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		rendered:
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'rendered/autofocus':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | hidden h0 | ignored | []',
		'focus-requested':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | hidden h0 | accepted | [{"type":"focus-slot","slot":"s2"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'rendered/pointer': {
		'slot-added':
			'rendered | slots s0,s4,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | []',
		'slot-added/known':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-removed':
			'rendered | slots s0,s2,s3 | focus none | composing none | pending none | hover press | accepted | []',
		'slot-removed/unknown':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s3 | composing none | pending none | hover press | handled | [{"type":"focus-slot","slot":"s3"}]',
		'slot-pressed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-focused':
			'rendered | slots s0,s1,s2,s3 | focus s0 | composing none | pending none | hover press | accepted | [{"type":"select-slot","slot":"s0"}]',
		'slot-focused/later':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | hover press | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'slot-focused/moved':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing none | pending none | hover press | accepted | [{"type":"select-slot","slot":"s2"}]',
		'slot-focused/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-blurred':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-blurred/inside':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-typed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"propose-value","value":"123","reason":"input-change","cause":"input","focus":3,"complete":"none"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/many':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/invalid':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"emit-invalid","value":"a","reason":"input-change","cause":"input"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/cleared':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"propose-value","value":"1","reason":"input-clear","cause":"input","focus":null,"complete":"none"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/completing':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s3"}]',
		'slot-typed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'slot-pasted':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | handled | [{"type":"emit-invalid","value":"9 8-7","reason":"input-paste","cause":"paste"},{"type":"propose-value","value":"987","reason":"input-paste","cause":"paste","focus":3,"complete":"none"}]',
		'slot-pasted/unreadable':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"warn","warning":"unreadable-clipboard","length":4,"count":4}]',
		'slot-pasted/empty':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | handled | []',
		'slot-pasted/same-complete':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | handled | [{"type":"emit-complete","value":"1234","reason":"input-paste"},{"type":"submit-form"}]',
		'slot-pasted/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-key-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | hover press | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/rtl':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | hover press | handled | [{"type":"focus-slot","slot":"s0"}]',
		'slot-key-pressed/end':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | hover press | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/boundary':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | hover press | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/backspace':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/backspace-empty':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":1,"complete":"none"}]',
		'slot-key-pressed/clear':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | handled | [{"type":"propose-value","value":"","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/delete':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | handled | [{"type":"propose-value","value":"2","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/same':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | hover press | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/other':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-key-pressed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'slot-key-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'composition-started':
			'rendered | slots s0,s1,s2,s3 | focus none | composing s2: | pending none | hover press | accepted | []',
		'composition-started/android':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'composition-ended':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'composition-ended/disabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'hidden-input-added':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | hidden h0 | accepted | []',
		'hidden-input-removed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'hidden-input-focused':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | hover press | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'hidden-input-invalid':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | hidden input grown | accepted | []',
		'hidden-input-typed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"restore-hidden-input"},{"type":"propose-value","value":"1234","reason":"input-change","cause":"autofill","focus":3,"complete":"input-change"}]',
		'hidden-input-typed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"restore-hidden-input"}]',
		'proposal-settled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending 123>3:none | hover press | accepted | []',
		'proposal-settled/refused':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'value-changed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'value-changed/shrunk':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'render-passed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'disabled-changed': 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | accepted | []',
		'disabled-changed/enabled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'length-changed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | accepted | [{"type":"warn","warning":"slot-count","length":6,"count":4}]',
		'pointer-entered':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'pointer-left':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - press | accepted | []',
		'pointer-pressed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'pointer-released':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover | accepted | []',
		'pointer-cancelled':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover | accepted | []',
		rendered: 'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'rendered/autofocus':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | hover press | ignored | []',
		'focus-requested':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | hover press | accepted | [{"type":"focus-slot","slot":"s2"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'rendered/refocusing': {
		'slot-added':
			'rendered | slots s0,s4,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | []',
		'slot-added/known':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'slot-removed':
			'rendered | slots s0,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | []',
		'slot-removed/unknown':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'slot-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s3 | composing none | pending none | - | refocus after render | handled | [{"type":"focus-slot","slot":"s3"}]',
		'slot-pressed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'slot-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'slot-focused':
			'rendered | slots s0,s1,s2,s3 | focus s0 | composing none | pending none | - | refocus after render | accepted | [{"type":"select-slot","slot":"s0"}]',
		'slot-focused/later':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | refocus after render | accepted | [{"type":"focus-slot","slot":"s2"}]',
		'slot-focused/moved':
			'rendered | slots s0,s1,s2,s3 | focus s2 | composing none | pending none | - | refocus after render | accepted | [{"type":"select-slot","slot":"s2"}]',
		'slot-focused/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'slot-blurred':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | refocus after render | accepted | []',
		'slot-blurred/inside':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'slot-typed':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"propose-value","value":"123","reason":"input-change","cause":"input","focus":3,"complete":"none"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/many':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s2"}]',
		'slot-typed/invalid':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"emit-invalid","value":"a","reason":"input-change","cause":"input"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/cleared':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"propose-value","value":"1","reason":"input-clear","cause":"input","focus":null,"complete":"none"},{"type":"restore-slot","slot":"s1"}]',
		'slot-typed/completing':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"propose-value","value":"1234","reason":"input-change","cause":"input","focus":3,"complete":"input-change"},{"type":"restore-slot","slot":"s3"}]',
		'slot-typed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"restore-slot","slot":"s2"}]',
		'slot-pasted':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | handled | [{"type":"emit-invalid","value":"9 8-7","reason":"input-paste","cause":"paste"},{"type":"propose-value","value":"987","reason":"input-paste","cause":"paste","focus":3,"complete":"none"}]',
		'slot-pasted/unreadable':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"warn","warning":"unreadable-clipboard","length":4,"count":4}]',
		'slot-pasted/empty':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | handled | []',
		'slot-pasted/same-complete':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | handled | [{"type":"emit-complete","value":"1234","reason":"input-paste"},{"type":"submit-form"}]',
		'slot-pasted/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'slot-key-pressed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | refocus after render | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/rtl':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | refocus after render | handled | [{"type":"focus-slot","slot":"s0"}]',
		'slot-key-pressed/end':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | refocus after render | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/boundary':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | refocus after render | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/backspace':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/backspace-empty':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | handled | [{"type":"propose-value","value":"1","reason":"keyboard","cause":"key","focus":1,"complete":"none"}]',
		'slot-key-pressed/clear':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | handled | [{"type":"propose-value","value":"","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/delete':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | handled | [{"type":"propose-value","value":"2","reason":"keyboard","cause":"key","focus":0,"complete":"none"}]',
		'slot-key-pressed/same':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | refocus after render | handled | [{"type":"focus-slot","slot":"s2"}]',
		'slot-key-pressed/other':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'slot-key-pressed/readonly':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'slot-key-pressed/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'composition-started':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing s2: | pending none | - | refocus after render | accepted | []',
		'composition-started/android':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'composition-ended':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'composition-ended/disabled':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'hidden-input-added':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | hidden h0 | accepted | []',
		'hidden-input-removed':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'hidden-input-focused':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | refocus after render | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'hidden-input-invalid':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | hidden input grown | accepted | []',
		'hidden-input-typed':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"restore-hidden-input"},{"type":"propose-value","value":"1234","reason":"input-change","cause":"autofill","focus":3,"complete":"input-change"}]',
		'hidden-input-typed/prevented':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"restore-hidden-input"}]',
		'proposal-settled':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending 123>3:none | - | refocus after render | accepted | []',
		'proposal-settled/refused':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"restore-slot","slot":"s3"}]',
		'value-changed':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'value-changed/shrunk':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'render-passed':
			'rendered | slots s0,s1,s2,s3 | focus moving to s0 | composing none | pending none | - | accepted | [{"type":"focus-slot","slot":"s0"}]',
		'disabled-changed':
			'rendered | slots s0,s1,s2,s3 | focus none | composing none | pending none | - | refocus after render | accepted | []',
		'disabled-changed/enabled':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'length-changed':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | accepted | [{"type":"warn","warning":"slot-count","length":6,"count":4}]',
		'pointer-entered':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | hover | refocus after render | accepted | []',
		'pointer-left':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'pointer-pressed':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - press | refocus after render | accepted | [{"type":"watch-release"}]',
		'pointer-released':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'pointer-cancelled':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		rendered:
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'rendered/autofocus':
			'rendered | slots s0,s1,s2,s3 | focus s3 | composing none | pending none | - | refocus after render | ignored | []',
		'focus-requested':
			'rendered | slots s0,s1,s2,s3 | focus moving to s2 | composing none | pending none | - | refocus after render | accepted | [{"type":"focus-slot","slot":"s2"}]',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		'slot-added': 'destroyed | ignored | []',
		'slot-added/known': 'destroyed | ignored | []',
		'slot-removed': 'destroyed | ignored | []',
		'slot-removed/unknown': 'destroyed | ignored | []',
		'slot-pressed': 'destroyed | ignored | []',
		'slot-pressed/prevented': 'destroyed | ignored | []',
		'slot-pressed/disabled': 'destroyed | ignored | []',
		'slot-focused': 'destroyed | ignored | []',
		'slot-focused/later': 'destroyed | ignored | []',
		'slot-focused/moved': 'destroyed | ignored | []',
		'slot-focused/disabled': 'destroyed | ignored | []',
		'slot-blurred': 'destroyed | ignored | []',
		'slot-blurred/inside': 'destroyed | ignored | []',
		'slot-typed': 'destroyed | ignored | []',
		'slot-typed/many': 'destroyed | ignored | []',
		'slot-typed/invalid': 'destroyed | ignored | []',
		'slot-typed/cleared': 'destroyed | ignored | []',
		'slot-typed/completing': 'destroyed | ignored | []',
		'slot-typed/readonly': 'destroyed | ignored | []',
		'slot-pasted': 'destroyed | ignored | []',
		'slot-pasted/unreadable': 'destroyed | ignored | []',
		'slot-pasted/empty': 'destroyed | ignored | []',
		'slot-pasted/same-complete': 'destroyed | ignored | []',
		'slot-pasted/disabled': 'destroyed | ignored | []',
		'slot-key-pressed': 'destroyed | ignored | []',
		'slot-key-pressed/rtl': 'destroyed | ignored | []',
		'slot-key-pressed/end': 'destroyed | ignored | []',
		'slot-key-pressed/boundary': 'destroyed | ignored | []',
		'slot-key-pressed/backspace': 'destroyed | ignored | []',
		'slot-key-pressed/backspace-empty': 'destroyed | ignored | []',
		'slot-key-pressed/clear': 'destroyed | ignored | []',
		'slot-key-pressed/delete': 'destroyed | ignored | []',
		'slot-key-pressed/same': 'destroyed | ignored | []',
		'slot-key-pressed/other': 'destroyed | ignored | []',
		'slot-key-pressed/readonly': 'destroyed | ignored | []',
		'slot-key-pressed/disabled': 'destroyed | ignored | []',
		'composition-started': 'destroyed | ignored | []',
		'composition-started/android': 'destroyed | ignored | []',
		'composition-ended': 'destroyed | ignored | []',
		'composition-ended/disabled': 'destroyed | ignored | []',
		'hidden-input-added': 'destroyed | ignored | []',
		'hidden-input-removed': 'destroyed | ignored | []',
		'hidden-input-focused': 'destroyed | ignored | []',
		'hidden-input-invalid': 'destroyed | ignored | []',
		'hidden-input-typed': 'destroyed | ignored | []',
		'hidden-input-typed/prevented': 'destroyed | ignored | []',
		'proposal-settled': 'destroyed | ignored | []',
		'proposal-settled/refused': 'destroyed | ignored | []',
		'value-changed': 'destroyed | ignored | []',
		'value-changed/shrunk': 'destroyed | ignored | []',
		'render-passed': 'destroyed | ignored | []',
		'disabled-changed': 'destroyed | ignored | []',
		'disabled-changed/enabled': 'destroyed | ignored | []',
		'length-changed': 'destroyed | ignored | []',
		'pointer-entered': 'destroyed | ignored | []',
		'pointer-left': 'destroyed | ignored | []',
		'pointer-pressed': 'destroyed | ignored | []',
		'pointer-released': 'destroyed | ignored | []',
		'pointer-cancelled': 'destroyed | ignored | []',
		rendered: 'destroyed | ignored | []',
		'rendered/autofocus': 'destroyed | ignored | []',
		'focus-requested': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-input-otp-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(name: string): string {
	return name.split('/')[0] ?? name;
}

describe('input otp transition table', () => {
	it('uses one context: value 12 of length 4', () => {
		expect(otpContext.value).toBe('12');
		expect(otpContext.length).toBe(4);
	});

	for (const row of Object.keys(table) as OtpRow[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as OtpColumnName[]) {
				test(column, () => {
					expect(otpOutcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('input-otp-next/src/lib/model/brn-input-otp-model.ts');
			stateKinds = declared(source, 'BrnInputOtpState', 'kind');
			eventTypes = declared(source, 'BrnInputOtpEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			expect(Object.entries(otpStarts).map(([row, state]) => [row, otpRowOf(state)])).toEqual(
				Object.keys(otpStarts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(otpColumns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(otpColumns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(otpColumns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as OtpRow[])
				expect(Object.keys(table[row])).toEqual(Object.keys(otpColumns));
		});
	});
});

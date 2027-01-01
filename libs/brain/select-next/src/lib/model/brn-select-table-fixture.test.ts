import { type BrnModifierKey, type BrnPx, brnMs, brnPx } from '@spartan-ng/brain/core';
import { type BrnSelectActivation, brnSelectEchoedKey } from './brn-select-activation';
import type {
	BrnSelectAlignedScroll,
	BrnSelectAlignedScrollTo,
	BrnSelectAlignment,
	BrnSelectAlignmentMeasure,
	BrnSelectAlignmentPin,
	BrnSelectBox,
} from './brn-select-alignment';
import {
	brnSelectAlignsItemWithTrigger,
	brnSelectAnchor,
	brnSelectAsksForPlacement,
	brnSelectHighlightedKey,
} from './brn-select-derived';
import type { BrnSelectListSource } from './brn-select-list-part';
import {
	type BrnSelectClick,
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectKeyTarget,
	type BrnSelectReleaseGuard,
	type BrnSelectScrollMeasure,
	type BrnSelectScrollMetrics,
	type BrnSelectState,
	type BrnSelectStep,
	type BrnSelectedValue,
	brnInitialSelectState,
} from './brn-select-model';
import { brnSelectGuardAllows, brnSelectPressedKey } from './brn-select-press';
import { nextBrnSelectState } from './brn-select-steps';

export type Key = string;
export type Value = string;
export type List = string;
export interface Mark {
	readonly mark: string;
}
export interface Part {
	readonly part: string;
}
export type State = BrnSelectState<Key, Value, List, Mark, Part>;
export type Cause = string;
export type Event = BrnSelectEvent<Key, Value, List, Mark, Part, Cause>;
export type Step = BrnSelectStep<Key, Value, List, Mark, Part, Cause>;
export type Command = BrnSelectCommand<Key, Value, List, Mark, Part, Cause>;
export type Context = BrnSelectContext<Value>;
export type Row =
	| State['kind']
	| 'closed/mounting'
	| 'closed/wanted'
	| 'open/ready'
	| 'open/listed'
	| 'open/sizing'
	| 'open/placed'
	| 'open/placed-fixed'
	| 'open/refused'
	| 'open/anchored'
	| 'open/pen-over'
	| 'closed/trigger-pressed'
	| 'open/trigger-pressed'
	| 'closing/trigger-pressed'
	| 'open/dragged'
	| 'closing/placed'
	| 'open/touched'
	| 'open/scrolling'
	| 'open/multiple'
	| 'open/echoing'
	| 'open/echoing-released'
	| 'open/activating'
	| 'open/settled'
	| 'open/reconciling'
	| 'open/settled-reconciling'
	| 'closed/reconciling'
	| 'closing/reconciling'
	| 'closed/unknown-initial'
	| 'open/unknown-initial'
	| 'closed/written-initial'
	| 'open/written-initial'
	| 'closing/unknown-initial'
	| 'closing/written-initial'
	| 'closed/captured-initial'
	| 'open/captured-initial'
	| 'closing/captured-initial'
	| 'closed/multiple-captured-initial'
	| 'closed/multiple-written-initial'
	| 'open/reconciling-from-empty'
	| 'closing/queried'
	| 'closing/queried-lit'
	| 'closed/reset-pending';

export const CONTEXT: Context = {
	disabled: false,
	readOnly: false,
	filterable: false,
	matching: { kind: 'off' },
	controlledQuery: null,
	highlightItemOnHover: true,
	alignItemWithTrigger: true,
	itemsMounted: 'on-focus',
	popupMounted: false,
	openInput: 'mouse',
	popupPlacedBy: 'behavior',
	openAction: 'activate',
	isItemEqualToValue: (item, value) => Object.is(item, value),
	itemToStringValue: (value) => value,
	itemToStringLabel: (value) => value,
	typeaheadResetMs: brnMs(750),
	selectionGuardMs: brnMs(400),
	scrollTickMs: brnMs(40),
	dragThresholdPx: brnPx(8),
	scrollEdgeTolerancePx: brnPx(1),
};

export function px(value: number): BrnPx {
	return brnPx(value);
}

export function entry(key: Key, label: string | null, disabled = false): BrnSelectEntry<Key, Value> {
	return { key, value: (label ?? key).toLowerCase(), label, disabled };
}

export function single(value: Value | null): BrnSelectedValue<Value> {
	return { kind: 'single', value };
}

export function multiple(...values: Value[]): BrnSelectedValue<Value> {
	return { kind: 'multiple', values };
}

export const ENTRIES = [entry('a', 'Apple'), entry('b', 'Banana'), entry('c', 'Cherry'), entry('d', 'Date', true)];

export function measure(scrollTop: number, rest: Partial<BrnSelectScrollMeasure> = {}): BrnSelectScrollMeasure {
	return {
		scrollTop: px(scrollTop),
		maxScrollTop: px(60),
		clientHeight: px(60),
		items: [0, 30, 60, 90].map((top) => ({ top: px(top), height: px(30) })),
		...rest,
	};
}

function placedAsThePopoverWould(context: Context): Context['popupPlacedBy'] {
	return brnSelectAsksForPlacement(context) && context.openInput !== 'touch' ? 'behavior' : 'engine';
}

export function contextOf(context: Partial<Context> = {}): Context {
	const merged = { ...CONTEXT, ...context };
	return { ...merged, popupPlacedBy: context.popupPlacedBy ?? placedAsThePopoverWould(merged) };
}

export function step(state: State, event: Event, context: Partial<Context> = {}): Step {
	return nextBrnSelectState(state, event, contextOf(context));
}

export function after(state: State, events: readonly Event[], context: Partial<Context> = {}): State {
	return events.reduce((current, event) => step(current, event, context).state, state);
}

function follows(key: Key, order: readonly Key[]): (other: Key) => boolean {
	return (other) => {
		const [mine, theirs] = [order.indexOf(key), order.indexOf(other)];
		return mine === -1 || theirs === -1 ? other < key : theirs < mine;
	};
}

function keysOf(entries: readonly BrnSelectEntry<Key, Value>[]): Key[] {
	return entries.map((item) => item.key);
}

export function added(item: BrnSelectEntry<Key, Value>, order: readonly Key[] = []): Event {
	return { type: 'item-added', entry: item, follows: follows(item.key, order) };
}

export function changed(item: BrnSelectEntry<Key, Value>, order: readonly Key[] = []): Event {
	return { type: 'item-changed', entry: item, follows: follows(item.key, order) };
}

export function removed(key: Key): Event {
	return { type: 'item-removed', key };
}

export function relisting(state: State, entries: readonly BrnSelectEntry<Key, Value>[]): Event[] {
	const before = state.kind === 'destroyed' ? [] : keysOf(state.entries);
	const order = keysOf(entries);
	return [
		...before.filter((key) => !order.includes(key)).map(removed),
		...entries.filter((item) => !before.includes(item.key)).map((item) => added(item, order)),
	];
}

export function listed(value: BrnSelectedValue<Value>, entries = ENTRIES): State {
	const empty = brnInitialSelectState<Key, Value, List, Mark, Part>(value);
	return after(empty, [...relisting(empty, entries), { type: 'items-settled' }]);
}

export function listedWithoutInitial(value: BrnSelectedValue<Value>): State {
	const empty = brnInitialSelectState<Key, Value, List, Mark, Part>(value, { kind: 'unknown' });
	return after(empty, [...relisting(empty, ENTRIES), { type: 'items-settled' }]);
}

function unknownInitial(): State {
	return listedWithoutInitial(single('banana'));
}

function writtenInitial(): State {
	return after(unknownInitial(), [{ type: 'form-written', value: single('apple') }]);
}

function capturedInitial(): State {
	return after(unknownInitial(), [{ type: 'initialised' }]);
}

function fromEmpty(): State {
	const empty = after(brnInitialSelectState<Key, Value, List, Mark, Part>(single('banana')), [
		{ type: 'popup-opened' },
	]);
	return after(empty, relisting(empty, ENTRIES));
}

export function opened(value: BrnSelectedValue<Value>, context: Partial<Context> = {}): State {
	return after(listed(value), [{ type: 'popup-opened' }], context);
}

export function settled(value: BrnSelectedValue<Value>, context: Partial<Context> = {}): State {
	return after(opened(value, context), [{ type: 'opening-settled', opening: 1 }], context);
}

function indicator(mark: string): Mark {
	return { mark };
}

export const MARKS: Readonly<Record<Key, Mark>> = {
	a: indicator('a'),
	b: indicator('b'),
	c: indicator('c'),
	d: indicator('d'),
};
const UNKNOWN_MARK = indicator('unknown');

function part(name: string): Part {
	return { part: name };
}

export const TEXTS: Readonly<Record<Key, Part>> = { a: part('a'), b: part('b'), c: part('c'), d: part('d') };
export const VALUE_PART = part('value');
const UNKNOWN_PART = part('unknown');

export function marked(state: State): State {
	const marks = Object.entries(MARKS).map(([key, mark]): Event => ({ type: 'indicator-added', key, indicator: mark }));
	const texts = Object.entries(TEXTS).map(([key, text]): Event => ({ type: 'item-text-added', key, text }));
	return after(state, [...marks, ...texts, { type: 'value-part-added', part: VALUE_PART }]);
}

function markedAndOpened(value: BrnSelectedValue<Value>): State {
	return after(marked(listed(value)), [{ type: 'popup-opened' }]);
}

const LIST: List = 'first list';
const OTHER_LIST: List = 'second list';

const METRICS: BrnSelectScrollMetrics = { scrollTop: px(20), maxScrollTop: px(60) };

function box(left: number, top: number, width: number, height: number): BrnSelectBox {
	return { left: px(left), top: px(top), width: px(width), height: px(height) };
}

export const MEASURE: BrnSelectAlignmentMeasure = {
	trigger: box(10, 300, 80, 30),
	positioner: box(10, 0, 108, 200),
	value: box(10, 300, 60, 30),
	text: box(10, 0, 80, 30),
	scrollHeight: px(400),
	borderBottom: px(0),
	marginTop: null,
	marginBottom: null,
	minHeight: null,
	maxPopupHeight: null,
	viewportWidth: px(400),
	viewportHeight: px(720),
	rtl: false,
	pinchZoomed: false,
};

export const SIZED: Event = { type: 'alignment-sized', maxScrollTop: px(200), overflow: ['x', 'y'] };

const SCROLL: BrnSelectAlignedScroll = {
	scrollTop: px(100),
	maxScrollTop: px(200),
	positionerHeight: px(200),
	viewportHeight: px(720),
	marginTop: px(10),
	marginBottom: px(10),
	maxPopupHeight: null,
};

function sourceName(source: BrnSelectListSource<List>): string {
	if (source.kind === 'popup') return 'popup';
	return source.ref === LIST ? 'first' : 'second';
}

function listName(ref: List, id: string): string {
	return ref === LIST ? id : `${id}(second)`;
}

const UNALIGNED: Partial<Context> = { alignItemWithTrigger: false };
const closed = marked(listed(single('banana')));
const open = markedAndOpened(single('banana'));
const ready = after(open, [{ type: 'selection-guard-elapsed' }]);
function measuring(measure: BrnSelectAlignmentMeasure): State {
	return after(ready, [{ type: 'popup-positioned' }, { type: 'alignment-measured', measure }]);
}

const sizing = measuring(MEASURE);
const placed = after(sizing, [SIZED]);
const echoing = after(markedAndOpened(multiple('banana')), [
	{ type: 'selection-guard-elapsed' },
	{
		type: 'key-pressed',
		press: { on: { kind: 'item', key: 'c' }, key: 'Enter', modifiers: [], composing: false, at: 1000 },
		cause: 'keydown',
	},
]);

const CLOSING: readonly Event[] = [{ type: 'popup-opened' }, { type: 'popup-closed' }];

const FILTERABLE: Partial<Context> = {
	filterable: true,
	matching: { kind: 'test', test: (text, query) => text.toLowerCase().includes(query.toLowerCase()) },
};

const QUERIED = after(ready, [{ type: 'query-written', value: 'an' }], FILTERABLE);
const QUERIED_LIT = after(QUERIED, [pressed({ kind: 'text-field' }, 'ArrowDown')], FILTERABLE);
const QUERIED_LIT_CLOSING = after(QUERIED_LIT, [{ type: 'popup-closed' }], FILTERABLE);

export const starts: Record<Row, State> = {
	closed,
	'closed/mounting': after(closed, [{ type: 'autofilled', text: 'Apple', cause: 'change' }]),
	'closed/wanted': after(closed, [{ type: 'trigger-focused' }]),
	open,
	'open/ready': ready,
	'open/listed': after(ready, [{ type: 'list-added', ref: LIST, id: 'list-1' }]),
	'open/sizing': sizing,
	'open/placed': placed,
	'open/placed-fixed': after(measuring({ ...MEASURE, maxPopupHeight: px(100) }), [SIZED]),
	'open/refused': after(measuring({ ...MEASURE, pinchZoomed: true }), [SIZED]),
	'open/dragged': after(open, [{ type: 'item-dragged', dy: px(8) }]),
	'open/anchored': after(closed, [{ type: 'popup-opened' }, { type: 'selection-guard-elapsed' }], UNALIGNED),
	'open/pen-over': after(ready, [{ type: 'item-entered', key: 'a', pointerType: 'pen' }]),
	'closed/trigger-pressed': after(closed, [{ type: 'trigger-pressed' }]),
	'open/trigger-pressed': after(ready, [{ type: 'trigger-pressed' }]),
	'closing/trigger-pressed': after(open, [{ type: 'trigger-pressed' }, { type: 'popup-closed' }]),
	'closing/placed': after(placed, [{ type: 'popup-closed' }]),
	'open/touched': after(ready, [{ type: 'item-entered', key: 'a', pointerType: 'touch' }]),
	'open/scrolling': after(ready, [{ type: 'arrow-hovered', direction: 'down', moved: true, arrowHeight: px(10) }]),
	'open/multiple': markedAndOpened(multiple('banana')),
	'open/echoing': echoing,
	'open/echoing-released': after(echoing, [{ type: 'key-released', key: 'Enter' }]),
	'open/activating': after(echoing, [{ type: 'echo-ended' }]),
	'open/settled': after(open, [{ type: 'opening-settled', opening: 1 }]),
	'open/reconciling': after(open, [removed('b')]),
	'open/settled-reconciling': after(open, [{ type: 'opening-settled', opening: 1 }, removed('b')]),
	'closed/reconciling': after(closed, [removed('b')]),
	'closing/reconciling': after(open, [{ type: 'popup-closed' }, removed('b')]),
	'closed/unknown-initial': unknownInitial(),
	'open/unknown-initial': after(unknownInitial(), [{ type: 'popup-opened' }]),
	'closed/written-initial': writtenInitial(),
	'open/written-initial': after(writtenInitial(), [{ type: 'popup-opened' }]),
	'closing/unknown-initial': after(unknownInitial(), CLOSING),
	'closing/written-initial': after(writtenInitial(), CLOSING),
	'closed/captured-initial': capturedInitial(),
	'open/captured-initial': after(capturedInitial(), [{ type: 'popup-opened' }]),
	'closing/captured-initial': after(capturedInitial(), CLOSING),
	'closed/multiple-captured-initial': after(listedWithoutInitial(multiple('banana')), [{ type: 'initialised' }]),
	'closed/multiple-written-initial': after(listedWithoutInitial(multiple('banana')), [
		{ type: 'form-written', value: multiple('apple') },
	]),
	'open/reconciling-from-empty': fromEmpty(),
	closing: after(open, [{ type: 'popup-closed' }]),
	'closing/queried': after(QUERIED, [{ type: 'popup-closed' }], FILTERABLE),
	'closing/queried-lit': QUERIED_LIT_CLOSING,
	'closed/reset-pending': after(QUERIED_LIT_CLOSING, [{ type: 'popup-hidden' }], FILTERABLE),
	destroyed: { kind: 'destroyed' },
};

type KeyPressed = Extract<Event, { readonly type: 'key-pressed' }>;
type Clicked = Extract<Event, { readonly type: 'item-clicked' }>;

interface Sent<Sending extends Event = Event> {
	readonly event: Sending;
	readonly context: Partial<Context>;
}

function pressed(on: BrnSelectKeyTarget<Key>, key: string, modifiers: readonly BrnModifierKey[] = []): KeyPressed {
	return { type: 'key-pressed', press: { on, key, modifiers, composing: false, at: 1000 }, cause: 'keydown' };
}

function clicked(key: Key, click: BrnSelectClick): Clicked {
	return { type: 'item-clicked', key, click, cause: 'click' };
}

function sent<Sending extends Event>(event: Sending, context: Partial<Context> = {}): Sent<Sending> {
	return { event, context };
}

export const columns = {
	'item-added': sent(added(entry('e', 'Elderberry'))),
	'item-added/first': sent(added(entry('0', 'Zero'))),
	'item-changed': sent(changed(entry('c', 'Cranberry'))),
	'item-changed/disabled': sent(changed(entry('b', 'Banana', true))),
	'item-changed/unknown': sent(changed(entry('e', 'Elderberry'))),
	'item-changed/selected': sent(changed({ key: 'c', value: 'banana', label: 'Cherry', disabled: false })),
	'item-removed': sent(removed('a')),
	'item-removed/selected': sent(removed('b')),
	'item-removed/unknown': sent(removed('e')),
	'indicator-added': sent({ type: 'indicator-added', key: 'b', indicator: UNKNOWN_MARK }),
	'indicator-added/known': sent({ type: 'indicator-added', key: 'b', indicator: MARKS['b'] ?? UNKNOWN_MARK }),
	'indicator-removed': sent({ type: 'indicator-removed', indicator: MARKS['c'] ?? UNKNOWN_MARK }),
	'indicator-removed/unknown': sent({ type: 'indicator-removed', indicator: UNKNOWN_MARK }),
	'value-part-added': sent({ type: 'value-part-added', part: UNKNOWN_PART }),
	'value-part-added/known': sent({ type: 'value-part-added', part: VALUE_PART }),
	'value-part-removed': sent({ type: 'value-part-removed', part: VALUE_PART }),
	'value-part-removed/unknown': sent({ type: 'value-part-removed', part: UNKNOWN_PART }),
	'item-text-added': sent({ type: 'item-text-added', key: 'b', text: UNKNOWN_PART }),
	'item-text-added/known': sent({ type: 'item-text-added', key: 'b', text: TEXTS['b'] ?? UNKNOWN_PART }),
	'item-text-removed': sent({ type: 'item-text-removed', text: TEXTS['b'] ?? UNKNOWN_PART }),
	'item-text-removed/unknown': sent({ type: 'item-text-removed', text: UNKNOWN_PART }),
	'scroll-arrow-added': sent({ type: 'scroll-arrow-added' }),
	'scroll-arrow-removed': sent({ type: 'scroll-arrow-removed' }),
	'label-added': sent({ type: 'label-added' }),
	'label-removed': sent({ type: 'label-removed' }),
	'item-equality-input': sent({ type: 'item-equality-input' }),
	'item-equality-input/by-length': sent(
		{ type: 'item-equality-input' },
		{ isItemEqualToValue: (item, value) => item.length === value.length },
	),
	'value-changed': sent({ type: 'value-changed', value: single('cherry'), source: 'written' }),
	'value-changed/cleared': sent({ type: 'value-changed', value: single(null), source: 'written' }),
	'value-changed/multiple': sent({ type: 'value-changed', value: multiple('cherry'), source: 'written' }),
	'value-changed/proposed': sent({ type: 'value-changed', value: single('cherry'), source: 'proposed' }),
	'value-changed/cleared-proposed': sent({ type: 'value-changed', value: single(null), source: 'proposed' }),
	'value-changed/multiple-proposed': sent({ type: 'value-changed', value: multiple('cherry'), source: 'proposed' }),
	'mode-changed': sent({ type: 'mode-changed', value: multiple('cherry') }),
	'mode-changed/same-kind': sent({ type: 'mode-changed', value: single('cherry') }),
	'popup-opened': sent({ type: 'popup-opened' }),
	'popup-opened/touch': sent({ type: 'popup-opened' }, { openInput: 'touch' }),
	'popup-closed': sent({ type: 'popup-closed' }),
	'popup-hidden': sent({ type: 'popup-hidden' }),
	'selection-guard-elapsed': sent({ type: 'selection-guard-elapsed' }),
	'trigger-focused': sent({ type: 'trigger-focused' }),
	'trigger-pressed': sent({ type: 'trigger-pressed' }),
	'next-press-began': sent({ type: 'next-press-began' }),
	'trigger-clicked': sent({ type: 'trigger-clicked' }),
	'window-resized': sent({ type: 'window-resized' }),
	'focus-left': sent({ type: 'focus-left' }),
	'key-pressed': sent(pressed({ kind: 'trigger' }, 'c')),
	'key-pressed/space': sent(pressed({ kind: 'trigger' }, ' ')),
	'key-pressed/read-only': sent(pressed({ kind: 'trigger' }, 'c'), { readOnly: true }),
	'key-pressed/disabled': sent(pressed({ kind: 'trigger' }, 'c'), { disabled: true }),
	'key-pressed/modified': sent(pressed({ kind: 'trigger' }, 'c', ['Control'])),
	'key-pressed/arrow-up': sent(pressed({ kind: 'trigger' }, 'ArrowUp')),
	'key-pressed/popup-letter': sent(pressed({ kind: 'popup' }, 'c')),
	'key-pressed/popup-end': sent(pressed({ kind: 'popup' }, 'End')),
	'key-pressed/popup-arrow-down': sent(pressed({ kind: 'popup' }, 'ArrowDown')),
	'key-pressed/popup-home': sent(pressed({ kind: 'popup' }, 'Home')),
	'key-pressed/popup-shift-tab': sent(pressed({ kind: 'popup' }, 'Tab', ['Shift'])),
	'key-pressed/text-field-letter': sent(pressed({ kind: 'text-field' }, 'c')),
	'key-pressed/text-field-arrow-down': sent(pressed({ kind: 'text-field' }, 'ArrowDown')),
	'key-pressed/text-field-shift-tab': sent(pressed({ kind: 'text-field' }, 'Tab', ['Shift'])),
	'key-pressed/text-field-arrow-down/filterable': sent(pressed({ kind: 'text-field' }, 'ArrowDown'), FILTERABLE),
	'key-pressed/text-field-enter/filterable': sent(pressed({ kind: 'text-field' }, 'Enter'), FILTERABLE),
	'key-pressed/text-field-letter/filterable': sent(pressed({ kind: 'text-field' }, 'c'), FILTERABLE),
	'key-pressed/trigger-arrow-down/filterable': sent(pressed({ kind: 'trigger' }, 'ArrowDown'), FILTERABLE),
	'key-pressed/trigger-letter/filterable': sent(pressed({ kind: 'trigger' }, 'c'), FILTERABLE),
	'key-pressed/item-enter': sent(pressed({ kind: 'item', key: 'a' }, 'Enter')),
	'key-pressed/item-space': sent(pressed({ kind: 'item', key: 'a' }, ' ')),
	'key-pressed/disabled-item': sent(pressed({ kind: 'item', key: 'd' }, 'Enter')),
	'key-released': sent({ type: 'key-released', key: 'Enter' }),
	'key-released/space': sent({ type: 'key-released', key: ' ' }),
	'key-released/other': sent({ type: 'key-released', key: 'c' }),
	'echo-ended': sent({ type: 'echo-ended' }),
	'item-hovered': sent({ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true }),
	'item-hovered/still': sent({ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: false }),
	'item-hovered/disabled-item': sent({ type: 'item-hovered', key: 'd', pointerType: 'mouse', moved: true }),
	'item-hovered/no-hover-highlight': sent(
		{ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true },
		{ highlightItemOnHover: false },
	),
	'items-left': sent({ type: 'items-left', pointerType: 'mouse', to: 'outside' }),
	'items-left/another-item': sent({ type: 'items-left', pointerType: 'mouse', to: 'another-item' }),
	'items-left/touch': sent({ type: 'items-left', pointerType: 'touch', to: 'outside' }),
	'item-focused': sent({ type: 'item-focused', key: 'c' }),
	'item-focused/highlighted': sent({ type: 'item-focused', key: 'b' }),
	'item-focused/unknown': sent({ type: 'item-focused', key: 'e' }),
	'item-entered': sent({ type: 'item-entered', key: 'a', pointerType: 'mouse' }),
	'item-entered/touch': sent({ type: 'item-entered', key: 'a', pointerType: 'touch' }),
	'item-pointer-down': sent({ type: 'item-pointer-down', key: 'a', pointerType: 'mouse' }),
	'item-pointer-down/disabled-item': sent({ type: 'item-pointer-down', key: 'd', pointerType: 'mouse' }),
	'item-pointer-down/disabled': sent({ type: 'item-pointer-down', key: 'a', pointerType: 'mouse' }, { disabled: true }),
	'item-pointer-down/touch': sent({ type: 'item-pointer-down', key: 'a', pointerType: 'touch' }),
	'item-pointer-down/unknown': sent({ type: 'item-pointer-down', key: 'e', pointerType: 'mouse' }),
	'item-dragged': sent({ type: 'item-dragged', dy: px(8) }),
	'item-released': sent({ type: 'item-released', key: 'a', cause: 'mouseup' }),
	'item-released/selected': sent({ type: 'item-released', key: 'b', cause: 'mouseup' }),
	'item-clicked': sent(clicked('a', { kind: 'pointer', pointerType: 'mouse' })),
	'item-clicked/touch': sent(clicked('a', { kind: 'pointer', pointerType: 'touch' })),
	'item-clicked/disabled-item': sent(clicked('d', { kind: 'pointer', pointerType: 'touch' })),
	'item-clicked/virtual': sent(clicked('a', { kind: 'virtual', pointerData: true })),
	'item-clicked/virtual-highlighted': sent(clicked('b', { kind: 'virtual', pointerData: false })),
	'item-clicked/virtual-elsewhere': sent(clicked('a', { kind: 'virtual', pointerData: false })),
	'item-clicked/echo': sent(clicked('c', { kind: 'virtual', pointerData: true })),
	'item-clicked/read-only': sent(clicked('a', { kind: 'virtual', pointerData: true }), {
		readOnly: true,
	}),
	'list-added': sent({ type: 'list-added', ref: LIST, id: 'list-1' }),
	'list-added/second': sent({ type: 'list-added', ref: OTHER_LIST, id: 'list-2' }),
	'list-renamed': sent({ type: 'list-renamed', ref: LIST, id: 'list-3' }),
	'list-renamed/other': sent({ type: 'list-renamed', ref: OTHER_LIST, id: 'list-3' }),
	'list-removed': sent({ type: 'list-removed', ref: LIST }),
	'list-removed/other': sent({ type: 'list-removed', ref: OTHER_LIST }),
	'list-measured': sent({ type: 'list-measured', source: { kind: 'popup' }, metrics: METRICS }),
	'list-measured/unaligned': sent(
		{ type: 'list-measured', source: { kind: 'popup' }, metrics: METRICS },
		{ alignItemWithTrigger: false },
	),
	'list-measured/list': sent({ type: 'list-measured', source: { kind: 'list', ref: LIST }, metrics: METRICS }),
	'list-measured/other-list': sent({
		type: 'list-measured',
		source: { kind: 'list', ref: OTHER_LIST },
		metrics: METRICS,
	}),
	'arrow-hovered': sent({ type: 'arrow-hovered', direction: 'down', moved: true, arrowHeight: px(10) }),
	'arrow-hovered/still': sent({ type: 'arrow-hovered', direction: 'down', moved: false, arrowHeight: px(10) }),
	'arrow-left': sent({ type: 'arrow-left' }),
	'scroll-tick-elapsed': sent({ type: 'scroll-tick-elapsed', measure: measure(20) }),
	'scroll-tick-elapsed/edge': sent({ type: 'scroll-tick-elapsed', measure: measure(59.5) }),
	'scroll-tick-elapsed/no-scroller': sent({ type: 'scroll-tick-elapsed', measure: null }),
	'popup-positioned': sent({ type: 'popup-positioned' }),
	'popup-positioned/unaligned': sent({ type: 'popup-positioned' }, { alignItemWithTrigger: false }),
	'opening-settled': sent({ type: 'opening-settled', opening: 1 }),
	'opening-settled/stale': sent({ type: 'opening-settled', opening: 0 }),
	'items-settled': sent({ type: 'items-settled' }),
	initialised: sent({ type: 'initialised' }),
	created: sent({ type: 'created' }),
	'form-written': sent({ type: 'form-written', value: single('cherry') }),
	'form-written/multiple': sent({ type: 'form-written', value: multiple('cherry') }),
	'alignment-measured': sent({ type: 'alignment-measured', measure: MEASURE }),
	'alignment-sized': sent(SIZED),
	'alignment-unmeasurable': sent({ type: 'alignment-unmeasurable' }),
	'aligned-scroll-measured': sent({ type: 'aligned-scroll-measured', source: { kind: 'popup' }, scroll: SCROLL }),
	'aligned-list-settled': sent({ type: 'aligned-list-settled', source: { kind: 'popup' }, metrics: METRICS }),
	autofilled: sent({ type: 'autofilled', text: 'CHERRY', cause: 'change' }),
	'autofilled/mounted': sent({ type: 'autofilled', text: 'CHERRY', cause: 'change' }, { popupMounted: true }),
	'autofilled/on-open': sent({ type: 'autofilled', text: 'CHERRY', cause: 'change' }, { itemsMounted: 'on-open' }),
	'popup-mounted': sent({ type: 'popup-mounted' }),
	'items-mounted-input': sent({ type: 'items-mounted-input' }),
	'items-mounted-input/always': sent({ type: 'items-mounted-input' }, { itemsMounted: 'always' }),
	'items-mounted-input/on-open': sent({ type: 'items-mounted-input' }, { itemsMounted: 'on-open' }),
	'trigger-focused/on-open': sent({ type: 'trigger-focused' }, { itemsMounted: 'on-open' }),
	'hidden-input-focused': sent({ type: 'hidden-input-focused' }),
	'query-edited': sent({ type: 'query-edited', value: 'an' }),
	'query-edited/filterable': sent({ type: 'query-edited', value: 'an' }, FILTERABLE),
	'query-edited/unchanged': sent({ type: 'query-edited', value: '' }, FILTERABLE),
	'query-written': sent({ type: 'query-written', value: 'an' }),
	'query-written/filterable': sent({ type: 'query-written', value: 'an' }, FILTERABLE),
	'clear-pressed': sent({ type: 'clear-pressed' }),
	'clear-pressed/filterable': sent({ type: 'clear-pressed' }, FILTERABLE),
	'input-focus-changed': sent({ type: 'input-focus-changed', focused: true }, FILTERABLE),
	'input-focus-changed/blurred': sent({ type: 'input-focus-changed', focused: false }, FILTERABLE),
	'popup-hidden/filterable': sent({ type: 'popup-hidden' }, FILTERABLE),
	'highlight-reported': sent({ type: 'highlight-reported', outcome: 'emitted' }, FILTERABLE),
	'highlight-reported/failed': sent({ type: 'highlight-reported', outcome: 'failed' }, FILTERABLE),
	'change-proposed': sent({ type: 'change-proposed', outcome: 'emitted' }),
	'change-proposed/failed': sent({ type: 'change-proposed', outcome: 'failed' }),
	'query-proposed': sent({ type: 'query-proposed', outcome: 'emitted' }, FILTERABLE),
	'query-proposed/failed': sent({ type: 'query-proposed', outcome: 'failed' }, FILTERABLE),
	destroyed: sent({ type: 'destroyed' }),
} satisfies Record<string, Sent>;

export type ColumnName = keyof typeof columns;
export type SentType = (typeof columns)[ColumnName]['event']['type'];

export const columnsByType = {
	'item-added': ['item-added', 'item-added/first'],
	'item-changed': ['item-changed', 'item-changed/disabled', 'item-changed/unknown', 'item-changed/selected'],
	'item-removed': ['item-removed', 'item-removed/selected', 'item-removed/unknown'],
	'indicator-added': ['indicator-added', 'indicator-added/known'],
	'indicator-removed': ['indicator-removed', 'indicator-removed/unknown'],
	'value-part-added': ['value-part-added', 'value-part-added/known'],
	'value-part-removed': ['value-part-removed', 'value-part-removed/unknown'],
	'item-text-added': ['item-text-added', 'item-text-added/known'],
	'item-text-removed': ['item-text-removed', 'item-text-removed/unknown'],
	'scroll-arrow-added': ['scroll-arrow-added'],
	'scroll-arrow-removed': ['scroll-arrow-removed'],
	'label-added': ['label-added'],
	'label-removed': ['label-removed'],
	'item-equality-input': ['item-equality-input', 'item-equality-input/by-length'],
	'value-changed': [
		'value-changed',
		'value-changed/cleared',
		'value-changed/multiple',
		'value-changed/proposed',
		'value-changed/cleared-proposed',
		'value-changed/multiple-proposed',
	],
	'mode-changed': ['mode-changed', 'mode-changed/same-kind'],
	'popup-opened': ['popup-opened', 'popup-opened/touch'],
	'popup-closed': ['popup-closed'],
	'popup-hidden': ['popup-hidden', 'popup-hidden/filterable'],
	'selection-guard-elapsed': ['selection-guard-elapsed'],
	'trigger-focused': ['trigger-focused', 'trigger-focused/on-open'],
	'trigger-pressed': ['trigger-pressed'],
	'next-press-began': ['next-press-began'],
	'trigger-clicked': ['trigger-clicked'],
	'window-resized': ['window-resized'],
	'focus-left': ['focus-left'],
	'key-pressed': [
		'key-pressed',
		'key-pressed/space',
		'key-pressed/read-only',
		'key-pressed/disabled',
		'key-pressed/modified',
		'key-pressed/arrow-up',
		'key-pressed/popup-letter',
		'key-pressed/popup-end',
		'key-pressed/popup-arrow-down',
		'key-pressed/popup-home',
		'key-pressed/popup-shift-tab',
		'key-pressed/text-field-letter',
		'key-pressed/text-field-arrow-down',
		'key-pressed/text-field-shift-tab',
		'key-pressed/text-field-arrow-down/filterable',
		'key-pressed/text-field-enter/filterable',
		'key-pressed/text-field-letter/filterable',
		'key-pressed/trigger-arrow-down/filterable',
		'key-pressed/trigger-letter/filterable',
		'key-pressed/item-enter',
		'key-pressed/item-space',
		'key-pressed/disabled-item',
	],
	'key-released': ['key-released', 'key-released/space', 'key-released/other'],
	'echo-ended': ['echo-ended'],
	'item-hovered': [
		'item-hovered',
		'item-hovered/still',
		'item-hovered/disabled-item',
		'item-hovered/no-hover-highlight',
	],
	'items-left': ['items-left', 'items-left/another-item', 'items-left/touch'],
	'item-focused': ['item-focused', 'item-focused/highlighted', 'item-focused/unknown'],
	'item-entered': ['item-entered', 'item-entered/touch'],
	'item-pointer-down': [
		'item-pointer-down',
		'item-pointer-down/disabled-item',
		'item-pointer-down/disabled',
		'item-pointer-down/touch',
		'item-pointer-down/unknown',
	],
	'item-dragged': ['item-dragged'],
	'item-released': ['item-released', 'item-released/selected'],
	'item-clicked': [
		'item-clicked',
		'item-clicked/touch',
		'item-clicked/disabled-item',
		'item-clicked/virtual',
		'item-clicked/virtual-highlighted',
		'item-clicked/virtual-elsewhere',
		'item-clicked/echo',
		'item-clicked/read-only',
	],
	'list-added': ['list-added', 'list-added/second'],
	'list-renamed': ['list-renamed', 'list-renamed/other'],
	'list-removed': ['list-removed', 'list-removed/other'],
	'list-measured': ['list-measured', 'list-measured/unaligned', 'list-measured/list', 'list-measured/other-list'],
	'arrow-hovered': ['arrow-hovered', 'arrow-hovered/still'],
	'arrow-left': ['arrow-left'],
	'scroll-tick-elapsed': ['scroll-tick-elapsed', 'scroll-tick-elapsed/edge', 'scroll-tick-elapsed/no-scroller'],
	'popup-positioned': ['popup-positioned', 'popup-positioned/unaligned'],
	'opening-settled': ['opening-settled', 'opening-settled/stale'],
	'items-settled': ['items-settled'],
	initialised: ['initialised'],
	created: ['created'],
	'form-written': ['form-written', 'form-written/multiple'],
	'alignment-measured': ['alignment-measured'],
	'alignment-sized': ['alignment-sized'],
	'alignment-unmeasurable': ['alignment-unmeasurable'],
	'aligned-scroll-measured': ['aligned-scroll-measured'],
	'aligned-list-settled': ['aligned-list-settled'],
	autofilled: ['autofilled', 'autofilled/mounted', 'autofilled/on-open'],
	'popup-mounted': ['popup-mounted'],
	'items-mounted-input': ['items-mounted-input', 'items-mounted-input/always', 'items-mounted-input/on-open'],
	'hidden-input-focused': ['hidden-input-focused'],
	'query-edited': ['query-edited', 'query-edited/filterable', 'query-edited/unchanged'],
	'query-written': ['query-written', 'query-written/filterable'],
	'clear-pressed': ['clear-pressed', 'clear-pressed/filterable'],
	'input-focus-changed': ['input-focus-changed', 'input-focus-changed/blurred'],
	'highlight-reported': ['highlight-reported', 'highlight-reported/failed'],
	'change-proposed': ['change-proposed', 'change-proposed/failed'],
	'query-proposed': ['query-proposed', 'query-proposed/failed'],
	destroyed: ['destroyed'],
} satisfies { readonly [Type in Event['type']]: readonly ColumnName[] };

export const sentTypeIsEventType: [Event['type']] extends [SentType] ? true : never = true;
export const stateKinds = ['closed', 'open', 'closing', 'destroyed'] as const satisfies readonly State['kind'][];
export const everyKindIsListed: [State['kind']] extends [(typeof stateKinds)[number]] ? true : never = true;

function valueOf(value: BrnSelectedValue<Value>): string {
	switch (value.kind) {
		case 'single': {
			return value.value ?? 'null';
		}
		case 'multiple': {
			return `[${value.values.join(' ')}]`;
		}
	}
}

function flags(pairs: readonly (readonly [boolean, string])[]): string {
	return pairs.flatMap(([on, name]) => (on ? [name] : [])).join(' ');
}

function pendingAutofill(state: State): string {
	return state.kind === 'closed' && state.items.kind === 'mounting' ? state.items.autofill : '';
}

function marks(state: Exclude<State, { readonly kind: 'destroyed' }>): string {
	const expected = state.entries.filter((item) => item.key in MARKS).map((item) => item.key);
	const actual = state.indicators.map((slot) => slot.key).sort();
	return actual.join(' ') === expected.join(' ') ? '' : `marks=${actual.join(',')}`;
}

function parts(state: Exclude<State, { readonly kind: 'destroyed' }>): string {
	const expected = state.entries.filter((item) => item.key in TEXTS).map((item) => item.key);
	const actual = state.parts.texts.map((slot) => slot.key).sort();
	const texts = actual.join(' ') === expected.join(' ') ? '' : `texts=${actual.join(',')}`;
	const value = state.parts.value === VALUE_PART ? '' : `value-part=${state.parts.value === null ? 'none' : 'other'}`;
	const arrows = state.parts.scrollArrows === 0 ? '' : `scroll-arrows=${state.parts.scrollArrows}`;
	const labels = state.parts.labels === 0 ? '' : `labels=${state.parts.labels}`;
	return [texts, value, arrows, labels].filter((name) => name !== '').join(' ');
}

function activationKey(activation: BrnSelectActivation<Key>): string {
	return activation.kind === 'idle' ? '' : activation.key;
}

function alignmentName(alignment: BrnSelectAlignment): string {
	switch (alignment.kind) {
		case 'anchored':
		case 'pending':
		case 'refused':
		case 'sizing': {
			return alignment.kind;
		}
		case 'placed': {
			return alignment.growth.kind === 'fixed' ? 'placed=fixed' : `placed=${alignment.growth.edge}+grows`;
		}
	}
}

function scrollName(scroll: BrnSelectAlignedScrollTo): string {
	switch (scroll.kind) {
		case 'keep':
		case 'near-end': {
			return scroll.kind;
		}
		case 'set':
		case 'near': {
			return `${scroll.kind} ${scroll.top}`;
		}
	}
}

function pinName(pin: BrnSelectAlignmentPin): string {
	switch (pin.kind) {
		case 'top': {
			return `top ${pin.top} height ${pin.height}`;
		}
		case 'bottom': {
			return `bottom scroll ${pin.scrollTop}`;
		}
	}
}

function dragOf(guard: BrnSelectReleaseGuard): number {
	return guard.kind === 'guarded' ? guard.dragPx : 0;
}

export function describeState(state: State, context: Context = CONTEXT): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const base = [
		state.kind,
		`v=${valueOf(state.value)}`,
		`anchor=${brnSelectAnchor(state, context) ?? '-'}`,
		`[${state.entries.map((item) => item.key).join(' ')}]`,
		marks(state),
		parts(state),
		flags([
			[state.kind !== 'closed' || state.items.kind === 'wanted', 'wanted'],
			[state.kind === 'closed' && state.items.kind === 'mounting', `mounting="${pendingAutofill(state)}"`],
			[state.opening !== 'none', `opening=${state.opening}`],
			[
				state.list.kind === 'present',
				`list=${state.list.kind === 'present' ? listName(state.list.ref, state.list.id) : ''}`,
			],
			[state.triggerPress === 'awaiting-click', 'trigger-pressed'],
			[state.typeahead.text !== '', `typing="${state.typeahead.text}"`],
			[state.query !== '', `query="${state.query}"`],
			[state.kind === 'closed' && state.queryReset === 'after-highlight', 'reset-after-highlight'],
			[state.initial.kind === 'unknown', 'initial=unknown'],
			[
				state.initial.kind === 'captured',
				`initial=captured:${state.initial.kind === 'captured' ? valueOf(state.initial.value) : ''}`,
			],
			[
				state.initial.kind === 'written',
				`initial=written:${state.initial.kind === 'written' ? valueOf(state.initial.value) : ''}`,
			],
			[
				state.reconcile.kind === 'pending',
				`reconcile=${state.reconcile.kind === 'pending' ? state.reconcile.from : ''}`,
			],
		]),
	];
	if (state.kind === 'closed') return base.filter((part) => part !== '').join(' ');
	const arrows = flags([
		[state.arrows.up, 'up'],
		[state.arrows.down, 'down'],
		[state.openedBy !== 'mouse', `by=${state.openedBy ?? 'program'}`],
	]);
	const lit = state.highlight.kind === 'item' ? `lit=${brnSelectHighlightedKey(state) ?? ''}` : '';
	if (state.kind === 'closing') return [...base, arrows, lit].filter((part) => part !== '').join(' ');
	const live = flags([
		[brnSelectAlignsItemWithTrigger(state), 'aligned'],
		[state.alignment.kind !== 'pending' && state.alignment.kind !== 'anchored', alignmentName(state.alignment)],
		[brnSelectGuardAllows(state.gesture.guard, true), 'selected-ok'],
		[brnSelectGuardAllows(state.gesture.guard, false), 'unselected-ok'],
		[state.gesture.kind === 'pressing', `pressed=${brnSelectPressedKey(state.gesture) ?? ''}`],
		[state.gesture.pointerType !== 'mouse', `pointer=${state.gesture.pointerType}`],
		[dragOf(state.gesture.guard) !== 0, `drag=${dragOf(state.gesture.guard)}`],
		[state.autoScroll !== null, `scrolling=${state.autoScroll?.direction ?? ''}`],
		[state.highlight.kind === 'item', `lit=${brnSelectHighlightedKey(state) ?? ''}`],
		[state.anchored, 'anchored'],
		[state.phase.kind === 'settled', 'settled'],
		[state.modality === 'keyboard', 'keys'],
		[state.inputFocused, 'input-focused'],
		[
			state.activation.kind === 'echoing' || state.activation.kind === 'held',
			`activating=${activationKey(state.activation)}`,
		],
		[brnSelectEchoedKey(state.activation) !== null, `echo=${activationKey(state.activation)}`],
	]);
	return [...base, arrows, live].filter((part) => part !== '').join(' ');
}

export function describeCommand(command: Command): string {
	switch (command.type) {
		case 'propose-change': {
			const toggled = command.toggled === null ? '' : ` toggled=${command.toggled}`;
			const by = command.cause === null ? '' : ` by=${command.cause}`;
			return `propose ${valueOf(command.value)} ${command.reason}${toggled}${by}`;
		}
		case 'report-highlight': {
			return `lit ${command.key ?? 'none'}@${command.index} ${command.reason}`;
		}
		case 'propose-query': {
			return `propose query "${command.value}" ${command.reason}`;
		}
		case 'scroll-into-view': {
			return `reveal ${command.key}`;
		}
		case 'click-item': {
			return `click ${command.key}`;
		}
		case 'focus-popup': {
			return 'focus popup';
		}
		case 'settle-opening': {
			return `settle opening ${command.opening}`;
		}
		case 'reconcile-items': {
			return 'reconcile items';
		}
		case 'capture-initial': {
			return 'capture initial';
		}
		case 'start-timer': {
			return `start ${command.timer} ${command.ms}`;
		}
		case 'cancel-timer': {
			return `cancel ${command.timer}`;
		}
		case 'focus-item': {
			return `focus ${command.key}${command.preventScroll ? ' still' : ''}`;
		}
		case 'focus-trigger': {
			return 'focus trigger';
		}
		case 'focus-input': {
			return 'focus input';
		}
		case 'measure-list': {
			return `measure ${sourceName(command.source)}`;
		}
		case 'report-second-list': {
			return 'second list ignored';
		}
		case 'await-next-press': {
			return 'await next press';
		}
		case 'reset-popup-origin': {
			return 'reset popup origin';
		}
		case 'release-placement': {
			return 'release placement';
		}
		case 'measure-alignment': {
			const value = command.value === null ? ' value=none' : '';
			return `measure alignment text=${command.text?.key ?? 'none'}${value}`;
		}
		case 'size-aligned-popup': {
			return `size left ${command.left} height ${command.height} margins ${command.marginTop} ${command.marginBottom}`;
		}
		case 'place-aligned-popup': {
			return `place ${sourceName(command.source)} ${pinName(command.pin)} origin ${command.originY ?? 'none'}`;
		}
		case 'clear-alignment': {
			return `clear alignment ${sourceName(command.source)} overflow=${command.overflow.join('') || 'none'}`;
		}
		case 'reset-aligned-height': {
			return 'reset aligned height';
		}
		case 'measure-aligned-scroll': {
			return `measure aligned scroll ${sourceName(command.source)}`;
		}
		case 'resize-aligned-popup': {
			return `resize ${sourceName(command.source)} height ${command.height ?? 'kept'} scroll ${scrollName(command.scroll)}`;
		}
		case 'scroll-list': {
			return `scroll ${command.top}`;
		}
		case 'notify-selection': {
			return `selection ${command.notices.map((notice) => `${notice.shown ? '+' : '-'}${notice.key}`).join(' ')}`;
		}
		case 'keep-items-mounted': {
			return command.keep ? 'keep items mounted' : 'stop keeping items mounted';
		}
	}
}

export function describeCommands(commands: readonly Command[]): string {
	return commands.length === 0 ? '-' : commands.map(describeCommand).join(', ');
}

export function rowOf(state: State): Row {
	if (state.kind !== 'destroyed' && state.triggerPress === 'awaiting-click') return `${state.kind}/trigger-pressed`;
	if (state.kind === 'closed') {
		if (state.queryReset === 'after-highlight') return 'closed/reset-pending';
		if (state.initial.kind === 'unknown') return 'closed/unknown-initial';
		const multiple = state.value.kind === 'multiple' ? 'multiple-' : '';
		if (state.initial.kind === 'captured') return `closed/${multiple}captured-initial`;
		if (state.initial.kind === 'written') return `closed/${multiple}written-initial`;
		if (state.reconcile.kind === 'pending') return 'closed/reconciling';
		return state.items.kind === 'unwanted' ? 'closed' : `closed/${state.items.kind}`;
	}
	if (state.kind === 'closing') {
		if (state.initial.kind === 'unknown') return 'closing/unknown-initial';
		if (state.initial.kind === 'captured') return 'closing/captured-initial';
		if (state.initial.kind === 'written') return 'closing/written-initial';
		if (state.reconcile.kind === 'pending') return 'closing/reconciling';
		if (state.query !== '') return state.highlight.kind === 'none' ? 'closing/queried' : 'closing/queried-lit';
		return state.alignment.kind === 'placed' ? 'closing/placed' : 'closing';
	}
	if (state.kind !== 'open') return state.kind;
	if (state.initial.kind === 'unknown') return 'open/unknown-initial';
	if (state.initial.kind === 'captured') return 'open/captured-initial';
	if (state.initial.kind === 'written') return 'open/written-initial';
	if (state.reconcile.kind === 'pending' && state.reconcile.from === 'empty') return 'open/reconciling-from-empty';
	if (state.phase.kind === 'settled')
		return state.reconcile.kind === 'pending' ? 'open/settled-reconciling' : 'open/settled';
	if (state.reconcile.kind === 'pending') return 'open/reconciling';
	if (state.activation.kind === 'echoing-released') return 'open/echoing-released';
	if (state.activation.kind === 'echoing') return 'open/echoing';
	if (state.activation.kind === 'held') return 'open/activating';
	if (state.value.kind === 'multiple') return 'open/multiple';
	if (state.autoScroll !== null) return 'open/scrolling';
	if (state.gesture.pointerType === 'touch') return 'open/touched';
	if (state.gesture.pointerType === 'pen') return 'open/pen-over';
	if (state.list.kind === 'present') return 'open/listed';
	if (state.alignment.kind === 'sizing') return 'open/sizing';
	if (state.alignment.kind === 'placed')
		return state.alignment.growth.kind === 'fixed' ? 'open/placed-fixed' : 'open/placed';
	if (state.alignment.kind === 'refused') return 'open/refused';
	if (state.alignment.kind === 'anchored') return 'open/anchored';
	if (state.gesture.guard.kind === 'dragged') return 'open/dragged';
	return state.gesture.guard.kind === 'unguarded' ? 'open/ready' : 'open';
}

function describeRequest(request: Step['result']['request']): string | null {
	switch (request) {
		case 'none': {
			return null;
		}
		case 'close': {
			return 'closes';
		}
		case 'open':
		case 'toggle':
		case 'tab-forward':
		case 'tab-backward': {
			return request;
		}
	}
}

export function describeResult(result: Step['result']): string {
	if (result.decision === 'ignored') return 'ignored';
	const parts = [
		result.handled ? 'handled' : null,
		result.stops ? 'stops' : null,
		describeRequest(result.request),
	].filter((part) => part !== null);
	return parts.length === 0 ? '-' : parts.join(' ');
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const start = starts[row];
	const { event, context } = columns[column];
	const sentContext = contextOf(context);
	const result = step(start, event, context);
	const state = describeState(result.state, sentContext);
	const shown = state === describeState(start, sentContext) ? 'same' : state;
	return `${shown} | ${describeResult(result.result)} | ${describeCommands(result.commands)}`;
}

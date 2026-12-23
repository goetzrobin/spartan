import {
	describeCommand,
	describeRequest,
	describeResult,
	describeState,
} from './brn-autocomplete-table-describe.test';
import {
	type Context,
	type Event,
	type Row,
	BOTH,
	OPENED,
	added,
	entry,
	press,
	starts,
	step,
} from './brn-autocomplete-table-fixture.test';

interface Column {
	readonly event: Event;
	readonly context: Partial<Context>;
}

function column(event: Event, context: Partial<Context> = {}): Column {
	return { event, context };
}

const READ_ONLY: Partial<Context> = { readOnly: true };
const edited = (value: string, typed: boolean, composing = false): Event => ({
	type: 'input-edited',
	value,
	typed,
	composing,
	cause: 'input',
});
const hovered = (moved: boolean): Event => ({
	type: 'item-hovered',
	key: 'b',
	pointerType: 'mouse',
	moved,
	cause: 'pointer',
});
const leftBy = (pointerType: 'mouse' | 'touch'): Event => ({
	type: 'items-left',
	pointerType,
	to: 'outside',
	cause: 'pointer',
});
const pressed = (key: string): Event => ({ type: 'item-pressed', key, cause: 'click' });

export const columns = {
	'item-added': column(added(entry('e', 'Elderberry'))),
	'item-added/first': column(added(entry('e', 'Avocado'), ['e', 'a', 'b', 'c', 'd'])),
	'item-changed': column({ type: 'item-changed', entry: entry('a', 'Apricot'), follows: () => false }),
	'item-changed/unknown': column({ type: 'item-changed', entry: entry('z', 'Zucchini'), follows: () => true }),
	'item-removed': column({ type: 'item-removed', key: 'a' }),
	'item-removed/unknown': column({ type: 'item-removed', key: 'z' }),
	'items-ordered': column({ type: 'items-ordered', order: ['d', 'b', 'a'] }),
	'items-ordered/same': column({ type: 'items-ordered', order: ['a', 'b', 'd'] }),
	'items-ordered/always': column({ type: 'items-ordered', order: ['d', 'b', 'a'] }, { autoHighlight: 'always' }),
	'matching-changed': column({ type: 'matching-changed' }, { rendered: (entries) => entries.slice(1) }),
	'mode-changed': column({ type: 'mode-changed' }, { mode: 'none' }),
	'mode-changed/completing': column({ type: 'mode-changed' }, { mode: 'inline' }),
	'read-only-changed': column({ type: 'read-only-changed' }, { readOnly: true }),
	'read-only-changed/off': column({ type: 'read-only-changed' }),
	'value-changed': column({ type: 'value-changed', value: 'an' }),
	'value-changed/auto': column({ type: 'value-changed', value: 'an' }, { autoHighlight: 'when-filtered' }),
	'value-changed/picked': column({ type: 'value-changed', value: 'Cherry' }),
	'value-changed/same': column({ type: 'value-changed', value: 'a' }),
	'value-changed/empty': column({ type: 'value-changed', value: '' }, { autoHighlight: 'when-filtered' }),
	'value-taken': column({ type: 'value-taken', value: 'Cherry' }),
	'value-taken/same': column({ type: 'value-taken', value: 'a' }),
	'value-refused': column({ type: 'value-refused' }),
	'input-edited': column(edited('ch', true)),
	'input-edited/autofill': column(edited('ch', false)),
	'input-edited/empty': column(edited('', true)),
	'input-edited/empty-click-open': column(edited('', true), { openOnInputClick: true }),
	'input-edited/composing': column(edited('ch', true, true)),
	'input-edited/read-only': column(edited('ch', true), READ_ONLY),
	'input-edited/same': column({ type: 'input-edited', value: 'a', typed: true, composing: false, cause: 'input' }),
	'composition-ended/same': column({ type: 'composition-ended', value: 'a', cause: 'composition' }),
	'composition-ended': column({ type: 'composition-ended', value: 'ch', cause: 'input' }),
	'key-pressed': column(press('ArrowDown')),
	'key-pressed/up': column(press('ArrowUp')),
	'key-pressed/up-auto': column(press('ArrowUp'), { autoHighlight: 'when-filtered' }),
	'key-pressed/enter': column(press('Enter')),
	'key-pressed/space': column(press(' ')),
	'key-pressed/escape': column(press('Escape')),
	'key-pressed/home': column(press('Home')),
	'key-pressed/end': column(press('End')),
	'key-pressed/character': column(press('x')),
	'key-pressed/shift-arrow': column(press('ArrowDown', ['Shift'])),
	'key-pressed/composing-enter': column(press('Enter', [], true)),
	'key-pressed/read-only': column(press('ArrowDown'), READ_ONLY),
	'key-pressed/read-only-enter': column(press('Enter'), READ_ONLY),
	'key-pressed/read-only-home': column(press('Home'), READ_ONLY),
	'key-pressed/skip-disabled': column(press('ArrowUp'), { skipDisabledItems: true }),
	'key-pressed/jump-home': column(press('Home'), { jumpKeys: true }),
	'key-pressed/jump-shift-home': column(press('Home', ['Shift']), { jumpKeys: true }),
	'key-pressed/jump-composing-home': column(press('Home', [], true), { jumpKeys: true }),
	'key-pressed/jump-end': column(press('End'), { jumpKeys: true, skipDisabledItems: true }),
	'key-pressed/jump-page-up': column(press('PageUp'), { jumpKeys: true }),
	'key-pressed/jump-page-down': column(press('PageDown'), { jumpKeys: true }),
	'key-pressed/jump-disabled': column(press('End'), { jumpKeys: true, disabled: true }),
	'key-pressed/disabled': column(press('ArrowDown'), { disabled: true }),
	'input-registered': column({ type: 'input-registered', placement: 'in-popup' }),
	'input-pressed': column({ type: 'input-pressed' }),
	'input-pressed/click-open': column({ type: 'input-pressed' }, { openOnInputClick: true }),
	'input-pressed/disabled': column({ type: 'input-pressed' }, { openOnInputClick: true, disabled: true }),
	'input-area-pressed': column({ type: 'input-area-pressed' }),
	'input-area-pressed/click-open': column({ type: 'input-area-pressed' }, { openOnInputClick: true }),
	'input-area-pressed/disabled': column({ type: 'input-area-pressed' }, { openOnInputClick: true, disabled: true }),
	'trigger-pressed': column({ type: 'trigger-pressed' }),
	'trigger-pressed/read-only': column({ type: 'trigger-pressed' }, READ_ONLY),
	'item-hovered': column(hovered(true)),
	'item-hovered/still': column(hovered(false)),
	'item-hovered/no-hover-highlight': column(hovered(true), { highlightItemOnHover: false }),
	'item-hovered/completing': column(hovered(true), BOTH),
	'items-left': column(leftBy('mouse')),
	'items-left/keep-highlight': column(leftBy('mouse'), { keepHighlight: true }),
	'items-left/touch': column(leftBy('touch')),
	'items-left/another-item': column({ type: 'items-left', pointerType: 'mouse', to: 'another-item', cause: 'pointer' }),
	'item-pressed': column(pressed('c')),
	'item-pressed/highlighted': column(pressed('a')),
	'item-pressed/disabled-item': column(pressed('d')),
	'item-pressed/unknown': column(pressed('z')),
	'item-pressed/read-only': column(pressed('c'), READ_ONLY),
	'item-pressed/submit': column(pressed('c'), { submitOnItemClick: true }),
	'item-link-pressed': column({ type: 'item-link-pressed', target: 'hash', key: 'a', cause: 'click' }),
	'item-link-pressed/page': column({ type: 'item-link-pressed', target: 'page', key: 'a', cause: 'click' }),
	'list-enter-pressed': column({ type: 'list-enter-pressed', cause: 'key' }),
	'list-enter-pressed/read-only': column({ type: 'list-enter-pressed', cause: 'key' }, READ_ONLY),
	'clear-pressed': column({ type: 'clear-pressed', cause: 'click' }),
	'clear-pressed/read-only': column({ type: 'clear-pressed', cause: 'click' }, READ_ONLY),
	'popup-opened': column(OPENED),
	'popup-opened/always': column(OPENED, { autoHighlight: 'always' }),
	'popup-opened/auto': column(OPENED, { autoHighlight: 'when-filtered' }),
	'popup-closed': column({ type: 'popup-closed' }),
	'popup-hidden': column({ type: 'popup-hidden' }),
	'inline-changed/on': column({ type: 'inline-changed', inline: true }),
	'inline-changed/off': column({ type: 'inline-changed', inline: false }),
	'submit-rendered': column({ type: 'submit-rendered' }),
	'input-focused': column({ type: 'input-focused' }),
	'input-blurred': column({ type: 'input-blurred', to: 'page' }),
	'input-blurred/always': column({ type: 'input-blurred', to: 'page' }, { autoHighlight: 'always' }),
	'input-blurred/window': column({ type: 'input-blurred', to: 'window' }),
	'input-removed': column({ type: 'input-removed' }),
	'disabled-changed/on': column({ type: 'disabled-changed', disabled: true }),
	'disabled-changed/off': column({ type: 'disabled-changed', disabled: false }),
	'hidden-input-autofilled': column({ type: 'hidden-input-autofilled', value: 'Banana', cause: 'autofill' }),
	'hidden-input-autofilled/read-only': column(
		{ type: 'hidden-input-autofilled', value: 'Banana', cause: 'autofill' },
		READ_ONLY,
	),
	'hidden-input-focused': column({ type: 'hidden-input-focused' }),
	destroyed: column({ type: 'destroyed' }),
} satisfies Record<string, Column>;

export type ColumnName = keyof typeof columns;

const ROW_CONTEXT: Record<Row, Partial<Context>> = {
	closed: {},
	'closed/arrow-opening': {},
	open: {},
	'open/highlighted': {},
	'open/hovered': {},
	'open/typing': {},
	'open/picking': {},
	'open/awaiting-submit': { submitOnItemClick: true },
	'open/picking-awaiting-submit': { submitOnItemClick: true },
	'closing/awaiting-submit': { submitOnItemClick: true },
	'closed/awaiting-submit': { submitOnItemClick: true },
	'open/awaiting-render': { submitOnItemClick: true },
	'closing/awaiting-render': { submitOnItemClick: true },
	'closed/awaiting-render': { submitOnItemClick: true },
	'open/queried': { autoHighlight: 'when-filtered' },
	'open/awaiting-items': {},
	'open/completing': BOTH,
	'open/reordering': {},
	'open/requeried': {},
	closing: {},
	'closed/in-popup': {},
	inline: {},
	'inline/highlighted': {},
	'inline/focused': {},
	'inline/left': {},
	'inline/window-away': {},
	'inline/awaiting-render': { submitOnItemClick: true },
	'inline/hovered': {},
	'inline/typing': {},
	'inline/popup-open': {},
	'inline/queried': { autoHighlight: 'when-filtered' },
	'inline/queried-unfocused': { autoHighlight: 'when-filtered' },
	'inline/picking': {},
	'inline/requeried': {},
	'inline/reordering': {},
	'inline/awaiting-submit': { submitOnItemClick: true },
	'inline/completing': BOTH,
	destroyed: {},
};

export function outcomeOf(row: Row, name: ColumnName): string {
	const start = starts[row];
	const { event, context } = columns[name];
	const merged = { ...ROW_CONTEXT[row], ...context };
	const result = step(start, event, merged);
	const described = describeState(result.state, merged);
	const state = described === describeState(start, ROW_CONTEXT[row]) ? 'same' : described;
	const effects = [...result.commands.map(describeCommand), ...describeRequest(result.result)];
	return `${state} | ${describeResult(result.result)} | ${effects.length === 0 ? '-' : effects.join(', ')}`;
}

import type { BrnFilterState } from '@spartan-ng/brain/core/pure';
import {
	type BrnMenuCommand,
	brnMenuHighlighted,
	brnMenuHighlightReasonOf,
	brnMenuItems,
	type BrnMenuPointerMotion,
	type BrnMenuStep,
} from './brn-menu-model';
import {
	type Column,
	columns,
	context,
	type Item,
	type Row,
	type Sent,
	starts,
	type TestState,
} from './brn-menu-table-fixture.test';
import { nextBrnMenuState } from './brn-menu-update';

export function rowOf(state: TestState): string {
	switch (state.kind) {
		case 'idle':
		case 'destroyed': {
			return state.kind;
		}
		case 'opening': {
			const highlighted = state.pending === 'none' && brnMenuHighlighted(state) !== null ? '/highlighted' : '';
			return `opening/${state.pending}${highlighted}`;
		}
		case 'browsing': {
			return `browsing/${state.grace.kind}`;
		}
	}
}

function label(command: BrnMenuCommand<Item>): string {
	switch (command.type) {
		case 'focus-item': {
			return `focus-item(${command.item},${command.scroll})`;
		}
		case 'start-timer': {
			return `start-timer(${command.timer},${command.item ?? '-'},${command.ms})`;
		}
		case 'cancel-timer': {
			return `cancel-timer(${command.timer})`;
		}
		case 'item-rested': {
			return `item-rested(${command.item})`;
		}
		case 'item-abandoned': {
			return `item-abandoned(${command.item})`;
		}
		case 'items-unhighlighted': {
			return command.cause === 'moved-away'
				? `items-unhighlighted(${command.items.join('')})`
				: `items-unhighlighted(${command.items.join('')},${command.cause})`;
		}
		case 'filter': {
			return command.command.type === 'propose-value'
				? `propose-value(${command.command.value || '-'},${command.command.reason})`
				: `scroll-into-view(${command.command.key})`;
		}
		case 'return-focus':
		case 'write-input':
		case 'read-items':
		case 'await-items':
		case 'focus-popup':
		case 'await-render':
		case 'await-input-return':
		case 'reannounce-input': {
			return command.type;
		}
	}
}

function motionOf(motion: BrnMenuPointerMotion<Item>): string {
	switch (motion.kind) {
		case 'unmoved': {
			return motion.kind;
		}
		case 'moved': {
			return motion.over === null ? 'moved' : `moved(${motion.over})`;
		}
		case 'entry-deferred': {
			return `deferred(${motion.item})`;
		}
	}
}

function reversalOf(state: TestState): string {
	if (state.kind !== 'browsing' || state.grace.kind === 'none') return '';
	const { reversal } = state.grace.path;
	switch (reversal.kind) {
		case 'ignored': {
			return '';
		}
		case 'closes': {
			return ` rev=${reversal.toward}@${reversal.lastOnPath.x},${reversal.lastOnPath.y}`;
		}
	}
}

function filterOf(filter: BrnFilterState<Item>): string {
	switch (filter.kind) {
		case 'closed': {
			return `closed q=${filter.value || '-'}`;
		}
		case 'open': {
			return `open:${filter.modality}${filter.inputFocusVisible ? ':ring' : ''} q=${filter.value || '-'}`;
		}
		case 'closing': {
			return `closing q=${filter.value || '-'} held=${filter.held}`;
		}
		case 'destroyed': {
			return 'destroyed';
		}
	}
}

function focusOf(state: Exclude<TestState, { kind: 'destroyed' }>): string {
	const focus = state.focus;
	switch (focus.kind) {
		case 'roving': {
			return focus.focusing === null ? '' : ` fx=${focus.focusing.item ?? 'popup'}:${focus.focusing.reason}`;
		}
		case 'virtual': {
			const input = `${focus.input ?? '-'}${focus.inputHolds ? ':held' : ''}${focus.inputFocus === 'returning' ? ':returning' : ''}`;
			const draft =
				focus.draft.kind === 'committed'
					? ''
					: ` ${focus.draft.kind === 'composing' ? 'draft' : 'composed'}=${focus.draft.text}`;
			const hidden = focus.hidden.length === 0 ? '' : ` hidden=${focus.hidden.join('')}`;
			const submenu = focus.openSubmenu === null ? '' : ` sub=${focus.openSubmenu}`;
			const shown = focus.shownSubmenus.length === 0 ? '' : ` shown=${focus.shownSubmenus.join('')}`;
			const kept = keptOf(focus.filter);
			return ` filter=${filterOf(focus.filter)} in=${input}${submenu}${shown}${kept}${draft}${hidden}${focus.rendering === 'pending' ? ' pending' : ''}`;
		}
	}
}

function keptOf(filter: BrnFilterState<Item>): string {
	if (filter.kind === 'destroyed') return '';
	const kept = filter.entries.flatMap((entry) => (entry.retained ? [entry.key] : []));
	return kept.length === 0 ? '' : ` kept=${kept.join('')}`;
}

function describeState(state: TestState): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const highlightReason = brnMenuHighlightReasonOf(state);
	const reason = highlightReason === 'none' ? '' : ` hr=${highlightReason}`;
	const pointer = state.pointer === null ? '' : ` at=${state.pointer.x},${state.pointer.y}`;
	const described = `${rowOf(state)} items=${brnMenuItems(state).join('')} hl=${brnMenuHighlighted(state) ?? '-'}${reason} dir=${state.direction}${focusOf(state)}${pointer}`;
	return state.kind === 'browsing' ? `${described} ptr=${motionOf(state.motion)}${reversalOf(state)}` : described;
}

function keyOf(step: BrnMenuStep<Item, string>): string[] {
	const { action, preventDefault, stopPropagation } = step.result.key;
	if (action === null) return [];
	return [`key=${action}${preventDefault ? ':prevent' : ''}${stopPropagation ? ':stop' : ''}`];
}

export function outcomeOf(step: BrnMenuStep<Item, string>): string {
	const parts = [describeState(step.state), step.commands.map(label).join(', '), ...keyOf(step)];
	return step.result.pointer === 'free' ? parts.join(' | ') : [...parts, step.result.pointer].join(' | ');
}

export function outcomeFrom(start: TestState, { event, context: override }: Sent): string {
	return outcomeOf(nextBrnMenuState(start, event, { ...context, ...override }));
}

export function outcome(row: Row, column: Column): string {
	return outcomeFrom(starts[row], columns[column]);
}

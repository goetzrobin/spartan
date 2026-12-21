import type { BrnMenuCommand, BrnMenuFocusModel, BrnMenuPointerMotion, BrnMenuStep } from './brn-menu-model';
import {
	type Column,
	columns,
	context,
	type Item,
	type Row,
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
			const highlighted = state.pending === 'none' && state.highlighted !== null ? '/highlighted' : '';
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
		case 'highlight-item': {
			return `highlight-item(${command.item},${command.reason})`;
		}
		case 'focus-popup': {
			return command.when === 'always' ? command.type : `${command.type}(${command.when})`;
		}
		case 'await-render': {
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

function describeState(state: TestState): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const focusing = state.focusing === null ? '' : ` fx=${state.focusing.item ?? 'popup'}:${state.focusing.reason}`;
	const reason = state.highlightReason === 'none' ? '' : ` hr=${state.highlightReason}`;
	const pointer = state.pointer === null ? '' : ` at=${state.pointer.x},${state.pointer.y}`;
	const described = `${rowOf(state)} items=${state.items.join('')} hl=${state.highlighted ?? '-'}${reason} dir=${state.direction}${focusing}${pointer}`;
	return state.kind === 'browsing' ? `${described} ptr=${motionOf(state.motion)}${reversalOf(state)}` : described;
}

export function outcomeOf(step: BrnMenuStep<Item>): string {
	const parts = [describeState(step.state), step.commands.map(label).join(', ')];
	return step.result.pointer === 'free' ? parts.join(' | ') : [...parts, step.result.pointer].join(' | ');
}

export function outcome(row: Row, column: Column, focusModel: BrnMenuFocusModel = 'roving'): string {
	const { event, context: override } = columns[column];
	return outcomeOf(nextBrnMenuState(starts[row], event, { ...context, ...override, focusModel }));
}

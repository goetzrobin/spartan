import { brnAutocompleteVisibleEntries } from './brn-autocomplete-derived';
import { brnAutocompleteHighlightOf } from './brn-autocomplete-list';
import type { BrnAutocompleteCommand, BrnAutocompleteStep } from './brn-autocomplete-model';
import { CONTEXT, type Context, type State } from './brn-autocomplete-table-fixture.test';

type Command = BrnAutocompleteCommand<string, string>;
type Step = BrnAutocompleteStep<string, string, string>;

export function describeCommand(command: Command): string {
	switch (command.type) {
		case 'propose-value': {
			return `propose "${command.value}" ${command.reason}`;
		}
		case 'report-highlight':
		case 'report-pointer-highlight': {
			return `report ${command.key ?? 'none'}@${command.index} ${command.reason}`;
		}
		case 'scroll-into-view': {
			return `scroll ${command.key}`;
		}
		case 'move-caret': {
			return `caret ${command.to}`;
		}
		case 'forward-focus': {
			return `forward focus ${command.to}`;
		}
		case 'focus-input': {
			return 'focus input';
		}
		case 'reset-scroll': {
			return 'reset scroll';
		}
		case 'await-submit-render': {
			return 'await submit render';
		}
		case 'await-list-render': {
			return 'await render';
		}
		case 'request-submit': {
			return `submit "${command.value}"${command.through === 'hidden-input' ? ' through hidden input' : ''}`;
		}
	}
}

export function describeRequest(result: Step['result']): readonly string[] {
	switch (result.request.kind) {
		case 'none': {
			return [];
		}
		case 'open': {
			return [`open ${result.request.reason}`];
		}
		case 'close': {
			return [`close ${result.request.reason}`];
		}
		case 'press-highlighted': {
			return ['press highlighted'];
		}
		case 'item-press-close': {
			return [`close item-press by ${result.request.cause}`];
		}
	}
}

export function describeResult(result: Step['result']): string {
	if (result.preventDefault && result.stopPropagation) return 'consumed';
	if (result.preventDefault) return 'handled';
	return result.stopPropagation ? 'stopped' : '-';
}

export function describeState(state: State, context: Partial<Context>): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const highlight = brnAutocompleteHighlightOf(state);
	const origin = highlight.kind === 'item' && highlight.origin === 'auto' ? '~auto' : '';
	const visible = brnAutocompleteVisibleEntries(state, { ...CONTEXT, ...context })
		.map((item, index) =>
			highlight.kind === 'item' && highlight.key === item.key
				? `${item.key}*@${index}/${highlight.reason}${origin}`
				: item.key,
		)
		.join(' ');
	const parts = [state.kind, `"${state.value}"`, `[${visible}]`];
	if (state.completion !== '') parts.push(`completes="${state.completion}"`);
	if (state.typing !== 'idle') parts.push(state.typing === 'typed' ? 'typing' : 'queried');
	if (state.submit.kind === 'awaiting-value') parts.push(`submits="${state.submit.value}"`);
	if (state.submit.kind === 'awaiting-render') parts.push(`submits-rendered="${state.submit.value}"`);
	if (state.inputPlacement === 'in-popup') parts.push('in-popup');
	if (state.kind !== 'inline' && state.focus === 'inside') parts.push('focused');
	switch (state.kind) {
		case 'closed': {
			if (state.opening !== 'none') parts.push(`opening=${state.opening}`);
			break;
		}
		case 'open': {
			parts.push(state.modality);
			if (state.pick.kind === 'clicking') parts.push(`clicking=${state.pick.key}`);
			if (state.opening.kind === 'awaiting-items') parts.push(`awaiting-items=${state.opening.at}`);
			if (state.reindex.kind !== 'settled') parts.push(`${state.reindex.kind}@${state.reindex.reported}`);
			break;
		}
		case 'closing': {
			break;
		}
		case 'inline': {
			parts.push(state.modality);
			if (state.popup.kind === 'open') parts.push(`popup=${state.popup.modality}`);
			if (state.focus.kind !== 'inside') {
				parts.push(state.focus.kind === 'outside' ? 'unfocused' : 'window-away');
				if (state.focus.left.kind === 'item') parts.push(`left=${state.focus.left.index}/${state.focus.left.reason}`);
			}
			if (state.pick.kind === 'clicking') parts.push(`clicking=${state.pick.key}`);
			if (state.reindex.kind !== 'settled') parts.push(`${state.reindex.kind}@${state.reindex.reported}`);
			break;
		}
	}
	return parts.join(' ');
}

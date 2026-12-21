import type { BrnAutocompleteCommand, BrnAutocompleteStep } from './brn-autocomplete-model';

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
	}
}

export function describeResult(result: Step['result']): string {
	if (result.preventDefault && result.stopPropagation) return 'consumed';
	if (result.preventDefault) return 'handled';
	return result.stopPropagation ? 'stopped' : '-';
}

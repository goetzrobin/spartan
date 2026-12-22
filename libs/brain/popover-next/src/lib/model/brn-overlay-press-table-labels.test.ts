import type { BrnOverlayPressCommand, BrnOverlayPressResult, BrnOverlayPressState } from './brn-overlay-press';

export type State = BrnOverlayPressState<string, string, string>;

const list = (items: readonly string[]): string => items.join('') || '-';

const spot = (on: 'content' | 'scrollbar'): string => (on === 'scrollbar' ? ',on=scrollbar' : '');

function describePointer(state: State): string {
	const pointer = state.pointer;
	switch (pointer.kind) {
		case 'idle':
		case 'canceled': {
			return pointer.kind;
		}
		case 'down': {
			return `down(${list(pointer.path)},inside=${list(pointer.inside)}${spot(pointer.on)})`;
		}
		case 'released': {
			return `released(${list(pointer.path)},within=${list(pointer.within)}${spot(pointer.on)})`;
		}
	}
}

function describeTouch({ touch }: State): string {
	switch (touch.kind) {
		case 'none': {
			return '';
		}
		case 'started': {
			return ` touch=${list(touch.path)}(${list(touch.open)})`;
		}
		case 'watched': {
			return ` watched=${list(touch.path)}(${list(touch.open)},sloppy=${list(touch.sloppy)},${touch.lift},${touch.hold})`;
		}
		case 'lifted': {
			return ` lifted(${list(touch.sloppy)})`;
		}
	}
}

export function describeState(state: State): string {
	const ignores = state.ignores.map((ignore) => `${ignore.overlay}:${ignore.until}`).join(',') || '-';
	const pages = state.pages.map((page) => `${page.overlay}:${list(page.present)}`);
	const added = pages.length === 0 ? '' : ` pages=${pages.join(',')}`;
	const touch = describeTouch(state);
	return `${describePointer(state)} seen=${list(state.seen)} ignore=${ignores}${added}${touch}`;
}

export function label(command: BrnOverlayPressCommand): string {
	switch (command.type) {
		case 'start-timer': {
			return `start-timer(${command.timer},${command.ms})`;
		}
		case 'cancel-timer': {
			return `cancel-timer(${command.timer})`;
		}
	}
}

export function result(outcome: BrnOverlayPressResult<string, string>): string {
	switch (outcome.kind) {
		case 'none': {
			return '';
		}
		case 'click': {
			return `closes(${list(outcome.closes)})`;
		}
		case 'press':
		case 'tap': {
			return `${outcome.kind}(${list(outcome.closes)})`;
		}
		case 'dragged':
		case 'lifted': {
			return `${outcome.kind}(${list(outcome.start.path)})`;
		}
	}
}

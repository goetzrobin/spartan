import { Directive } from '@angular/core';
import {
	BrnCommandEmpty,
	BrnCommandGroup,
	BrnCommandGroupLabel,
	BrnCommandItem,
	BrnCommandList,
	BrnCommandLoading,
	BrnCommandSeparator,
} from '@spartan-ng/brain/command-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmCommandList],hlm-command-list',
	exportAs: 'hlmCommandList',
	hostDirectives: [{ directive: BrnCommandList, inputs: ['id', 'label'] }],
	host: { 'data-slot': 'command-list' },
})
export class HlmCommandList {
	constructor() {
		classes(() => 'spartan-command-list overflow-x-hidden overflow-y-auto');
	}
}

@Directive({
	selector: '[hlmCommandEmpty],hlm-command-empty',
	exportAs: 'hlmCommandEmpty',
	hostDirectives: [BrnCommandEmpty],
	host: { 'data-slot': 'command-empty' },
})
export class HlmCommandEmpty {
	constructor() {
		classes(() => 'spartan-command-empty');
	}
}

@Directive({
	selector: '[hlmCommandGroup],hlm-command-group',
	exportAs: 'hlmCommandGroup',
	hostDirectives: [{ directive: BrnCommandGroup, inputs: ['forceMount'] }],
	host: { 'data-slot': 'command-group' },
})
export class HlmCommandGroup {
	constructor() {
		classes(() => 'spartan-command-group block');
	}
}

@Directive({
	selector: '[hlmCommandGroupLabel],hlm-command-group-label',
	exportAs: 'hlmCommandGroupLabel',
	hostDirectives: [{ directive: BrnCommandGroupLabel, inputs: ['id'] }],
	host: { 'data-slot': 'command-group-label' },
})
export class HlmCommandGroupLabel {
	constructor() {
		classes(() => 'block');
	}
}

@Directive({
	selector: '[hlmCommandItem],hlm-command-item',
	exportAs: 'hlmCommandItem',
	hostDirectives: [
		{
			directive: BrnCommandItem,
			inputs: ['id', 'value', 'keywords', 'disabled', 'forceMount'],
			outputs: ['selected', 'selectedDetails'],
		},
	],
	host: { 'data-slot': 'command-item' },
})
export class HlmCommandItem {
	constructor() {
		classes(
			() =>
				'spartan-command-item group/command-item data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Directive({
	selector: '[hlmCommandSeparator],hlm-command-separator',
	exportAs: 'hlmCommandSeparator',
	hostDirectives: [{ directive: BrnCommandSeparator, inputs: ['alwaysRender'] }],
	host: { 'data-slot': 'command-separator' },
})
export class HlmCommandSeparator {
	constructor() {
		classes(() => 'spartan-command-separator block');
	}
}

@Directive({
	selector: '[hlmCommandShortcut],hlm-command-shortcut',
	exportAs: 'hlmCommandShortcut',
	host: { 'data-slot': 'command-shortcut' },
})
export class HlmCommandShortcut {
	constructor() {
		classes(() => 'spartan-command-shortcut');
	}
}

@Directive({
	selector: '[hlmCommandLoading],hlm-command-loading',
	exportAs: 'hlmCommandLoading',
	hostDirectives: [{ directive: BrnCommandLoading, inputs: ['progress', 'label'] }],
	host: { 'data-slot': 'command-loading' },
})
export class HlmCommandLoading {
	constructor() {
		classes(() => 'block py-6 text-center text-sm');
	}
}

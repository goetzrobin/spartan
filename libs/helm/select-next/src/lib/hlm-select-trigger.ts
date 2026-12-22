import { ChangeDetectionStrategy, Component, Directive, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { BrnSelectTrigger, BrnSelectValueBase } from '@spartan-ng/brain/select-next';
import { classes } from '@spartan-ng/helm/utils';

export type HlmSelectTriggerSize = 'default' | 'sm';

@Directive({
	selector: '[hlmSelectTrigger]',
	exportAs: 'hlmSelectTrigger',
	hostDirectives: [
		{
			directive: BrnSelectTrigger,
			inputs: ['id', 'disabled', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-invalid'],
		},
	],
	host: {
		'data-slot': 'select-trigger',
		'[attr.data-size]': 'size()',
	},
})
export class HlmSelectTrigger {
	public readonly size = input<HlmSelectTriggerSize>('default');

	constructor() {
		classes(
			() =>
				'spartan-select-trigger flex w-fit items-center justify-between whitespace-nowrap outline-none disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Component({
	selector: 'hlm-select-trigger-icon',
	exportAs: 'hlmSelectTriggerIcon',
	imports: [NgIcon],
	providers: [provideIcons({ lucideChevronDown })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'aria-hidden': 'true' },
	template: `
		<ng-icon name="lucideChevronDown" class="spartan-select-trigger-icon pointer-events-none" />
	`,
})
export class HlmSelectTriggerIcon {
	constructor() {
		classes(() => 'contents');
	}
}

@Component({
	selector: 'hlm-select-value',
	exportAs: 'hlmSelectValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnSelectValueBase, inputs: ['placeholder'] }],
	host: { 'data-slot': 'select-value' },
	template: '<ng-content>{{ text() }}</ng-content>',
})
export class HlmSelectValue {
	private readonly _base = inject(BrnSelectValueBase, { self: true });
	public readonly value = this._base.value;
	public readonly text = this._base.text;

	constructor() {
		classes(() => 'flex flex-1 text-start');
	}
}

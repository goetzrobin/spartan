import { ChangeDetectionStrategy, Component, Directive, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideChevronUp } from '@ng-icons/lucide';
import { BrnPopoverPortal, provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import {
	BrnSelect,
	BrnSelectList,
	BrnSelectPopup,
	BrnSelectScrollDownArrow,
	BrnSelectScrollUpArrow,
} from '@spartan-ng/brain/select-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmSelectPortal]',
	exportAs: 'hlmSelectPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmSelectPortalContext',
				'brnPopoverPortalContainer: hlmSelectPortalContainer',
			],
		},
	],
})
export class HlmSelectPortal {}

@Component({
	selector: 'hlm-select-scroll-up-button',
	exportAs: 'hlmSelectScrollUpButton',
	imports: [NgIcon],
	providers: [provideIcons({ lucideChevronUp })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnSelectScrollUpArrow],
	host: { 'data-slot': 'select-scroll-up-button' },
	template: `
		<ng-icon name="lucideChevronUp" />
	`,
})
export class HlmSelectScrollUpButton {
	constructor() {
		classes(() => 'spartan-select-scroll-up-button top-0 w-full');
	}
}

@Component({
	selector: 'hlm-select-scroll-down-button',
	exportAs: 'hlmSelectScrollDownButton',
	imports: [NgIcon],
	providers: [provideIcons({ lucideChevronDown })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnSelectScrollDownArrow],
	host: { 'data-slot': 'select-scroll-down-button' },
	template: `
		<ng-icon name="lucideChevronDown" />
	`,
})
export class HlmSelectScrollDownButton {
	constructor() {
		classes(() => 'spartan-select-scroll-down-button bottom-0 w-full');
	}
}

@Component({
	selector: 'hlm-select-content',
	exportAs: 'hlmSelectContent',
	imports: [BrnSelectList, HlmSelectScrollUpButton, HlmSelectScrollDownButton],
	providers: [
		provideBrnPopoverPositionerClass(
			'isolate z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnSelectPopup, inputs: ['id', 'positionerClass'] }],
	host: {
		'data-slot': 'select-content',
		'[attr.data-align-trigger]': '_select.aligned()',
	},
	template: `
		<ng-content select="[hlmSelectInput],[hlmSelectClear]" />
		<hlm-select-scroll-up-button />
		<div brnSelectList><ng-content /></div>
		<ng-content select="hlm-select-empty" />
		<hlm-select-scroll-down-button />
	`,
})
export class HlmSelectContent {
	protected readonly _select = inject(BrnSelect);

	constructor() {
		classes(
			() =>
				'spartan-select-content spartan-select-content-logical relative isolate z-50 max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto data-[align-trigger=true]:animate-none',
		);
		classes(() => 'block');
	}
}

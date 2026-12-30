import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import {
	BrnSelectGroup,
	BrnSelectGroupLabel,
	BrnSelectItem,
	BrnSelectItemIndicator,
	BrnSelectItemText,
	BrnSelectSeparator,
} from '@spartan-ng/brain/select-next';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-select-item',
	exportAs: 'hlmSelectItem',
	imports: [NgIcon, BrnSelectItemText, BrnSelectItemIndicator],
	providers: [provideIcons({ lucideCheck })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnSelectItem, inputs: ['value', 'label', 'disabled', 'id'] }],
	host: { 'data-slot': 'select-item' },
	template: `
		<span brnSelectItemText class="flex flex-1 shrink-0 gap-2 whitespace-nowrap"><ng-content /></span>
		<span
			brnSelectItemIndicator
			data-slot="select-item-indicator"
			class="spartan-select-item-indicator pointer-events-none"
		>
			<ng-icon name="lucideCheck" class="pointer-events-none" />
		</span>
	`,
})
export class HlmSelectItem {
	constructor() {
		classes(
			() =>
				'spartan-select-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}

@Directive({
	selector: '[hlmSelectGroup],hlm-select-group',
	exportAs: 'hlmSelectGroup',
	hostDirectives: [BrnSelectGroup],
	host: { 'data-slot': 'select-group' },
})
export class HlmSelectGroup {
	constructor() {
		classes(() => 'spartan-select-group');
		classes(() => 'block');
	}
}

@Directive({
	selector: '[hlmSelectLabel],hlm-select-label',
	exportAs: 'hlmSelectLabel',
	hostDirectives: [{ directive: BrnSelectGroupLabel, inputs: ['id', 'aria-hidden'] }],
	host: { 'data-slot': 'select-label' },
})
export class HlmSelectLabel {
	constructor() {
		classes(() => 'spartan-select-label');
		classes(() => 'block');
	}
}

@Directive({
	selector: '[hlmSelectSeparator],hlm-select-separator',
	exportAs: 'hlmSelectSeparator',
	hostDirectives: [{ directive: BrnSelectSeparator, inputs: ['orientation'] }],
	host: { 'data-slot': 'select-separator' },
})
export class HlmSelectSeparator {
	constructor() {
		classes(() => 'spartan-select-separator pointer-events-none');
		classes(() => 'block');
	}
}

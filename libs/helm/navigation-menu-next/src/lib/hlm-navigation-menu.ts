import { ChangeDetectionStrategy, Component, Directive, booleanAttribute, computed, input } from '@angular/core';
import {
	BrnNavigationMenu,
	BrnNavigationMenuContent,
	BrnNavigationMenuContentElement,
	BrnNavigationMenuIcon,
	BrnNavigationMenuItem,
	BrnNavigationMenuLink,
	BrnNavigationMenuList,
	BrnNavigationMenuPopup,
	BrnNavigationMenuTrigger,
	BrnNavigationMenuViewport,
	provideBrnNavigationMenuPanel,
} from '@spartan-ng/brain/navigation-menu-next';
import { BrnPopoverPortal, injectBrnPopover, provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import { classes, hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';
import { provideHlmNavigationMenuConfigLayer } from './hlm-navigation-menu.token';

@Directive({
	selector: '[hlmNavigationMenu],hlm-navigation-menu',
	exportAs: 'hlmNavigationMenu',
	providers: [provideHlmNavigationMenuConfigLayer()],
	hostDirectives: [
		{
			directive: BrnNavigationMenu,
			inputs: ['orientation', 'delay', 'closeDelay', 'value', 'defaultValue'],
			outputs: ['valueChange'],
		},
	],
	host: { 'data-slot': 'navigation-menu' },
})
export class HlmNavigationMenu {
	public readonly menu = injectBrnPopover();

	constructor() {
		classes(
			() => 'spartan-navigation-menu group/navigation-menu relative flex max-w-max flex-1 items-center justify-center',
		);
	}
}

@Directive({
	selector: '[hlmNavigationMenuList]',
	exportAs: 'hlmNavigationMenuList',
	hostDirectives: [{ directive: BrnNavigationMenuList, inputs: ['loopFocus'] }],
	host: { 'data-slot': 'navigation-menu-list' },
})
export class HlmNavigationMenuList {
	constructor() {
		classes(
			() =>
				'spartan-navigation-menu-list group flex flex-1 list-none items-center justify-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch',
		);
	}
}

@Directive({
	selector: '[hlmNavigationMenuItem]',
	exportAs: 'hlmNavigationMenuItem',
	hostDirectives: [{ directive: BrnNavigationMenuItem, inputs: ['value'] }],
	host: { 'data-slot': 'navigation-menu-item' },
})
export class HlmNavigationMenuItem {
	constructor() {
		classes(() => 'relative');
	}
}

@Directive({
	selector: '[hlmNavigationMenuTrigger]',
	exportAs: 'hlmNavigationMenuTrigger',
	hostDirectives: [{ directive: BrnNavigationMenuTrigger, inputs: ['id', 'disabled'] }],
	host: { 'data-slot': 'navigation-menu-trigger' },
})
export class HlmNavigationMenuTrigger {
	constructor() {
		classes(
			() =>
				'spartan-navigation-menu-trigger group/navigation-menu-trigger data-popup-open:bg-muted/50 data-popup-open:hover:bg-muted inline-flex h-9 w-max items-center justify-center outline-none disabled:pointer-events-none',
		);
	}
}

@Directive({
	selector: '[hlmNavigationMenuTriggerIcon]',
	exportAs: 'hlmNavigationMenuTriggerIcon',
	hostDirectives: [BrnNavigationMenuIcon],
	host: { 'data-slot': 'navigation-menu-trigger-icon' },
})
export class HlmNavigationMenuTriggerIcon {
	constructor() {
		classes(() => 'spartan-navigation-menu-trigger-icon');
	}
}

@Component({
	selector: 'hlm-navigation-menu-content',
	imports: [BrnNavigationMenuContent, BrnNavigationMenuContentElement],
	providers: [provideBrnNavigationMenuPanel()],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'hidden' },
	template: `
		<ng-template brnNavigationMenuContent [keepMounted]="keepMounted()">
			<div brnNavigationMenuContentElement data-slot="navigation-menu-content" [class]="_class()">
				<ng-content />
			</div>
		</ng-template>
	`,
})
export class HlmNavigationMenuContent {
	public readonly keepMounted = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	protected readonly _class = computed(() =>
		hlm(
			'spartan-navigation-menu-content h-full w-auto transition-[opacity,transform,translate] duration-[0.35s] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:data-[activation-direction=left]:translate-x-[50%] data-starting-style:data-[activation-direction=left]:translate-x-[-50%] data-ending-style:data-[activation-direction=right]:translate-x-[-50%] data-starting-style:data-[activation-direction=right]:translate-x-[50%] **:data-[slot=navigation-menu-link]:focus:ring-0 **:data-[slot=navigation-menu-link]:focus:outline-none',
			this.userClass(),
		),
	);
}

@Directive({
	selector: '[hlmNavigationMenuPortal]',
	exportAs: 'hlmNavigationMenuPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: hlmNavigationMenuPortalContext',
				'brnPopoverPortalContainer: hlmNavigationMenuPortalContainer',
			],
		},
	],
})
export class HlmNavigationMenuPortal {}

@Component({
	selector: 'hlm-navigation-menu-popup,[hlmNavigationMenuPopup]',
	exportAs: 'hlmNavigationMenuPopup',
	imports: [BrnNavigationMenuViewport],
	providers: [
		provideBrnPopoverPositionerClass(
			'isolate z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom] duration-[0.35s] ease-[cubic-bezier(0.22,1,0.36,1)] data-instant:transition-none data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnNavigationMenuPopup],
	host: { 'data-slot': 'navigation-menu-popup' },
	template: `
		<brn-navigation-menu-viewport
			data-slot="navigation-menu-viewport"
			class="relative block w-max max-w-(--available-width)"
		/>
	`,
})
export class HlmNavigationMenuPopup {
	constructor() {
		classes(
			() =>
				'spartan-navigation-menu-popup relative isolate z-50 block h-(--popup-height) w-(--popup-width) origin-(--transform-origin) overflow-hidden transition-[opacity,transform,width,height,scale,translate] duration-[0.35s] ease-[cubic-bezier(0.22,1,0.36,1)] data-ending-style:duration-150 data-ending-style:ease-[ease]',
		);
	}
}

@Directive({
	selector: '[hlmNavigationMenuLink]',
	exportAs: 'hlmNavigationMenuLink',
	hostDirectives: [{ directive: BrnNavigationMenuLink, inputs: ['active', 'closeOnClick', 'disabled'] }],
	host: { 'data-slot': 'navigation-menu-link' },
})
export class HlmNavigationMenuLink {
	constructor() {
		classes(() => 'spartan-navigation-menu-link in-data-[slot=navigation-menu-content]:rounded-sm');
	}
}

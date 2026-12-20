import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
	BrnDrawer,
	BrnDrawerBackdrop,
	BrnDrawerContent,
	BrnDrawerPopup,
	BrnDrawerViewport,
} from '@spartan-ng/brain/drawer-next';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';
import { HlmDrawer } from './hlm-drawer';

@Component({
	selector: 'hlm-drawer-overlay',
	exportAs: 'hlmDrawerOverlay',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnDrawerBackdrop, inputs: ['forceRender'] }],
	host: { 'data-slot': 'drawer-overlay' },
	template: '',
})
export class HlmDrawerOverlay {
	constructor() {
		classes(
			() =>
				'spartan-drawer-overlay fixed inset-0 z-50 min-h-dvh opacity-[max(var(--drawer-overlay-min-opacity,0),calc(1-var(--drawer-swipe-progress)))] transition-opacity duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] select-none data-ending-style:pointer-events-none data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-snap-points:[--drawer-overlay-min-opacity:0.5] data-starting-style:opacity-0 data-swiping:duration-0 supports-[-webkit-touch-callout:none]:absolute',
		);
	}
}

@Component({
	selector: 'hlm-drawer-swipe-handle',
	exportAs: 'hlmDrawerSwipeHandle',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'drawer-swipe-handle', 'aria-hidden': 'true' },
	template: '',
})
export class HlmDrawerSwipeHandle {
	constructor() {
		classes(
			() =>
				'spartan-drawer-swipe-handle relative z-10 flex shrink-0 cursor-grab transition-opacity duration-200 group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100 group-data-[swipe-direction=left]/drawer-popup:order-last group-data-[swipe-direction=up]/drawer-popup:order-last active:cursor-grabbing',
		);
	}
}

@Component({
	selector: 'hlm-drawer-popup',
	exportAs: 'hlmDrawerPopup',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnDrawerPopup],
	host: { 'data-slot': 'drawer-popup' },
	template: '<ng-content />',
})
export class HlmDrawerPopup {
	constructor() {
		classes(() => [
			'spartan-drawer-popup group/drawer-popup pointer-events-auto fixed z-50 m-(--drawer-inset,0px) flex h-(--drawer-content-height) max-h-(--drawer-content-max-height,none) min-h-0 w-(--drawer-content-width,auto) transform-[translate3d(var(--translate-x,0px),var(--translate-y,0px),0)_scale(var(--stack-scale))] flex-col transition-[transform,height,opacity,filter] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform outline-none select-none [interpolate-size:allow-keywords]',
			'data-nested-drawer-open:overflow-hidden data-nested-drawer-open:brightness-95',
			'after:pointer-events-none after:absolute after:bg-(--drawer-bleed-background,var(--color-popover)) data-[swipe-axis=x]:after:inset-y-0 data-[swipe-axis=x]:after:w-(--bleed) data-[swipe-axis=y]:after:inset-x-0 data-[swipe-axis=y]:after:h-(--bleed) data-[swipe-direction=down]:after:top-full data-[swipe-direction=left]:after:right-full data-[swipe-direction=right]:after:left-full data-[swipe-direction=up]:after:bottom-full',
			'[--drawer-content-height:var(--drawer-height,auto)] data-[swipe-axis=x]:[--drawer-content-width:75%] data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-6rem)] data-[swipe-axis=y]:data-snap-points:[--drawer-content-height:100dvh] data-[swipe-axis=x]:sm:[--drawer-content-width:24rem]',
			'[--bleed:3rem] [--peek:1rem] [--stack-height:var(--drawer-frontmost-height,var(--drawer-height,0px))] [--stack-peek-offset:max(0px,calc((var(--nested-drawers)-var(--stack-progress))*var(--peek)))] [--stack-progress:clamp(0,var(--drawer-swipe-progress),1)] [--stack-scale-base:max(0,calc(1-(var(--nested-drawers)*var(--stack-step))))] [--stack-scale:clamp(0,calc(var(--stack-scale-base)+(var(--stack-step)*var(--stack-progress))),1)] [--stack-shrink:calc(1-var(--stack-scale))] [--stack-step:0.05]',
			'data-ending-style:transform-(--closed-transform) data-ending-style:opacity-[0.9999] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-nested-drawer-swiping:duration-0 data-ending-style:data-nested-drawer-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:transform-(--closed-transform) data-swiping:duration-0 data-ending-style:data-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)]',
			'data-[swipe-axis=y]:inset-x-0 data-[swipe-axis=y]:data-nested-drawer-open:h-(--stack-height)',
			'data-[swipe-axis=x]:inset-y-0 data-[swipe-axis=x]:flex-row',
			'data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:origin-bottom data-[swipe-direction=down]:[--closed-transform:translate3d(0,calc(100%+var(--drawer-inset,0px)+2px),0)] data-[swipe-direction=down]:[--translate-y:calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)-var(--stack-peek-offset)-(var(--stack-shrink)*var(--stack-height)))]',
			'data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:origin-top data-[swipe-direction=up]:[--closed-transform:translate3d(0,calc(-100%-var(--drawer-inset,0px)-2px),0)] data-[swipe-direction=up]:[--translate-y:calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)+var(--stack-peek-offset)+(var(--stack-shrink)*var(--stack-height)))]',
			'data-[swipe-direction=left]:left-0 data-[swipe-direction=left]:origin-left data-[swipe-direction=left]:[--closed-transform:translate3d(calc(-100%-var(--drawer-inset,0px)-2px),0,0)] data-[swipe-direction=left]:[--translate-x:calc(var(--drawer-swipe-movement-x)+var(--stack-peek-offset)+(var(--stack-shrink)*100%))]',
			'data-[swipe-direction=right]:right-0 data-[swipe-direction=right]:origin-right data-[swipe-direction=right]:[--closed-transform:translate3d(calc(100%+var(--drawer-inset,0px)+2px),0,0)] data-[swipe-direction=right]:[--translate-x:calc(var(--drawer-swipe-movement-x)-var(--stack-peek-offset)-(var(--stack-shrink)*100%))]',
		]);
	}
}

@Component({
	selector: 'hlm-drawer-content',
	exportAs: 'hlmDrawerContent',
	imports: [HlmDrawerOverlay, HlmDrawerPopup, HlmDrawerSwipeHandle, BrnDrawerContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnDrawerViewport],
	host: {
		'data-slot': 'drawer-viewport',
		'[attr.data-modal]': '_modal()',
	},
	template: `
		@if (_modal() === true) {
			<hlm-drawer-overlay [attr.data-snap-points]="_snapPoints()" />
		}
		<hlm-drawer-popup [attr.data-swipe-axis]="_swipeAxis()" [attr.data-snap-points]="_snapPoints()">
			@if (_drawer.showSwipeHandle()) {
				<hlm-drawer-swipe-handle />
			}
			<div brnDrawerContent data-slot="drawer-content" [class]="_contentClass">
				<ng-content />
			</div>
		</hlm-drawer-popup>
	`,
})
export class HlmDrawerContent {
	protected readonly _drawer = inject(HlmDrawer);
	private readonly _root = inject(BrnDrawer);
	private readonly _popover = inject(BrnPopover);
	protected readonly _modal = computed(() => this._popover.activeModal());
	protected readonly _swipeAxis = computed(() => {
		const direction = this._root.swipeDirection();
		return direction === 'down' || direction === 'up' ? 'y' : 'x';
	});
	protected readonly _snapPoints = computed(() => ((this._root.snapPoints() ?? []).length > 0 ? '' : null));
	protected readonly _contentClass =
		'spartan-drawer-content-base flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain rounded-[inherit] transition-opacity duration-300 ease-[cubic-bezier(0.45,1.005,0,1.005)] select-text group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100 group-data-swiping/drawer-popup:select-none';

	constructor() {
		classes(() => 'pointer-events-none fixed inset-0 z-50 select-none data-[modal=true]:pointer-events-auto');
	}
}

import type { Injector } from '@angular/core';
import type { BrnFinalFocus, BrnInitialFocus } from './brn-popover-api';
import type { BrnPopoverBehaviors } from './brn-popover-behavior';
import type { BrnPopoverNesting } from './brn-popover-nesting';
import type { BrnPopoverViewportRef } from './brn-popover-registry';
import type { BrnPopoverReports } from './brn-popover-report';
import type { BrnPopoverSizer } from './brn-popover-sizer';
import type { BrnPopoverDecision } from './model/brn-popover-decision';
import type { BrnHoverExitCommand, BrnPopoverEvent, BrnPopoverState, BrnTriggerId } from './model/brn-popover-model';
import type { BrnOutsidePressSetting } from './model/brn-popover-outside-press';
import type { BrnOverlayKind, BrnOverlayNesting } from './overlay-tree/brn-overlay-registration';
import type { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

export interface BrnPopoverRunnerHost {
	readonly injector: Injector;
	readonly document: Document;
	readonly tree: BrnOverlayTree;
	readonly overlayNesting: BrnOverlayNesting;
	content(): HTMLElement | null;
	placed(): HTMLElement | null;
	readonly size: BrnPopoverSizer;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	activeTrigger(): BrnTriggerId | null;
	insideElements(): readonly HTMLElement[];
	pressOnlyElements(): readonly HTMLElement[];
	cutout(): HTMLElement | null;
	finalFocus(): BrnFinalFocus;
	initialFocus(): BrnInitialFocus;
	holdsFocus(): boolean;
	kind(): BrnOverlayKind;
	outsidePress(): BrnOutsidePressSetting;
	state(): BrnPopoverState;
	mountView(): void;
	unmountView(): void;
	startPositioning(): void;
	stopPositioning(): void;
	closesOnScroll(): boolean;
	emit(event: BrnPopoverEvent, cause: Event | null): BrnPopoverDecision;
	readonly reports: Pick<BrnPopoverReports, 'complete' | 'owe' | 'withdraw' | 'destroy'>;
	readonly behavior: Pick<
		BrnPopoverBehaviors,
		'ownerChanged' | 'hoverExit' | 'mounted' | 'announced' | 'closeOnOutsidePress' | 'outsidePress' | 'closeWatcher'
	>;
	viewport(): BrnPopoverViewportRef | null;
	hoverExit(command: BrnHoverExitCommand): void;
	readonly nesting: Pick<BrnPopoverNesting, 'run'>;
}

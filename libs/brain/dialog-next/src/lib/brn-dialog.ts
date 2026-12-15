import { Directive, type Provider, booleanAttribute, computed, inject, input } from '@angular/core';
import {
	BRN_POPOVER_CONTAINER,
	BRN_POPOVER_MODAL,
	type BrnInitialFocus,
	BrnPopover,
	BrnPopoverClose,
	BrnPopoverDescription,
	BrnPopoverPopup,
	BrnPopoverPortal,
	BrnPopoverTitle,
	BrnPopoverTrigger,
	brnPopoverPresent,
	provideBrnPopoverFamily,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';
import {
	type BrnDialogRole,
	type BrnDialogTriggerRemoved,
	brnDialogOwnerRemoved,
	injectBrnDialogConfig,
} from './brn-dialog-config';
import {
	BRN_DIALOG_BACKDROP_DEFAULTS,
	type BrnDialogBackdropOptions,
	BrnDialogNesting,
	BrnDialogNestingHooks,
	provideBrnDialogNestedBackdrop,
	provideBrnDialogPopover,
} from './brn-dialog-nesting';

export function provideBrnDialogBackdrop(
	backdropClass: string,
	options: BrnDialogBackdropOptions = BRN_DIALOG_BACKDROP_DEFAULTS,
): Provider {
	return provideBrnDialogNestedBackdrop(backdropClass, options);
}

const family = provideBrnPopoverFamily('brnDialog');

@Directive({
	selector: '[brnDialog],brn-dialog',
	exportAs: 'brnDialog',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		provideBrnDialogBackdrop(''),
		{ provide: BRN_POPOVER_MODAL, useFactory: () => injectBrnDialogConfig().modal },
		{ provide: BRN_POPOVER_CONTAINER, useFactory: () => injectBrnDialogConfig().container },
	],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: ['open', 'defaultOpen', 'triggerId', 'defaultTriggerId', 'modal', 'keepMounted', 'finalFocus', 'handle'],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
		BrnDialogNesting,
	],
})
export class BrnDialog {
	private readonly _popover = inject(BrnPopover);
	private readonly _config = injectBrnDialogConfig();
	private readonly _nesting = inject(BrnDialogNesting);
	public readonly disablePointerDismissal = input<boolean, unknown>(this._config.disablePointerDismissal, {
		transform: booleanAttribute,
	});
	public readonly closeOnEscape = input<boolean, unknown>(this._config.closeOnEscape, { transform: booleanAttribute });
	public readonly initialFocus = input<BrnInitialFocus>(true);
	public readonly dialogRole = input<BrnDialogRole>(this._config.role);
	public readonly triggerRemoved = input<BrnDialogTriggerRemoved>(this._config.triggerRemoved);

	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;

	constructor() {
		this._popover.behavior.use({
			closeOnEscape: () => this.closeOnEscape(),
			closeOnOutsidePress: () => !this.disablePointerDismissal() && this._nesting.count() === 0,
			closeOnFocusOut: () => !this.disablePointerDismissal(),
			initialFocus: () => this.initialFocus(),
			role: () => this.dialogRole(),
			modalScrollLock: () => 'immediate',
			ownerRemoved: () => brnDialogOwnerRemoved(this.triggerRemoved()),
		});
	}
}

@Directive({
	selector: '[brnDialogTrigger]',
	exportAs: 'brnDialogTrigger',
	providers: [family],
	hostDirectives: [{ directive: BrnPopoverTrigger, inputs: ['id', 'disabled', 'handle', 'payload'] }],
})
export class BrnDialogTrigger {}

@Directive({
	selector: '[brnDialogPortal]',
	exportAs: 'brnDialogPortal',
	providers: [family],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnDialogPortalContext',
				'brnPopoverPortalHandle: brnDialogPortalHandle',
				'brnPopoverPortalContainer: brnDialogPortalContainer',
			],
		},
	],
})
export class BrnDialogPortal {}

@Directive({
	selector: '[brnDialogPopup]',
	exportAs: 'brnDialogPopup',
	providers: [family],
	hostDirectives: [{ directive: BrnPopoverPopup, inputs: ['id', 'aria-describedby'] }, BrnDialogNestingHooks],
})
export class BrnDialogPopup {}

@Directive({
	selector: '[brnDialogClose]',
	exportAs: 'brnDialogClose',
	providers: [family, provideBrnDialogPopover()],
	hostDirectives: [{ directive: BrnPopoverClose, inputs: ['disabled'] }],
})
export class BrnDialogClose {}

@Directive({
	selector: '[brnDialogTitle]',
	exportAs: 'brnDialogTitle',
	providers: [family],
	hostDirectives: [{ directive: BrnPopoverTitle, inputs: ['id'] }],
})
export class BrnDialogTitle {}

@Directive({
	selector: '[brnDialogDescription]',
	exportAs: 'brnDialogDescription',
	providers: [family],
	hostDirectives: [{ directive: BrnPopoverDescription, inputs: ['id'] }],
})
export class BrnDialogDescription {}

@Directive({
	selector: '[brnDialogViewport]',
	exportAs: 'brnDialogViewport',
	hostDirectives: [BrnDialogNestingHooks],
	host: {
		role: 'presentation',
		'[attr.hidden]': '_shown() ? null : ""',
		'[style.pointer-events]': '_popover.isOpen() ? null : "none"',
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-starting-style]': '_popover.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_popover.endingStyle() ? "" : null',
	},
})
export class BrnDialogViewport {
	protected readonly _popover = inject(BrnPopover);
	protected readonly _shown = computed(() => brnPopoverPresent(this._popover.api.state()));

	constructor() {
		if (inject(BrnPopoverPortal, { optional: true }) === null) {
			throw new Error(
				'BrnDialog: brnDialogViewport must be inside the *brnDialogPortal template. ' +
					'The viewport lays out the popup the portal renders. ' +
					'Fix: move `brnDialogViewport` into the `*brnDialogPortal` template.',
			);
		}
	}
}

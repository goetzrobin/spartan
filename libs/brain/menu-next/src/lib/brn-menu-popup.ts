import {
	Directive,
	ElementRef,
	HostAttributeToken,
	Injector,
	type OnDestroy,
	computed,
	inject,
	input,
} from '@angular/core';
import {
	BRN_POPOVER_PORTAL_OWNER,
	BrnPopoverArrow,
	BrnPopoverPopupBase,
	BrnPopoverPortal,
	type BrnPortalOwnerRole,
	brnPopoverInstant,
	injectBrnPopoverInstantRule,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { brnMenuControlIn } from './brn-menu-item';
import { BrnMenuState } from './brn-menu-state';
import { brnMenuTextEntryFocused } from './model/brn-menu-hover';
import { brnMenuKeyAction } from './model/brn-menu-navigation';
import { brnIsTypeaheadKey } from './model/brn-menu-typeahead';

@Directive({
	selector: '[brnMenuPopup]',
	exportAs: 'brnMenuPopup',
	providers: [provideBrnPopoverFamily('brnMenu')],
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		role: 'menu',
		tabindex: '-1',
		'[id]': '_menu.popover.contentId()',
		'[attr.dir]': '_menu.direction()',
		'[attr.aria-labelledby]': '_labelledBy()',
		'[attr.aria-orientation]': '_menu.orientation() === "horizontal" ? "horizontal" : null',
		'[attr.data-orientation]': '_menu.orientation()',
		'[attr.data-nested]': '_menu.parent === null ? null : ""',
		'[attr.data-instant]': '_instant()',
		'(keydown)': 'onKeyDown($event)',
		'(pointerleave)': 'onPointerLeave()',
	},
})
export class BrnMenuPopup implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly positionerClass = input<string>(injectBrnPopoverPositionerClass());

	protected readonly _menu = inject(BrnMenuState);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _rule = injectBrnPopoverInstantRule();
	protected readonly _instant = computed(() => brnPopoverInstant(this._menu.popover.api.state(), this._rule));
	private readonly _unregister = this._menu.popover.parts.registerContent(this._element, {
		id: this.id,
		instant: this._instant,
		positionerClass: this.positionerClass,
	});

	private readonly _ownLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
	private readonly _ownLabelledBy = inject(new HostAttributeToken('aria-labelledby'), { optional: true });

	protected readonly _labelledBy = computed(() => {
		if (this._ownLabelledBy !== null) return this._ownLabelledBy;
		if (this._ownLabel !== null) return null;
		const state = this._menu.popover.api.state();
		return state.kind === 'open' ? state.owner.trigger : null;
	});

	constructor() {
		this._menu.content.set(this._element);
		this._menu.contentCreated(this._injector);
	}

	ngOnDestroy(): void {
		this._unregister();
		this._menu.endGrace();
		if (this._menu.content() === this._element) this._menu.content.set(null);
	}

	protected onPointerLeave(): void {
		this._menu.endGrace();
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.defaultPrevented) return;
		if (event.key === 'Tab') {
			event.preventDefault();
			this._menu.tabOut(event.shiftKey);
			return;
		}
		if (this._menu.disabled()) return;
		const submenu = this._menu.highlighted()?.submenu() ?? null;
		const action = brnMenuKeyAction(event.key, submenu !== null, {
			orientation: this._menu.orientation(),
			parentOrientation: this._menu.parent?.orientation() ?? null,
			rtl: this._menu.direction() === 'rtl',
		});
		if (action === null) {
			if (!this._type(event)) this._menu.root().keyFallback(event);
			return;
		}
		event.preventDefault();
		if (action === 'open-submenu') submenu?.open('first', event);
		else if (action === 'close-submenu') this._menu.closeSelf(event);
		else this._menu.move(action);
	}

	private _type(event: KeyboardEvent): boolean {
		if (brnMenuTextEntryFocused(brnMenuControlIn(this._element, event.target))) return false;
		const key = {
			key: event.key,
			ctrlKey: event.ctrlKey,
			metaKey: event.metaKey,
			altKey: event.altKey,
			altGraph: event.getModifierState('AltGraph'),
		};
		if (!brnIsTypeaheadKey(key) || (event.key === ' ' && !this._menu.isTyping())) return false;
		event.preventDefault();
		this._menu.type(event.key);
		return true;
	}
}

function brnMenuPortalOwner(): BrnPortalOwnerRole {
	if (inject(BrnMenuState).parent !== null) return 'group';
	return inject(BRN_POPOVER_PORTAL_OWNER, { skipSelf: true });
}

@Directive({
	selector: '[brnMenuPortal]',
	exportAs: 'brnMenuPortal',
	providers: [{ provide: BRN_POPOVER_PORTAL_OWNER, useFactory: brnMenuPortalOwner }],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: ['brnPopoverPortalContext: brnMenuPortalContext', 'brnPopoverPortalContainer: brnMenuPortalContainer'],
		},
	],
})
export class BrnMenuPortal {}

@Directive({
	selector: '[brnMenuArrow]',
	exportAs: 'brnMenuArrow',
	hostDirectives: [BrnPopoverArrow],
})
export class BrnMenuArrow {}

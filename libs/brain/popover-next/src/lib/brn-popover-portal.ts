import { DOCUMENT } from '@angular/common';
import {
	Directive,
	type EmbeddedViewRef,
	InjectionToken,
	type OnDestroy,
	type OnInit,
	TemplateRef,
	ViewContainerRef,
	inject,
	input,
	isDevMode,
} from '@angular/core';
import type { BrnPopoverContainer, BrnPopoverPortalContext } from './brn-popover-api';
import type { BrnPopoverHandle } from './brn-popover-handle';
import { injectBrnPopoverParent } from './brn-popover-parent';
import type { BrnPopoverPortalRef } from './brn-popover-registry';

export const BRN_POPOVER_CONTAINER = new InjectionToken<BrnPopoverContainer>('BrnPopoverContainer', {
	factory: () => null,
});

@Directive({ selector: '[brnPopoverPortal]' })
export class BrnPopoverPortal<TContext extends object = object, TPayload = unknown>
	implements OnInit, OnDestroy, BrnPopoverPortalRef
{
	public readonly context = input<TContext | undefined>(undefined, { alias: 'brnPopoverPortalContext' });
	public readonly handle = input<BrnPopoverHandle<TPayload> | undefined>(undefined, {
		alias: 'brnPopoverPortalHandle',
	});
	public readonly container = input<BrnPopoverContainer | undefined>(undefined, {
		alias: 'brnPopoverPortalContainer',
	});
	private readonly _defaultContainer = inject(BRN_POPOVER_CONTAINER);

	private readonly _template = inject<TemplateRef<BrnPopoverPortalContext<TContext, TPayload>>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _document = inject(DOCUMENT);
	private readonly _popover = injectBrnPopoverParent('*brnPopoverPortal');
	private _view: EmbeddedViewRef<BrnPopoverPortalContext<TContext, TPayload>> | null = null;
	private _unregister: (() => void) | null = null;

	static ngTemplateContextGuard<TContext extends object, TPayload>(
		_portal: BrnPopoverPortal<TContext, TPayload>,
		_context: unknown,
	): _context is BrnPopoverPortalContext<TContext, TPayload> {
		return true;
	}

	ngOnInit(): void {
		this._unregister = this._popover.parts.registerPortal(this);
	}

	ngOnDestroy(): void {
		this.unmount();
		this._unregister?.();
		this._popover.parts.contentGone();
	}

	mount(close: () => void): void {
		if (this._view !== null) return;
		const handle = this.handle();
		const payload = {
			get payload() {
				return handle?.payload() ?? null;
			},
		};
		const view = this._viewContainer.createEmbeddedView(this._template, {
			$implicit: Object.assign(payload, this.context(), { close }),
		});
		if (isDevMode() && view.rootNodes.filter((node) => node instanceof Element).length > 1) {
			view.destroy();
			throw new Error('BrnPopover: the *brnPopoverPortal template must have one top-level element, the content.');
		}
		const container = this._containerElement();
		for (const node of view.rootNodes) {
			if (node instanceof Node) container.appendChild(node);
		}
		view.detectChanges();
		this._view = view;
	}

	unmount(): void {
		this._view?.destroy();
		this._view = null;
	}

	private _containerElement(): Element | ShadowRoot {
		const given = this.container();
		const container = given === undefined ? this._defaultContainer : given;
		if (typeof container !== 'string') return container ?? this._document.body;
		const found = this._document.querySelector(container);
		if (found === null && isDevMode()) {
			console.warn(`BrnPopover: no element matches the portal container "${container}", so <body> is used.`);
		}
		return found ?? this._document.body;
	}
}

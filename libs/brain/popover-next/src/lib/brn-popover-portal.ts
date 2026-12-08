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
import { provideBrnFormIsolation } from './brn-popover-forms';
import type { BrnPopoverHandle } from './brn-popover-handle';
import { injectBrnPopoverParent } from './brn-popover-parent';
import type { BrnPopoverPortalRef } from './brn-popover-registry';

export const BRN_POPOVER_CONTAINER = new InjectionToken<BrnPopoverContainer>('BrnPopoverContainer', {
	factory: () => null,
});

type BrnPortalMount<TContext> =
	| { readonly kind: 'mounting'; readonly container: HTMLElement | ShadowRoot }
	| {
			readonly kind: 'mounted';
			readonly container: HTMLElement | ShadowRoot;
			readonly view: EmbeddedViewRef<TContext>;
	  };

@Directive({ selector: '[brnPopoverPortal]', providers: [provideBrnFormIsolation()] })
export class BrnPopoverPortal<TContext extends object = object, TPayload = unknown>
	implements OnInit, OnDestroy, BrnPopoverPortalRef
{
	public readonly context = input<TContext | undefined>(undefined, { alias: 'brnPopoverPortalContext' });
	public readonly handle = input<BrnPopoverHandle<TPayload> | undefined>(undefined, {
		alias: 'brnPopoverPortalHandle',
	});
	public readonly container = input<BrnPopoverContainer>(
		inject(BrnPopoverPortal, { optional: true, skipSelf: true })?.mountedIn() ?? inject(BRN_POPOVER_CONTAINER),
		{ alias: 'brnPopoverPortalContainer' },
	);
	private readonly _template = inject<TemplateRef<BrnPopoverPortalContext<TContext, TPayload>>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _document = inject(DOCUMENT);
	private readonly _popover = injectBrnPopoverParent('*brnPopoverPortal');
	private _mount: BrnPortalMount<BrnPopoverPortalContext<TContext, TPayload>> | null = null;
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
		if (this._mount !== null) return;
		const handle = this.handle();
		const payload = {
			get payload() {
				return handle?.payload() ?? null;
			},
		};
		const container = this._containerElement();
		this._mount = { kind: 'mounting', container };
		const view = this._embed(Object.assign(payload, this.context(), { close }));
		this._mount = { kind: 'mounted', container, view };
		if (isDevMode() && view.rootNodes.filter((node) => node instanceof Element).length > 1) {
			this.unmount();
			throw new Error('BrnPopover: the *brnPopoverPortal template must have one top-level element, the content.');
		}
		for (const node of view.rootNodes) {
			if (node instanceof Node) container.appendChild(node);
		}
		view.detectChanges();
	}

	unmount(): void {
		const mount = this._mount;
		this._mount = null;
		if (mount?.kind === 'mounted') mount.view.destroy();
	}

	mountedIn(): HTMLElement | ShadowRoot | null {
		return this._mount?.container ?? null;
	}

	private _embed(
		context: BrnPopoverPortalContext<TContext, TPayload>['$implicit'],
	): EmbeddedViewRef<BrnPopoverPortalContext<TContext, TPayload>> {
		try {
			return this._viewContainer.createEmbeddedView(this._template, { $implicit: context });
		} catch (error) {
			this._mount = null;
			throw error;
		}
	}

	private _containerElement(): HTMLElement | ShadowRoot {
		const container = this.container();
		if (typeof container !== 'string') return container ?? this._document.body;
		const found = this._document.querySelector<HTMLElement>(container);
		if (found === null && isDevMode()) {
			console.warn(`BrnPopover: no element matches the portal container "${container}", so <body> is used.`);
		}
		return found ?? this._document.body;
	}
}

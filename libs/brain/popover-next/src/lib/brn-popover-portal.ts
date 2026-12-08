import { DOCUMENT } from '@angular/common';
import {
	type ComponentRef,
	Directive,
	type ElementRef,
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
import { BrnPopoverPositioner } from './brn-popover-positioner';
import type { BrnPopoverPortalRef } from './brn-popover-registry';

export const BRN_POPOVER_CONTAINER = new InjectionToken<BrnPopoverContainer>('BrnPopoverContainer', {
	factory: () => null,
});

type BrnPortalMount<TContext> =
	| { readonly kind: 'unmounted' }
	| { readonly kind: 'mounting'; readonly container: HTMLElement | ShadowRoot }
	| {
			readonly kind: 'placed';
			readonly container: HTMLElement | ShadowRoot;
			readonly view: EmbeddedViewRef<TContext>;
	  }
	| {
			readonly kind: 'positioned';
			readonly container: HTMLElement | ShadowRoot;
			readonly view: EmbeddedViewRef<TContext>;
			readonly positioner: ComponentRef<BrnPopoverPositioner>;
	  };

function brnMountContainer<TContext>(mount: BrnPortalMount<TContext>): HTMLElement | ShadowRoot | null {
	switch (mount.kind) {
		case 'unmounted': {
			return null;
		}
		case 'mounting':
		case 'placed':
		case 'positioned': {
			return mount.container;
		}
	}
}

function brnDestroyMount<TContext>(mount: BrnPortalMount<TContext>): void {
	switch (mount.kind) {
		case 'unmounted':
		case 'mounting': {
			return;
		}
		case 'placed': {
			mount.view.destroy();
			return;
		}
		case 'positioned': {
			mount.view.destroy();
			mount.positioner.destroy();
			return;
		}
	}
}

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
	private _mount: BrnPortalMount<BrnPopoverPortalContext<TContext, TPayload>> = { kind: 'unmounted' };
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
		if (this._mount.kind !== 'unmounted') return;
		const handle = this.handle();
		const payload = {
			get payload() {
				return handle?.payload() ?? null;
			},
		};
		const container = this._containerElement();
		this._mount = { kind: 'mounting', container };
		if (this._popover.surface !== null) {
			const view = this._embed(Object.assign(payload, this.context(), { close }), null);
			this._mount = { kind: 'placed', container, view };
			this._place(view, container);
			return;
		}
		const positioner = this._viewContainer.createComponent(BrnPopoverPositioner);
		const host = (positioner.location as ElementRef<HTMLElement>).nativeElement;
		container.appendChild(host);
		const view = this._embed(Object.assign(payload, this.context(), { close }), positioner);
		this._mount = { kind: 'positioned', container, view, positioner };
		this._place(view, host);
		positioner.changeDetectorRef.detectChanges();
	}

	unmount(): void {
		const mount = this._mount;
		this._mount = { kind: 'unmounted' };
		brnDestroyMount(mount);
	}

	mountedIn(): HTMLElement | ShadowRoot | null {
		return brnMountContainer(this._mount);
	}

	private _place(view: EmbeddedViewRef<BrnPopoverPortalContext<TContext, TPayload>>, parent: Node): void {
		if (isDevMode() && view.rootNodes.filter((node) => node instanceof Element).length > 1) {
			this.unmount();
			throw new Error('BrnPopover: the *brnPopoverPortal template must have one top-level element, the content.');
		}
		for (const node of view.rootNodes) {
			if (node instanceof Node) parent.appendChild(node);
		}
		view.detectChanges();
	}

	private _embed(
		context: BrnPopoverPortalContext<TContext, TPayload>['$implicit'],
		positioner: ComponentRef<BrnPopoverPositioner> | null,
	): EmbeddedViewRef<BrnPopoverPortalContext<TContext, TPayload>> {
		try {
			return this._viewContainer.createEmbeddedView(this._template, { $implicit: context });
		} catch (error) {
			this._mount = { kind: 'unmounted' };
			positioner?.destroy();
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

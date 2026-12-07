import { DOCUMENT } from '@angular/common';
import {
	Directive,
	type EmbeddedViewRef,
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

@Directive({ selector: '[brnPopoverPortal]' })
export class BrnPopoverPortal<TContext extends object = object, TPayload = unknown>
	implements OnInit, OnDestroy, BrnPopoverPortalRef
{
	public readonly context = input<TContext | undefined>(undefined, { alias: 'brnPopoverPortalContext' });
	public readonly handle = input<BrnPopoverHandle<TPayload> | undefined>(undefined, {
		alias: 'brnPopoverPortalHandle',
	});
	public readonly container = input<BrnPopoverContainer>(null, { alias: 'brnPopoverPortalContainer' });

	private readonly _template = inject<TemplateRef<BrnPopoverPortalContext<TContext, TPayload>>>(TemplateRef);
	private readonly _container = inject(ViewContainerRef);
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
		const shown = this._view !== null;
		this.unmount();
		this._unregister?.();
		if (shown) this._popover.parts.contentRemoved();
	}

	mount(close: () => void): void {
		if (this._view !== null) return;
		const handle = this.handle();
		const payload = {
			get payload() {
				return handle?.payload() ?? null;
			},
		};
		const view = this._container.createEmbeddedView(this._template, {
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

	private _containerElement(): Element {
		const container = this.container();
		if (typeof container !== 'string') return container ?? this._document.body;
		return this._document.querySelector(container) ?? this._document.body;
	}
}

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
} from '@angular/core';
import type { BrnPopoverPortalContext } from './brn-popover-api';
import { injectBrnPopoverParent } from './brn-popover-parent';
import type { BrnPopoverPortalRef } from './brn-popover-registry';

@Directive({ selector: '[brnPopoverPortal]' })
export class BrnPopoverPortal<TContext extends object = object> implements OnInit, OnDestroy, BrnPopoverPortalRef {
	public readonly context = input<TContext | undefined>(undefined, { alias: 'brnPopoverPortalContext' });

	private readonly _template = inject<TemplateRef<BrnPopoverPortalContext<TContext>>>(TemplateRef);
	private readonly _container = inject(ViewContainerRef);
	private readonly _document = inject(DOCUMENT);
	private readonly _popover = injectBrnPopoverParent('*brnPopoverPortal');
	private _view: EmbeddedViewRef<BrnPopoverPortalContext<TContext>> | null = null;
	private _unregister: (() => void) | null = null;

	static ngTemplateContextGuard<TContext extends object>(
		_portal: BrnPopoverPortal<TContext>,
		_context: unknown,
	): _context is BrnPopoverPortalContext<TContext> {
		return true;
	}

	ngOnInit(): void {
		this._unregister = this._popover.parts.registerPortal(this);
	}

	ngOnDestroy(): void {
		this.unmount();
		this._unregister?.();
	}

	mount(close: () => void): void {
		if (this._view !== null) return;
		const view = this._container.createEmbeddedView(this._template, {
			$implicit: Object.assign({}, this.context(), { close }),
		});
		for (const node of view.rootNodes) {
			if (node instanceof Node) this._document.body.append(node);
		}
		view.detectChanges();
		this._view = view;
	}

	unmount(): void {
		this._view?.destroy();
		this._view = null;
	}
}

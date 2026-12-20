import { DOCUMENT, isPlatformServer } from '@angular/common';
import {
	ApplicationRef,
	type ComponentRef,
	Directive,
	type ElementRef,
	type EmbeddedViewRef,
	EnvironmentInjector,
	InjectionToken,
	type OnDestroy,
	type OnInit,
	PLATFORM_ID,
	TemplateRef,
	ViewContainerRef,
	createComponent,
	inject,
	input,
	isDevMode,
	untracked,
} from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverContainer, BrnPopoverPortalContext } from './brn-popover-api';
import { provideBrnPopoverFormIsolation } from './brn-popover-forms';
import type { BrnPopoverHandle } from './brn-popover-handle';
import { BrnPopoverIds } from './brn-popover-ids';
import { injectBrnPopoverParent } from './brn-popover-parent';
import { BRN_POPOVER_PORTAL_OWNER, brnPlacePortalOwner } from './brn-popover-portal-owner';
import { BrnPopoverPositioner } from './brn-popover-positioner';
import type { BrnPopoverPortalRef } from './brn-popover-registry';
import {
	type BrnPortalMountCommand,
	type BrnPortalMountEvent,
	type BrnPortalMountResult,
	type BrnPortalMountState,
	brnPortalMountContainer,
	nextBrnPortalMount,
} from './model/brn-popover-portal-mount';

export const BRN_POPOVER_CONTAINER = new InjectionToken<BrnPopoverContainer>('BrnPopoverContainer', {
	factory: () => null,
});

const BRN_PORTAL_INPUT_KEYS = ['container', 'handle', 'context'] as const;

function brnMisplacedPortalInput(root: Element | undefined): string | null {
	if (root === undefined) return null;
	const key = BRN_PORTAL_INPUT_KEYS.find((name) => root.hasAttribute(name));
	if (key === undefined) return null;
	const value = root.getAttribute(key) ?? '';
	return (
		`BrnPopover: ${key}="${value}" landed on the popup, not on *brnPopoverPortal. ` +
		'The portal reads its inputs only from its own microsyntax. ' +
		`Fix: write \`*brnPopoverPortal="let ctx; ${key}: '${value}'"\`.`
	);
}

type BrnPortalContainer = HTMLElement | ShadowRoot;

type BrnPortalMountOf<TContext> = BrnPortalMountState<
	BrnPortalContainer,
	EmbeddedViewRef<TContext>,
	ComponentRef<BrnPopoverPositioner>,
	HTMLElement
>;

function brnDestroyMount<TContext>(
	command: BrnPortalMountCommand<EmbeddedViewRef<TContext>, ComponentRef<BrnPopoverPositioner>, HTMLElement>,
): void {
	switch (command.type) {
		case 'destroy-placed': {
			command.view.destroy();
			return;
		}
		case 'destroy-positioned': {
			command.owner?.remove();
			command.view.destroy();
			command.positioner.destroy();
			return;
		}
	}
}

@Directive({
	selector: '[brnPopoverPortal]',
	exportAs: 'brnPopoverPortal',
	providers: [provideBrnPopoverFormIsolation()],
})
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
	private readonly _environment = inject(EnvironmentInjector);
	private readonly _app = inject(ApplicationRef);
	private readonly _document = inject(DOCUMENT);
	private readonly _popover = injectBrnPopoverParent('*brnPopoverPortal');
	private readonly _ownerRole = inject(BRN_POPOVER_PORTAL_OWNER);
	private readonly _ids = inject(BrnPopoverIds);
	private readonly _mount = brnProgram<
		BrnPortalMountOf<BrnPopoverPortalContext<TContext, TPayload>>,
		BrnPortalMountEvent<
			BrnPortalContainer,
			EmbeddedViewRef<BrnPopoverPortalContext<TContext, TPayload>>,
			ComponentRef<BrnPopoverPositioner>,
			HTMLElement
		>,
		BrnPortalMountCommand<
			EmbeddedViewRef<BrnPopoverPortalContext<TContext, TPayload>>,
			ComponentRef<BrnPopoverPositioner>,
			HTMLElement
		>,
		BrnPortalMountResult
	>({
		initial: isPlatformServer(inject(PLATFORM_ID)) ? { kind: 'server' } : { kind: 'unmounted' },
		update: nextBrnPortalMount,
		run: brnDestroyMount,
	});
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
		if (untracked(this._mount.state).kind !== 'unmounted') return;
		const handle = this.handle();
		const payload = {
			get payload() {
				return handle?.payload() ?? null;
			},
		};
		const container = this._containerElement();
		this._mount.send({ type: 'mount-started', container });
		if (this._popover.surface !== null) {
			const view = this._embed(Object.assign(payload, this.context(), { close }), null);
			this._mount.send({ type: 'view-placed', view });
			this._place(view, container);
			return;
		}
		const host = container.appendChild(this._document.createElement('brn-popover-positioner'));
		const positioner = createComponent(BrnPopoverPositioner, {
			environmentInjector: this._environment,
			elementInjector: this._viewContainer.injector,
			hostElement: host,
		});
		this._app.attachView(positioner.hostView);
		const view = this._embed(Object.assign(payload, this.context(), { close }), positioner);
		const owner = brnPlacePortalOwner(
			this._ownerRole,
			(this._viewContainer.element as ElementRef<Node>).nativeElement,
			host,
			() => this._ids.next('portal'),
		);
		this._mount.send({ type: 'view-positioned', view, positioner, owner });
		this._place(view, host);
		positioner.changeDetectorRef.detectChanges();
	}

	unmount(): void {
		this._mount.send({ type: 'unmount-requested' });
	}

	mountedIn(): HTMLElement | ShadowRoot | null {
		return brnPortalMountContainer(untracked(this._mount.state));
	}

	private _place(view: EmbeddedViewRef<BrnPopoverPortalContext<TContext, TPayload>>, parent: Node): void {
		const roots = view.rootNodes.filter((node): node is Element => node instanceof Element);
		if (isDevMode() && roots.length > 1) {
			this.unmount();
			throw new Error(
				'BrnPopover: the *brnPopoverPortal template must have one top-level element, the popup. ' +
					'The portal moves that one element into the overlay. ' +
					'Fix: wrap the template in one element with `brnPopoverPopup`.',
			);
		}
		const misplaced = isDevMode() ? brnMisplacedPortalInput(roots[0]) : null;
		if (misplaced !== null) {
			this.unmount();
			throw new Error(misplaced);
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
			this._mount.send({ type: 'embed-failed' });
			positioner?.destroy();
			throw error;
		}
	}

	private _containerElement(): HTMLElement | ShadowRoot {
		const container = this.container();
		if (typeof container !== 'string') return container ?? this._document.body;
		const found = this._document.querySelector<HTMLElement>(container);
		if (found === null && isDevMode()) {
			console.warn(
				`BrnPopover: no element matches the portal container "${container}", so <body> is used. ` +
					'The selector is read when the popover opens. ' +
					'Fix: point `container` at an element that exists when the popover opens.',
			);
		}
		return found ?? this._document.body;
	}
}

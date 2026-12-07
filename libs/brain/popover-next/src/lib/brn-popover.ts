import { DOCUMENT } from '@angular/common';
import {
	DestroyRef,
	Directive,
	ElementRef,
	Injector,
	NgZone,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
	output,
	signal,
} from '@angular/core';
import { type BrnAnimationHost, brnWatchAnimations } from './brn-popover-animations';
import type { BrnChangeVerdict, BrnFinalFocus, BrnPopoverApi, BrnPopoverChangeDetails } from './brn-popover-api';
import { BrnPopoverBehaviors, brnCheckPopoverInputs } from './brn-popover-behavior';
import { brnChangeDecision, brnThenHold } from './brn-popover-change';
import { BrnPopoverHandle } from './brn-popover-handle';
import { injectBrnHoverGlue } from './brn-popover-hover';
import { BrnPopoverIds } from './brn-popover-ids';
import {
	brnAlignInput,
	brnFinalFocusMode,
	brnModalInput,
	brnPixels,
	brnPositivePixels,
	brnSideInput,
} from './brn-popover-inputs';
import { BRN_POPOVER_SURFACE, type BrnAnchor, BrnPopoverPositioning, brnModal } from './brn-popover-positioning';
import { BrnPopoverRegistry } from './brn-popover-registry';
import { BrnPopoverRunner } from './brn-popover-runner';
import { brnDefaultContext } from './model/brn-popover-context';
import { brnPopoverMounted, brnPopoverReason } from './model/brn-popover-derived';
import {
	type BrnPopoverChange,
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnTriggerId,
	toBrnTriggerId,
} from './model/brn-popover-model';
import { brnPopoverEntering, initialBrnPopoverState, nextBrnPopoverState } from './model/brn-popover-transition';
import { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';
import type { BrnAlign, BrnAlignCollision, BrnSide, BrnSideCollision } from './positioning/brn-placement';
import { brnSettingSignals } from './settings/brn-popover-setting-signals';
import {
	type BrnPopoverLayer,
	type BrnScrollBehavior,
	brnCheckLayer,
	injectBrnPopoverConfig,
} from './settings/brn-popover-settings';

@Directive({
	selector: '[brnPopover],brn-popover',
	exportAs: 'brnPopover',
})
export class BrnPopover implements OnChanges, OnInit, OnDestroy {
	private readonly _surface = inject(BRN_POPOVER_SURFACE, { optional: true, self: true });
	public readonly open = input<boolean | undefined, unknown>(undefined, {
		transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
	});
	public readonly defaultOpen = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly triggerId = input<string | null | undefined>(undefined);
	public readonly defaultTriggerId = input<string | undefined>(undefined);
	public readonly side = input<BrnSide | undefined, unknown>(undefined, { transform: brnSideInput });
	public readonly align = input<BrnAlign | undefined, unknown>(undefined, { transform: brnAlignInput });
	public readonly sideOffset = input<number | undefined, unknown>(undefined, { transform: brnPixels('sideOffset') });
	public readonly alignOffset = input<number | undefined, unknown>(undefined, { transform: brnPixels('alignOffset') });
	public readonly collisionPadding = input<number | undefined, unknown>(undefined, {
		transform: brnPositivePixels('collisionPadding'),
	});
	public readonly sideCollision = input<BrnSideCollision | undefined>(undefined);
	public readonly alignCollision = input<BrnAlignCollision | undefined>(undefined);
	public readonly modal = input<boolean | 'trap-focus', unknown>(brnModal(), { transform: brnModalInput });
	public readonly keepMounted = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly finalFocus = input<BrnFinalFocus>(true);
	public readonly scrollBehavior = input<BrnScrollBehavior | undefined>(undefined);
	public readonly handle = input<BrnPopoverHandle | undefined>(undefined);
	public readonly anchor = input<BrnAnchor | null | undefined>(undefined);
	public readonly triggerRenamed = input<'follow' | 'close'>('follow');

	public readonly openChange = output<boolean>();
	public readonly openChangeDetails = output<BrnPopoverChangeDetails>();
	public readonly openChangeComplete = output<boolean>();

	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedContentId = inject(BrnPopoverIds).next('content');
	public readonly contentId = computed(() => this.parts.ownContentId() ?? this._generatedContentId);

	private readonly _injector = inject(Injector);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _zone = inject(NgZone);
	private readonly _config = injectBrnPopoverConfig();
	private readonly _layers = signal<readonly BrnPopoverLayer[]>([]);
	private readonly _handle = signal(new BrnPopoverHandle());
	public readonly owner = this._handle.asReadonly();
	private _detach: (() => void) | null = null;
	public readonly parts = new BrnPopoverRegistry(
		() => this._handle(),
		() => {
			queueMicrotask(() => {
				if (this._destroyRef.destroyed) return;
				this._zone.run(() => {
					this.send({ type: 'close-parts-changed' });
				});
			});
		},
	);
	private readonly _state = signal<BrnPopoverState>(initialBrnPopoverState(false, brnDefaultContext(false)));
	private _settled = false;
	private _initialTrigger: string | undefined = undefined;
	private _initialOpen = false;
	public readonly behavior = new BrnPopoverBehaviors();

	private readonly _settings = brnSettingSignals(this._config, this._layers, {
		side: this.side,
		align: this.align,
		sideOffset: this.sideOffset,
		alignOffset: this.alignOffset,
		collisionPadding: this.collisionPadding,
		sideCollision: this.sideCollision,
		alignCollision: this.alignCollision,
		scrollBehavior: this.scrollBehavior,
	});

	private readonly _animationHost: BrnAnimationHost = {
		injector: this._injector,
		zone: this._zone,
		content: () => this.parts.content(),
		send: (event) => {
			this.send(event);
		},
	};

	private readonly _positioning = new BrnPopoverPositioning(
		this._injector,
		this._settings,
		this.parts,
		this.anchor,
		this._state,
	);

	private readonly _runner = new BrnPopoverRunner({
		injector: this._injector,
		document: inject(DOCUMENT),
		tree: inject(BrnOverlayTree),
		content: () => this.parts.content(),
		triggerElement: (trigger) => this.parts.triggerElement(trigger),
		triggerElements: () => {
			const anchor = this.anchor();
			return anchor instanceof HTMLElement ? [...this.parts.triggerElements(), anchor] : this.parts.triggerElements();
		},
		cutout: () => this.parts.cutout(),
		finalFocus: () => this.finalFocus(),
		initialFocus: () => this.behavior.initialFocus(),
		mountView: () => {
			this.parts.portal()?.mount(() => {
				this.api.close();
			});
		},
		unmountView: () => {
			this.parts.portal()?.unmount();
		},
		startPositioning: () => {
			this._positioning.start();
		},
		stopPositioning: () => {
			this._positioning.stop();
		},
		closesOnScroll: () => this._settings.scrollBehavior() === 'close',
		emit: (event) => {
			this._zone.run(() => {
				this.send(event);
			});
		},
		completeChange: (open) => {
			this.openChangeComplete.emit(open);
		},
	});

	public readonly mounted = computed(() => brnPopoverMounted(this._state()));
	public readonly isOpen = computed(() => this._state().kind === 'open');
	public readonly startingStyle = computed(() => brnPopoverEntering(this._state()));
	public readonly endingStyle = computed(() => this._state().kind === 'closing');

	public readonly hover = injectBrnHoverGlue(this.parts, this._state, (event) => {
		this.send(event);
	});

	public readonly api: BrnPopoverApi = {
		state: this._state.asReadonly(),
		isOpen: this.isOpen,
		reason: computed(() => brnPopoverReason(this._state())),
		settings: this._settings,
		placement: this._positioning.placement,
		open: () => {
			this.send({ type: 'program-open', trigger: null });
		},
		close: () => {
			this.send({ type: 'program-close' });
		},
		unmount: () => {
			this.send({ type: 'unmount' });
		},
	};

	ngOnChanges(changes: SimpleChanges<BrnPopover>): void {
		brnCheckPopoverInputs(changes.handle, this.open(), this.defaultOpen());
		const open = this.open();
		if (changes.open !== undefined && !changes.open.firstChange && open !== undefined) {
			this.send({ type: 'open-input', open });
		}
		if (changes.triggerId !== undefined && !changes.triggerId.firstChange) {
			this.send({ type: 'trigger-id-input', trigger: this._controlledTrigger() });
		}
	}

	ngOnInit(): void {
		this._settled = true;
		this._handle.update((own) => this.handle() ?? own);
		this._detach = this._handle().attach(this);
		brnCheckPopoverInputs(undefined, this.open(), this.defaultOpen());
		this._initialOpen = this.open() === true || this.defaultOpen();
		if (this._initialOpen) {
			queueMicrotask(() => {
				this._zone.run(() => {
					if (!this._initialOpen) return;
					this._initialTrigger = this.defaultTriggerId();
					this.send({ type: 'open-input', open: true });
					this._initialTrigger = undefined;
				});
			});
		}
	}

	ngOnDestroy(): void {
		this._detach?.();
		this.send({ type: 'destroyed' });
		this._runner.destroy();
		this.hover.stop();
	}

	send(event: BrnPopoverEvent): void {
		if (event.type === 'program-close' || event.type === 'destroyed') this._initialOpen = false;
		const before = this._state();
		const context = this._context();
		const proposed = nextBrnPopoverState(before, event, context);
		const request = proposed.request;
		const verdict = request === null ? 'allow' : this._decide(request);
		if (verdict === 'cancel') return;
		const step = verdict === 'hold' && request !== null ? brnThenHold(proposed, request, context) : proposed;
		this._state.set(step.state);
		this._runner.run(step.commands);
		if (step.request !== null) this.openChange.emit(step.request.open);
		brnWatchAnimations(this._animationHost, before, step.state);
	}

	addLayer(layer: BrnPopoverLayer, from: HTMLElement): void {
		if (from !== this.element || this._settled) {
			throw new Error(
				`BrnPopover: ${layer.name} passes settings to injectBrnPopover() but is not a directive on the popover's own element, created with it. Call injectBrnPopover() without settings there.`,
			);
		}
		brnCheckLayer(this._layers(), layer);
		this._layers.update((layers) => [...layers, layer]);
	}

	private _decide(request: BrnPopoverChange): BrnChangeVerdict {
		const decision = brnChangeDecision(request, (event) => {
			this.send(event);
		});
		this.openChangeDetails.emit(decision.details);
		return decision.decide();
	}

	private _context(): BrnPopoverContext {
		return {
			...brnDefaultContext(this.open() !== undefined),
			triggerId: this._controlledTrigger(),
			triggerRenamed: this.triggerRenamed(),
			modal: this.modal(),
			closePart: this._surface !== null || this.parts.hasClosePart(),
			keepMounted: this.keepMounted(),
			scrollBehavior: this._settings.scrollBehavior(),
			disabledTriggers: this.parts.disabledTriggers(),
			finalFocus: brnFinalFocusMode(this.finalFocus()),
			...this.behavior.dismissal(),
		};
	}

	private _controlledTrigger(): BrnTriggerId | null {
		const id = this.triggerId() ?? this._initialTrigger ?? this.parts.soleTrigger();
		return id === undefined ? null : toBrnTriggerId(id);
	}
}

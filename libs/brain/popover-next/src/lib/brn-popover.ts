import { DOCUMENT } from '@angular/common';
import {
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
import { brnSourcedAnchor } from './brn-popover-anchor-source';
import { BrnPopoverAnimations } from './brn-popover-animations';
import type { BrnFinalFocus, BrnPopoverApi, BrnPopoverChangeDetails } from './brn-popover-api';
import { BrnPopoverBehaviors, brnCheckPopoverInputs, brnStepDecided } from './brn-popover-behavior';
import { BrnPopoverHandle } from './brn-popover-handle';
import { injectBrnHoverGlue } from './brn-popover-hover';
import { BrnPopoverIds } from './brn-popover-ids';
import {
	brnAlignInput,
	brnAlignOffsetInput,
	brnChangedLater,
	brnFinalFocusMode,
	brnModalInput,
	brnOptionalBoolean,
	brnPositivePixels,
	brnSideInput,
	brnSideOffsetInput,
} from './brn-popover-inputs';
import { injectBrnPopoverReporter } from './brn-popover-observer';
import {
	BRN_POPOVER_ADAPTIVE_ORIGIN,
	BRN_POPOVER_SURFACE,
	type BrnAnchor,
	BrnPopoverPositioning,
	brnModal,
} from './brn-popover-positioning';
import { BrnPopoverRegistry } from './brn-popover-registry';
import { BrnPopoverRunner } from './brn-popover-runner';
import { brnDefaultContext } from './model/brn-popover-context';
import { type BrnPopoverDecision, brnTakeDecision } from './model/brn-popover-decision';
import {
	brnClosesOnScroll,
	brnPopoverActiveTrigger,
	brnPopoverMounted,
	brnPopoverReason,
} from './model/brn-popover-derived';
import {
	type BrnOwnerRemoved,
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnTriggerId,
	toBrnTriggerId,
} from './model/brn-popover-model';
import { brnPopoverEntering, initialBrnPopoverState, nextBrnPopoverState } from './model/brn-popover-transition';
import { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';
import { brnSettingSignals } from './settings/brn-popover-setting-signals';
import {
	type BrnPopoverLayer,
	type BrnPopoverSettings,
	type BrnScrollBehavior,
	brnCheckLayer,
	injectBrnPopoverConfig,
} from './settings/brn-popover-settings';

type Setting<Key extends keyof BrnPopoverSettings> = BrnPopoverSettings[Key] | undefined;

@Directive({
	selector: '[brnPopover],brn-popover',
	exportAs: 'brnPopover',
})
export class BrnPopover implements OnChanges, OnInit, OnDestroy {
	public readonly surface = inject(BRN_POPOVER_SURFACE, { optional: true, self: true });
	public readonly open = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly defaultOpen = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly triggerId = input<string | null | undefined>(undefined);
	public readonly defaultTriggerId = input<string | undefined>(undefined);
	public readonly side = input<Setting<'side'>, unknown>(undefined, { transform: brnSideInput });
	public readonly align = input<Setting<'align'>, unknown>(undefined, { transform: brnAlignInput });
	public readonly sideOffset = input<Setting<'sideOffset'>, unknown>(undefined, { transform: brnSideOffsetInput });
	public readonly alignOffset = input<Setting<'alignOffset'>, unknown>(undefined, { transform: brnAlignOffsetInput });
	public readonly collisionPadding = input<Setting<'collisionPadding'>, unknown>(undefined, {
		transform: brnPositivePixels('collisionPadding'),
	});
	public readonly sideCollision = input<Setting<'sideCollision'>>(undefined);
	public readonly alignCollision = input<Setting<'alignCollision'>>(undefined);
	public readonly fallbackAxisSide = input<Setting<'fallbackAxisSide'>>(undefined);
	public readonly arrowPadding = input<Setting<'arrowPadding'>, unknown>(undefined, {
		transform: brnPositivePixels('arrowPadding'),
	});
	public readonly trackPosition = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly modal = input<boolean | 'trap-focus', unknown>(brnModal(), { transform: brnModalInput });
	public readonly keepMounted = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly finalFocus = input<BrnFinalFocus>(true);
	public readonly scrollBehavior = input<BrnScrollBehavior | undefined>(undefined);
	public readonly handle = input<BrnPopoverHandle | undefined>(undefined);
	public readonly anchor = input<BrnAnchor | null | undefined>(undefined);
	public readonly disableAnchorTracking = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly triggerRenamed = input<'follow' | 'close'>('follow');
	public readonly triggerRemoved = input<BrnOwnerRemoved | undefined>(undefined);

	public readonly openChange = output<boolean>();
	public readonly openChangeDetails = output<BrnPopoverChangeDetails>();
	public readonly openChangeComplete = output<boolean>();

	public readonly element: HTMLElement | Comment = inject<ElementRef<HTMLElement | Comment>>(ElementRef).nativeElement;
	private readonly _generatedContentId = inject(BrnPopoverIds).next('content');
	public readonly contentId = computed(() => this.parts.ownContentId() ?? this._generatedContentId);

	private readonly _injector = inject(Injector);
	private readonly _adaptiveOrigin = inject(BRN_POPOVER_ADAPTIVE_ORIGIN, { optional: true, self: true }) === true;
	private readonly _zone = inject(NgZone);
	private readonly _config = injectBrnPopoverConfig();
	private readonly _reporter = injectBrnPopoverReporter();
	private readonly _layers = signal<readonly BrnPopoverLayer[]>([]);
	private readonly _handle = signal(new BrnPopoverHandle());
	public readonly owner = this._handle.asReadonly();
	private _detach: (() => void) | null = null;
	public readonly parts = new BrnPopoverRegistry(
		() => this._handle(),
		(event) => {
			this._runner.defer(event);
		},
	);
	private readonly _state = signal<BrnPopoverState>(initialBrnPopoverState(false, brnDefaultContext(false)));
	private _settled = false;
	public readonly behavior = new BrnPopoverBehaviors();

	private readonly _settings = brnSettingSignals(this._config, this._layers, this);

	private readonly _animations = new BrnPopoverAnimations({
		injector: this._injector,
		zone: this._zone,
		content: () => this.parts.content(),
		send: (event) => {
			this.send(event);
		},
	});

	private readonly _positioning = new BrnPopoverPositioning(
		this._injector,
		this._settings,
		this.parts,
		computed(() => brnSourcedAnchor(this._injector, this.anchor())),
		this._state,
		this.disableAnchorTracking,
		computed(() => (this._adaptiveOrigin || this.parts.viewport() !== null ? 'adaptive-origin' : 'transform')),
	);

	private readonly _runner = new BrnPopoverRunner({
		injector: this._injector,
		document: inject(DOCUMENT),
		tree: inject(BrnOverlayTree),
		content: () => this.parts.content(),
		placed: () => this.parts.placed(),
		triggerElement: (trigger) => this.parts.triggerElement(trigger),
		activeTrigger: () => brnPopoverActiveTrigger(this._state()),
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
		closesOnScroll: () => brnClosesOnScroll(this._settings.scrollBehavior()),
		emit: (event) => this._zone.run(() => this.send(event)),
		completeChange: (open) => {
			this.openChangeComplete.emit(open);
		},
		announce: (announcement) => {
			this.behavior.announced(announcement);
		},
		behavior: this.behavior,
		viewport: () => this.parts.viewport(),
		hoverExit: (command) => {
			this.hover.exit(command);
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
		unmount: () => this.send({ type: 'program-unmount' }),
	};

	ngOnChanges(changes: SimpleChanges<BrnPopover>): void {
		brnCheckPopoverInputs(changes.handle);
		const open = this.open();
		if (brnChangedLater(changes.open) && open !== undefined) this.send({ type: 'open-input', open });
		if (brnChangedLater(changes.triggerId)) {
			this.send({ type: 'trigger-id-input', target: this.parts.triggerTarget(this._controlledTrigger()) });
		}
		if (brnChangedLater(changes.keepMounted)) this.send({ type: 'keep-mounted-input', keep: this.keepMounted() });
	}

	ngOnInit(): void {
		this._settled = true;
		this._handle.update((own) => this.handle() ?? own);
		this._detach = this._handle().attach(this);
		if (this.open() === true) {
			this._runner.defer(() => ({ type: 'open-input', open: this.open() === true }));
		} else if (this.defaultOpen() && this.behavior.opensByDefault()) {
			this.send({ type: 'created-open' });
			this._runner.defer(() => ({ type: 'parts-settled', trigger: this._initialTrigger() }));
		}
		this._runner.defer(() => ({ type: 'keep-mounted-input', keep: this.keepMounted() }));
	}

	ngOnDestroy(): void {
		this._detach?.();
		this.send({ type: 'destroyed' });
		this._runner.destroy();
		this.hover.stop();
	}

	send(event: BrnPopoverEvent): BrnPopoverDecision {
		const before = this._state();
		const step = nextBrnPopoverState(before, event, this._context());
		const decision = brnStepDecided(this.openChangeDetails, step, (close) => {
			this.send({ type: 'hold', close });
		});
		brnTakeDecision(decision, {
			take: (state, commands) => {
				this._state.set(state);
				this._reporter.report(this.element, event, before, state, decision);
				this._runner.run(commands);
			},
			keep: () => {
				this._reporter.report(this.element, event, before, before, decision);
			},
			emit: (open) => {
				this.openChange.emit(open);
			},
			settle: (state) => {
				this._animations.watch(before, state);
			},
		});
		return decision;
	}

	addLayer(layer: BrnPopoverLayer, from: HTMLElement | Comment): void {
		if (from !== this.element || this._settled) {
			throw new Error(
				`BrnPopover: ${layer.name} passes settings to injectBrnPopover() but is not a directive on the popover's own element, created with it. Call injectBrnPopover() without settings there.`,
			);
		}
		brnCheckLayer(this._layers(), layer);
		this._layers.update((layers) => [...layers, layer]);
	}

	private _context(): BrnPopoverContext {
		return {
			...brnDefaultContext(this.open() !== undefined),
			triggerId: this._controlledTrigger(),
			triggerRenamed: this.triggerRenamed(),
			modal: this.modal(),
			closePart: this.surface !== null || this.parts.hasClosePart(),
			keepMounted: this.keepMounted(),
			scrollBehavior: this._settings.scrollBehavior(),
			...this.parts.triggerSettings(),
			finalFocus: brnFinalFocusMode(this.finalFocus()),
			...this.behavior.dismissal(),
			ownerRemoved: this.triggerRemoved() ?? this.behavior.ownerRemoved(),
		};
	}

	private _controlledTrigger(): BrnTriggerId | null {
		const id = this.triggerId() ?? this.parts.soleTrigger();
		return id === undefined ? null : toBrnTriggerId(id);
	}

	private _initialTrigger(): BrnTriggerId | null {
		const id = this.triggerId() ?? this.defaultTriggerId() ?? this.parts.soleTrigger();
		return id === undefined ? null : toBrnTriggerId(id);
	}
}

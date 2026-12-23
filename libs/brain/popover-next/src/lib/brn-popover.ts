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
import { brnOptionalBoolean } from '@spartan-ng/brain/core';
import { brnSourcedAnchor, brnWithAnchorElement } from './brn-popover-anchor-source';
import { BrnPopoverAnimations } from './brn-popover-animations';
import type { BrnFinalFocus, BrnPopoverApi, BrnPopoverChangeDetails } from './brn-popover-api';
import { BrnPopoverBehaviors, brnCheckPopoverInputs, brnKeepInput, brnStepDecided } from './brn-popover-behavior';
import { injectBrnPopoverFloating } from './brn-popover-float-method';
import type { BrnPopoverHandle } from './brn-popover-handle';
import { injectBrnPopoverHoverGlue } from './brn-popover-hover-inject';
import { BrnPopoverIds } from './brn-popover-ids';
import { brnObservedInputEvents, brnSendInitialOpen, brnSuspendedInput } from './brn-popover-input-events';
import {
	brnAlignInput,
	brnAlignOffsetInput,
	brnChangedLater,
	brnControlledTrigger,
	brnFinalFocusMode,
	brnModalInput,
	brnPartsSettled,
	brnPolicyInput,
	brnPositivePixels,
	brnSideInput,
	brnSideOffsetInput,
} from './brn-popover-inputs';
import { injectBrnPopoverInstant } from './brn-popover-instant-rule';
import { brnPopoverForeignOverrideMessage } from './brn-popover-messages';
import { BRN_POPOVER_PARENT, BrnPopoverNesting } from './brn-popover-nesting';
import { injectBrnPopoverReporter } from './brn-popover-observer';
import { brnPlaces, injectBrnOverlayNesting } from './brn-popover-overlay-nesting';
import { BRN_POPOVER_SURFACE, type BrnAnchor, BrnPopoverPositioning, injectBrnModal } from './brn-popover-positioning';
import { BrnPopoverRegistry } from './brn-popover-registry';
import { BrnPopoverRelations } from './brn-popover-relations';
import { BrnPopoverReports } from './brn-popover-report';
import { BrnPopoverRunner } from './brn-popover-runner';
import { brnDefaultContext } from './model/brn-popover-context';
import { type BrnPopoverDecision, brnDecisionBubbles, brnTakeDecision } from './model/brn-popover-decision';
import {
	brnClosesOnScroll,
	brnPopoverActiveTrigger,
	brnPopoverMounted,
	brnPopoverPressOpened,
} from './model/brn-popover-derived';
import type { BrnOwnerRemoved, BrnPopoverContext, BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';
import { brnPopoverReason } from './model/brn-popover-reason';
import { brnPopoverEntering, initialBrnPopoverState, nextBrnPopoverState } from './model/brn-popover-transition';
import { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';
import { brnSettingSignals } from './settings/brn-popover-setting-signals';
import {
	type BrnPopoverOverride,
	type BrnScrollBehavior,
	type BrnPopoverSettingInput as Setting,
	brnCheckOverride,
	injectBrnPopoverConfig,
} from './settings/brn-popover-settings';

@Directive({
	selector: '[brnPopover],brn-popover',
	exportAs: 'brnPopover',
})
export class BrnPopover implements OnChanges, OnInit, OnDestroy {
	public readonly surface = inject(BRN_POPOVER_SURFACE, { optional: true, self: true });
	public readonly open = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly defaultOpen = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly suspended = input<boolean, unknown>(false, { transform: booleanAttribute });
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
	public readonly modal = input<boolean | 'trap-focus' | undefined, unknown>(undefined, { transform: brnModalInput });
	public readonly activeModal = injectBrnModal(this.modal);
	public readonly keepMounted = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly finalFocus = input<BrnFinalFocus>(true);
	public readonly scrollBehavior = input<BrnScrollBehavior | undefined>(undefined);
	public readonly outsidePress = input<Setting<'outsidePress'>, unknown>(undefined, {
		transform: brnPolicyInput,
	});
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
	private readonly _zone = inject(NgZone);
	private readonly _config = injectBrnPopoverConfig();
	private readonly _reporter = injectBrnPopoverReporter();
	private readonly _overrides = signal<readonly BrnPopoverOverride[]>([]);
	private readonly _relations = new BrnPopoverRelations();
	public readonly nesting = new BrnPopoverNesting(inject(BRN_POPOVER_PARENT, { self: true, optional: true }));
	public readonly owner = this._relations.handle;
	public readonly parts = new BrnPopoverRegistry(
		() => this.owner(),
		(event) => {
			this._runner.defer(event);
		},
		this._injector,
		() => this.isOpen(),
	);
	private readonly _state = signal<BrnPopoverState>(initialBrnPopoverState(false, brnDefaultContext(false)));
	private _settled = false;
	public readonly behavior = new BrnPopoverBehaviors();

	private readonly _settings = brnSettingSignals(this._config, this._overrides, this);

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
		injectBrnPopoverFloating(this.parts, this._state, (event) => this.send(event)),
	);

	private readonly _reports = new BrnPopoverReports(this);
	private readonly _overlayNesting = injectBrnOverlayNesting(this, this._state, this._generatedContentId, (event) => {
		this._runner.defer(() => event);
	});
	private readonly _runner = new BrnPopoverRunner({
		injector: this._injector,
		document: inject(DOCUMENT),
		tree: inject(BrnOverlayTree),
		overlayNesting: this._overlayNesting,
		content: () => this.parts.content(),
		placed: () => this.parts.placed(),
		size: this.parts.size,
		triggerElement: (trigger) => this.parts.triggerElement(trigger),
		activeTrigger: () => brnPopoverActiveTrigger(this._state()),
		insideElements: () => this.parts.insides.with(brnWithAnchorElement(this.parts.triggerElements(), this.anchor())),
		cutout: () => this.parts.cutout(),
		finalFocus: () => this.finalFocus(),
		initialFocus: () => this.parts.initialFocus() ?? this.behavior.initialFocus(),
		holdsFocus: () => this.activeModal() !== false,
		kind: () => (this.surface === null ? 'popup' : 'dialog'),
		outsidePress: () => this._settings.outsidePress(),
		state: () => this._state(),
		mountView: () => {
			this.parts.portal()?.mount(() => {
				this.api.close();
			});
		},
		unmountView: () => this.parts.portal()?.unmount(),
		...brnPlaces(this._positioning),
		closesOnScroll: () => brnClosesOnScroll(this._settings.scrollBehavior()),
		emit: (event, cause) => this._zone.run(() => this.send(event, cause)),
		reports: this._reports,
		behavior: this.behavior,
		viewport: () => this.parts.viewport(),
		hoverExit: (command) => {
			this.hover.exit(command);
		},
		nesting: this.nesting,
	});

	public readonly mounted = computed(() => brnPopoverMounted(this._state()));
	public readonly isOpen = computed(() => this._state().kind === 'open');
	public readonly startingStyle = computed(() => brnPopoverEntering(this._state()));
	public readonly endingStyle = computed(() => this._state().kind === 'closing');
	public readonly pressOpened = computed(() => brnPopoverPressOpened(this._state()));
	public readonly instant = injectBrnPopoverInstant(this._state);

	public readonly hover = injectBrnPopoverHoverGlue(this.parts, this._state, (event) => {
		this.send(event);
	});

	public readonly api: BrnPopoverApi = {
		state: this._state.asReadonly(),
		isOpen: this.isOpen,
		reason: computed(() => brnPopoverReason(this._state())),
		settings: this._settings,
		placement: this._positioning.placement,
		open: () => this.send({ type: 'program-open', trigger: null }),
		close: () => this.send({ type: 'program-close' }),
		unmount: () => this.send({ type: 'program-unmount' }),
	};
	public readonly behaviorKeepChanged = (keep: boolean) => this.send({ type: 'behavior-keep-changed', keep });
	public readonly behaviorPlacementChanged = (owned: boolean) =>
		this.send({ type: 'behavior-placement-changed', owned });

	ngOnChanges(changes: SimpleChanges<BrnPopover>): void {
		brnCheckPopoverInputs(changes.handle);
		for (const event of brnObservedInputEvents(this, changes)) this.send(event);
		if (brnChangedLater(changes.keepMounted)) this.send(brnKeepInput(this));
	}

	ngOnInit(): void {
		this._settled = true;
		this._relations.link(this, this.handle());
		if (this.suspended()) this.send(brnSuspendedInput(this));
		const opensByDefault = this.defaultOpen() && this.behavior.opensByDefault();
		if (this.open() === true) brnSendInitialOpen(this, this._runner);
		else if (opensByDefault) this.send({ type: 'created-open' });
		if (this.open() === true || opensByDefault) this._runner.defer(brnPartsSettled(this));
		this._runner.defer(() => brnKeepInput(this));
	}

	ngOnDestroy(): void {
		this._relations.unlink();
		this.send({ type: 'destroyed' });
		this._runner.destroy();
		this.hover.stop();
	}

	send(event: BrnPopoverEvent, cause: Event | null = null): BrnPopoverDecision {
		const before = this._state();
		const step = nextBrnPopoverState(before, event, this._context());
		if (step.request !== null && this._reports.settle()) return this.send(event, cause);
		const decision = brnStepDecided(this.openChangeDetails, step, cause, (close) => {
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
		for (const bubble of brnDecisionBubbles(decision)) this.nesting.run(bubble);
		return decision;
	}

	addOverride(override: BrnPopoverOverride, from: HTMLElement | Comment): void {
		if (from !== this.element || this._settled) throw new Error(brnPopoverForeignOverrideMessage(override.name));
		brnCheckOverride(this._overrides(), override);
		this._overrides.update((overrides) => [...overrides, override]);
	}

	private _context(): BrnPopoverContext {
		return {
			...brnDefaultContext(this.open() !== undefined),
			triggerId: brnControlledTrigger(this),
			triggerRenamed: this.triggerRenamed(),
			modal: this.activeModal(),
			modalScrollLock: this.behavior.modalScrollLock(),
			closePart: this.surface !== null || this.parts.hasClosePart(),
			keepMounted: this.keepMounted(),
			behaviorKeepsMounted: this.behavior.keepsMounted(),
			scrollBehavior: this._settings.scrollBehavior(),
			...this.parts.triggerSettings(),
			finalFocus: brnFinalFocusMode(this.finalFocus(), this.behavior.finalFocus()),
			...this.behavior.dismissal(),
			ownerRemoved: this.triggerRemoved() ?? this.behavior.ownerRemoved(),
			...this._overlayNesting.context(),
		};
	}
}

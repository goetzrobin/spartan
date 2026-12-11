import { FocusMonitor } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { NumberInput } from '@angular/cdk/coercion';
import {
	type ConnectedOverlayPositionChange,
	type ConnectedPosition,
	type FlexibleConnectedPositionStrategy,
	Overlay,
	type OverlayConfig,
	OverlayPositionBuilder,
	type OverlayRef,
} from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import {
	computed,
	Directive,
	effect,
	ElementRef,
	inject,
	Injectable,
	input,
	NgZone,
	numberAttribute,
	type OnDestroy,
	type OnInit,
	type Signal,
	signal,
	TemplateRef,
	untracked,
	ViewContainerRef,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
	createHoverObservable,
	type ExposesSide,
	type ExposesState,
	provideExposedSideProviderExisting,
	provideExposesStateProviderExisting,
} from '@spartan-ng/brain/core';
import { BehaviorSubject, fromEvent, merge, type Observable, of, Subject } from 'rxjs';
import { delay, distinctUntilChanged, filter, map, share, switchMap, takeUntil, tap } from 'rxjs/operators';
import { injectBrnHoverCardDefaultOptions } from './brn-hover-card.token';

@Directive({
	selector: '[brnHoverCardContent]',
	exportAs: 'brnHoverCardContent',
	providers: [
		provideExposedSideProviderExisting(() => BrnHoverCardContent),
		provideExposesStateProviderExisting(() => BrnHoverCardContent),
	],
})
export class BrnHoverCardContent implements ExposesState, ExposesSide {
	private readonly _contentService = inject(BrnHoverCardContentService);
	public readonly state = this._contentService.state;
	public readonly side = this._contentService.side;
	public readonly template = inject(TemplateRef);
}

/**
 * We are building on shoulders of giants here and use the implementation provided by the incredible TaigaUI
 * team: https://github.com/taiga-family/taiga-ui/blob/main/projects/core/directives/dropdown/dropdown-hover.directive.ts
 * Check them out! Give them a try! Leave a star! Their work is incredible!
 */

export type BrnHoverCardOptions = Partial<
	{
		attachTo: ElementRef;
		attachPositions: ConnectedPosition[];
		align: 'top' | 'bottom' | 'left' | 'right';
		sideOffset: number;
	} & OverlayConfig
>;

const topFirstPositions: ConnectedPosition[] = [
	{
		originX: 'center',
		originY: 'top',
		overlayX: 'center',
		overlayY: 'bottom',
	},
	{
		originX: 'center',
		originY: 'bottom',
		overlayX: 'center',
		overlayY: 'top',
	},
];
const bottomFirstPositions: ConnectedPosition[] = [
	{
		originX: 'center',
		originY: 'bottom',
		overlayX: 'center',
		overlayY: 'top',
	},
	{
		originX: 'center',
		originY: 'top',
		overlayX: 'center',
		overlayY: 'bottom',
	},
];

const leftFirstPositions: ConnectedPosition[] = [
	// left side
	{
		originX: 'start',
		originY: 'center',
		overlayX: 'end',
		overlayY: 'center',
	},
	// Fallback 1: right (opposite horizontal)
	{
		originX: 'end',
		originY: 'center',
		overlayX: 'start',
		overlayY: 'center',
	},
	// Fallback 2: bottom (vertical fallback)
	{
		originX: 'center',
		originY: 'bottom',
		overlayX: 'center',
		overlayY: 'top',
	},
	// Fallback 3: top (vertical fallback)
	{
		originX: 'center',
		originY: 'top',
		overlayX: 'center',
		overlayY: 'bottom',
	},
];

const rightFirstPositions: ConnectedPosition[] = [
	// right side
	{
		originX: 'end',
		originY: 'center',
		overlayX: 'start',
		overlayY: 'center',
	},
	// Fallback 1: left (opposite horizontal)
	{
		originX: 'start',
		originY: 'center',
		overlayX: 'end',
		overlayY: 'center',
	},
	// Fallback 2: bottom (vertical fallback)
	{
		originX: 'center',
		originY: 'bottom',
		overlayX: 'center',
		overlayY: 'top',
	},
	// Fallback 3: top (vertical fallback)
	{
		originX: 'center',
		originY: 'top',
		overlayX: 'center',
		overlayY: 'bottom',
	},
];

const POSITION_MAP: Record<'top' | 'bottom' | 'left' | 'right', ConnectedPosition[]> = {
	top: topFirstPositions,
	bottom: bottomFirstPositions,
	left: leftFirstPositions,
	right: rightFirstPositions,
};

// todo: better translation or adjusting hlm to take that into account
function sideOf(pair: ConnectedOverlayPositionChange['connectionPair']): 'top' | 'bottom' | 'left' | 'right' {
	if (pair.originY !== 'center') return pair.originY;
	return pair.originX === 'start' ? 'left' : 'right';
}

@Injectable()
export class BrnHoverCardContentService implements OnDestroy {
	private readonly _overlay = inject(Overlay);
	private readonly _zone = inject(NgZone);
	private readonly _psBuilder = inject(OverlayPositionBuilder);
	private readonly _directionality = inject(Directionality);

	private readonly _content = signal<TemplatePortal<unknown> | null>(null);
	private readonly _state = signal<'open' | 'closed'>('closed');

	private _config: BrnHoverCardOptions = {};
	private _overlayRef?: OverlayRef;
	private _positionStrategy?: FlexibleConnectedPositionStrategy;
	private _destroyed$ = new Subject<void>();

	private readonly _positionChangesObservables$ = new BehaviorSubject<
		Observable<ConnectedOverlayPositionChange> | undefined
	>(undefined);
	private readonly _overlayHoveredObservables$ = new BehaviorSubject<Observable<boolean> | undefined>(undefined);

	public readonly positionChanges$: Observable<ConnectedOverlayPositionChange> = this._positionChangesObservables$.pipe(
		switchMap((positionChangeObservable) => (positionChangeObservable ? positionChangeObservable : of(undefined))),
		filter((change): change is NonNullable<ConnectedOverlayPositionChange> => change !== undefined && change !== null),
	);
	public readonly hovered$: Observable<boolean> = this._overlayHoveredObservables$.pipe(
		switchMap((overlayHoveredObservable) => (overlayHoveredObservable ? overlayHoveredObservable : of(false))),
	);

	public readonly state = this._state.asReadonly();
	public readonly side: Signal<'top' | 'bottom' | 'left' | 'right'> = toSignal(
		this.positionChanges$.pipe(
			map<ConnectedOverlayPositionChange, 'top' | 'bottom' | 'left' | 'right'>((change) =>
				sideOf(change.connectionPair),
			),
		),
		{ initialValue: 'bottom' },
	);

	constructor() {
		effect(() => {
			const direction = this._directionality.valueSignal();
			untracked(() => this._overlayRef?.setDirection(direction));
		});
	}

	public setConfig(config: BrnHoverCardOptions) {
		this._config = config;
		if (config.attachTo) {
			const align = config.align ?? 'bottom';
			const positions = config.attachPositions ?? POSITION_MAP[align];

			this._positionStrategy = this._psBuilder.flexibleConnectedTo(config.attachTo).withPositions(positions);

			const offset = config.sideOffset ?? 0;
			if (align === 'left' || align === 'right') {
				this._positionStrategy.withDefaultOffsetX(align === 'left' ? -offset : offset);
			} else {
				this._positionStrategy.withDefaultOffsetY(align === 'top' ? -offset : offset);
			}

			this._config = {
				...this._config,
				positionStrategy: this._positionStrategy,
				scrollStrategy: this._overlay.scrollStrategies.reposition(),
			};
			this._positionChangesObservables$.next(this._positionStrategy.positionChanges);
		}
		// Reconfiguring invalidates the current overlay; the next `show()` creates a fresh one.
		this._overlayRef?.dispose();
		this._overlayRef = undefined;
	}

	public setContent(value: TemplateRef<unknown> | BrnHoverCardContent, vcr: ViewContainerRef) {
		this._content.set(new TemplatePortal<unknown>(value instanceof TemplateRef ? value : value.template, vcr));
	}

	public setState(newState: 'open' | 'closed') {
		this._state.set(newState);
	}

	private _resetHoverTracking() {
		this._destroyed$.next();
		this._destroyed$.complete();
		this._destroyed$ = new Subject<void>();
	}

	public show() {
		const content = this._content();
		if (!content) return;

		// Creating the overlay lazily keeps the shared overlay container free of empty panes for
		// every hover card that is rendered but never hovered (e.g. long lists and tables).
		// The direction is resolved here, at creation time, because it may have changed since `setConfig`.
		this._overlayRef ??= this._overlay.create({
			...this._config,
			direction: this._directionality.valueSignal(),
		});

		this._overlayRef.detach();
		this._overlayRef.attach(content);

		this._resetHoverTracking();
		this._overlayHoveredObservables$.next(
			createHoverObservable(this._overlayRef.hostElement, this._zone, this._destroyed$).pipe(map((e) => e.hover)),
		);
	}

	public hide() {
		this._overlayRef?.detach();
		this._resetHoverTracking();
	}

	public ngOnDestroy() {
		this._resetHoverTracking();
		this._overlayRef?.dispose();
		this._overlayRef = undefined;
	}
}

@Directive({
	selector: '[brnHoverCardTrigger]:not(ng-container),[brnHoverCardTriggerFor]:not(ng-container)',
	exportAs: 'brnHoverCardTrigger',
})
export class BrnHoverCardTrigger implements OnInit, OnDestroy {
	private readonly _destroy$ = new Subject<void>();
	private readonly _vcr = inject(ViewContainerRef);
	private readonly _zone = inject(NgZone);
	private readonly _el = inject(ElementRef);
	private readonly _contentService = inject(BrnHoverCardContentService);
	private readonly _focusMonitor = inject(FocusMonitor);

	public readonly focused$: Observable<boolean> = this._focusMonitor.monitor(this._el).pipe(map((e) => e !== null));

	public readonly hovered$: Observable<boolean> = merge(
		fromEvent(this._el.nativeElement, 'click').pipe(map(() => false)),
		createHoverObservable(this._el.nativeElement, this._zone, this._destroy$).pipe(map((e) => e.hover)),
		this._contentService.hovered$,
		this.focused$,
	).pipe(distinctUntilChanged());
	public readonly showing$: Observable<boolean> = this.hovered$.pipe(
		// we set the state to open here because we are about to open show the content
		tap((visible) => {
			if (visible) this._contentService.setState('open');
		}),
		switchMap((visible) => {
			// we are delaying based on the configure-able input
			return of(visible).pipe(delay(visible ? this.showDelay() : this.hideDelay()));
		}),
		switchMap((visible) => {
			// don't do anything when we are in the process of showing the content
			if (visible) return of(visible);
			// we set the state to closed here to trigger any animations for the element leaving
			this._contentService.setState('closed');
			// then delay to wait for the leaving animation to finish
			return of(visible).pipe(delay(this.animationDelay()));
		}),
		distinctUntilChanged(),
		share(),
		takeUntil(this._destroy$),
	);

	private readonly _defaultOptions = injectBrnHoverCardDefaultOptions();
	public readonly showDelay = input<number, NumberInput>(this._defaultOptions.showDelay, {
		transform: numberAttribute,
	});
	public readonly hideDelay = input<number, NumberInput>(this._defaultOptions.hideDelay, {
		transform: numberAttribute,
	});
	public readonly animationDelay = input<number, NumberInput>(this._defaultOptions.animationDelay, {
		transform: numberAttribute,
	});
	public readonly sideOffset = input<number, NumberInput>(this._defaultOptions.sideOffset, {
		transform: numberAttribute,
	});
	public readonly align = input<'top' | 'bottom' | 'left' | 'right'>(this._defaultOptions.align);

	public readonly brnHoverCardTriggerFor = input<TemplateRef<unknown> | BrnHoverCardContent | undefined>(undefined);
	public readonly mutableBrnHoverCardTriggerFor = computed(() => signal(this.brnHoverCardTriggerFor()));
	private readonly _brnHoverCardTriggerForState = computed(() => this.mutableBrnHoverCardTriggerFor()());

	constructor() {
		effect(() => {
			const value = this._brnHoverCardTriggerForState();
			untracked(() => {
				if (value) {
					this._contentService.setContent(value, this._vcr);
				}
			});
		});
	}

	public ngOnInit() {
		this._contentService.setConfig({ attachTo: this._el, align: this.align(), sideOffset: this.sideOffset() });
		this.showing$.subscribe((isHovered) => {
			if (isHovered) {
				this._contentService.show();
			} else {
				this._contentService.hide();
			}
		});
	}

	public ngOnDestroy() {
		this._destroy$.next();
		this._destroy$.complete();
		this._focusMonitor.stopMonitoring(this._el);
	}
}

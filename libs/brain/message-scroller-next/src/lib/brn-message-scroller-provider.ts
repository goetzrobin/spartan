import { computed, Directive, input, type OnChanges, type OnInit, type SimpleChanges } from '@angular/core';
import { brnPx } from '@spartan-ng/brain/core';
import {
	BRN_MESSAGE_SCROLLER_ENGINE,
	brnCreateMessageScrollerEngine,
	injectBrnMessageScrollerEngine,
} from './brn-message-scroller-engine';
import {
	BRN_MESSAGE_SCROLLER,
	type BrnMessageScroller,
	brnMessageScrollerFlag,
	type BrnMessageScrollerOutcome,
	brnMessageScrollerPixels,
	brnMessageScrollerPosition,
	brnMessageScrollerReleasedRoom,
	type BrnMessageScrollerScrollOptions,
	brnMessageScrollerSettings,
	injectBrnMessageScrollerConfig,
} from './brn-message-scroller-token';
import {
	brnMessageScrollerAutoscrolling,
	brnMessageScrollerScrollable,
	brnMessageScrollerVisibility,
} from './model/brn-message-scroller-derived';
import type {
	BrnMessageScrollerDefaultScrollPosition,
	BrnMessageScrollerEdge,
	BrnMessageScrollerOutsideEvent,
	BrnMessageScrollerReleasedRoom,
	BrnMessageScrollerSettings,
	BrnMessageScrollerTarget,
} from './model/brn-message-scroller-model';

@Directive({
	selector: '[brnMessageScrollerProvider]',
	exportAs: 'brnMessageScrollerProvider',
	providers: [
		{ provide: BRN_MESSAGE_SCROLLER_ENGINE, useFactory: brnCreateMessageScrollerEngine },
		{ provide: BRN_MESSAGE_SCROLLER, useExisting: BrnMessageScrollerProvider },
	],
})
export class BrnMessageScrollerProvider implements BrnMessageScroller, OnInit, OnChanges {
	private readonly _engine = injectBrnMessageScrollerEngine('Provider');
	private readonly _config = injectBrnMessageScrollerConfig();

	public readonly autoScroll = input<boolean | undefined, unknown>(undefined, { transform: brnMessageScrollerFlag });
	public readonly defaultScrollPosition = input<BrnMessageScrollerDefaultScrollPosition | undefined, unknown>(
		undefined,
		{ transform: brnMessageScrollerPosition },
	);
	public readonly scrollEdgeThreshold = input<number | undefined, unknown>(undefined, {
		transform: brnMessageScrollerPixels,
	});
	public readonly scrollPreviousItemPeek = input<number | undefined, unknown>(undefined, {
		transform: brnMessageScrollerPixels,
	});
	public readonly scrollMargin = input<number | undefined, unknown>(undefined, { transform: brnMessageScrollerPixels });
	public readonly releasedRoom = input<BrnMessageScrollerReleasedRoom | undefined, unknown>(undefined, {
		transform: brnMessageScrollerReleasedRoom,
	});

	public readonly scrollable = computed(() => brnMessageScrollerScrollable(this._engine.machine()));
	public readonly visibility = computed(() => brnMessageScrollerVisibility(this._engine.machine()));
	public readonly autoscrolling = computed(() => brnMessageScrollerAutoscrolling(this._engine.machine()));

	ngOnInit(): void {
		this._settingsChanged();
	}

	ngOnChanges(changes: SimpleChanges<BrnMessageScrollerProvider>): void {
		const later = Object.values(changes).some((change) => !change.firstChange);
		if (later) this._settingsChanged();
	}

	public send(event: BrnMessageScrollerOutsideEvent): BrnMessageScrollerOutcome {
		return this._engine.send(event);
	}

	public scrollToMessage(messageId: string, options: BrnMessageScrollerScrollOptions = {}): boolean {
		const target: BrnMessageScrollerTarget = {
			align: options.align ?? 'start',
			behavior: options.behavior ?? 'auto',
			scrollMargin: options.scrollMargin === undefined ? null : brnPx(options.scrollMargin),
		};
		const measurement = this._engine.measure();
		return this._accepted(this._engine.send({ type: 'scroll-to-message-requested', messageId, target, measurement }));
	}

	public scrollToEnd(options: BrnMessageScrollerScrollOptions = {}): boolean {
		return this._edge('end', options);
	}

	public scrollToStart(options: BrnMessageScrollerScrollOptions = {}): boolean {
		return this._edge('start', options);
	}

	public observeVisibility(): void {
		this._engine.send({ type: 'visibility-requested' });
	}

	public unobserveVisibility(): void {
		this._engine.send({ type: 'visibility-released' });
	}

	private _edge(edge: BrnMessageScrollerEdge, options: BrnMessageScrollerScrollOptions): boolean {
		const behavior = options.behavior ?? 'auto';
		const measurement = this._engine.measure();
		return this._accepted(this._engine.send({ type: 'scroll-to-edge-requested', edge, behavior, measurement }));
	}

	private _accepted(outcome: BrnMessageScrollerOutcome): boolean {
		return outcome.kind === 'stepped' && outcome.result;
	}

	private _settingsChanged(): void {
		this._engine.send({ type: 'settings-changed', settings: this._settings(), measurement: this._engine.measure() });
	}

	private _settings(): BrnMessageScrollerSettings {
		const config = this._config;
		return brnMessageScrollerSettings({
			autoScroll: this.autoScroll() ?? config.autoScroll,
			defaultScrollPosition: this.defaultScrollPosition() ?? config.defaultScrollPosition,
			scrollEdgeThreshold: this.scrollEdgeThreshold() ?? config.scrollEdgeThreshold,
			scrollPreviousItemPeek: this.scrollPreviousItemPeek() ?? config.scrollPreviousItemPeek,
			scrollMargin: this.scrollMargin() ?? config.scrollMargin,
			releasedRoom: this.releasedRoom() ?? config.releasedRoom,
		});
	}
}

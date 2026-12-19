import {
	computed,
	DestroyRef,
	Directive,
	inject,
	input,
	NgZone,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnProgram, brnPx, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnMeasureMessageScroller } from './brn-message-scroller-dom';
import {
	type BrnMessageScrollerRunTarget,
	type BrnMessageScrollerTimeCommand,
	brnMessageScrollerTimeEnded,
	brnRunMessageScrollerCommand,
} from './brn-message-scroller-runner';
import {
	BRN_MESSAGE_SCROLLER,
	BRN_MESSAGE_SCROLLER_AUTOSCROLLING_CLEAR_DELAY,
	type BrnMessageScrollerEffect,
	brnMessageScrollerFlag,
	type BrnMessageScrollerHost,
	type BrnMessageScrollerMachine,
	type BrnMessageScrollerMessage,
	type BrnMessageScrollerOutcome,
	brnMessageScrollerPixels,
	brnMessageScrollerPosition,
	type BrnMessageScrollerScrollOptions,
	brnMessageScrollerSettings,
	type BrnMessageScrollerSnapshot,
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
	BrnMessageScrollerSettings,
	BrnMessageScrollerTarget,
} from './model/brn-message-scroller-model';
import { brnInitialMessageScrollerState } from './model/brn-message-scroller-model';
import { brnMessageScrollerUpdate } from './model/brn-message-scroller-update';

@Directive({
	selector: '[brnMessageScrollerProvider]',
	exportAs: 'brnMessageScrollerProvider',
	providers: [{ provide: BRN_MESSAGE_SCROLLER, useExisting: BrnMessageScrollerProvider }],
})
export class BrnMessageScrollerProvider implements BrnMessageScrollerHost, OnInit, OnChanges {
	private readonly _destroyRef = inject(DestroyRef);
	protected readonly _teardown = this._destroyRef.onDestroy(() => this._program.send({ type: 'destroyed' }));
	private readonly _config = injectBrnMessageScrollerConfig();
	private readonly _time = new BrnTimeExecutor<BrnMessageScrollerTimeCommand>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			brnMessageScrollerTimeEnded(ended, this._target);
		},
	});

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

	private readonly _program = brnProgram<
		BrnMessageScrollerMachine,
		BrnMessageScrollerMessage,
		BrnMessageScrollerEffect,
		boolean
	>({
		initial: brnInitialMessageScrollerState(brnMessageScrollerSettings(this._config)),
		update: (state, event) => {
			const step = brnMessageScrollerUpdate(state, event, {
				autoscrollingClearDelay: BRN_MESSAGE_SCROLLER_AUTOSCROLLING_CLEAR_DELAY,
			});
			return { state: step.state, commands: step.commands, result: step.accepted };
		},
		run: (command) => {
			brnRunMessageScrollerCommand(command, this._target);
		},
	});

	private readonly _target: BrnMessageScrollerRunTarget = {
		time: this._time,
		measure: () => this.measure(),
		send: (event) => {
			this._program.send(event);
		},
	};

	public readonly machine = this._program.state;
	public readonly send: (event: BrnMessageScrollerMessage) => BrnMessageScrollerOutcome = this._program.send;
	public readonly scrollable = computed(() => brnMessageScrollerScrollable(this.machine()));
	public readonly visibility = computed(() => brnMessageScrollerVisibility(this.machine()));
	public readonly autoscrolling = computed(() => brnMessageScrollerAutoscrolling(this.machine()));

	ngOnInit(): void {
		this._settingsChanged();
	}

	ngOnChanges(changes: SimpleChanges<BrnMessageScrollerProvider>): void {
		const later = Object.values(changes).some((change) => !change.firstChange);
		if (later) this._settingsChanged();
	}

	public measure(): BrnMessageScrollerSnapshot {
		return brnMeasureMessageScroller(untracked(() => this.machine()));
	}

	public scrollToMessage(messageId: string, options: BrnMessageScrollerScrollOptions = {}): boolean {
		const target: BrnMessageScrollerTarget = {
			align: options.align ?? 'start',
			behavior: options.behavior ?? 'auto',
			scrollMargin: options.scrollMargin === undefined ? null : brnPx(options.scrollMargin),
		};
		return this._accepted(
			this.send({ type: 'scroll-to-message-requested', messageId, target, measurement: this.measure() }),
		);
	}

	public scrollToEnd(options: BrnMessageScrollerScrollOptions = {}): boolean {
		return this._edge('end', options);
	}

	public scrollToStart(options: BrnMessageScrollerScrollOptions = {}): boolean {
		return this._edge('start', options);
	}

	public observeVisibility(): void {
		this.send({ type: 'visibility-requested' });
	}

	public unobserveVisibility(): void {
		this.send({ type: 'visibility-released' });
	}

	private _edge(edge: BrnMessageScrollerEdge, options: BrnMessageScrollerScrollOptions): boolean {
		const behavior = options.behavior ?? 'auto';
		return this._accepted(this.send({ type: 'scroll-to-edge-requested', edge, behavior, measurement: this.measure() }));
	}

	private _accepted(outcome: BrnMessageScrollerOutcome): boolean {
		return outcome.kind === 'stepped' && outcome.result;
	}

	private _settingsChanged(): void {
		this.send({ type: 'settings-changed', settings: this._settings(), measurement: this.measure() });
	}

	private _settings(): BrnMessageScrollerSettings {
		const config = this._config;
		return brnMessageScrollerSettings({
			autoScroll: this.autoScroll() ?? config.autoScroll,
			defaultScrollPosition: this.defaultScrollPosition() ?? config.defaultScrollPosition,
			scrollEdgeThreshold: this.scrollEdgeThreshold() ?? config.scrollEdgeThreshold,
			scrollPreviousItemPeek: this.scrollPreviousItemPeek() ?? config.scrollPreviousItemPeek,
			scrollMargin: this.scrollMargin() ?? config.scrollMargin,
		});
	}
}

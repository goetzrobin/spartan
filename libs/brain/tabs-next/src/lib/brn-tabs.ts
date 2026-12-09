import { isPlatformBrowser } from '@angular/common';
import {
	afterNextRender,
	type AfterViewChecked,
	computed,
	DestroyRef,
	Directive,
	DOCUMENT,
	ElementRef,
	ErrorHandler,
	forwardRef,
	inject,
	Injector,
	input,
	NgZone,
	type OnChanges,
	type OnInit,
	output,
	PLATFORM_ID,
	type Signal,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import {
	brnObserveTabsParts,
	brnTabsInDocumentOrder,
	brnTabsPlacementsOf,
	brnTabsRegisteredElements,
} from './brn-tabs-dom';
import { brnRunTabsCommand, type BrnTabsRunTarget, type BrnTabsTimeCommand, brnTabsTimeEnded } from './brn-tabs-runner';
import {
	BRN_TABS_ROOT,
	type BrnTabsChangeDetails,
	type BrnTabsDomParts,
	type BrnTabsEffect,
	type BrnTabsMachine,
	type BrnTabsMessage,
	type BrnTabsRootRef,
} from './brn-tabs-token';
import { brnTabsRegistered, brnTabsRegisteredPanels, brnTabsUnsettled } from './model/brn-tabs-derived';
import {
	BRN_TABS_IMPLICIT_VALUE,
	brnInitialTabsState,
	type BrnTabsActivationDirection,
	type BrnTabsActivationMode,
	type BrnTabsOrientation,
	type BrnTabsPlacement,
} from './model/brn-tabs-model';
import { nextBrnTabsState } from './model/brn-tabs-steps';

function optionalValue<T>(value: T | null | undefined | ''): T | null | undefined {
	return value === '' ? undefined : value;
}

@Directive({
	selector: '[brnTabs]',
	exportAs: 'brnTabs',
	providers: [{ provide: BRN_TABS_ROOT, useExisting: forwardRef(() => BrnTabs) }],
	host: {
		'[attr.data-orientation]': 'currentOrientation()',
		'[attr.data-activation-direction]': 'activationDirection()',
	},
})
export class BrnTabs<T = unknown> implements BrnTabsRootRef, OnChanges, OnInit, AfterViewChecked {
	private readonly _destroyRef = inject(DestroyRef);

	public readonly value = input<T | null | undefined, T | null | undefined | ''>(undefined, {
		alias: 'brnTabs',
		transform: optionalValue,
	});
	public readonly defaultValue = input<T | null | undefined>(undefined);
	public readonly orientation = input<BrnTabsOrientation>('horizontal');
	public readonly activationMode = input<BrnTabsActivationMode>('automatic');

	public readonly valueChange = output<T | null>({ alias: 'brnTabsChange' });
	public readonly valueChangeDetails = output<BrnTabsChangeDetails<T>>();
	public readonly tabActivated = output<T>();

	private readonly _time: BrnTimeExecutor<BrnTabsTimeCommand> = new BrnTimeExecutor<BrnTabsTimeCommand>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			brnTabsTimeEnded(ended, this._target);
		},
	});
	private readonly _target: BrnTabsRunTarget = {
		injector: inject(Injector),
		destroyRef: this._destroyRef,
		document: inject(DOCUMENT),
		browser: isPlatformBrowser(inject(PLATFORM_ID)),
		errors: inject(ErrorHandler),
		time: this._time,
		valueChange: this.valueChange,
		valueChangeDetails: this.valueChangeDetails,
		tabActivated: this.tabActivated,
		send: (event) => {
			this._program.send(event);
		},
		settle: () => {
			this.settle();
		},
	};
	private readonly _program = brnProgram<BrnTabsMachine, BrnTabsMessage, BrnTabsEffect, null>({
		initial: brnInitialTabsState<BrnTabsDomParts>(BRN_TABS_IMPLICIT_VALUE),
		update: (state, event) => ({ ...nextBrnTabsState(state, event), result: null }),
		run: (command) => {
			brnRunTabsCommand(command, this._target);
		},
	});

	public readonly machine = this._program.state;
	public readonly send = this._program.send;
	public readonly selectedValue: Signal<T | null> = computed(() => this.machine().value as T | null);
	public readonly currentOrientation: Signal<BrnTabsOrientation> = computed(() => this.machine().orientation);
	public readonly activationDirection: Signal<BrnTabsActivationDirection> = computed(() => this.machine().direction);

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._program.send({ type: 'destroyed' });
		});
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		afterNextRender(() => {
			brnObserveTabsParts(
				element,
				this._destroyRef,
				() => brnTabsRegisteredElements(untracked(() => this.machine())),
				() => {
					this._program.send({ type: 'parts-moved' });
				},
			);
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnTabs<T>>): void {
		if (changes.orientation !== undefined) {
			this._program.send({ type: 'orientation-input-changed', orientation: this.orientation() });
		}
		if (changes.activationMode !== undefined) {
			this._program.send({ type: 'activation-mode-input-changed', mode: this.activationMode() });
		}
		if (changes.defaultValue !== undefined) this._program.send(this._defaultValueEvent());
		if (changes.value !== undefined) this._program.send(this._valueEvent());
	}

	ngOnInit(): void {
		this._program.send({ type: 'inputs-bound' });
	}

	ngAfterViewChecked(): void {
		this.settle();
	}

	public select(value: T): void {
		this._program.send({ type: 'program-select', value, placements: this.placements() });
	}

	public setActiveTab(value: T): void {
		this.select(value);
	}

	public settle(): void {
		const state = untracked(() => this.machine());
		if (!brnTabsUnsettled(state)) return;
		this._program.send({
			type: 'parts-settled',
			placements: this.placements(),
			panels: brnTabsInDocumentOrder(brnTabsRegisteredPanels(state)),
		});
	}

	public placements(): readonly BrnTabsPlacement<BrnTabsDomParts>[] {
		return brnTabsPlacementsOf(brnTabsRegistered(untracked(() => this.machine())));
	}

	private _defaultValueEvent(): BrnTabsMessage {
		const value = this.defaultValue();
		return value === undefined
			? { type: 'default-value-input-unbound' }
			: { type: 'default-value-input-changed', value };
	}

	private _valueEvent(): BrnTabsMessage {
		const value = this.value();
		return value === undefined
			? { type: 'value-input-unbound' }
			: { type: 'value-input-changed', value, placements: this.placements() };
	}
}

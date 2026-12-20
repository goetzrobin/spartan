import { DOCUMENT } from '@angular/common';
import {
	Injectable,
	InjectionToken,
	NgZone,
	type OnDestroy,
	type Provider,
	type Signal,
	computed,
	inject,
	signal,
} from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig, brnMs } from '@spartan-ng/brain/core';
import {
	type BrnTooltipGroupCommand,
	type BrnTooltipGroupContext,
	type BrnTooltipGroupEvent,
	type BrnTooltipGroupState,
	brnTooltipGroupCold,
	brnTooltipGroupWarm,
	nextBrnTooltipGroupState,
} from './model/brn-tooltip-group-model';

export interface BrnTooltipConfig {
	readonly delay: number;
	readonly closeDelay: number;
	readonly timeout: number;
	readonly disableHoverablePopup: boolean;
	readonly useTextContent: boolean;
}

export const BRN_TOOLTIP_DEFAULTS: BrnTooltipConfig = {
	delay: 600,
	closeDelay: 0,
	timeout: 0,
	disableHoverablePopup: false,
	useTextContent: false,
};

const BRN_TOOLTIP_GROUP_TIMEOUT = 400;
const BRN_HAND_BACK_MS = 500;
const BRN_TAB_MS = 100;
const BRN_DISMISS_KEYS: ReadonlySet<string> = new Set(['Escape', 'Enter', ' ']);

const tooltipConfig = brnLayeredConfig<BrnTooltipConfig>('BrnTooltipConfig', BRN_TOOLTIP_DEFAULTS);

const TOOLTIP_GROUP_LAYER = new InjectionToken<BrnConfigLayer<BrnTooltipConfig>>('BrnTooltipGroupLayer');

export interface BrnTooltipProviderSettings {
	delay(): number | undefined;
	closeDelay(): number | undefined;
	timeout(): number | undefined;
}

export const BRN_TOOLTIP_PROVIDER = new InjectionToken<BrnTooltipProviderSettings>('BrnTooltipProvider');

export const BRN_TOOLTIP_GROUP_TIMEOUT_INPUT = new InjectionToken<() => number | undefined>(
	'BrnTooltipGroupTimeoutInput',
);

export interface BrnTooltipGroupMember {
	closeForSibling(reason: 'sibling-open'): void;
}

type BrnTooltipGroupTimer = Extract<BrnTooltipGroupCommand<BrnTooltipGroupMember>, { type: 'start-timer' }>['timer'];

function injectGroupTimeout(): number {
	const layer = inject(TOOLTIP_GROUP_LAYER, { optional: true });
	const provided = tooltipConfig.injectLayer().set;
	return layer?.set.timeout ?? provided.timeout ?? layer?.defaults.timeout ?? BRN_TOOLTIP_GROUP_TIMEOUT;
}

@Injectable()
export class BrnTooltipGroup implements OnDestroy {
	private readonly _state = signal<BrnTooltipGroupState<BrnTooltipGroupMember>>(brnTooltipGroupCold());
	private readonly _timers = new Map<BrnTooltipGroupTimer, ReturnType<typeof setTimeout>>();
	private readonly _configuredTimeout = injectGroupTimeout();
	private readonly _timeoutInput = inject(BRN_TOOLTIP_GROUP_TIMEOUT_INPUT, { self: true, optional: true });
	private readonly _zone = inject(NgZone);
	public readonly warm = computed(() => brnTooltipGroupWarm(this._state(), this._context()));

	public send(event: BrnTooltipGroupEvent<BrnTooltipGroupMember>): void {
		const step = nextBrnTooltipGroupState(this._state(), event, this._context());
		this._state.set(step.state);
		for (const command of step.commands) this._runOne(command);
	}

	ngOnDestroy(): void {
		for (const timer of this._timers.keys()) this._cancelTimer(timer);
	}

	private _context(): BrnTooltipGroupContext {
		const timeout = this._timeoutInput?.() ?? this._configuredTimeout;
		return { timeout: brnMs(Number.isFinite(timeout) && timeout > 0 ? timeout : 0) };
	}

	private _runOne(command: BrnTooltipGroupCommand<BrnTooltipGroupMember>): void {
		switch (command.type) {
			case 'close-member': {
				command.member.closeForSibling(command.reason);
				return;
			}
			case 'start-timer': {
				this._cancelTimer(command.timer);
				const { timer } = command;
				const elapsed = () => {
					this._timers.delete(timer);
					this._zone.run(() => {
						this.send({ type: 'warm-window-elapsed' });
					});
				};
				this._zone.runOutsideAngular(() => {
					this._timers.set(timer, setTimeout(elapsed, command.ms));
				});
				return;
			}
			case 'cancel-timer': {
				this._cancelTimer(command.timer);
				return;
			}
		}
	}

	private _cancelTimer(timer: BrnTooltipGroupTimer): void {
		clearTimeout(this._timers.get(timer));
		this._timers.delete(timer);
	}
}

export function provideBrnTooltipConfigLayer(layer: () => BrnConfigLayer<BrnTooltipConfig>): Provider {
	return tooltipConfig.provideLayer(layer);
}

const TOOLTIP_GROUP: readonly Provider[] = [
	provideBrnTooltipConfigLayer(() => ({ set: {}, defaults: { timeout: BRN_TOOLTIP_GROUP_TIMEOUT } })),
	BrnTooltipGroup,
];

export function provideBrnTooltipGroup(layer: () => BrnConfigLayer<BrnTooltipConfig>): Provider {
	return [{ provide: TOOLTIP_GROUP_LAYER, useFactory: layer }, TOOLTIP_GROUP];
}

export function provideBrnTooltipConfig(config: Partial<BrnTooltipConfig>): Provider {
	return [tooltipConfig.provide(config), TOOLTIP_GROUP];
}

export function injectBrnTooltipConfig(): BrnTooltipConfig {
	return tooltipConfig.inject();
}

export interface BrnTooltipSettings {
	readonly disableHoverablePopup: Signal<boolean>;
}

export function injectBrnTooltipSettings(inputs: { disableHoverablePopup(): boolean | undefined }): BrnTooltipSettings {
	const config = injectBrnTooltipConfig();
	return { disableHoverablePopup: computed(() => inputs.disableHoverablePopup() ?? config.disableHoverablePopup) };
}

export interface BrnTooltipTriggerInputs {
	delay(): number | undefined;
	closeDelay(): number | undefined;
	useTextContent(): boolean | undefined;
}

export interface BrnTooltipTriggerSettings {
	readonly delay: Signal<number>;
	readonly closeDelay: Signal<number>;
	readonly useTextContent: Signal<boolean>;
}

export function injectBrnTooltipTriggerSettings(inputs: BrnTooltipTriggerInputs): BrnTooltipTriggerSettings {
	const config = injectBrnTooltipConfig();
	const provider = inject(BRN_TOOLTIP_PROVIDER, { optional: true });
	return {
		delay: computed(() => inputs.delay() ?? provider?.delay() ?? config.delay),
		closeDelay: computed(() => inputs.closeDelay() ?? provider?.closeDelay() ?? config.closeDelay),
		useTextContent: computed(() => inputs.useTextContent() ?? config.useTextContent),
	};
}

@Injectable({ providedIn: 'root' })
export class BrnTooltipFocusOrigin implements OnDestroy {
	private _last: { key: string | null; at: number } | null = null;
	private readonly _stop: () => void;

	constructor() {
		const document = inject(DOCUMENT);
		const onKey = (event: KeyboardEvent) => {
			this._last = { key: event.key, at: performance.now() };
		};
		const onPointer = () => {
			this._last = { key: null, at: performance.now() };
		};
		inject(NgZone).runOutsideAngular(() => {
			document.addEventListener('keydown', onKey, true);
			document.addEventListener('pointerdown', onPointer, true);
		});
		this._stop = () => {
			document.removeEventListener('keydown', onKey, true);
			document.removeEventListener('pointerdown', onPointer, true);
		};
	}

	public handedBack(leftTo: EventTarget | null): boolean {
		const last = this._last;
		const age = last === null ? Number.POSITIVE_INFINITY : performance.now() - last.at;
		if (last?.key === 'Tab' && age < BRN_TAB_MS) return false;
		if (last !== null && age < BRN_HAND_BACK_MS && (last.key === null || BRN_DISMISS_KEYS.has(last.key))) return true;
		return leftTo instanceof Node && !leftTo.isConnected;
	}

	ngOnDestroy(): void {
		this._stop();
	}
}

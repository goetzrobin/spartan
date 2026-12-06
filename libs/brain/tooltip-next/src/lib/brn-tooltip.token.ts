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
import {
	BRN_TOOLTIP_GROUP_COLD,
	type BrnTooltipGroupCommand,
	type BrnTooltipGroupEvent,
	brnTooltipGroupWarm,
	nextBrnTooltipGroupState,
} from './model/brn-tooltip-group-model';

export interface BrnTooltipConfig {
	readonly delay: number;
	readonly closeDelay: number;
	readonly timeout: number;
	readonly disableHoverablePopup: boolean;
}

export const BRN_TOOLTIP_DEFAULTS: BrnTooltipConfig = {
	delay: 600,
	closeDelay: 0,
	timeout: 0,
	disableHoverablePopup: false,
};

const BRN_TOOLTIP_GROUP_TIMEOUT = 400;
const BRN_HAND_BACK_MS = 500;
const BRN_TAB_MS = 100;
const BRN_DISMISS_KEYS = new Set(['Escape', 'Enter', ' ']);

const BRN_TOOLTIP_CONFIG = new InjectionToken<BrnTooltipConfig>('BrnTooltipConfig', {
	providedIn: 'root',
	factory: () => BRN_TOOLTIP_DEFAULTS,
});

export interface BrnTooltipGroupMember {
	readonly isOpen: Signal<boolean>;
	closeForSibling(): void;
}

@Injectable()
export class BrnTooltipGroup implements OnDestroy {
	private readonly _members = signal<readonly BrnTooltipGroupMember[]>([]);
	private readonly _state = signal(BRN_TOOLTIP_GROUP_COLD);
	private readonly _timers = new Map<'warm-window', ReturnType<typeof setTimeout>>();
	public readonly warm = computed(() =>
		brnTooltipGroupWarm(
			this._state(),
			this._members().some((member) => member.isOpen()),
		),
	);

	public add(tooltip: BrnTooltipGroupMember): () => void {
		this._members.update((members) => [...members, tooltip]);
		return () => {
			this._members.update((members) => members.filter((member) => member !== tooltip));
		};
	}

	public opened(tooltip: BrnTooltipGroupMember): void {
		for (const other of this._members()) {
			if (other !== tooltip) other.closeForSibling();
		}
	}

	public send(event: BrnTooltipGroupEvent): void {
		const step = nextBrnTooltipGroupState(this._state(), event);
		this._state.set(step.state);
		for (const command of step.commands) this._run(command);
	}

	ngOnDestroy(): void {
		this._run({ type: 'cancel-timer', timer: 'warm-window' });
	}

	private _run(command: BrnTooltipGroupCommand): void {
		clearTimeout(this._timers.get(command.timer));
		this._timers.delete(command.timer);
		switch (command.type) {
			case 'start-timer': {
				const elapse = () => {
					this._timers.delete(command.timer);
					this.send({ type: 'warm-window-elapsed' });
				};
				this._timers.set(command.timer, setTimeout(elapse, command.ms));
				return;
			}
			case 'cancel-timer': {
				return;
			}
		}
	}
}

export function provideBrnTooltipConfig(config: Partial<BrnTooltipConfig>): Provider {
	return [
		{
			provide: BRN_TOOLTIP_CONFIG,
			useFactory: () => {
				const outer = inject(BRN_TOOLTIP_CONFIG, { skipSelf: true, optional: true }) ?? BRN_TOOLTIP_DEFAULTS;
				const timeout = outer === BRN_TOOLTIP_DEFAULTS ? BRN_TOOLTIP_GROUP_TIMEOUT : outer.timeout;
				return { ...outer, timeout, ...config };
			},
		},
		BrnTooltipGroup,
	];
}

export function injectBrnTooltipConfig(): BrnTooltipConfig {
	return inject(BRN_TOOLTIP_CONFIG);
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

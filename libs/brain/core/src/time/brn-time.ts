export type BrnTimeWaitKind = 'after-frame' | 'after-delay' | 'after-animations';

export type BrnTimeOutcome = 'completed' | 'interrupted' | 'refused';

export interface BrnTimeOutcomes {
	readonly 'after-frame': 'completed' | 'refused';
	readonly 'after-delay': 'completed';
	readonly 'after-animations': 'completed' | 'interrupted';
}

export interface BrnTimeSurface {
	readonly frames: boolean;
	readonly animations: boolean;
}

export type BrnTimeStart = 'wait' | 'refuse' | 'end-unanimated';

export function brnTimeStart(kind: BrnTimeWaitKind, surface: BrnTimeSurface): BrnTimeStart {
	switch (kind) {
		case 'after-frame': {
			return surface.frames ? 'wait' : 'refuse';
		}
		case 'after-delay': {
			return 'wait';
		}
		case 'after-animations': {
			return surface.animations ? 'wait' : 'end-unanimated';
		}
	}
}

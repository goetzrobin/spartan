import { InjectionToken, type OutputEmitterRef, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import type { BrnAvatarEvent, BrnAvatarReportedStatus, BrnAvatarState } from './model/brn-avatar-model';

export interface BrnAvatarImageRef {
	readonly loadingStatusChange: OutputEmitterRef<BrnAvatarReportedStatus>;
}

export interface BrnAvatarRef {
	readonly state: Signal<BrnAvatarState<BrnAvatarImageRef>>;
	send(event: BrnAvatarEvent<BrnAvatarImageRef>): BrnProgramOutcome<null>;
}

export const BRN_AVATAR = new InjectionToken<BrnAvatarRef>('BrnAvatar');

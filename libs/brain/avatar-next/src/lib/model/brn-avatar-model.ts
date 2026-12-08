export type BrnAvatarStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type BrnAvatarReportedStatus = Exclude<BrnAvatarStatus, 'idle'>;

export type BrnAvatarImageReading = 'pending' | 'decoded' | 'broken';

export type BrnAvatarEntrance = 'starting' | 'settled';

export type BrnAvatarState =
	| { readonly kind: 'idle' }
	| { readonly kind: 'loading' }
	| { readonly kind: 'loaded'; readonly entrance: BrnAvatarEntrance }
	| { readonly kind: 'error' };

export type BrnAvatarEvent<Image> =
	| { readonly type: 'image-mounted'; readonly image: Image; readonly reading: BrnAvatarImageReading }
	| { readonly type: 'image-source-changed'; readonly image: Image; readonly reading: BrnAvatarImageReading }
	| { readonly type: 'image-loaded'; readonly image: Image }
	| { readonly type: 'image-failed'; readonly image: Image }
	| { readonly type: 'image-removed'; readonly image: Image }
	| { readonly type: 'entrance-frame-elapsed' };

export type BrnAvatarOutsideEvent = never;

export type BrnAvatarCommand<Image> =
	| { readonly type: 'report-status'; readonly image: Image; readonly status: BrnAvatarReportedStatus }
	| { readonly type: 'await-entrance-frame' }
	| { readonly type: 'cancel-entrance-frame' };

export interface BrnAvatarStep<Image> {
	readonly state: BrnAvatarState;
	readonly commands: readonly BrnAvatarCommand<Image>[];
}

export const BRN_AVATAR_INITIAL_STATE: BrnAvatarState = { kind: 'idle' };

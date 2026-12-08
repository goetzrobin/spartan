import {
	afterNextRender,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	HostAttributeToken,
	inject,
	input,
	NgZone,
	output,
} from '@angular/core';
import { brnObserveAvatarImageSource, brnReadAvatarImage } from './brn-avatar-dom';
import { BRN_AVATAR, type BrnAvatarImageRef } from './brn-avatar-token';
import { brnAvatarImageEntering, brnAvatarImageStatusOf, brnAvatarOwns } from './model/brn-avatar-derived';
import type { BrnAvatarReportedStatus } from './model/brn-avatar-model';

const HIDDEN_FROM_ASSISTIVE_TECHNOLOGY = 'true';

@Directive({
	selector: 'img[brnAvatarImage]',
	exportAs: 'brnAvatarImage',
	host: {
		'[style]': 'hostStyles()',
		'[style.visibility]': 'canShow() ? null : "hidden"',
		'[attr.aria-hidden]': '_ariaHidden()',
		'[attr.data-loading]': '_status() === "loading" ? "" : null',
		'[attr.data-error]': '_status() === "error" ? "" : null',
		'[attr.data-starting-style]': '_entering() ? "" : null',
		'(load)': '_loaded()',
		'(error)': '_failed()',
	},
})
export class BrnAvatarImage implements BrnAvatarImageRef {
	private readonly _avatar = inject(BRN_AVATAR);
	private readonly _image = inject<ElementRef<HTMLImageElement>>(ElementRef).nativeElement;
	private readonly _explicitAriaHidden = inject(new HostAttributeToken('aria-hidden'), { optional: true });

	public readonly hostStyles = input<string>('position: absolute; inset: 0; width: 100%; height: 100%');

	public readonly loadingStatusChange = output<BrnAvatarReportedStatus>();

	protected readonly _status = computed(() => brnAvatarImageStatusOf(this._avatar.state(), this));
	protected readonly _entering = computed(
		() => brnAvatarOwns(this._avatar.state(), this) && brnAvatarImageEntering(this._avatar.state()),
	);

	public readonly canShow = computed(() => this._status() === 'loaded');
	protected readonly _ariaHidden = computed(
		() => this._explicitAriaHidden ?? (this.canShow() ? null : HIDDEN_FROM_ASSISTIVE_TECHNOLOGY),
	);

	constructor() {
		const destroyRef = inject(DestroyRef);
		const zone = inject(NgZone);
		destroyRef.onDestroy(() => {
			this._avatar.send({ type: 'image-removed', image: this });
		});
		afterNextRender(() => {
			this._avatar.send({ type: 'image-mounted', image: this, reading: brnReadAvatarImage(this._image) });
			brnObserveAvatarImageSource(this._image, zone, destroyRef, () => {
				this._avatar.send({ type: 'image-source-changed', image: this, reading: brnReadAvatarImage(this._image) });
			});
		});
	}

	protected _loaded(): void {
		this._avatar.send({ type: 'image-loaded', image: this });
	}

	protected _failed(): void {
		this._avatar.send({ type: 'image-failed', image: this });
	}
}

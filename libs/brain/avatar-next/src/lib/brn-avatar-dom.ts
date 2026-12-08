import type { DestroyRef, NgZone } from '@angular/core';
import type { BrnAvatarImageReading } from './model/brn-avatar-model';

const SOURCE_ATTRIBUTES: readonly string[] = ['src', 'srcset', 'sizes', 'crossorigin', 'referrerpolicy'];

export function brnReadAvatarImage(image: HTMLImageElement): BrnAvatarImageReading {
	if (!image.complete) return 'pending';
	return image.naturalWidth > 0 ? 'decoded' : 'broken';
}

export function brnObserveAvatarImageSource(
	image: HTMLImageElement,
	zone: NgZone,
	destroyRef: DestroyRef,
	changed: () => void,
): void {
	const observer = new MutationObserver(() => {
		zone.run(changed);
	});
	observer.observe(image, { attributes: true, attributeFilter: [...SOURCE_ATTRIBUTES] });
	destroyRef.onDestroy(() => {
		observer.disconnect();
	});
}

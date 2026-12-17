import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnAvatarImports, type BrnAvatarReportedStatus } from '../../index';

export const HYDRATION_IMAGE =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

@Component({
	selector: 'brn-avatar-hydration-app',
	imports: [BrnAvatarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnAvatar id="cached">
			<img
				brnAvatarImage
				id="cached-image"
				alt="Jane Doe"
				[src]="_image"
				(loadingStatusChange)="statuses.push($event)"
			/>
			<span brnAvatarFallback id="cached-fallback">JD</span>
		</span>
		<span brnAvatar id="delayed">
			<span brnAvatarFallback id="delayed-fallback" delay="60000">JD</span>
		</span>
	`,
})
export class BrnAvatarHydrationApp {
	protected readonly _image = HYDRATION_IMAGE;
	public readonly statuses: BrnAvatarReportedStatus[] = [];
}

export const HYDRATION_DOCUMENT =
	'<html><head></head><body><brn-avatar-hydration-app></brn-avatar-hydration-app></body></html>';

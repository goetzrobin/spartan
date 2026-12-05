import { ChangeDetectionStrategy, Component, Injectable, type TemplateRef, type Type, inject } from '@angular/core';
import {
	BRN_DIALOG_HOST_DATA,
	BrnDialogOutlet,
	type BrnDialogRef,
	BrnDialogService,
	type BrnDialogServiceOptions,
} from '@spartan-ng/brain/dialog-next';
import { HlmDialog, HlmDialogPortal } from './hlm-dialog';
import { HlmDialogContent } from './hlm-dialog-content';

export interface HlmDialogOptions<Context = unknown> extends BrnDialogServiceOptions<Context> {
	showCloseButton?: boolean;
	closeLabel?: string;
}

@Component({
	selector: 'hlm-dialog-host',
	imports: [HlmDialog, HlmDialogPortal, HlmDialogContent, BrnDialogOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog
			[open]="_data.ref.open()"
			[modal]="_data.modal"
			[finalFocus]="_data.finalFocus"
			(openChange)="$event || _data.ref.close()"
			(openChangeComplete)="$event || _data.ref.finish()"
		>
			<hlm-dialog-content
				*hlmDialogPortal
				[class]="_options.contentClass"
				[showCloseButton]="_options.showCloseButton ?? true"
				[closeLabel]="_options.closeLabel ?? 'Close'"
			>
				<ng-container brnDialogOutlet />
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
export class HlmDialogHost {
	protected readonly _data = inject(BRN_DIALOG_HOST_DATA);
	protected readonly _options: HlmDialogOptions = this._data.options;
}

@Injectable({ providedIn: 'root' })
export class HlmDialogService {
	private readonly _brnDialogService = inject(BrnDialogService);

	public open<Result = unknown, Context = unknown>(
		content: Type<unknown> | TemplateRef<unknown>,
		options: HlmDialogOptions<Context> = {},
	): BrnDialogRef<Result> {
		return this._brnDialogService.open<Result, Context>(content, options, HlmDialogHost);
	}
}

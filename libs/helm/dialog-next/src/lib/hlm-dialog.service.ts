import { ChangeDetectionStrategy, Component, Injectable, type TemplateRef, type Type, inject } from '@angular/core';
import {
	BRN_DIALOG_HOST_DATA,
	BrnDialogOutlet,
	type BrnDialogRef,
	BrnDialogService,
	type BrnDialogServiceOptions,
	brnFinishUnopenedDialog,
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
		<ng-container
			hlmDialog
			[open]="_data.ref.open()"
			[modal]="_data.modal"
			[finalFocus]="_data.finalFocus"
			[initialFocus]="_options.initialFocus ?? true"
			[disablePointerDismissal]="_data.disablePointerDismissal"
			[closeOnEscape]="_data.closeOnEscape"
			[dialogRole]="_data.dialogRole"
			(openChange)="$event || _data.ref.close()"
			(openChangeComplete)="$event || _data.ref.finish()"
		>
			<hlm-dialog-content
				*hlmDialogPortal="let ctx; container: _data.container"
				[class]="_options.contentClass"
				[showCloseButton]="_options.showCloseButton ?? true"
				[closeLabel]="_options.closeLabel ?? 'Close'"
			>
				<ng-container brnDialogOutlet />
			</hlm-dialog-content>
		</ng-container>
	`,
})
export class HlmDialogHost {
	protected readonly _data = inject(BRN_DIALOG_HOST_DATA);
	protected readonly _options: HlmDialogOptions = this._data.options;

	constructor() {
		brnFinishUnopenedDialog(this._data.ref);
	}
}

@Injectable({ providedIn: 'root' })
export class HlmDialogService {
	private readonly _brnDialogService = inject(BrnDialogService);

	public readonly openDialogs = this._brnDialogService.openDialogs;
	public readonly afterAllClosed = this._brnDialogService.afterAllClosed;

	public open<Result = unknown, Context = unknown>(
		content: Type<unknown> | TemplateRef<unknown>,
		options: HlmDialogOptions<Context> = {},
	): BrnDialogRef<Result> {
		return this._brnDialogService.open<Result, Context>(content, options, HlmDialogHost);
	}

	public closeAll(): void {
		this._brnDialogService.closeAll();
	}
}

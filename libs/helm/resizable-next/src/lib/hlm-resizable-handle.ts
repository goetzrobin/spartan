import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGripVertical } from '@ng-icons/lucide';
import { BrnResizableHandle } from '@spartan-ng/brain/resizable-next';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-resizable-handle, [hlmResizableHandle]',
	exportAs: 'hlmResizableHandle',
	imports: [NgIcon],
	providers: [provideIcons({ lucideGripVertical })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnResizableHandle, inputs: ['id', 'disabled', 'withHandle'] }],
	host: {
		'data-slot': 'resizable-handle',
	},
	template: `
		@if (_handle.withHandle()) {
			<div class="bg-border z-10 flex h-4 w-3 items-center justify-center rounded-xs border">
				<ng-icon name="lucideGripVertical" class="text-[0.625rem]" />
			</div>
		}
	`,
})
export class HlmResizableHandle {
	protected readonly _handle = inject(BrnResizableHandle);

	constructor() {
		classes(
			() =>
				'bg-border focus-visible:ring-ring relative flex w-px items-center justify-center after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:ring-1 focus-visible:ring-offset-1 focus-visible:outline-hidden aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:left-0 aria-[orientation=horizontal]:after:h-1 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2 [&[aria-orientation=horizontal]>div]:rotate-90',
		);
	}
}

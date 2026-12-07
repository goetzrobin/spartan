import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCopy } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';

@Component({
	selector: 'spartan-preset-share',
	imports: [HlmPopoverImports, NgIcon, HlmButton, HlmLabel, HlmInput],
	providers: [provideIcons({ lucideCopy })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmPopover sideOffset="5" align="end">
			<button id="save-presets" hlmPopoverTrigger hlmBtn variant="secondary">Share</button>

			<hlm-popover-content class="flex w-[520px] flex-col gap-4" *hlmPopoverPortal="let ctx">
				<div class="flex flex-col gap-1 text-center sm:text-left">
					<h3 class="text-lg font-semibold">Share preset</h3>
					<p class="text-muted-foreground text-sm">
						Anyone who has this link and an OpenAI account will be able to view this.
					</p>
				</div>
				<div class="relative flex-1">
					<label hlmLabel htmlFor="link" class="sr-only">Link</label>
					<input
						hlmInput
						id="link"
						value="https://platform.openai.com/playground/p/7bbKYQvsVkNmVb8NGcdUOLae?model=text-davinci-003"
						readOnly
						class="h-9 pr-10"
					/>
					<button hlmBtn type="submit" size="icon-sm" variant="ghost" class="absolute top-1 right-1">
						<span class="sr-only">Copy</span>
						<ng-icon name="lucideCopy" />
					</button>
				</div>
			</hlm-popover-content>
		</ng-container>
	`,
})
export class PresetShare {}

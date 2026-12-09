import { ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowUp, lucideCheck, lucideInfo, lucidePlus, lucideSearch, lucideSend } from '@ng-icons/lucide';
import { HlmInputGroup, HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator-next';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmInputGroup>({
	title: 'Input Group',
	component: HlmInputGroup,
	imports: [HlmInputGroupImports, NgIcon, HlmSeparatorImports, HlmTooltipImports, ReactiveFormsModule],
	providers: [provideIcons({ lucideSend, lucideSearch, lucideInfo, lucidePlus, lucideArrowUp, lucideCheck })],
});

export const Default: Story<HlmInputGroup> = {
	render: () => ({
		template: `
<div class="grid w-full max-w-sm gap-6">
			<div hlmInputGroup>
			<input hlmInputGroupInput placeholder="Search..." />
			<div hlmInputGroupAddon>
				<ng-icon name="lucideSearch" />
			</div>
			<div hlmInputGroupAddon align="inline-end">12 results</div>
		</div>
		<div hlmInputGroup>
			<input hlmInputGroupInput placeholder="example.com" class="!pl-1" />
			<div hlmInputGroupAddon>
				<span hlmInputGroupText>https://</span>
			</div>
			<div hlmInputGroupAddon align="inline-end">
				<ng-container hlmTooltip>
					<button hlmInputGroupButton hlmTooltipTrigger class="rounded-full" size="icon-xs" aria-label="Info">
						<ng-icon name="lucideInfo" />
					</button>
					<hlm-tooltip-content *hlmTooltipPortal>This is content in a tooltip.<hlm-tooltip-arrow /></hlm-tooltip-content>
				</ng-container>
			</div>
		</div>
		<div hlmInputGroup>
			<textarea hlmInputGroupTextarea placeholder="Ask, Search or Chat..."></textarea>
			<div hlmInputGroupAddon align="block-end">
				<button hlmInputGroupButton variant="outline" class="rounded-full" size="icon-xs" aria-label="Add">
					<ng-icon name="lucidePlus" />
				</button>
				<span hlmInputGroupText class="ml-auto">52% used</span>
				<hlm-separator orientation="vertical" class="!h-4" />
				<button hlmInputGroupButton variant="default" class="rounded-full" size="icon-xs" disabled>
					<ng-icon name="lucideArrowUp" />
					<span class="sr-only">Send</span>
				</button>
			</div>
		</div>
		<div hlmInputGroup>
			<input hlmInputGroupInput placeholder="@spartan" />
			<div hlmInputGroupAddon align="inline-end">
				<div class="bg-primary text-primary-foreground flex size-4 items-center justify-center rounded-full">
					<ng-icon  name="lucideCheck" />
				</div>
			</div>
		</div>
		</div>
		`,
	}),
};

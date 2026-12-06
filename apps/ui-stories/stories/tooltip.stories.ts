import { Component, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<HlmTooltip>({
	title: 'Tooltip',
	component: HlmTooltip,
	imports: [HlmButton, HlmTooltip, NgIcon],
	providers: [provideIcons({ lucidePlus })],
});
export const Default: Story<HlmTooltip> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
<div class='p-40'>
    <button [hlmTooltip]="tooltip" ${argsToTemplate(args)}  hlmBtn variant='outline'>Test</button>
    <ng-template #tooltip>

    <span class='flex items-center'>
      Add to library <ng-icon  class='ml-2'  name='lucidePlus'/>
     </span>
</ng-template>
</div>
`,
	}),
};

@Component({
	selector: 'simple-tooltip-story',
	imports: [HlmButton, HlmTooltip, NgIcon],
	providers: [provideIcons({ lucidePlus })],
	template: `
		<div class="p-40">
			<button
				(click)="_disabled.set(!_disabled())"
				[hlmTooltip]="'Add to library'"
				[tooltipDisabled]="_disabled()"
				hlmBtn
				size="icon"
				aria-label="Add to library"
			>
				<ng-icon name="lucidePlus" />
			</button>
		</div>
	`,
})
class SimpleTooltip {
	protected readonly _disabled = signal(false);
}

export const Simple: Story<HlmTooltip> = {
	imports: [SimpleTooltip],
	render: () => ({
		template: '<simple-tooltip-story/>',
	}),
};

@Component({
	selector: 'disabled-tooltip-story',
	imports: [HlmButton, HlmTooltip, NgIcon],
	providers: [provideIcons({ lucidePlus })],
	template: `
		<div class="p-40">
			<button
				(click)="_disabled.set(!_disabled())"
				[hlmTooltip]="tooltip"
				[tooltipDisabled]="_disabled()"
				hlmBtn
				variant="outline"
			>
				Test
			</button>
			<ng-template #tooltip>
				<span class="flex items-center">
					Add to library
					<ng-icon class="ml-2" name="lucidePlus" />
				</span>
			</ng-template>

			<p>{{ _disabled() ? 'disabled' : 'enabled' }}</p>
		</div>
	`,
})
class DisabledTooltip {
	protected readonly _disabled = signal(false);
}

export const Disabled: Story<HlmTooltip> = {
	imports: [DisabledTooltip],
	render: () => ({
		template: '<disabled-tooltip-story/>',
	}),
};

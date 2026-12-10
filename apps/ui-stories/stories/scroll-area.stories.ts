import { Component } from '@angular/core';
import { HlmScrollArea } from '@spartan-ng/helm/scroll-area';
import { HlmSeparator } from '@spartan-ng/helm/separator-next';
import { NgScrollbar, NgScrollbarModule, type ViewportAdapter } from 'ngx-scrollbar';
import { argsToTemplate, defineStories, type Story } from '../src/story';

@Component({
	selector: 'scroll-area-stories',
	imports: [HlmSeparator, HlmScrollArea, NgScrollbarModule],
	template: `
		<ng-scrollbar hlm class="border-border h-72 w-48 rounded-md border">
			<div class="p-4">
				<h4 class="mb-4 text-sm leading-none font-medium">Tags</h4>
				@for (tag of tags; track tag) {
					<div class="text-sm">
						{{ tag }}
						<div hlmSeparator class="my-2"></div>
					</div>
				}
			</div>
		</ng-scrollbar>
	`,
})
class ScrollAreaStories {
	tags = Array.from({ length: 50 }).map((_, i, a) => `v1.2.0-beta.${a.length - i}`);
}

export default defineStories<ViewportAdapter>({
	title: 'Scroll Area',
	component: NgScrollbar,
	args: {
		orientation: 'auto',
		visibility: 'native',
	},
	imports: [HlmScrollArea, NgScrollbarModule, ScrollAreaStories],
});

export const Default: Story<HlmScrollArea> = {
	render: () => ({
		template: `
       <scroll-area-stories/>
    `,
	}),
};

export const Vertical: Story<HlmScrollArea> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
        <ng-scrollbar hlm ${argsToTemplate(args)} class="border w-72 rounded-md border-border">
        <div class='p-6 whitespace-nowrap'>
            Lorem ipsum dolor sit amet, consectetur adipisicing elit. Accusantium architecto,<br>
        asperiores beatae consequuntur dolor ducimus et exercitationem facilis fugiat magni<br>
        nisi officiis quibusdam rem repellat reprehenderit totam veritatis voluptatibus! Nobis.
        </div>
        </ng-scrollbar>`,
	}),
};

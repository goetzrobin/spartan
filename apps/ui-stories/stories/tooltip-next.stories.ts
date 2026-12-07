import { type BrnTooltip } from '@spartan-ng/brain/tooltip-next';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmTooltip, HlmTooltipImports } from '@spartan-ng/helm/tooltip-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnTooltip>({
	title: 'Tooltip Next',
	component: HlmTooltip,
	imports: [HlmTooltipImports, HlmButton],
});

/** One tooltip on each side, each with an arrow. */
export const Default: Story<BrnTooltip> = {
	notes: {
		try: 'Hover each button, then Tab to one and press it.',
		expect:
			'Each tooltip opens on its side with its arrow pointing at the trigger and closes when the pointer leaves. Keyboard focus opens it; pressing the trigger closes it.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-6 py-40'>
      <ng-container hlmTooltip>
        <button id='top-trigger' variant='outline' hlmTooltipTrigger delay='0' hlmBtn>Top</button>
        <hlm-tooltip-content id='top-tooltip' *hlmTooltipPortal>Add to library<hlm-tooltip-arrow /></hlm-tooltip-content>
      </ng-container>
      <ng-container hlmTooltip side='right'>
        <button id='right-trigger' variant='outline' hlmTooltipTrigger delay='0' hlmBtn>Right</button>
        <hlm-tooltip-content id='right-tooltip' *hlmTooltipPortal>Add to library<hlm-tooltip-arrow /></hlm-tooltip-content>
      </ng-container>
      <ng-container hlmTooltip side='bottom'>
        <button id='bottom-trigger' variant='outline' hlmTooltipTrigger delay='0' hlmBtn>Bottom</button>
        <hlm-tooltip-content id='bottom-tooltip' *hlmTooltipPortal>Add to library<hlm-tooltip-arrow /></hlm-tooltip-content>
      </ng-container>
      <ng-container hlmTooltip side='left'>
        <button id='left-trigger' variant='outline' hlmTooltipTrigger delay='0' hlmBtn>Left</button>
        <hlm-tooltip-content id='left-tooltip' *hlmTooltipPortal>Add to library<hlm-tooltip-arrow /></hlm-tooltip-content>
      </ng-container>
    </div>
    `,
	}),
};

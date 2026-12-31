import { BrnTooltip, createBrnTooltipHandle } from '@spartan-ng/brain/tooltip-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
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

/** A tooltip on each logical side. The text direction decides which physical side that is. */
export const LogicalSides: Story<BrnTooltip> = {
	notes: {
		try: 'Hover each button, then switch the page to right-to-left and hover them again.',
		expect:
			'Inline start opens before the trigger in the reading direction and inline end after it. Each reports its logical side in data-side, slides in from the trigger and points its arrow at it.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-6 py-40'>
      <ng-container hlmTooltip side='inline-start'>
        <button id='inline-start-trigger' variant='outline' hlmTooltipTrigger delay='0' hlmBtn>Inline start</button>
        <hlm-tooltip-content id='inline-start-tooltip' *hlmTooltipPortal>Add to library<hlm-tooltip-arrow /></hlm-tooltip-content>
      </ng-container>
      <ng-container hlmTooltip side='inline-end'>
        <button id='inline-end-trigger' variant='outline' hlmTooltipTrigger delay='0' hlmBtn>Inline end</button>
        <hlm-tooltip-content id='inline-end-tooltip' *hlmTooltipPortal>Add to library<hlm-tooltip-arrow /></hlm-tooltip-content>
      </ng-container>
    </div>
    `,
	}),
};

const longTip = 'Bravo: a considerably longer tooltip text that wraps onto a second line inside its maximum width';

/**
 * Two rows of three adjacent detached triggers share one tooltip each: one row in the middle of the
 * page, one against its right edge. Each trigger's payload is a text of a different length.
 */
export const DetachedTriggersNearEdge: Story<BrnTooltip> = {
	notes: {
		try: 'Hover Save in the row at the right edge, then move straight to Bravo.',
		expect:
			'The tooltip shows the long text at its final size in the first frame, centred under the shift of the edge, with the same gap to the trigger and the arrow on Bravo in every frame.',
	},
	imports: [BrnTooltip],
	render: () => ({
		props: { centre: createBrnTooltipHandle<string>(), edge: createBrnTooltipHandle<string>() },
		template: `
    <div class='flex justify-center py-16'>
      <button id='centre-save' variant='outline' hlmTooltipTrigger [handle]='centre' payload='Save' delay='0' hlmBtn>Save</button>
      <button id='centre-bravo' variant='outline' hlmTooltipTrigger [handle]='centre' payload='${longTip}' delay='0' hlmBtn>Bravo</button>
      <button id='centre-charlie' variant='outline' hlmTooltipTrigger [handle]='centre' payload='Charlie medium text' delay='0' hlmBtn>Charlie</button>
    </div>
    <div class='flex justify-end py-16'>
      <button id='edge-save' variant='outline' hlmTooltipTrigger [handle]='edge' payload='Save' delay='0' hlmBtn>Save</button>
      <button id='edge-bravo' variant='outline' hlmTooltipTrigger [handle]='edge' payload='${longTip}' delay='0' hlmBtn>Bravo</button>
      <button id='edge-charlie' variant='outline' hlmTooltipTrigger [handle]='edge' payload='Charlie medium text' delay='0' hlmBtn>Charlie</button>
    </div>
    <ng-container brnTooltip [handle]='centre' sideOffset='4'>
      <hlm-tooltip-content id='centre-tooltip' *hlmTooltipPortal='let tip; handle: centre'>
        <span id='centre-text'>{{ tip.payload }}</span><hlm-tooltip-arrow id='centre-arrow' />
      </hlm-tooltip-content>
    </ng-container>
    <ng-container brnTooltip [handle]='edge' sideOffset='4'>
      <hlm-tooltip-content id='edge-tooltip' *hlmTooltipPortal='let tip; handle: edge'>
        <span id='edge-text'>{{ tip.payload }}</span><hlm-tooltip-arrow id='edge-arrow' />
      </hlm-tooltip-content>
    </ng-container>
    `,
	}),
};

/** A toolbar whose tooltips share one provider: after one tooltip, the next opens at once. */
export const Provider: Story<BrnTooltip> = {
	notes: {
		try: 'Hover Bold and wait for its tooltip, then move straight to Italic and Underline. Leave the toolbar, wait a second and hover Bold again.',
		expect:
			'The first tooltip waits 600 ms. While one is open, or within 400 ms after it closed, the next opens at once without its animation. After the pause, Bold waits 600 ms again.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-2 py-40' hlmTooltipProvider delay='600' timeout='400'>
      <ng-container hlmTooltip>
        <button id='bold-trigger' variant='outline' hlmTooltipTrigger hlmBtn>Bold</button>
        <hlm-tooltip-content id='bold-tooltip' *hlmTooltipPortal>Bold<hlm-tooltip-arrow /></hlm-tooltip-content>
      </ng-container>
      <ng-container hlmTooltip>
        <button id='italic-trigger' variant='outline' hlmTooltipTrigger hlmBtn>Italic</button>
        <hlm-tooltip-content id='italic-tooltip' *hlmTooltipPortal>Italic<hlm-tooltip-arrow /></hlm-tooltip-content>
      </ng-container>
      <ng-container hlmTooltip>
        <button id='underline-trigger' variant='outline' hlmTooltipTrigger hlmBtn>Underline</button>
        <hlm-tooltip-content id='underline-tooltip' *hlmTooltipPortal>Underline<hlm-tooltip-arrow /></hlm-tooltip-content>
      </ng-container>
    </div>
    `,
	}),
};

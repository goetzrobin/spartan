import { NgIcon } from '@ng-icons/core';
import { BrnPopover } from '@spartan-ng/brain/popover';
import { HlmButton } from '@spartan-ng/helm/button';

import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { argsToTemplate, type Meta, moduleMetadata, type StoryObj } from '@storybook/angular';

const meta: Meta<BrnPopover> = {
	title: 'Popover',
	component: BrnPopover,
	tags: ['autodocs'],
	args: {
		align: 'center',
		sideOffset: 4,
	},
	argTypes: {
		align: { control: 'select', options: ['start', 'center', 'end'] },
		sideOffset: { control: 'number' },
	},
	decorators: [
		moduleMetadata({
			imports: [HlmPopoverImports, HlmButton, HlmLabel, HlmInput, NgIcon],
		}),
	],
};

export default meta;
type Story = StoryObj<BrnPopover>;

export const Default: Story = {
	render: ({ ...args }) => ({
		props: { ...args, outsideClicks: 0 },
		template: `
	    <hlm-popover ${argsToTemplate(args)}>
	    <div class='flex flex-col items-center justify-center gap-4 py-80'>
	        <div class='flex items-center gap-4'>
	            <button id='edit-profile' variant='outline' hlmPopoverTrigger hlmBtn>Open Popover</button>
	            <button id='outside-action' variant='outline' hlmBtn (click)='outsideClicks = outsideClicks + 1'>Outside Action</button>
	        </div>
	        <p id='outside-click-count'>Outside clicks: {{ outsideClicks }}</p>
	    </div>
    <hlm-popover-content class='w-80 grid gap-4' *hlmPopoverPortal='let ctx'>
          <div class='space-y-2'>
            <h4 class='font-medium leading-none'>Dimensions</h4>
            <p class='text-sm text-muted-foreground'>
              Set the dimensions for the layer.
            </p>
          </div>
          <div class='grid gap-2'>
            <div class='items-center grid grid-cols-3 gap-4'>
              <label hlmLabel for='width'>Width</label>
              <input hlmInput
                id='width'
                [defaultValue]="'100%'"
                class='h-8 col-span-2'
              />
            </div>
            <div class='items-center grid grid-cols-3 gap-4'>
              <label hlmLabel for='maxWidth'>Max. width</label>
              <input hlmInput
                id='maxWidth'
                [defaultValue]="'300px'"
                class='h-8 col-span-2'
              />
            </div>
            <div class='items-center grid grid-cols-3 gap-4'>
              <label hlmLabel for='height'>Height</label>
              <input hlmInput
                id='height'
                [defaultValue]="'25px'"
                class='h-8 col-span-2'
              />
            </div>
            <div class='items-center grid grid-cols-3 gap-4'>
              <label hlmLabel for='maxHeight'>Max. height</label>
              <input hlmInput
                id='maxHeight'
                [defaultValue]="'none'"
                class='h-8 col-span-2'
              />
            </div>
          </div>
      </hlm-popover-content>
    </hlm-popover>
    `,
	}),
};

/**
 * Trigger pinned to the right edge with content wider than itself, inside a page tall
 * enough to scroll. Covers both positioning cases: the overlay has to be shifted back
 * into the viewport when it opens, and it has to keep following its trigger afterwards.
 */
export const NearViewportEdge: Story = {
	args: {
		align: 'start',
		sideOffset: 4,
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <hlm-popover ${argsToTemplate(args)}>
      <div class='flex justify-end py-[900px]'>
        <button id='edge-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Edge</button>
      </div>
      <hlm-popover-content class='w-80' *hlmPopoverPortal='let ctx'>
        <p id='edge-content' class='text-sm'>Content wider than its trigger.</p>
      </hlm-popover-content>
    </hlm-popover>
    `,
	}),
};

/**
 * `scrollStrategy` is declared by `BrnOverlay` but was not forwarded by the helm wrapper,
 * so an app could not opt out of the default reposition behaviour. Overlays that follow a
 * trigger scrolling under a sticky header end up drawn over it, and closing on scroll is
 * the usual way out.
 */
export const CloseOnScroll: Story = {
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <hlm-popover ${argsToTemplate(args)} scrollStrategy='close'>
      <div class='flex justify-center py-[900px]'>
        <button id='closing-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Closes on scroll</button>
      </div>
      <hlm-popover-content class='w-80' *hlmPopoverPortal='let ctx'>
        <p id='closing-content' class='text-sm'>Dismissed as soon as the page scrolls.</p>
      </hlm-popover-content>
    </hlm-popover>
    `,
	}),
};

/**
 * The trigger lives inside a container that scrolls on its own (a sheet body, a dialog with
 * `overflow: auto`, a scrolling layout column). The CDK only follows the document and
 * containers registered as `cdkScrollable`, so a panel anchored anywhere else used to stay
 * where it opened while the trigger moved away. `BrnOverlayService` now listens to the
 * anchor's scroll containers and repositions the panel, the way floating-ui's `autoUpdate`
 * does: scroll the box below and the content keeps its distance to the trigger.
 */
export const ScrollContainer: Story = {
	args: {
		align: 'center',
		sideOffset: 4,
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <div id='scroll-container' class='h-64 w-full overflow-y-auto rounded-md border'>
      <div class='h-[180px]'></div>
      <div class='flex justify-center'>
        <hlm-popover ${argsToTemplate(args)}>
          <button id='scroll-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Open Popover</button>
          <hlm-popover-content class='w-80' *hlmPopoverPortal='let ctx'>
            <p id='scroll-content' class='text-sm'>This panel follows its trigger while the container scrolls.</p>
          </hlm-popover-content>
        </hlm-popover>
      </div>
      <div class='h-[180px]'></div>
    </div>
    `,
	}),
};

/**
 * Compared with `popover-next--wide-centered-near-edge` (spartan-ng/spartan#1866). Centred
 * content wider than the room left at the edge should move inward and keep its width.
 */
export const WideCenteredNearEdge: Story = {
	args: {
		align: 'center',
		sideOffset: 4,
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <hlm-popover ${argsToTemplate(args)}>
      <div class='flex justify-end py-40 pr-2'>
        <button id='wide-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Pick dates</button>
      </div>
      <hlm-popover-content class='w-[560px] max-w-none' *hlmPopoverPortal='let ctx'>
        <p id='wide-content' class='text-sm'>A range picker is about this wide.</p>
      </hlm-popover-content>
    </hlm-popover>
    `,
	}),
};

/**
 * Compared with `popover-next--non-button-trigger` (spartan-ng/spartan#1781). The trigger is a
 * focusable card, not a button.
 */
export const NonButtonTrigger: Story = {
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <hlm-popover ${argsToTemplate(args)}>
      <div class='flex justify-center py-40'>
        <div id='card-trigger' tabindex='0' hlmPopoverTrigger class='rounded-md border p-4'>Ada Lovelace</div>
      </div>
      <hlm-popover-content class='w-64' *hlmPopoverPortal='let ctx'>
        <p id='card-content' class='text-sm'>Opened from a card.</p>
      </hlm-popover-content>
    </hlm-popover>
    `,
	}),
};

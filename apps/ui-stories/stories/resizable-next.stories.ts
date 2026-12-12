import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type BrnResizableGroup } from '@spartan-ng/brain/resizable-next';
import { HlmResizableGroup, HlmResizableImports } from '@spartan-ng/helm/resizable-next';
import { defineStories, type Story } from '../src/story';

@Component({
	selector: 'resizable-next-stacking',
	imports: [HlmResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="relative">
			<hlm-resizable-group
				id="stacking-group"
				class="h-25 min-h-25 w-full gap-2"
				(layoutChange)="changes.update((count) => count + 1)"
				(layoutChanged)="completions.update((count) => count + 1)"
			>
				<hlm-resizable-panel id="stacking-left"><div class="p-1">left</div></hlm-resizable-panel>
				<hlm-resizable-handle id="stacking-separator" class="min-w-2" />
				<hlm-resizable-panel id="stacking-center"><div class="p-1">center</div></hlm-resizable-panel>
				<hlm-resizable-panel id="stacking-right"><div class="p-1">right</div></hlm-resizable-panel>
			</hlm-resizable-group>
			<div class="absolute top-0 left-[30%] bg-red-600 p-2 text-white">blocker</div>
			<div class="absolute top-0 left-[65%] bg-red-600 p-2 text-white">blocker</div>
		</div>
		<p id="stacking-counts" class="mt-4 text-sm">layoutChange: {{ changes() }}, layoutChanged: {{ completions() }}</p>
	`,
})
class ResizableNextStacking {
	protected readonly changes = signal(0);
	protected readonly completions = signal(0);
}

export default defineStories<BrnResizableGroup>({
	title: 'Resizable Next',
	component: HlmResizableGroup,
	imports: [HlmResizableImports],
});

/** A horizontal group with a nested vertical group, as in the shadcn example. */
export const Default: Story<BrnResizableGroup> = {
	notes: {
		try: 'Drag each handle, then Tab to a handle and use the arrow keys, Home and End.',
		expect:
			'Panels resize with the pointer and with the keyboard (5% per arrow press). The cursor shows the resize direction and the panel stops at its minimum size.',
	},
	render: () => ({
		template: `
    <hlm-resizable-group id='outer' class='h-[200px] w-[500px] max-w-md rounded-lg border'>
      <hlm-resizable-panel id='one' minSize='20%'>
        <div class='flex h-full items-center justify-center p-6'><span class='font-semibold'>One</span></div>
      </hlm-resizable-panel>
      <hlm-resizable-handle id='outer-handle' />
      <hlm-resizable-panel id='two-three'>
        <hlm-resizable-group id='inner' orientation='vertical'>
          <hlm-resizable-panel id='two' defaultSize='25%'>
            <div class='flex h-full items-center justify-center p-6'><span class='font-semibold'>Two</span></div>
          </hlm-resizable-panel>
          <hlm-resizable-handle id='inner-handle' />
          <hlm-resizable-panel id='three'>
            <div class='flex h-full items-center justify-center p-6'><span class='font-semibold'>Three</span></div>
          </hlm-resizable-panel>
        </hlm-resizable-group>
      </hlm-resizable-panel>
    </hlm-resizable-group>
    `,
	}),
};

/** A handle with a grip, and a panel that collapses. */
export const WithHandle: Story<BrnResizableGroup> = {
	notes: {
		try: 'Drag the grip to the left edge, then focus the handle and press Enter twice.',
		expect: 'The sidebar collapses once it is dragged below half its minimum size; Enter collapses and expands it.',
	},
	render: () => ({
		template: `
    <hlm-resizable-group id='sidebar-group' class='min-h-[200px] max-w-md rounded-lg border md:min-w-[450px]'>
      <hlm-resizable-panel id='sidebar' defaultSize='25%' minSize='20%' collapsible>
        <div class='flex h-full items-center justify-center p-6'><span class='font-semibold'>Sidebar</span></div>
      </hlm-resizable-panel>
      <hlm-resizable-handle id='sidebar-handle' withHandle />
      <hlm-resizable-panel id='content'>
        <div class='flex h-full items-center justify-center p-6'><span class='font-semibold'>Content</span></div>
      </hlm-resizable-panel>
    </hlm-resizable-group>
    `,
	}),
};

/** A panel under an element with a higher stacking order. */
export const Overlap: Story<BrnResizableGroup> = {
	notes: {
		try: 'Press on the part of the handle under the red box and drag; then start a drag below the box and move up under it.',
		expect:
			'A press on the box does not resize. A drag that starts on the handle keeps resizing while the pointer is over the box.',
	},
	render: () => ({
		template: `
    <div class='relative'>
      <hlm-resizable-group id='overlap-group' class='h-[200px] w-[500px] rounded-lg border'>
        <hlm-resizable-panel id='overlap-left'><div class='p-6'>Left</div></hlm-resizable-panel>
        <hlm-resizable-handle id='overlap-handle' withHandle />
        <hlm-resizable-panel id='overlap-right'><div class='p-6'>Right</div></hlm-resizable-panel>
      </hlm-resizable-group>
      <div id='overlay' class='absolute top-0 left-[200px] z-10 h-[100px] w-[100px] bg-red-500/50'></div>
    </div>
    `,
	}),
};

/** A separator of a vertical group crossed by the separator of a horizontal group nested in it. */
export const Intersecting: Story<BrnResizableGroup> = {
	notes: {
		try: 'Press where the two handles cross and drag in every direction.',
		expect:
			'Both groups resize together. The cursor is move while both can move, and shows the direction that is left once a group reaches its limit.',
	},
	render: () => ({
		template: `
    <hlm-resizable-group id='intersecting-outer' orientation='vertical' class='h-[250px] gap-2'>
      <hlm-resizable-panel id='intersecting-top' minSize='25%'><div class='p-1'>top</div></hlm-resizable-panel>
      <hlm-resizable-handle id='intersecting-separator' class='min-h-2' />
      <hlm-resizable-panel id='intersecting-bottom' minSize='25%'>
        <div class='flex h-full w-full flex-col items-center justify-center p-1'>
          <hlm-resizable-group id='intersecting-inner' class='min-h-[250px] gap-2'>
            <hlm-resizable-panel id='intersecting-left' minSize='25%'><div class='p-1'>left</div></hlm-resizable-panel>
            <hlm-resizable-handle id='intersecting-inner-separator' class='min-w-2' />
            <hlm-resizable-panel id='intersecting-right' minSize='25%'><div class='p-1'>right</div></hlm-resizable-panel>
          </hlm-resizable-group>
        </div>
      </hlm-resizable-panel>
    </hlm-resizable-group>
    `,
	}),
};

/** Elements with a higher stacking order next to a separator and a panel boundary. */
export const Stacking: Story<BrnResizableGroup> = {
	notes: {
		try: 'Press on the lower end of the separator, below the red box, and drag; then do the same at the boundary between center and right.',
		expect: 'Each press next to (not under) a red box resizes; the layout counts go up by one per drag.',
	},
	render: () => ({
		template: `<resizable-next-stacking />`,
	}),
	imports: [ResizableNextStacking],
};

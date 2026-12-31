import { type BrnDrawer, BrnDrawerVirtualKeyboardProvider } from '@spartan-ng/brain/drawer-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmDrawer, HlmDrawerImports } from '@spartan-ng/helm/drawer-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnDrawer>({
	title: 'Drawer Next',
	component: HlmDrawer,
	imports: [HlmDrawerImports, HlmButton],
});

/** A drawer that slides up from the bottom edge, with a title, a description and a footer. */
export const Default: Story<BrnDrawer> = {
	notes: {
		try: 'Press Open drawer. Drag the handle at its top down a little and let go, then drag it down past the middle of the drawer and let go. On a touch screen, swipe anywhere on the drawer.',
		expect:
			'It slides up against the bottom edge over a backdrop. A short drag springs back. A drag past the middle, or a quick flick down, slides it away and focus returns to Open drawer. Escape, the backdrop and Cancel close it too.',
	},
	render: () => ({
		template: `
    <div class='flex h-[200vh] items-start justify-center py-40'>
      <ng-container hlmDrawer showSwipeHandle>
        <button id='open-drawer' variant='outline' hlmDrawerTrigger hlmBtn>Open drawer</button>
        <hlm-drawer-content id='goal-drawer' *hlmDrawerPortal>
          <hlm-drawer-header>
            <h3 hlmDrawerTitle>Move goal</h3>
            <p hlmDrawerDescription>Set your daily activity goal.</p>
          </hlm-drawer-header>
          <p id='goal-text' class='px-4 pb-8 text-center text-4xl font-bold'>350 kcal</p>
          <hlm-drawer-footer>
            <button id='submit' hlmBtn>Submit</button>
            <button id='cancel' variant='outline' hlmDrawerClose hlmBtn>Cancel</button>
          </hlm-drawer-footer>
        </hlm-drawer-content>
      </ng-container>
    </div>
    `,
	}),
};

/** One drawer per edge of the page; each is swiped away toward its edge. */
export const Directions: Story<BrnDrawer> = {
	notes: {
		try: 'Press down, up, left and right in turn; drag each drawer by its handle toward its edge, or close it with Escape.',
		expect:
			'Each drawer slides in from the edge its swipe direction points at: down from the bottom, up from the top, left and right from the sides. Top and bottom are as wide as the page, left and right as tall as the page.',
	},
	render: () => ({
		props: { directions: ['down', 'up', 'left', 'right'] },
		template: `
    <div class='flex flex-wrap justify-center gap-2 py-40'>
      @for (direction of directions; track direction) {
        <ng-container hlmDrawer showSwipeHandle [swipeDirection]='direction'>
          <button [id]="'open-' + direction" variant='outline' class='capitalize' hlmDrawerTrigger hlmBtn>{{ direction }}</button>
          <hlm-drawer-content [id]="'drawer-' + direction" *hlmDrawerPortal>
            <hlm-drawer-header>
              <h3 hlmDrawerTitle>Move goal</h3>
              <p hlmDrawerDescription>This drawer is swiped {{ direction }} to close.</p>
            </hlm-drawer-header>
            <hlm-drawer-footer>
              <button [id]="'close-' + direction" variant='outline' hlmDrawerClose hlmBtn>Close</button>
            </hlm-drawer-footer>
          </hlm-drawer-content>
        </ng-container>
      }
    </div>
    `,
	}),
};

/** A drawer that rests at two heights: a peek of 240 pixels and its full height. */
export const SnapPoints: Story<BrnDrawer> = {
	notes: {
		try: 'Press Open, drag the handle up, then down again, then down once more.',
		expect:
			'It opens showing 240 pixels. Dragging up settles it at its full height, dragging down settles it back at 240 pixels, and dragging down from there closes it.',
	},
	render: () => ({
		props: { snapPoints: ['240px', 1] },
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmDrawer showSwipeHandle [snapPoints]='snapPoints' #snapping='brnDrawer'>
        <button id='open-snapping' variant='outline' hlmDrawerTrigger hlmBtn>Open</button>
        <output id='active-snap-point' class='ms-4 self-center text-sm'>{{ snapping.activeSnapPoint() }}</output>
        <hlm-drawer-content id='snapping-drawer' *hlmDrawerPortal>
          <hlm-drawer-header>
            <h3 hlmDrawerTitle>Snap points</h3>
            <p hlmDrawerDescription>Drag to rest at 240 pixels or at the full height.</p>
          </hlm-drawer-header>
          <hlm-drawer-footer>
            <button id='close-snapping' variant='outline' hlmDrawerClose hlmBtn>Close</button>
          </hlm-drawer-footer>
        </hlm-drawer-content>
      </ng-container>
    </div>
    `,
	}),
};

/** An area along the bottom edge that opens the drawer when swiped up. */
export const SwipeArea: Story<BrnDrawer> = {
	notes: {
		try: 'Press on the shaded strip at the bottom of the page and drag up past the middle of the drawer, then let go. Drag up only a little and let go. Press outside the open drawer.',
		expect:
			'The drawer follows the drag up from the bottom edge. Past the middle, or with a quick flick, it stays open and the release does not close it; a short drag slides it back down. A press outside closes it.',
	},
	render: () => ({
		template: `
    <div class='flex h-[200vh] items-start justify-center py-40'>
      <ng-container hlmDrawer>
        <div id='swipe-area' hlmDrawerSwipeArea class='bg-muted fixed inset-x-0 bottom-0 h-10'></div>
        <hlm-drawer-content id='swipe-drawer' *hlmDrawerPortal>
          <hlm-drawer-header>
            <h3 hlmDrawerTitle>Swiped open</h3>
            <p hlmDrawerDescription>This drawer opened from the swipe area.</p>
          </hlm-drawer-header>
          <hlm-drawer-footer>
            <button id='close' variant='outline' hlmDrawerClose hlmBtn>Close</button>
          </hlm-drawer-footer>
        </hlm-drawer-content>
      </ng-container>
    </div>
    `,
	}),
};

/** A form drawer that keeps the focused field above the software keyboard on phones. */
export const VirtualKeyboard: Story<BrnDrawer> = {
	imports: [BrnDrawerVirtualKeyboardProvider],
	notes: {
		try: 'On a phone, press Open delivery details and tap Postal code, then Instructions, then Delivery note. Scroll the form while the keyboard is open.',
		expect:
			'Each tapped field opens the keyboard on the first tap and settles in the middle of the visible part of the form, above the keyboard. The note field at the bottom stays above the keyboard. Scrolling by hand is not pulled back.',
	},
	render: () => ({
		template: `
    <div class='flex h-[200vh] items-start justify-center py-40'>
      <ng-container hlmDrawer>
        <button id='open-keyboard-drawer' variant='outline' hlmDrawerTrigger hlmBtn>Open delivery details</button>
        <ng-container brnDrawerVirtualKeyboardProvider>
          <hlm-drawer-content id='keyboard-drawer' *hlmDrawerPortal>
            <hlm-drawer-header>
              <h3 hlmDrawerTitle>Delivery details</h3>
              <p hlmDrawerDescription>Where should the driver go?</p>
            </hlm-drawer-header>
            <div id='keyboard-form' class='grid max-h-[50vh] gap-3 overflow-y-auto px-4 pb-4'>
              <label class='grid gap-1 text-sm'>Name<input class='rounded-md border px-3 py-2' placeholder='Ada Lovelace' type='text' /></label>
              <label class='grid gap-1 text-sm'>Phone<input class='rounded-md border px-3 py-2' placeholder='+1 (555) 123-4567' type='tel' /></label>
              <label class='grid gap-1 text-sm'>Street address<input class='rounded-md border px-3 py-2' placeholder='12 Computing Way' type='text' /></label>
              <label class='grid gap-1 text-sm'>City<input class='rounded-md border px-3 py-2' placeholder='San Francisco' type='text' /></label>
              <label class='grid gap-1 text-sm'>Postal code<input id='postal-code' class='rounded-md border px-3 py-2' placeholder='94107' type='text' /></label>
              <label class='grid gap-1 text-sm'>Instructions<textarea class='rounded-md border px-3 py-2' placeholder='Gate code or drop-off spot'></textarea></label>
            </div>
            <hlm-drawer-footer class='pb-[calc(1rem+var(--drawer-keyboard-inset,0px))]'>
              <label class='grid gap-1 text-sm'>Delivery note<input id='delivery-note' class='rounded-md border px-3 py-2' placeholder='Add a note for the driver' type='text' /></label>
              <button id='keyboard-close' variant='outline' hlmDrawerClose hlmBtn>Done</button>
            </hlm-drawer-footer>
          </hlm-drawer-content>
        </ng-container>
      </ng-container>
    </div>
    `,
	}),
};

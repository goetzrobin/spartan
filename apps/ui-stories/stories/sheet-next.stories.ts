import { Component } from '@angular/core';
import type { BrnSide } from '@spartan-ng/brain/popover-next';
import { type BrnSheet, createBrnSheetHandle } from '@spartan-ng/brain/sheet-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { HlmInput } from '@spartan-ng/helm/input-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { HlmSheet, HlmSheetImports } from '@spartan-ng/helm/sheet-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnSheet>({
	title: 'Sheet Next',
	component: HlmSheet,
	imports: [HlmSheetImports, HlmDialogImports, HlmButton, HlmInput, HlmLabel],
});

/** A sheet that slides in from the right, with a title, a description, a field and a footer. */
export const Default: Story<BrnSheet> = {
	notes: {
		try: 'Press Edit profile, Tab around, then close it with Escape, the backdrop, the X or Close.',
		expect:
			'It slides in against the right edge, as tall as the page, over a backdrop, with focus on the Name field. Tab stays inside and the page does not scroll. Every way out slides it away and focus returns to Edit profile.',
	},
	render: () => ({
		template: `
    <div class='flex h-[200vh] items-start justify-center py-40'>
      <ng-container hlmSheet>
        <button id='edit-profile' variant='outline' hlmSheetTrigger hlmBtn>Edit profile</button>
        <hlm-sheet-content id='profile-sheet' *hlmSheetPortal>
          <hlm-sheet-header>
            <h3 hlmSheetTitle>Edit profile</h3>
            <p hlmSheetDescription>Make changes to your profile here. Click save when you're done.</p>
          </hlm-sheet-header>
          <div class='grid flex-1 auto-rows-min gap-3 px-4'>
            <label hlmLabel for='sheet-name'>Name</label>
            <input hlmInput id='sheet-name' value='Pedro Duarte' />
          </div>
          <hlm-sheet-footer>
            <button id='save' hlmBtn>Save changes</button>
            <button id='close' variant='outline' hlmSheetClose hlmBtn>Close</button>
          </hlm-sheet-footer>
        </hlm-sheet-content>
      </ng-container>
    </div>
    `,
	}),
};

/** One sheet per side of the page. */
export const Side: Story<BrnSheet> = {
	notes: {
		try: 'Press top, right, bottom and left in turn; close each with Escape.',
		expect:
			'Each sheet slides in from the edge its button names. Top and bottom are as wide as the page, left and right as tall as the page.',
	},
	render: () => ({
		props: { sides: ['top', 'right', 'bottom', 'left'] satisfies BrnSide[] },
		template: `
    <div class='flex flex-wrap justify-center gap-2 py-40'>
      @for (side of sides; track side) {
        <ng-container hlmSheet>
          <button [id]="'open-' + side" variant='outline' class='capitalize' hlmSheetTrigger hlmBtn>{{ side }}</button>
          <hlm-sheet-content [id]="'sheet-' + side" [side]='side' *hlmSheetPortal>
            <hlm-sheet-header>
              <h3 hlmSheetTitle>Edit profile</h3>
              <p hlmSheetDescription>This sheet is on the {{ side }}.</p>
            </hlm-sheet-header>
            <hlm-sheet-footer>
              <button [id]="'close-' + side" variant='outline' hlmSheetClose hlmBtn>Close</button>
            </hlm-sheet-footer>
          </hlm-sheet-content>
        </ng-container>
      }
    </div>
    `,
	}),
};

@Component({
	selector: 'sheet-next-trigger-side-story',
	imports: [HlmSheetImports, HlmButton],
	template: `
		<div class="flex justify-center gap-2">
			<button id="from-left" variant="outline" hlmSheetTrigger [handle]="sheet" payload="left" hlmBtn>
				From the left
			</button>
			<button id="from-bottom" variant="outline" hlmSheetTrigger [handle]="sheet" payload="bottom" hlmBtn>
				From the bottom
			</button>
		</div>
		<ng-container hlmSheet [handle]="sheet">
			<hlm-sheet-content
				id="payload-sheet"
				*hlmSheetPortal="let opened; handle: sheet"
				[side]="opened.payload ?? 'right'"
			>
				<hlm-sheet-header>
					<h3 hlmSheetTitle>One sheet, two triggers</h3>
					<p hlmSheetDescription>The trigger that opened it names the side in its payload.</p>
				</hlm-sheet-header>
			</hlm-sheet-content>
		</ng-container>
	`,
})
class SheetNextTriggerSideStory {
	protected readonly sheet = createBrnSheetHandle<BrnSide>();
}

/** Two triggers of one sheet; each names the side in its payload. This replaces the 1.x `side` of a trigger. */
export const TriggerSide: Story<BrnSheet> = {
	notes: {
		try: 'Press From the left, close the sheet, then press From the bottom.',
		expect: 'The same sheet opens against the left edge, then against the bottom edge.',
	},
	imports: [SheetNextTriggerSideStory],
	render: () => ({
		template: `<div class='py-40'><sheet-next-trigger-side-story /></div>`,
	}),
};

/** A sheet without the X in its corner. */
export const NoCloseButton: Story<BrnSheet> = {
	notes: {
		try: 'Press Open, then press Escape.',
		expect: 'The sheet has no X in its corner. Escape and the backdrop still close it.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmSheet>
        <button id='open-plain' variant='outline' hlmSheetTrigger hlmBtn>Open</button>
        <hlm-sheet-content id='plain-sheet' [showCloseButton]='false' *hlmSheetPortal>
          <hlm-sheet-header>
            <h3 hlmSheetTitle>No close button</h3>
            <p hlmSheetDescription>This sheet has no close button in its corner.</p>
          </hlm-sheet-header>
        </hlm-sheet-content>
      </ng-container>
    </div>
    `,
	}),
};

/** A sheet that pulses for as long as it is open, with a spinner inside. Animations that never end do not hold it open. */
export const InfiniteAnimation: Story<BrnSheet> = {
	notes: {
		try: 'Press Open, then press Close.',
		expect:
			'The sheet pulses and its spinner turns while it is open. Close slides it away and removes it, even though the pulse and the spinner never end.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmSheet>
        <button id='open-pulsing' variant='outline' hlmSheetTrigger hlmBtn>Open</button>
        <hlm-sheet-content id='pulsing-sheet' class='animate-pulse' *hlmSheetPortal>
          <hlm-sheet-header>
            <h3 hlmSheetTitle>Loading</h3>
            <p hlmSheetDescription>This sheet pulses while its content loads.</p>
          </hlm-sheet-header>
          <div class='flex justify-center px-4'>
            <div id='pulsing-spinner' class='size-6 animate-spin rounded-full border-2 border-current border-t-transparent'></div>
          </div>
          <hlm-sheet-footer>
            <button id='close-pulsing' variant='outline' hlmSheetClose hlmBtn>Close</button>
          </hlm-sheet-footer>
        </hlm-sheet-content>
      </ng-container>
    </div>
    `,
	}),
};

/** Sheets and dialogs opened from inside each other. Escape and the backdrop close the top one first. */
export const Nested: Story<BrnSheet> = {
	notes: {
		try: 'Press Open sheet, then Open bottom sheet or Open dialog inside it; press Escape twice. Then press Open dialog and Open sheet inside it.',
		expect:
			'The inner sheet uses its own side. Escape and the backdrop close one layer at a time, the top one first, and focus goes back to the button that opened it.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-2 py-40'>
      <ng-container hlmSheet>
        <button id='open-outer' variant='outline' hlmSheetTrigger hlmBtn>Open sheet</button>
        <hlm-sheet-content id='outer-sheet' side='left' *hlmSheetPortal>
          <hlm-sheet-header>
            <h3 hlmSheetTitle>Outer sheet</h3>
            <p hlmSheetDescription>Open a sheet or a dialog from here.</p>
          </hlm-sheet-header>
          <div class='flex flex-col gap-2 px-4'>
            <ng-container hlmSheet>
              <button id='open-inner' variant='outline' hlmSheetTrigger hlmBtn>Open bottom sheet</button>
              <hlm-sheet-content id='inner-sheet' side='bottom' *hlmSheetPortal>
                <hlm-sheet-header>
                  <h3 hlmSheetTitle>Inner sheet</h3>
                  <p hlmSheetDescription>A sheet inside a sheet.</p>
                </hlm-sheet-header>
              </hlm-sheet-content>
            </ng-container>
            <ng-container hlmDialog>
              <button id='open-dialog-over-sheet' variant='outline' hlmDialogTrigger hlmBtn>Open dialog</button>
              <hlm-dialog-content id='dialog-over-sheet' *hlmDialogPortal>
                <hlm-dialog-header>
                  <h3 hlmDialogTitle>Dialog over a sheet</h3>
                  <p hlmDialogDescription>A dialog opened from a sheet.</p>
                </hlm-dialog-header>
              </hlm-dialog-content>
            </ng-container>
          </div>
        </hlm-sheet-content>
      </ng-container>
      <ng-container hlmDialog>
        <button id='open-dialog' variant='outline' hlmDialogTrigger hlmBtn>Open dialog</button>
        <hlm-dialog-content id='lower-dialog' *hlmDialogPortal>
          <hlm-dialog-header>
            <h3 hlmDialogTitle>Dialog</h3>
            <p hlmDialogDescription>Open a sheet from here.</p>
          </hlm-dialog-header>
          <ng-container hlmSheet>
            <button id='open-sheet-over-dialog' variant='outline' hlmSheetTrigger hlmBtn>Open sheet</button>
            <hlm-sheet-content id='sheet-over-dialog' *hlmSheetPortal>
              <hlm-sheet-header>
                <h3 hlmSheetTitle>Sheet over a dialog</h3>
                <p hlmSheetDescription>A sheet opened from a dialog.</p>
              </hlm-sheet-header>
            </hlm-sheet-content>
          </ng-container>
        </hlm-dialog-content>
      </ng-container>
    </div>
    `,
	}),
};

/** In a right-to-left sheet the side stays a physical edge; only the X moves to the other corner. */
export const RightToLeft: Story<BrnSheet> = {
	notes: {
		try: 'Press each button.',
		expect:
			'The left sheet is against the left edge and the right sheet against the right edge, as in a left-to-right page. The X is in the top left corner.',
	},
	render: () => ({
		props: { sides: ['left', 'right'] satisfies BrnSide[] },
		template: `
    <div dir='rtl' class='flex justify-center gap-2 py-40'>
      @for (side of sides; track side) {
        <ng-container hlmSheet>
          <button [id]="'rtl-open-' + side" variant='outline' hlmSheetTrigger hlmBtn>{{ side }}</button>
          <hlm-sheet-content dir='rtl' [id]="'rtl-sheet-' + side" [side]='side' *hlmSheetPortal>
            <hlm-sheet-header>
              <h3 hlmSheetTitle>تعديل الملف الشخصي</h3>
              <p hlmSheetDescription>قم بإجراء تغييرات على ملفك الشخصي هنا.</p>
            </hlm-sheet-header>
          </hlm-sheet-content>
        </ng-container>
      }
    </div>
    `,
	}),
};

import type { BrnAlertDialog } from '@spartan-ng/brain/alert-dialog-next';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnAlertDialog>({
	title: 'Alert Dialog Next',
	component: HlmAlertDialog,
	imports: [HlmAlertDialogImports, HlmButton],
});

/** A confirmation the user has to answer. A press outside does not close it; Escape and Cancel do. */
export const Default: Story<BrnAlertDialog> = {
	notes: {
		try: 'Press Delete account, then press the dimmed page behind the dialog, then press Escape.',
		expect:
			'It opens centered with focus on Cancel. A press on the backdrop keeps it open and focus inside; Escape or Cancel closes it and focus goes back to Delete account.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmAlertDialog>
        <button id='delete-account' variant='outline' hlmAlertDialogTrigger hlmBtn>Delete account</button>
        <hlm-alert-dialog-content id='delete-dialog' *hlmAlertDialogPortal>
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>Are you absolutely sure?</h2>
            <p hlmAlertDialogDescription>
              This action cannot be undone. This will permanently delete your account and remove your data from our servers.
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button id='cancel' hlmAlertDialogCancel>Cancel</button>
            <button id='confirm' hlmAlertDialogAction>Delete account</button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </ng-container>
    </div>
    `,
	}),
};

/** The small size puts the two buttons side by side. */
export const Small: Story<BrnAlertDialog> = {
	notes: {
		try: 'Press Discard draft.',
		expect: 'The small alert dialog opens with Keep and Discard side by side; either one closes it.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmAlertDialog>
        <button id='discard-draft' variant='outline' hlmAlertDialogTrigger hlmBtn>Discard draft</button>
        <hlm-alert-dialog-content id='discard-dialog' size='sm' *hlmAlertDialogPortal>
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>Discard this draft?</h2>
            <p hlmAlertDialogDescription>Your changes will be lost.</p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button id='keep' hlmAlertDialogCancel>Keep</button>
            <button id='discard' variant='destructive' hlmAlertDialogAction>Discard</button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </ng-container>
    </div>
    `,
	}),
};

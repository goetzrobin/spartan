import { type BrnDialog } from '@spartan-ng/brain/dialog-next';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnDialog>({
	title: 'Dialog Next',
	component: HlmDialog,
	imports: [HlmDialogImports, HlmButton, HlmInput, HlmLabel],
});

/** A modal dialog with a title, a description, a field and a footer. */
export const Default: Story<BrnDialog> = {
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <hlm-dialog>
        <button id='edit-profile' variant='outline' hlmDialogTrigger hlmBtn>Edit profile</button>
        <hlm-dialog-content id='profile-dialog' class='sm:max-w-sm' *hlmDialogPortal>
          <hlm-dialog-header>
            <h3 hlmDialogTitle>Edit profile</h3>
            <p hlmDialogDescription>Make changes to your profile here. Click save when you're done.</p>
          </hlm-dialog-header>
          <div class='grid gap-3'>
            <label hlmLabel for='profile-name'>Name</label>
            <input hlmInput id='profile-name' value='Pedro Duarte' />
          </div>
          <hlm-dialog-footer>
            <button id='cancel' variant='outline' hlmDialogClose hlmBtn>Cancel</button>
            <button id='save' hlmDialogClose hlmBtn>Save changes</button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </div>
    `,
	}),
};

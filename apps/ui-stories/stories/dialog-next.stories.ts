import { Component } from '@angular/core';
import { type BrnDialog, createBrnDialogHandle } from '@spartan-ng/brain/dialog-next';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmContextMenuImports } from '@spartan-ng/helm/context-menu';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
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

/** A dialog opened from inside another dialog. Escape and the backdrop close the inner one first. */
export const NestedDialog: Story<BrnDialog> = {
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <hlm-dialog>
        <button id='open-first' variant='outline' hlmDialogTrigger hlmBtn>Open dialog</button>
        <hlm-dialog-content id='first-dialog' class='sm:max-w-md' *hlmDialogPortal>
          <hlm-dialog-header>
            <h3 hlmDialogTitle>First dialog</h3>
            <p hlmDialogDescription>This dialog opens another one.</p>
          </hlm-dialog-header>
          <hlm-dialog-footer>
            <hlm-dialog>
              <button id='open-nested' hlmDialogTrigger hlmBtn>Open nested dialog</button>
              <hlm-dialog-content id='nested-dialog' class='sm:max-w-xs' *hlmDialogPortal>
                <hlm-dialog-header>
                  <h3 hlmDialogTitle>Nested dialog</h3>
                  <p hlmDialogDescription>Closing this one leaves the first dialog open.</p>
                </hlm-dialog-header>
                <hlm-dialog-footer>
                  <button id='close-nested' hlmDialogClose hlmBtn>Close nested dialog</button>
                </hlm-dialog-footer>
              </hlm-dialog-content>
            </hlm-dialog>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </div>
    `,
	}),
};

@Component({
	selector: 'dialog-next-context-menu-story',
	imports: [HlmButton, HlmContextMenuImports, HlmDialogImports, HlmDropdownMenuImports],
	template: `
		<div
			id="context-area"
			[hlmContextMenuTrigger]="menu"
			class="border-border flex h-[150px] w-[300px] items-center justify-center rounded-md border border-dashed text-sm"
		>
			Right click here
		</div>

		<ng-template #menu>
			<hlm-dropdown-menu class="w-64">
				<hlm-dropdown-menu-group>
					<button inset hlmDropdownMenuItem>Save</button>
					<button id="print-item" inset hlmDropdownMenuItem hlmDialogTrigger [handle]="print">Print</button>
				</hlm-dropdown-menu-group>
			</hlm-dropdown-menu>
		</ng-template>

		<hlm-dialog [handle]="print">
			<hlm-dialog-content id="print-dialog" class="sm:max-w-[425px]" *hlmDialogPortal>
				<hlm-dialog-header>
					<h3 hlmDialogTitle>Print this page</h3>
					<p hlmDialogDescription>Are you sure you want to print this page? Only print if absolutely necessary.</p>
				</hlm-dialog-header>
				<hlm-dialog-footer>
					<button id="print-cancel" variant="ghost" hlmDialogClose hlmBtn>Cancel</button>
					<button hlmBtn>Print</button>
				</hlm-dialog-footer>
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
class DialogNextContextMenuStory {
	protected readonly print = createBrnDialogHandle();
}

/** A menu item opens the dialog. The item is gone once the menu closes, and the dialog stays open. */
export const ContextMenu: Story<BrnDialog> = {
	imports: [DialogNextContextMenuStory],
	render: () => ({
		template: `<div class='flex justify-center py-40'><dialog-next-context-menu-story /></div>`,
	}),
};

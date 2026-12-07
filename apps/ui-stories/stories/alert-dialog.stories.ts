import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmAlertDialog>({
	title: 'Alert Dialog',
	component: HlmAlertDialog,
	args: {},
	imports: [HlmAlertDialogImports, HlmButton],
});

export const Default: Story<HlmAlertDialog> = {
	render: () => ({
		template: `
    <ng-container hlmAlertDialog>
      <button id="delete-account" variant="outline" hlmAlertDialogTrigger hlmBtn>Delete Account</button>
      <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
           <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>Are you absolutely sure?</h2>
            <p hlmAlertDialogDescription>
            This action cannot be undone. This will permanently delete your
            account and remove your data from our servers.
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button hlmAlertDialogCancel (click)="ctx.close()">Cancel</button>
            <button hlmAlertDialogAction type="submit">Delete account</button>
          </hlm-alert-dialog-footer>
      </hlm-alert-dialog-content>
    </ng-container>
    `,
	}),
};

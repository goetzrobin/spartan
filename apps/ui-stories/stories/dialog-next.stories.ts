import { Component, inject, signal } from '@angular/core';
import { type BrnDialog, createBrnDialogHandle, injectBrnDialogContext } from '@spartan-ng/brain/dialog-next';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmContextMenuImports } from '@spartan-ng/helm/context-menu';
import { HlmDialog, HlmDialogImports, HlmDialogService } from '@spartan-ng/helm/dialog-next';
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
	notes: {
		try: 'Press Edit profile, Tab around, then close it with Escape, the backdrop, Cancel or Save.',
		expect:
			'It opens centered over a backdrop, labelled by its title, with focus on the Name field. Tab stays inside. Every way out closes it and focus returns to Edit profile.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmDialog>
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
      </ng-container>
    </div>
    `,
	}),
};

/** A dialog opened from inside another dialog. Escape and the backdrop close the inner one first. */
export const NestedDialog: Story<BrnDialog> = {
	notes: {
		try: 'Press Open dialog, then Open nested dialog, then press Escape or the backdrop.',
		expect:
			'The nested dialog opens on top and the first goes out of reach. Escape and the backdrop close one dialog at a time, the top one first.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmDialog>
        <button id='open-first' variant='outline' hlmDialogTrigger hlmBtn>Open dialog</button>
        <hlm-dialog-content id='first-dialog' class='sm:max-w-md' *hlmDialogPortal>
          <hlm-dialog-header>
            <h3 hlmDialogTitle>First dialog</h3>
            <p hlmDialogDescription>This dialog opens another one.</p>
          </hlm-dialog-header>
          <hlm-dialog-footer>
            <ng-container hlmDialog>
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
            </ng-container>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </ng-container>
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

		<ng-container hlmDialog [handle]="print">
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
		</ng-container>
	`,
})
class DialogNextContextMenuStory {
	protected readonly print = createBrnDialogHandle();
}

/** A menu item opens the dialog. The item is gone once the menu closes, and the dialog stays open. */
export const ContextMenu: Story<BrnDialog> = {
	notes: {
		try: 'Right click the dashed area and choose Print.',
		expect: 'The menu closes and its item is gone, but the Print dialog it opened stays open. Cancel closes it.',
	},
	imports: [DialogNextContextMenuStory],
	render: () => ({
		template: `<div class='flex justify-center py-40'><dialog-next-context-menu-story /></div>`,
	}),
};

interface StoryUser {
	name: string;
	email: string;
}

@Component({
	selector: 'dialog-next-select-user',
	imports: [HlmDialogImports, HlmButton],
	host: { class: 'flex flex-col gap-4' },
	template: `
		<hlm-dialog-header>
			<h3 hlmDialogTitle>Select user</h3>
			<p hlmDialogDescription>Click a user to select them.</p>
		</hlm-dialog-header>
		<div class="grid gap-2">
			@for (user of context.users; track user.email) {
				<button variant="outline" class="justify-between" hlmBtn (click)="context.close(user)">
					<span>{{ user.name }}</span>
					<span class="text-muted-foreground">{{ user.email }}</span>
				</button>
			}
		</div>
		<hlm-dialog-footer>
			<button id="confirm-first" variant="ghost" hlmBtn (click)="confirmFirst()">Confirm the first user</button>
		</hlm-dialog-footer>
	`,
})
class DialogNextSelectUser {
	private readonly _dialogs = inject(HlmDialogService);
	protected readonly context = injectBrnDialogContext<{ users: StoryUser[] }>();

	protected confirmFirst(): void {
		this._dialogs.open(DialogNextSelectUser, {
			context: { users: this.context.users.slice(0, 1) },
			contentClass: 'sm:max-w-sm',
		});
	}
}

@Component({
	selector: 'dialog-next-service-story',
	imports: [HlmButton],
	template: `
		<div class="flex flex-col items-center gap-4">
			<div class="flex gap-2">
				<button id="select-user" hlmBtn (click)="open()">Select user</button>
				<button id="select-team" variant="outline" hlmBtn (click)="open(false)">Select team (no close button)</button>
			</div>
			<p id="selected" class="text-sm">Selected: {{ selected() }}</p>
		</div>
	`,
})
class DialogNextServiceStory {
	private readonly _dialogs = inject(HlmDialogService);
	protected readonly selected = signal('nobody');

	protected open(showCloseButton = true): void {
		const users: StoryUser[] = [
			{ name: 'Helena Chambers', email: 'helena@example.com' },
			{ name: 'Josie Crane', email: 'josie@example.com' },
			{ name: 'Lou Hartman', email: 'lou@example.com' },
		];
		this._dialogs
			.open<StoryUser, { users: StoryUser[] }>(DialogNextSelectUser, {
				context: { users },
				contentClass: 'sm:max-w-lg',
				showCloseButton,
			})
			.closed$.subscribe((user) => this.selected.set(user?.name ?? 'nobody'));
	}
}

/** A component opened in a dialog from code. The dialog hands back the user that was picked. */
export const DynamicComponent: Story<BrnDialog> = {
	notes: {
		try: 'Press Select user and pick a user. Then try Select team, and Confirm the first user inside the dialog.',
		expect:
			'The dialog is opened from code and closes with the picked user, shown under Selected. Select team has no close button. A dialog opened from inside it closes first.',
	},
	imports: [DialogNextServiceStory],
	render: () => ({
		template: `<div class='flex justify-center py-40'><dialog-next-service-story /></div>`,
	}),
};

import { Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { BrnDialogRef, injectBrnDialogContext, provideBrnDialogDefaultOptions } from '@spartan-ng/brain/dialog';
import { HlmButton, HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmContextMenuImports } from '@spartan-ng/helm/context-menu';
import { HlmDialog, HlmDialogImports, HlmDialogService } from '@spartan-ng/helm/dialog';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmDialog>({
	title: 'Dialog',
	component: HlmDialog,
	imports: [HlmDialogImports, HlmLabel, HlmButton, HlmInput, NgIcon],
});

export const Default: Story<HlmDialog> = {
	render: () => ({
		template: `
    <ng-container hlmDialog>
    <button id='edit-profile' hlmDialogTrigger hlmBtn>Edit Profile</button>
    <hlm-dialog-content class='sm:max-w-[425px]' *hlmDialogPortal='let ctx'>
         <hlm-dialog-header>
          <h3 hlmDialogTitle>Edit profile</h3>
          <p hlmDialogDescription>
            Make changes to your profile here. Click save when you're done.
          </p>
        </hlm-dialog-header>
        <div class='py-4 grid gap-4'>
          <div class='items-center grid grid-cols-4 gap-4'>
            <label hlmLabel for='name' class='text-right'>
              Name
            </label>
            <input hlmInput id='name' value='Pedro Duarte' class='col-span-3' />
          </div>
          <div class='items-center grid grid-cols-4 gap-4'>
            <label hlmLabel for='username' class='text-right'>
              Username
            </label>
            <input hlmInput id='username' value='@peduarte' class='col-span-3' />
          </div>
        </div>
        <hlm-dialog-footer>
          <button hlmBtn type='submit'>Save changes</button>
        </hlm-dialog-footer>
    </hlm-dialog-content>
    </ng-container>
    `,
	}),
};

@Component({
	selector: 'nested-dialog-story',
	imports: [HlmDialogImports, HlmButtonImports],
	template: `
		<ng-container hlmDialog>
			<button hlmDialogTrigger hlmBtn>Open Dialog</button>
			<hlm-dialog-content *hlmDialogPortal>
				<hlm-dialog-header>
					<h3 hlmDialogTitle>First dialog</h3>
					<p hlmDialogDescription>Click the button below to open a nested dialog.</p>
				</hlm-dialog-header>

				<ng-container hlmDialog>
					<button hlmDialogTrigger hlmBtn class="w-full">Open Nested Dialog</button>
					<hlm-dialog-content *hlmDialogPortal="let ctx">
						<hlm-dialog-header>
							<h3 hlmDialogTitle>Nested dialog</h3>
							<p hlmDialogDescription>I am a nested dialog!</p>
						</hlm-dialog-header>

						<button hlmBtn (click)="ctx.close()">Close Nested Dialog</button>
					</hlm-dialog-content>
				</ng-container>
			</hlm-dialog-content>
		</ng-container>
	`,
})
class NestedDialogStory {}

export const NestedDialog: Story<HlmDialog> = {
	imports: [NestedDialogStory],
	render: () => ({
		template: '<nested-dialog-story />',
	}),
};

@Component({
	selector: 'dialog-context-menu-story',
	imports: [HlmButtonImports, HlmContextMenuImports, HlmDialogImports, HlmDropdownMenuImports],
	template: `
		<div
			[hlmContextMenuTrigger]="menu"
			class="border-border flex h-[150px] w-[300px] items-center justify-center rounded-md border border-dashed text-sm"
		>
			Right click here
		</div>

		<ng-template #menu>
			<hlm-dropdown-menu class="w-64">
				<hlm-dropdown-menu-group>
					<button inset hlmDropdownMenuItem>
						Save
						<hlm-dropdown-menu-shortcut>Cmd+S</hlm-dropdown-menu-shortcut>
					</button>

					<button disabled inset hlmDropdownMenuItem>
						Archive
						<hlm-dropdown-menu-shortcut>Cmd+A</hlm-dropdown-menu-shortcut>
					</button>

					<button hlmDropdownMenuItem inset="true" [hlmDialogTriggerFor]="dialog">
						Print
						<hlm-dropdown-menu-shortcut>Cmd+P</hlm-dropdown-menu-shortcut>
					</button>
				</hlm-dropdown-menu-group>
			</hlm-dropdown-menu>
		</ng-template>

		<ng-container hlmDialog #dialog="hlmDialog">
			<hlm-dialog-content class="sm:max-w-[425px]" *hlmDialogPortal="let ctx">
				<hlm-dialog-header>
					<h3 hlmDialogTitle>Print this page</h3>
					<p hlmDialogDescription>Are you sure you want to print this page? Only print if absolutely necessary.</p>
				</hlm-dialog-header>
				<hlm-dialog-footer>
					<button hlmBtn variant="ghost" (click)="ctx.close()">Cancel</button>
					<button hlmBtn>Print</button>
				</hlm-dialog-footer>
			</hlm-dialog-content>
		</ng-container>
	`,
})
class DialogContextMenuStory {}

export const ContextMenu: Story<HlmDialog> = {
	imports: [DialogContextMenuStory],
	render: () => ({
		template: '<dialog-context-menu-story />',
	}),
};

type ExampleUser = {
	name: string;
	email: string;
	phone: string;
};

@Component({
	selector: 'dialog-dynamic-component-story',
	imports: [HlmButton],
	template: `
		<button hlmBtn (click)="openDynamicComponent()">Select User</button>
		<button hlmBtn (click)="openDynamicComponent(false)">Select Team (Dialog without close btn)</button>
	`,
})
class DialogDynamicStory {
	private readonly _hlmDialogService = inject(HlmDialogService);

	private readonly _users: ExampleUser[] = [
		{
			name: 'Helena Chambers',
			email: 'helenachambers@chorizon.com',
			phone: '+1 (812) 588-3759',
		},
		{
			name: 'Josie Crane',
			email: 'josiecrane@hinway.com',
			phone: '+1 (884) 523-3324',
		},
		{
			name: 'Lou Hartman',
			email: 'louhartman@optyk.com',
			phone: '+1 (912) 479-3998',
		},
		{
			name: 'Lydia Zimmerman',
			email: 'lydiazimmerman@ultrasure.com',
			phone: '+1 (944) 511-2111',
		},
	];

	public openDynamicComponent(showCloseButton = true) {
		const dialogRef = this._hlmDialogService.open(SelectUser, {
			context: {
				users: this._users,
			},
			contentClass: 'sm:!max-w-[750px]',
			showCloseButton,
		});

		dialogRef.closed$.subscribe((user) => {
			if (user) {
				console.log('Selected user:', user);
			}
		});
	}
}

@Component({
	selector: 'dynamic-content',
	imports: [HlmDialogImports, HlmTableImports],
	providers: [provideIcons({ lucideCheck })],
	template: `
		<hlm-dialog-header>
			<h3 hlmDialogTitle>Select user</h3>
			<p hlmDialogDescription>Click a row to select a user.</p>
		</hlm-dialog-header>

		<table hlmTable>
			<tr hlmTr>
				<th hlmTh>Name</th>
				<th hlmTh>Email</th>
				<th hlmTh>Phone</th>
			</tr>
			@for (user of users; track user.name) {
				<tr hlmTr (click)="selectUser(user)" class="cursor-pointer">
					<td hlmTd truncate class="font-medium">{{ user.name }}</td>
					<td hlmTd>{{ user.email }}</td>
					<td hlmTd>{{ user.phone }}</td>
				</tr>
			}
		</table>
	`,
	host: {
		class: 'flex flex-col gap-4',
	},
})
class SelectUser {
	private readonly _hlmDialogService = inject(HlmDialogService);
	private readonly _dialogContext = injectBrnDialogContext<{ users: ExampleUser[] }>();

	protected readonly users = this._dialogContext.users;

	public selectUser(user: ExampleUser) {
		this._hlmDialogService.open(SelectUser, { context: { users: [user] }, contentClass: 'sm:!max-w-[750px]' });
	}
}

export const DynamicComponent: Story<HlmDialog> = {
	imports: [DialogDynamicStory],
	render: () => ({
		template: '<dialog-dynamic-component-story />',
	}),
};

export const DynamicComponentWithDefaultOptions: Story<HlmDialog> = {
	imports: [DialogDynamicStory],
	routeProviders: [provideBrnDialogDefaultOptions({ hasBackdrop: false })],
	render: () => ({
		template: '<dialog-dynamic-component-story />',
	}),
};

@Component({
	selector: 'nested-dialog-dynamic-first',
	imports: [HlmButtonImports, HlmDialogImports],
	template: `
		<hlm-dialog-header>
			<h3 hlmDialogTitle>First dialog</h3>
			<p hlmDialogDescription>Click the button below to open a nested dialog.</p>
		</hlm-dialog-header>

		<button hlmBtn (click)="openNestedDialog()">Open Nested Dialog</button>
	`,
	host: {
		class: 'flex flex-col gap-4',
	},
})
class NestedDialogDynamicFirst {
	private readonly _hlmDialogService = inject(HlmDialogService);

	public openNestedDialog() {
		this._hlmDialogService.open(NestedDialogDynamicNested);
	}
}

@Component({
	selector: 'nested-dialog-dynamic-nested',
	imports: [HlmButtonImports, HlmDialogImports],
	template: `
		<hlm-dialog-header>
			<h3 hlmDialogTitle>Nested dialog</h3>
			<p hlmDialogDescription>I am a nested dialog!</p>
		</hlm-dialog-header>

		<button hlmBtn (click)="close()">Close Nested Dialog</button>
	`,
	host: {
		class: 'flex flex-col gap-4',
	},
})
class NestedDialogDynamicNested {
	private readonly _brnDialogRef = inject(BrnDialogRef);

	public close() {
		this._brnDialogRef.close();
	}
}

@Component({
	selector: 'nested-dialog-dynamic-content-story',
	imports: [HlmButton],
	template: `
		<button hlmBtn (click)="openDialog()">Open Dialog</button>
	`,
})
class NestedDialogDynamicStory {
	private readonly _hlmDialogService = inject(HlmDialogService);

	public openDialog() {
		this._hlmDialogService.open(NestedDialogDynamicFirst);
	}
}

export const NestedDynamicComponent: Story<HlmDialog> = {
	imports: [NestedDialogDynamicStory],
	render: () => ({
		template: '<nested-dialog-dynamic-content-story />',
	}),
};

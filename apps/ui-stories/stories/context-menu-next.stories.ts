import { type BrnContextMenu } from '@spartan-ng/brain/context-menu-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmContextMenu, HlmContextMenuImports } from '@spartan-ng/helm/context-menu-next';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnContextMenu>({
	title: 'Context Menu Next',
	component: HlmContextMenu,
	imports: [HlmContextMenuImports, HlmDialogImports, HlmButton],
});

/** An area that opens a menu at the pointer on right click, with a label, a shortcut, a disabled item and a destructive item. */
export const Default: Story<BrnContextMenu> = {
	notes: {
		try: 'Right click inside the dashed area, then right click again at another spot. Left click the area too.',
		expect:
			'The menu opens at the pointer with no item highlighted and jumps to the second point. A left click opens nothing. Arrow keys, typing and Enter work as in a dropdown menu; Escape, an item or a press outside closes it.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-4 py-40'>
      <ng-container hlmContextMenu>
        <div id='account' class='flex h-36 w-72 items-center justify-center rounded-md border border-dashed text-sm' hlmContextMenuTrigger>Right click here</div>
        <hlm-context-menu-content id='account-menu' class='w-56' *hlmContextMenuPortal>
          <hlm-context-menu-group>
            <hlm-context-menu-label>My account</hlm-context-menu-label>
            <button id='profile' hlmContextMenuItem>Profile <hlm-context-menu-shortcut>⇧⌘P</hlm-context-menu-shortcut></button>
            <button id='billing' hlmContextMenuItem>Billing</button>
            <button id='settings' hlmContextMenuItem>Settings</button>
          </hlm-context-menu-group>
          <hlm-context-menu-separator />
          <button id='api' hlmContextMenuItem disabled>API</button>
          <button id='logout' hlmContextMenuItem variant='destructive'>Log out</button>
        </hlm-context-menu-content>
      </ng-container>
      <button id='after' variant='ghost' hlmBtn>After</button>
    </div>
    `,
	}),
};

/** Checkbox items keep the menu open and toggle. Radio items pick one value of their group. */
export const CheckboxAndRadio: Story<BrnContextMenu> = {
	notes: {
		try: 'Right click the area, then toggle Status bar and pick another panel position.',
		expect: 'Checkbox and radio items change their check mark and the menu stays open. Activity bar is disabled.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmContextMenu>
        <div id='view' class='flex h-36 w-72 items-center justify-center rounded-md border border-dashed text-sm' hlmContextMenuTrigger>Right click here</div>
        <hlm-context-menu-content id='view-menu' class='w-56' *hlmContextMenuPortal>
          <hlm-context-menu-group>
            <hlm-context-menu-label>Appearance</hlm-context-menu-label>
            <button id='status-bar' hlmContextMenuCheckboxItem defaultChecked>Status bar <hlm-context-menu-checkbox-item-indicator /></button>
            <button id='activity-bar' hlmContextMenuCheckboxItem disabled>Activity bar <hlm-context-menu-checkbox-item-indicator /></button>
            <button id='panel' hlmContextMenuCheckboxItem>Panel <hlm-context-menu-checkbox-item-indicator /></button>
          </hlm-context-menu-group>
          <hlm-context-menu-separator />
          <hlm-context-menu-radio-group defaultValue='bottom'>
            <hlm-context-menu-label>Panel position</hlm-context-menu-label>
            <button id='position-top' hlmContextMenuRadioItem value='top'>Top <hlm-context-menu-radio-item-indicator /></button>
            <button id='position-bottom' hlmContextMenuRadioItem value='bottom'>Bottom <hlm-context-menu-radio-item-indicator /></button>
            <button id='position-right' hlmContextMenuRadioItem value='right'>Right <hlm-context-menu-radio-item-indicator /></button>
          </hlm-context-menu-radio-group>
        </hlm-context-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

const inviteSubmenu = `
          <ng-container hlmContextMenuSub>
            <button id='invite' hlmContextMenuSubTrigger>Invite users <hlm-context-menu-sub-trigger-indicator /></button>
            <hlm-context-menu-sub-content id='invite-menu' *hlmContextMenuPortal>
              <button id='email' hlmContextMenuItem>Email</button>
              <button id='message' hlmContextMenuItem>Message</button>
              <button id='link' hlmContextMenuItem>Copy link</button>
            </hlm-context-menu-sub-content>
          </ng-container>`;

/** An item that opens a second menu beside it, on hover, on click or with the arrow key. */
export const Submenu: Story<BrnContextMenu> = {
	notes: {
		try: 'Right click the area and rest the pointer on Invite users, then click Email.',
		expect: 'The submenu opens beside its item on hover; an item in it closes the whole menu.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmContextMenu>
        <div id='team' class='flex h-36 w-72 items-center justify-center rounded-md border border-dashed text-sm' hlmContextMenuTrigger>Right click here</div>
        <hlm-context-menu-content id='team-menu' class='w-56' *hlmContextMenuPortal>
          <button id='members' hlmContextMenuItem>Members</button>
          ${inviteSubmenu}
          <button id='new-team' hlmContextMenuItem>New team</button>
        </hlm-context-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

/** A submenu inside a submenu. */
export const NestedSubmenus: Story<BrnContextMenu> = {
	notes: {
		try: 'Right click the area, open the submenus with ArrowRight down to the third level, then press Escape a few times.',
		expect: 'The arrow keys walk three levels; each Escape closes one level at a time.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmContextMenu>
        <div id='file' class='flex h-36 w-72 items-center justify-center rounded-md border border-dashed text-sm' hlmContextMenuTrigger>Right click here</div>
        <hlm-context-menu-content id='file-menu' class='w-48' *hlmContextMenuPortal>
          <button id='new-file' hlmContextMenuItem>New file</button>
          <ng-container hlmContextMenuSub>
            <button id='share' hlmContextMenuSubTrigger>Share <hlm-context-menu-sub-trigger-indicator /></button>
            <hlm-context-menu-sub-content id='share-menu' class='w-40' *hlmContextMenuPortal>
              <button id='share-link' hlmContextMenuItem>Copy link</button>
              <ng-container hlmContextMenuSub>
                <button id='export' hlmContextMenuSubTrigger>Export as <hlm-context-menu-sub-trigger-indicator /></button>
                <hlm-context-menu-sub-content id='export-menu' class='w-32' *hlmContextMenuPortal>
                  <button id='export-pdf' hlmContextMenuItem>PDF</button>
                  <button id='export-png' hlmContextMenuItem>PNG</button>
                </hlm-context-menu-sub-content>
              </ng-container>
              <button id='share-mail' hlmContextMenuItem>Send by mail</button>
            </hlm-context-menu-sub-content>
          </ng-container>
          <button id='print' hlmContextMenuItem>Print</button>
        </hlm-context-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

/** In a right-to-left page the submenu opens to the left and the arrow keys swap. */
export const RightToLeft: Story<BrnContextMenu> = {
	notes: {
		try: 'Right click the area and open the submenu with ArrowLeft.',
		expect: 'In this right-to-left page the submenu opens to the left of its item, and ArrowRight closes it.',
	},
	render: () => ({
		template: `
    <div dir='rtl' class='flex justify-center py-40'>
      <ng-container hlmContextMenu>
        <div id='rtl-trigger' class='flex h-36 w-72 items-center justify-center rounded-md border border-dashed text-sm' hlmContextMenuTrigger>Right click here</div>
        <hlm-context-menu-content id='rtl-menu' class='w-56' *hlmContextMenuPortal>
          <button id='rtl-members' hlmContextMenuItem>الأعضاء</button>
          <ng-container hlmContextMenuSub>
            <button id='rtl-invite' hlmContextMenuSubTrigger>دعوة <hlm-context-menu-sub-trigger-indicator /></button>
            <hlm-context-menu-sub-content id='rtl-invite-menu' class='w-40' *hlmContextMenuPortal>
              <button id='rtl-email' hlmContextMenuItem>بريد</button>
              <button id='rtl-message' hlmContextMenuItem>رسالة</button>
            </hlm-context-menu-sub-content>
          </ng-container>
        </hlm-context-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

/** A menu opened from inside a modal dialog. Right click the area. Escape closes the menu first, then the dialog. */
export const InDialog: Story<BrnContextMenu> = {
	notes: {
		try: 'Press Open dialog, right click the area inside it, then press Escape twice.',
		expect:
			'The menu opens at the pointer inside the dialog. The first Escape closes only the menu, the second closes the dialog.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmDialog>
        <button id='open-dialog' variant='outline' hlmDialogTrigger hlmBtn>Open dialog</button>
        <hlm-dialog-content id='dialog' class='sm:max-w-sm' *hlmDialogPortal>
          <hlm-dialog-header>
            <h3 hlmDialogTitle>Team</h3>
            <p hlmDialogDescription>Pick an action for this team.</p>
          </hlm-dialog-header>
          <ng-container hlmContextMenu>
            <div id='dialog-trigger' class='flex h-36 w-72 items-center justify-center rounded-md border border-dashed text-sm' hlmContextMenuTrigger>Right click here</div>
            <hlm-context-menu-content id='dialog-menu' class='w-48' *hlmContextMenuPortal>
              <button id='rename' hlmContextMenuItem>Rename</button>
              <button id='archive' hlmContextMenuItem>Archive</button>
            </hlm-context-menu-content>
          </ng-container>
          <hlm-dialog-footer>
            <button id='done' hlmDialogClose hlmBtn>Done</button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </ng-container>
    </div>
    `,
	}),
};

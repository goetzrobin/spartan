import { type BrnMenu, createBrnMenuHandle } from '@spartan-ng/brain/menu-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { HlmDropdownMenu, HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnMenu>({
	title: 'Dropdown Menu Next',
	component: HlmDropdownMenu,
	imports: [HlmDropdownMenuImports, HlmDialogImports, HlmButton],
});

/** A button that opens a menu with a label, a shortcut, a disabled item and a destructive item. */
export const Default: Story<BrnMenu> = {
	notes: {
		try: 'Press My account, then use the arrow keys, Home, End and typing. Try Enter on an item, a press outside and Tab.',
		expect:
			'The menu opens below the trigger with no item highlighted. The keys move through every item, the disabled API included, and wrap. An item or a press outside closes it; Escape returns focus to the trigger.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-4 py-40'>
      <ng-container hlmDropdownMenu>
        <button id='account' variant='outline' hlmDropdownMenuTrigger hlmBtn>My account</button>
        <hlm-dropdown-menu-content id='account-menu' class='w-56' *hlmDropdownMenuPortal>
          <hlm-dropdown-menu-group>
            <hlm-dropdown-menu-label>My account</hlm-dropdown-menu-label>
            <button id='profile' hlmDropdownMenuItem>Profile <hlm-dropdown-menu-shortcut>⇧⌘P</hlm-dropdown-menu-shortcut></button>
            <button id='billing' hlmDropdownMenuItem>Billing</button>
            <button id='settings' hlmDropdownMenuItem>Settings</button>
          </hlm-dropdown-menu-group>
          <hlm-dropdown-menu-separator />
          <button id='api' hlmDropdownMenuItem disabled>API</button>
          <button id='logout' hlmDropdownMenuItem variant='destructive'>Log out</button>
        </hlm-dropdown-menu-content>
      </ng-container>
      <button id='after' variant='ghost' hlmBtn>After</button>
    </div>
    `,
	}),
};

/** A menu whose items are filtered by what is typed. The input keeps the focus while the arrow keys move the highlight. */
export const Filter: Story<BrnMenu> = {
	notes: {
		try: 'Press Actions and type "re". Use the arrow keys and Enter. Then type something that matches nothing, and press the clear button.',
		expect:
			'The focus stays in the input. Only matching items and groups are shown, the arrow keys highlight an item and Enter runs it. Without a match the menu says so. Closing the menu resets the query.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-4 py-40'>
      <ng-container hlmDropdownMenu hlmDropdownMenuFilterProvider>
        <button id='actions' variant='outline' hlmDropdownMenuTrigger hlmBtn>Actions</button>
        <hlm-dropdown-menu-content id='actions-menu' class='w-56' *hlmDropdownMenuPortal>
          <div class='flex items-center border-b pb-1'>
            <input id='actions-filter' hlmDropdownMenuInput aria-label='Filter actions' placeholder='Filter actions' />
            <button id='actions-clear' hlmDropdownMenuClear aria-label='Clear the filter'>✕</button>
          </div>
          <hlm-dropdown-menu-empty>No actions found.</hlm-dropdown-menu-empty>
          <hlm-dropdown-menu-list id='actions-list'>
            <hlm-dropdown-menu-group>
              <hlm-dropdown-menu-label>File</hlm-dropdown-menu-label>
              <button id='new-file' hlmDropdownMenuItem>New file</button>
              <button id='open-file' hlmDropdownMenuItem>Open file</button>
              <button id='rename' hlmDropdownMenuItem>Rename</button>
              <button id='save' hlmDropdownMenuItem disabled>Save</button>
            </hlm-dropdown-menu-group>
            <hlm-dropdown-menu-group>
              <hlm-dropdown-menu-label>Organize</hlm-dropdown-menu-label>
              <button id='move' hlmDropdownMenuItem>Move to folder</button>
              <button id='remove' hlmDropdownMenuItem variant='destructive'>Remove</button>
            </hlm-dropdown-menu-group>
          </hlm-dropdown-menu-list>
        </hlm-dropdown-menu-content>
      </ng-container>
      <button id='after' variant='ghost' hlmBtn>After</button>
    </div>
    `,
	}),
};

/** Checkbox items keep the menu open and toggle. Radio items pick one value of their group. */
export const CheckboxAndRadio: Story<BrnMenu> = {
	notes: {
		try: 'Press View, toggle Status bar and choose another panel position.',
		expect: 'Checkbox and radio items change and the menu stays open. Activity bar is disabled.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmDropdownMenu>
        <button id='view' variant='outline' hlmDropdownMenuTrigger hlmBtn>View</button>
        <hlm-dropdown-menu-content id='view-menu' class='w-56' *hlmDropdownMenuPortal>
          <hlm-dropdown-menu-group>
            <hlm-dropdown-menu-label>Appearance</hlm-dropdown-menu-label>
            <button id='status-bar' hlmDropdownMenuCheckboxItem defaultChecked>Status bar <hlm-dropdown-menu-checkbox-item-indicator /></button>
            <button id='activity-bar' hlmDropdownMenuCheckboxItem disabled>Activity bar <hlm-dropdown-menu-checkbox-item-indicator /></button>
            <button id='panel' hlmDropdownMenuCheckboxItem>Panel <hlm-dropdown-menu-checkbox-item-indicator /></button>
          </hlm-dropdown-menu-group>
          <hlm-dropdown-menu-separator />
          <hlm-dropdown-menu-radio-group defaultValue='bottom'>
            <hlm-dropdown-menu-label>Panel position</hlm-dropdown-menu-label>
            <button id='position-top' hlmDropdownMenuRadioItem value='top'>Top <hlm-dropdown-menu-radio-item-indicator /></button>
            <button id='position-bottom' hlmDropdownMenuRadioItem value='bottom'>Bottom <hlm-dropdown-menu-radio-item-indicator /></button>
            <button id='position-right' hlmDropdownMenuRadioItem value='right'>Right <hlm-dropdown-menu-radio-item-indicator /></button>
          </hlm-dropdown-menu-radio-group>
        </hlm-dropdown-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

const inviteSubmenu = `
          <ng-container hlmDropdownMenuSub>
            <button id='invite' hlmDropdownMenuSubTrigger>Invite users <hlm-dropdown-menu-sub-trigger-indicator /></button>
            <hlm-dropdown-menu-sub-content id='invite-menu' *hlmDropdownMenuPortal>
              <button id='email' hlmDropdownMenuItem>Email</button>
              <button id='message' hlmDropdownMenuItem>Message</button>
              <button id='link' hlmDropdownMenuItem>Copy link</button>
            </hlm-dropdown-menu-sub-content>
          </ng-container>`;

/** An item that opens a second menu beside it, on hover, on click or with the arrow key. */
export const Submenu: Story<BrnMenu> = {
	notes: {
		try: 'Press Team and rest the pointer on Invite users, move into the submenu, then click Email.',
		expect:
			'The submenu opens on hover beside its item, stays open on the way to it, and an item in it closes the whole menu.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmDropdownMenu>
        <button id='team' variant='outline' hlmDropdownMenuTrigger hlmBtn>Team</button>
        <hlm-dropdown-menu-content id='team-menu' class='w-56' *hlmDropdownMenuPortal>
          <button id='members' hlmDropdownMenuItem>Members</button>
          ${inviteSubmenu}
          <button id='new-team' hlmDropdownMenuItem>New team</button>
        </hlm-dropdown-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

/** A submenu inside a submenu. */
export const NestedSubmenus: Story<BrnMenu> = {
	notes: {
		try: 'Press Team, then ArrowRight on each submenu item down to the third level, then ArrowLeft and Escape.',
		expect:
			'ArrowRight opens a submenu on its first item, ArrowLeft closes it, Escape closes one level. An item three levels deep closes every level.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmDropdownMenu>
        <button id='file' variant='outline' hlmDropdownMenuTrigger hlmBtn>File</button>
        <hlm-dropdown-menu-content id='file-menu' class='w-48' *hlmDropdownMenuPortal>
          <button id='new-file' hlmDropdownMenuItem>New file</button>
          <ng-container hlmDropdownMenuSub>
            <button id='share' hlmDropdownMenuSubTrigger>Share <hlm-dropdown-menu-sub-trigger-indicator /></button>
            <hlm-dropdown-menu-sub-content id='share-menu' class='w-40' *hlmDropdownMenuPortal>
              <button id='share-link' hlmDropdownMenuItem>Copy link</button>
              <ng-container hlmDropdownMenuSub>
                <button id='export' hlmDropdownMenuSubTrigger>Export as <hlm-dropdown-menu-sub-trigger-indicator /></button>
                <hlm-dropdown-menu-sub-content id='export-menu' class='w-32' *hlmDropdownMenuPortal>
                  <button id='export-pdf' hlmDropdownMenuItem>PDF</button>
                  <button id='export-png' hlmDropdownMenuItem>PNG</button>
                </hlm-dropdown-menu-sub-content>
              </ng-container>
              <button id='share-mail' hlmDropdownMenuItem>Send by mail</button>
            </hlm-dropdown-menu-sub-content>
          </ng-container>
          <button id='print' hlmDropdownMenuItem>Print</button>
        </hlm-dropdown-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

/** In a right-to-left page the submenu opens to the left and the arrow keys swap. */
export const RightToLeft: Story<BrnMenu> = {
	notes: {
		try: 'Press Team and open Invite users with ArrowLeft, then close it with ArrowRight.',
		expect: 'In this right-to-left page the submenu opens to the left and the arrow keys swap.',
	},
	render: () => ({
		template: `
    <div dir='rtl' class='flex justify-center py-40'>
      <ng-container hlmDropdownMenu>
        <button id='rtl-trigger' variant='outline' hlmDropdownMenuTrigger hlmBtn>فريق</button>
        <hlm-dropdown-menu-content id='rtl-menu' class='w-56' *hlmDropdownMenuPortal>
          <button id='rtl-members' hlmDropdownMenuItem>الأعضاء</button>
          <ng-container hlmDropdownMenuSub>
            <button id='rtl-invite' hlmDropdownMenuSubTrigger>دعوة <hlm-dropdown-menu-sub-trigger-indicator /></button>
            <hlm-dropdown-menu-sub-content id='rtl-invite-menu' class='w-40' *hlmDropdownMenuPortal>
              <button id='rtl-email' hlmDropdownMenuItem>بريد</button>
              <button id='rtl-message' hlmDropdownMenuItem>رسالة</button>
            </hlm-dropdown-menu-sub-content>
          </ng-container>
        </hlm-dropdown-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

/** A menu opened from inside a modal dialog. Escape closes the menu first, then the dialog. */
export const InDialog: Story<BrnMenu> = {
	notes: {
		try: 'Press Open dialog, open the menu inside it, then press Escape or choose an item.',
		expect: 'Escape or an item closes only the menu; the dialog stays open.',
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
          <ng-container hlmDropdownMenu>
            <button id='dialog-trigger' variant='outline' hlmDropdownMenuTrigger hlmBtn>Actions</button>
            <hlm-dropdown-menu-content id='dialog-menu' class='w-48' *hlmDropdownMenuPortal>
              <button id='rename' hlmDropdownMenuItem>Rename</button>
              <button id='archive' hlmDropdownMenuItem>Archive</button>
            </hlm-dropdown-menu-content>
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

/** A trigger outside the menu opens it through a handle. */
export const DetachedTrigger: Story<BrnMenu> = {
	notes: {
		try: 'Press Edit document, which sits outside the menu, then pick an item or press Escape.',
		expect: 'The menu opens below the detached trigger and Escape returns focus to it.',
	},
	render: () => ({
		props: { handle: createBrnMenuHandle() },
		template: `
    <div class='flex justify-center py-40'>
      <button id='detached-trigger' variant='outline' hlmDropdownMenuTrigger [handle]='handle' hlmBtn>Edit document</button>
      <ng-container hlmDropdownMenu [handle]='handle'>
        <hlm-dropdown-menu-content id='detached-menu' class='w-48' *hlmDropdownMenuPortal>
          <button id='detached-cut' hlmDropdownMenuItem>Cut</button>
          <button id='detached-copy' hlmDropdownMenuItem>Copy</button>
          <button id='detached-paste' hlmDropdownMenuItem>Paste</button>
        </hlm-dropdown-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

/** Several triggers share one menu through a handle; each passes its own payload to the content. */
export const TriggersWithPayloads: Story<BrnMenu> = {
	notes: {
		try: 'Press Alice, then Bob, then Carol while the menu is open.',
		expect: 'One menu moves to the pressed trigger and its label names the person of that trigger.',
	},
	render: () => ({
		props: { handle: createBrnMenuHandle<string>(), people: ['Alice', 'Bob', 'Carol'] },
		template: `
    <div class='flex justify-center gap-4 py-40'>
      @for (person of people; track person) {
        <button [id]="'person-' + person" variant='outline' hlmDropdownMenuTrigger [handle]='handle' [payload]='person' hlmBtn>{{ person }}</button>
      }
      <ng-container hlmDropdownMenu #menu="hlmDropdownMenu" [handle]='handle'>
        <hlm-dropdown-menu-content id='people-menu' class='w-48' *hlmDropdownMenuPortal>
          <hlm-dropdown-menu-group>
            <hlm-dropdown-menu-label id='people-label'>{{ menu.payload() }}</hlm-dropdown-menu-label>
            <button id='people-message' hlmDropdownMenuItem>Message</button>
            <button id='people-remove' hlmDropdownMenuItem variant='destructive'>Remove</button>
          </hlm-dropdown-menu-group>
        </hlm-dropdown-menu-content>
      </ng-container>
    </div>
    `,
	}),
};

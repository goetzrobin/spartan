import { type BrnMenubar } from '@spartan-ng/brain/menubar-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmMenubar, HlmMenubarImports } from '@spartan-ng/helm/menubar-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnMenubar>({
	title: 'Menubar Next',
	component: HlmMenubar,
	imports: [HlmMenubarImports, HlmButton],
});

const fileMenu = `
        <ng-container hlmMenubarMenu>
          <button id='file' hlmMenubarTrigger>File</button>
          <hlm-menubar-content id='file-menu' class='w-56' *hlmMenubarPortal>
            <button id='new-tab' hlmMenubarItem>New tab <hlm-menubar-shortcut>⌘T</hlm-menubar-shortcut></button>
            <button id='new-window' hlmMenubarItem>New window <hlm-menubar-shortcut>⌘N</hlm-menubar-shortcut></button>
            <button id='incognito' hlmMenubarItem disabled>New incognito window</button>
            <hlm-menubar-separator />
            <ng-container hlmMenubarSub>
              <button id='share' hlmMenubarSubTrigger>Share <hlm-menubar-sub-trigger-indicator /></button>
              <hlm-menubar-sub-content id='share-menu' class='w-40' *hlmMenubarPortal>
                <button id='email' hlmMenubarItem>Email link</button>
                <button id='messages' hlmMenubarItem>Messages</button>
                <button id='notes' hlmMenubarItem>Notes</button>
              </hlm-menubar-sub-content>
            </ng-container>
            <hlm-menubar-separator />
            <button id='print' hlmMenubarItem>Print... <hlm-menubar-shortcut>⌘P</hlm-menubar-shortcut></button>
          </hlm-menubar-content>
        </ng-container>`;

const editMenu = `
        <ng-container hlmMenubarMenu>
          <button id='edit' hlmMenubarTrigger>Edit</button>
          <hlm-menubar-content id='edit-menu' class='w-56' *hlmMenubarPortal>
            <button id='undo' hlmMenubarItem>Undo <hlm-menubar-shortcut>⌘Z</hlm-menubar-shortcut></button>
            <button id='redo' hlmMenubarItem>Redo <hlm-menubar-shortcut>⇧⌘Z</hlm-menubar-shortcut></button>
            <hlm-menubar-separator />
            <button id='cut' hlmMenubarItem>Cut</button>
            <button id='copy' hlmMenubarItem>Copy</button>
            <button id='paste' hlmMenubarItem>Paste</button>
          </hlm-menubar-content>
        </ng-container>`;

const viewMenu = `
        <ng-container hlmMenubarMenu>
          <button id='view' hlmMenubarTrigger>View</button>
          <hlm-menubar-content id='view-menu' class='w-56' *hlmMenubarPortal>
            <button id='bookmarks' hlmMenubarCheckboxItem defaultChecked>Bookmarks bar <hlm-menubar-checkbox-item-indicator /></button>
            <button id='full-urls' hlmMenubarCheckboxItem>Full URLs <hlm-menubar-checkbox-item-indicator /></button>
            <hlm-menubar-separator />
            <hlm-menubar-radio-group defaultValue='comfortable'>
              <hlm-menubar-label>Density</hlm-menubar-label>
              <button id='compact' hlmMenubarRadioItem value='compact'>Compact <hlm-menubar-radio-item-indicator /></button>
              <button id='comfortable' hlmMenubarRadioItem value='comfortable'>Comfortable <hlm-menubar-radio-item-indicator /></button>
            </hlm-menubar-radio-group>
          </hlm-menubar-content>
        </ng-container>`;

/** A bar of three menus. Once one is open, the pointer and the arrow keys move between them. */
export const Default: Story<BrnMenubar> = {
	notes: {
		try: 'Press File, then hover Edit and View. Use the arrow keys between menus, open Share with ArrowRight, and toggle a View item.',
		expect:
			'Once one menu is open, hovering or ArrowLeft/ArrowRight moves to the neighbouring menu and wraps. Submenus open on hover or ArrowRight. Checkbox and radio items keep the menu open; Escape returns focus to the trigger.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-4 py-40'>
      <button id='before' variant='ghost' hlmBtn>Before</button>
      <hlm-menubar id='bar'>${fileMenu}${editMenu}${viewMenu}
      </hlm-menubar>
      <button id='after' variant='ghost' hlmBtn>After</button>
    </div>
    `,
	}),
};

/** A disabled trigger is skipped by the arrow keys and by the pointer. */
export const DisabledTrigger: Story<BrnMenubar> = {
	notes: {
		try: 'Tab into the bar, then use ArrowRight and ArrowLeft, and hover the disabled File trigger.',
		expect: 'The disabled trigger is not a tab stop and is skipped by the arrow keys and by hover.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <hlm-menubar id='bar'>
        <ng-container hlmMenubarMenu>
          <button id='file' hlmMenubarTrigger disabled>File</button>
          <hlm-menubar-content id='file-menu' class='w-56' *hlmMenubarPortal>
            <button id='new-tab' hlmMenubarItem>New tab</button>
          </hlm-menubar-content>
        </ng-container>${editMenu}${viewMenu}
      </hlm-menubar>
    </div>
    `,
	}),
};

/** A vertical bar: ArrowDown and ArrowUp move between the triggers and the menus open beside them. */
export const Vertical: Story<BrnMenubar> = {
	notes: {
		try: 'Focus a trigger, move with ArrowDown and ArrowUp, then open a menu with ArrowRight.',
		expect: 'The bar moves vertically and its menus open to the right.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <hlm-menubar id='bar' orientation='vertical' class='h-auto flex-col items-stretch'>${fileMenu}${editMenu}${viewMenu}
      </hlm-menubar>
    </div>
    `,
	}),
};

/** In a right-to-left page the bar runs from the right and the arrow keys swap. */
export const RightToLeft: Story<BrnMenubar> = {
	notes: {
		try: 'Focus the bar and press ArrowLeft, then open a submenu.',
		expect: 'The bar runs from the right: ArrowLeft moves to the next trigger and menu, and submenus open to the left.',
	},
	render: () => ({
		template: `
    <div dir='rtl' class='flex justify-center py-40'>
      <hlm-menubar id='bar'>
        <ng-container hlmMenubarMenu>
          <button id='rtl-file' hlmMenubarTrigger>ملف</button>
          <hlm-menubar-content id='rtl-file-menu' class='w-48' *hlmMenubarPortal>
            <button id='rtl-new' hlmMenubarItem>جديد</button>
            <ng-container hlmMenubarSub>
              <button id='rtl-share' hlmMenubarSubTrigger>مشاركة <hlm-menubar-sub-trigger-indicator /></button>
              <hlm-menubar-sub-content id='rtl-share-menu' class='w-40' *hlmMenubarPortal>
                <button id='rtl-email' hlmMenubarItem>بريد</button>
                <button id='rtl-message' hlmMenubarItem>رسالة</button>
              </hlm-menubar-sub-content>
            </ng-container>
          </hlm-menubar-content>
        </ng-container>
        <ng-container hlmMenubarMenu>
          <button id='rtl-edit' hlmMenubarTrigger>تحرير</button>
          <hlm-menubar-content id='rtl-edit-menu' class='w-48' *hlmMenubarPortal>
            <button id='rtl-undo' hlmMenubarItem>تراجع</button>
            <button id='rtl-redo' hlmMenubarItem>إعادة</button>
          </hlm-menubar-content>
        </ng-container>
      </hlm-menubar>
    </div>
    `,
	}),
};

/** With a cooldown, a trigger hovered just after its sibling's menu closed opens its menu at once. */
export const Cooldown: Story<BrnMenubar> = {
	notes: {
		try: 'Open File, press Escape, then hover Edit within a third of a second. Then close it, wait, and hover View.',
		expect:
			'Inside the 300 ms window Edit opens on hover alone, without its animation. After the window has passed, hovering View opens nothing until it is pressed.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <hlm-menubar id='bar'>
        <ng-container hlmMenubarMenu>
          <button id='file' hlmMenubarTrigger cooldown='300'>File</button>
          <hlm-menubar-content id='file-menu' class='w-48' *hlmMenubarPortal>
            <button id='new-tab' hlmMenubarItem>New tab</button>
          </hlm-menubar-content>
        </ng-container>
        <ng-container hlmMenubarMenu>
          <button id='edit' hlmMenubarTrigger cooldown='300'>Edit</button>
          <hlm-menubar-content id='edit-menu' class='w-48' *hlmMenubarPortal>
            <button id='undo' hlmMenubarItem>Undo</button>
          </hlm-menubar-content>
        </ng-container>
        <ng-container hlmMenubarMenu>
          <button id='view' hlmMenubarTrigger cooldown='300'>View</button>
          <hlm-menubar-content id='view-menu' class='w-48' *hlmMenubarPortal>
            <button id='full-urls' hlmMenubarItem>Full URLs</button>
          </hlm-menubar-content>
        </ng-container>
      </hlm-menubar>
    </div>
    `,
	}),
};

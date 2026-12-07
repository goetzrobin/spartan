import { BrnSheet } from '@spartan-ng/brain/sheet';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { argsToTemplate, defineStories, type Story } from '../src/story';

type SheetProps = { side: 'top' | 'bottom' | 'left' | 'right' };
export default defineStories<SheetProps>({
	title: 'Sheet',
	component: BrnSheet,
	args: { side: 'left' },
	imports: [HlmSheetImports, HlmButtonImports, HlmInputImports],
});

export const Default: Story<SheetProps> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
    <ng-container hlmSheet ${argsToTemplate(args)}>
    <button id='edit-profile' variant='outline' hlmSheetTrigger hlmBtn>Edit Profile</button>
    <hlm-sheet-content *hlmSheetPortal='let ctx'>
         <hlm-sheet-header>
          <h3 hlmSheetTitle>Edit Profile</h3>
          <p hlmSheetDescription>
          Make changes to your profile here. Click save when you're done.
          </p>
        </hlm-sheet-header>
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
        <hlm-sheet-footer>
          <button hlmBtn type='submit'>Save Changes</button>
        </hlm-sheet-footer>
    </hlm-sheet-content>
    </ng-container>
    `,
	}),
};

import { HlmButton } from '@spartan-ng/helm/button-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmButton>({
	title: 'Button Next',
	component: HlmButton,
	imports: [HlmButton],
});

/** Every variant and size. */
export const Default: Story<HlmButton> = {
	notes: {
		try: 'Hover, press and Tab through the buttons.',
		expect: 'Each button shows its variant and size, and a focus ring when reached with the keyboard.',
	},
	render: () => ({
		template: `
    <div class='flex flex-wrap items-center gap-3'>
    <button id='default' hlmButton>Default</button>
    <button id='destructive' hlmButton variant='destructive'>Destructive</button>
    <button id='outline' hlmButton variant='outline'>Outline</button>
    <button id='secondary' hlmButton variant='secondary'>Secondary</button>
    <button id='ghost' hlmButton variant='ghost'>Ghost</button>
    <button id='link' hlmButton variant='link'>Link</button>
    <button id='small' hlmButton size='sm'>Small</button>
    <button id='large' hlmButton size='lg'>Large</button>
    </div>
    `,
	}),
};

/** A disabled button, one that is focusable when disabled, and a disabled link. */
export const Disabled: Story<HlmButton> = {
	notes: {
		try: 'Tab through the row and click each button.',
		expect:
			'"Disabled" is skipped by Tab. "Focusable" takes focus but a click does nothing. The disabled link cannot be followed.',
	},
	render: () => ({
		props: { clicks: 0 },
		template: `
    <div class='flex flex-wrap items-center gap-3'>
    <button id='before' hlmButton variant='outline'>Before</button>
    <button id='disabled' hlmButton disabled (click)='clicks = clicks + 1'>Disabled</button>
    <button id='focusable' hlmButton disabled focusableWhenDisabled (click)='clicks = clicks + 1'>Focusable</button>
    <a id='disabled-link' hlmButton variant='link' href='#followed' disabled>Disabled link</a>
    <button id='after' hlmButton variant='outline'>After</button>
    </div>
    <p id='clicks'>Clicks: {{ clicks }}</p>
    `,
	}),
};

/** Elements that are not buttons, made into buttons. */
export const NonNative: Story<HlmButton> = {
	notes: {
		try: 'Tab to "Span button" and press Enter, then Space. Tab to "Link button" and press Space.',
		expect: 'Each key press counts one click. The link button follows its link on Space.',
	},
	render: () => ({
		props: { clicks: 0 },
		template: `
    <div class='flex flex-wrap items-center gap-3'>
    <span id='span-button' hlmButton [nativeButton]='false' (click)='clicks = clicks + 1'>Span button</span>
    <a id='link-button' hlmButton variant='outline' [nativeButton]='false' href='#link-button-target'>Link button</a>
    </div>
    <p id='clicks'>Clicks: {{ clicks }}</p>
    `,
	}),
};

/** A button that is pending while its request runs. */
export const Pending: Story<HlmButton> = {
	notes: {
		try: 'Click "Save", then click it again while it is pending.',
		expect: 'The first click makes it pending; it keeps focus and ignores clicks until "Done" ends it.',
	},
	render: () => ({
		props: { pending: false, saves: 0 },
		template: `
    <div class='flex flex-wrap items-center gap-3'>
    <button id='save' hlmButton [pending]='pending' (click)='saves = saves + 1; pending = true'>Save</button>
    <button id='done' hlmButton variant='outline' (click)='pending = false'>Done</button>
    </div>
    <p id='saves'>Saves: {{ saves }}</p>
    `,
	}),
};

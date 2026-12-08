import { Component, signal } from '@angular/core';
import { type BrnAvatarReportedStatus } from '@spartan-ng/brain/avatar-next';
import { HlmAvatar, HlmAvatarImports } from '@spartan-ng/helm/avatar-next';
import { argsToTemplate, defineStories, type Story } from '../src/story';

const PORTRAIT = '/assets/avatar.png';
const LANDSCAPE = '/assets/mountains.jpg';
const MISSING = '/assets/no-such-avatar.png';

@Component({
	selector: 'avatar-next-source-story',
	imports: [HlmAvatarImports],
	template: `
		<div class="flex items-center gap-4">
			<hlm-avatar id="switching">
				@if (shown()) {
					<img
						hlmAvatarImage
						alt="Profile picture"
						[src]="src()"
						(loadingStatusChange)="statuses.set([...statuses(), $event])"
					/>
				}
				<span hlmAvatarFallback class="bg-sky-800 text-white">MT</span>
			</hlm-avatar>
			<button id="other" type="button" (click)="src.set(landscape)">Other picture</button>
			<button id="missing" type="button" (click)="src.set(missing)">Missing picture</button>
			<button id="remove" type="button" (click)="shown.set(false)">Remove picture</button>
			<output id="statuses">{{ statuses().join(' ') }}</output>
		</div>
	`,
})
class AvatarNextSourceStory {
	protected readonly landscape = LANDSCAPE;
	protected readonly missing = MISSING;
	protected readonly src = signal(PORTRAIT);
	protected readonly shown = signal(true);
	protected readonly statuses = signal<readonly BrnAvatarReportedStatus[]>([]);
}

export default defineStories<HlmAvatar>({
	title: 'Avatar Next',
	component: HlmAvatar,
	args: { size: 'default' },
	imports: [HlmAvatarImports],
	render: ({ ...args }) => ({
		props: { args },
		template: `
    <hlm-avatar id='avatar' ${argsToTemplate(args)}>
      <img src='${PORTRAIT}' alt='Profile picture' hlmAvatarImage>
      <span class='bg-sky-800 text-white' hlmAvatarFallback>MT</span>
    </hlm-avatar>
`,
	}),
});

/** An avatar whose picture loads. */
export const Default: Story<HlmAvatar> = {
	notes: {
		try: 'Load the page.',
		expect: 'The picture shows and the initials are hidden. Nothing flashes in between.',
	},
};

/** An avatar whose picture cannot be loaded. */
export const BrokenImage: Story<HlmAvatar> = {
	notes: {
		try: 'Load the page.',
		expect: 'The initials show. The broken picture is hidden, also from a screen reader.',
	},
	render: () => ({
		template: `
    <hlm-avatar id='avatar'>
      <img src='${MISSING}' alt='Profile picture' hlmAvatarImage>
      <span class='bg-sky-800 text-white' hlmAvatarFallback>MT</span>
    </hlm-avatar>
`,
	}),
};

/** A fallback that waits before it shows, so a fast picture never flashes the initials. */
export const DelayedFallback: Story<HlmAvatar> = {
	notes: {
		try: 'Load the page and watch the avatar for a second.',
		expect: 'The avatar is empty at first. The initials appear after 600 milliseconds.',
	},
	render: () => ({
		template: `
    <hlm-avatar id='avatar'>
      <span id='fallback' class='bg-sky-800 text-white' hlmAvatarFallback [delay]='600'>MT</span>
    </hlm-avatar>
`,
	}),
};

/** A picture whose source changes, fails and is removed. */
export const SourceChange: Story<HlmAvatar> = {
	notes: {
		try: 'Press Other picture, then Missing picture, then Remove picture.',
		expect:
			'The initials show while the other picture loads, then the picture. The missing picture leaves the initials. The list after the buttons names each status as it is reported.',
	},
	imports: [AvatarNextSourceStory],
	render: () => ({
		template: `<avatar-next-source-story />`,
	}),
};

/** Avatars in a group, with a badge and a count. */
export const Group: Story<HlmAvatar> = {
	notes: {
		try: 'Load the page.',
		expect: 'Three overlapping avatars with a ring, one with a badge, followed by a count.',
	},
	render: () => ({
		template: `
    <hlm-avatar-group id='group'>
      <hlm-avatar>
        <img src='${PORTRAIT}' alt='Profile picture' hlmAvatarImage>
        <span hlmAvatarFallback>MT</span>
        <hlm-avatar-badge class='bg-green-600' />
      </hlm-avatar>
      <hlm-avatar>
        <span class='bg-sky-800 text-white' hlmAvatarFallback>JD</span>
      </hlm-avatar>
      <hlm-avatar size='lg'>
        <span class='bg-amber-900 text-white' hlmAvatarFallback>AC</span>
      </hlm-avatar>
      <hlm-avatar-group-count>+3</hlm-avatar-group-count>
    </hlm-avatar-group>
`,
	}),
};

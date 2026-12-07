import { type BrnHoverCard, createBrnHoverCardHandle } from '@spartan-ng/brain/hover-card-next';
import { HlmHoverCard, HlmHoverCardImports } from '@spartan-ng/helm/hover-card-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnHoverCard>({
	title: 'Hover Card Next',
	component: HlmHoverCard,
	imports: [HlmHoverCardImports],
});

/** A link that shows a card after the pointer rests on it, or when it gets keyboard focus. */
export const Default: Story<BrnHoverCard> = {
	notes: {
		try: 'Rest the pointer on @spartan, move into the card, then leave. Then Tab to the link and press Escape.',
		expect:
			'The card opens after a short delay, stays open while the pointer is over it and closes after leaving. Keyboard focus opens it without moving focus; Escape closes it.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmHoverCard>
        <a id='profile-link' href='#spartan' class='text-sm font-medium underline underline-offset-4' hlmHoverCardTrigger>&#64;spartan</a>
        <hlm-hover-card-content id='profile-card' class='w-72' *hlmHoverCardPortal>
          <h4 class='text-sm font-semibold'>&#64;spartan</h4>
          <p class='text-sm'>Accessible UI primitives for Angular. <a id='card-link' href='#docs' class='underline'>Docs</a></p>
          <p class='text-muted-foreground pt-2 text-xs'>Joined December 2022</p>
        </hlm-hover-card-content>
      </ng-container>
    </div>
    `,
	}),
};

const card = (id: string, text: string) => `
        <hlm-hover-card-content id='${id}' class='w-56' *hlmHoverCardPortal>
          <h4 class='text-sm font-semibold'>&#64;spartan</h4>
          <p class='text-muted-foreground text-xs'>${text}</p>
        </hlm-hover-card-content>`;
const link = (id: string, label: string, inputs = '') =>
	`<a id='${id}' href='#spartan' class='text-sm font-medium underline underline-offset-4' hlmHoverCardTrigger ${inputs}>${label}</a>`;

/** The card sits 16px from the link instead of the default 4px. */
export const Gap: Story<BrnHoverCard> = {
	notes: {
		try: 'Rest the pointer on the link.',
		expect: 'The card opens 16px away from the link instead of the default 4px.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmHoverCard [sideOffset]='16'>
        ${link('gap-link', '16px gap')}
        ${card('gap-card', 'sideOffset is 16.')}
      </ng-container>
    </div>
    `,
	}),
};

/** One card on each side of its link. */
export const Sides: Story<BrnHoverCard> = {
	notes: {
		try: 'Rest the pointer on each link.',
		expect: 'Each card opens on its own side of its link: top, right, bottom or left.',
	},
	render: () => ({
		template: `
    <div class='grid grid-cols-2 place-items-center gap-x-[28rem] gap-y-56 px-72 py-48'>
      ${['right', 'left', 'top', 'bottom']
				.map(
					(side) => `
      <ng-container hlmHoverCard side='${side}' [sideOffset]='8'>
        ${link(`${side}-link`, side)}
        ${card(`${side}-card`, `side is ${side}.`)}
      </ng-container>`,
				)
				.join('')}
    </div>
    `,
	}),
};

/** The card lines up with the start, the center or the end of its link. */
export const Alignment: Story<BrnHoverCard> = {
	notes: {
		try: 'Rest the pointer on each link.',
		expect: 'The cards line up with the start, the center and the end of their links.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-72 py-32'>
      ${['start', 'center', 'end']
				.map(
					(align) => `
      <ng-container hlmHoverCard side='bottom' align='${align}' [alignOffset]='0'>
        ${link(`${align}-link`, `align ${align}`)}
        ${card(`${align}-card`, `align is ${align}.`)}
      </ng-container>`,
				)
				.join('')}
    </div>
    `,
	}),
};

/** The first link opens and closes its card at once; the second waits a second each way. */
export const Delays: Story<BrnHoverCard> = {
	notes: {
		try: 'Rest the pointer on the first link, then on the second; leave each one.',
		expect:
			'The first card opens and closes at once. The second waits about a second before opening and before closing.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-40 py-40'>
      <ng-container hlmHoverCard>
        ${link('instant-link', 'No delay', `[delay]='0' [closeDelay]='0'`)}
        ${card('instant-card', 'delay and closeDelay are 0.')}
      </ng-container>
      <ng-container hlmHoverCard>
        ${link('slow-link', 'One second', `[delay]='1000' [closeDelay]='1000'`)}
        ${card('slow-card', 'delay and closeDelay are 1000.')}
      </ng-container>
    </div>
    `,
	}),
};

/** A card inside a card. The outer card stays open while the pointer is in the inner one. */
export const Nested: Story<BrnHoverCard> = {
	notes: {
		try: 'Open the outer card, rest on the link inside it to open the inner card, then move back and away.',
		expect:
			'The outer card stays open while the pointer is in the inner one. Returning to the outer card keeps it; leaving both closes both.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmHoverCard>
        ${link('outer-link', 'Team', `[delay]='0' [closeDelay]='200'`)}
        <hlm-hover-card-content id='outer-card' class='w-56' *hlmHoverCardPortal>
          <h4 class='text-sm font-semibold'>The team</h4>
          <ng-container hlmHoverCard side='right' [sideOffset]='16'>
            ${link('inner-link', 'A member', `[delay]='0' [closeDelay]='200'`)}
            ${card('inner-card', 'Opened from inside the first card.')}
          </ng-container>
        </hlm-hover-card-content>
      </ng-container>
    </div>
    `,
	}),
};

/** Two links share one card through a handle. The card moves at once, whatever the delay of the second link. */
export const SharedCard: Story<BrnHoverCard> = {
	notes: {
		try: 'Open the card from the first link, then move straight to the second link.',
		expect: "The one shared card moves to the second link at once, whatever that link's delay.",
	},
	render: () => ({
		props: { people: createBrnHoverCardHandle<string>() },
		template: `
    <div class='flex justify-center gap-40 py-40'>
      <a id='ada-link' href='#ada' class='text-sm font-medium underline underline-offset-4' hlmHoverCardTrigger [handle]='people' payload='Ada' [delay]='0'>Ada</a>
      <a id='bo-link' href='#bo' class='text-sm font-medium underline underline-offset-4' hlmHoverCardTrigger [handle]='people' payload='Bo' [delay]='5000'>Bo</a>
    </div>
    <ng-container hlmHoverCard [handle]='people'>
      <hlm-hover-card-content id='shared-card' class='w-56' *hlmHoverCardPortal='let person; handle: people'>
        <h4 class='text-sm font-semibold'>{{ person.payload }}</h4>
      </hlm-hover-card-content>
    </ng-container>
    `,
	}),
};

/** A disabled link shows no card. */
export const Disabled: Story<BrnHoverCard> = {
	notes: {
		try: 'Rest the pointer on the disabled link and Tab to it.',
		expect: 'No card opens and the link carries data-disabled.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <ng-container hlmHoverCard>
        ${link('disabled-link', 'Disabled', `disabled [delay]='0'`)}
        ${card('disabled-card', 'Never shown.')}
      </ng-container>
    </div>
    `,
	}),
};

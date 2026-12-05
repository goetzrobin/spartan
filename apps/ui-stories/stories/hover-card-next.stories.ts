import { type BrnHoverCard } from '@spartan-ng/brain/hover-card-next';
import { HlmHoverCard, HlmHoverCardImports } from '@spartan-ng/helm/hover-card-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnHoverCard>({
	title: 'Hover Card Next',
	component: HlmHoverCard,
	imports: [HlmHoverCardImports],
});

/** A link that shows a card after the pointer rests on it, or when it gets keyboard focus. */
export const Default: Story<BrnHoverCard> = {
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <hlm-hover-card>
        <a id='profile-link' href='#spartan' class='text-sm font-medium underline underline-offset-4' hlmHoverCardTrigger>&#64;spartan</a>
        <hlm-hover-card-content id='profile-card' class='w-72' *hlmHoverCardPortal>
          <h4 class='text-sm font-semibold'>&#64;spartan</h4>
          <p class='text-sm'>Accessible UI primitives for Angular. <a id='card-link' href='#docs' class='underline'>Docs</a></p>
          <p class='text-muted-foreground pt-2 text-xs'>Joined December 2022</p>
        </hlm-hover-card-content>
      </hlm-hover-card>
    </div>
    `,
	}),
};

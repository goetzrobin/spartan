import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmSkeleton>({
	title: 'Skeleton',
	component: HlmSkeleton,
	imports: [HlmSkeleton],
});

export const Default: Story<HlmSkeleton> = {
	render: () => ({
		template: `
   <div class='flex items-center p-4 m-4 border rounded-lg w-fit border-border space-x-4'>
      <hlm-skeleton class='w-12 h-12 rounded-full' />
      <div class='space-y-2'>
        <hlm-skeleton class='h-4 w-[250px]' />
        <hlm-skeleton class='h-4 w-[200px]' />
      </div>
    </div>
    `,
	}),
};

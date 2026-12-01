import { HlmAspectRatio } from '@spartan-ng/helm/aspect-ratio';
import { defineStories, type Story } from '../src/story';

type AspectRatio = { ratio: string | number };
export default defineStories<AspectRatio>({
	title: 'Aspect Ratio',
	component: HlmAspectRatio,
	args: { ratio: '16/9' },
	imports: [HlmAspectRatio],
});

export const Default: Story<AspectRatio> = {
	args: {
		ratio: '16/9',
	},
	render: ({ ratio }) => ({
		props: {
			ratio,
		},
		template: `
      <div class='max-w-xl overflow-hidden rounded-xl drop-shadow'>
        <div [hlmAspectRatio]='ratio'>
          <img
            alt='Mountain views'
            src='/mountains.jpg'
          />
        </div>
      </div>
    `,
	}),
};

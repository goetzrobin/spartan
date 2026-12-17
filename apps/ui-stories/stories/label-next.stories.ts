import { FormsModule } from '@angular/forms';
import { HlmInput } from '@spartan-ng/helm/input-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories({
	title: 'Label Next',
	component: HlmLabel,
	imports: [HlmInput, HlmLabel, FormsModule],
});

export const Default: Story<HlmLabel> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
    <label hlmLabel ${argsToTemplate(args)}>E-Mail
        <input class='w-80' hlmInput  type='email' placeholder='Email'/>
    </label>
    `,
	}),
};

export const InputRequired: Story<HlmLabel> = {
	render: ({ ...args }) => ({
		props: { ...args, value: '' },
		template: `
    <label hlmLabel ${argsToTemplate(args)}>E-Mail *
        <input [(ngModel)]="value" class='w-80' hlmInput  type='email' placeholder='Email *' required/>
    </label>
    `,
	}),
};

export const CustomId: Story<{ id: string }> = {
	args: { id: 'my-id' },
	render: ({ ...args }) => ({
		props: args,
		template: `
    <label hlmLabel ${argsToTemplate(args)}>E-Mail
        <input class='w-80' hlmInput  type='email' placeholder='Email'/>
    </label>
    `,
	}),
};

export const ForAttribute: Story<HlmLabel> = {
	notes: {
		try: 'Click the label text.',
		expect: 'The input beside it takes focus, and the input is named by the label.',
	},
	render: () => ({
		template: `
    <div class="flex flex-col gap-1.5">
      <label hlmLabel for="label-next-email">E-Mail</label>
      <input class='w-80' hlmInput id="label-next-email" type='email' placeholder='Email'/>
    </div>
    `,
	}),
};

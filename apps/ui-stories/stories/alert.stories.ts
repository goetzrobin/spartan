import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideInfo } from '@ng-icons/lucide';
import { HlmAlert, HlmAlertImports } from '@spartan-ng/helm/alert';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<HlmAlert>({
	title: 'Alert',
	component: HlmAlert,
	imports: [HlmAlertImports, NgIcon],
	providers: [provideIcons({ lucideInfo, lucideCircleAlert })],
	render: ({ ...args }) => ({
		props: args,
		template: `
     <div class='max-w-xl' hlmAlert ${argsToTemplate(args)}>
      <ng-icon name='lucideInfo' />
      <h4 hlmAlertTitle>Introducing SPARTAN helm & brain</h4>
      <p hlmAlertDescription>
        The components used on this page are also the initial building blocks of a new UI library. It is made up of
        headless UI providers, the brain components/directives, which add ARIA compliant markup and interactions. On top
        of the brain we add helm(et) directives, which add shadcn-like styles to
        our application.
      </p>
    </div>
    `,
	}),
});

export const Default: Story<HlmAlert> = {
	args: {
		variant: 'default',
	},
};

export const Destructive: Story<HlmAlert> = {
	args: {
		variant: 'destructive',
	},
	render: ({ ...args }) => ({
		props: args,
		template: `
     <div hlmAlert class='max-w-xl' ${argsToTemplate(args)}>
      <ng-icon name='lucideCircleAlert' />
      <h4 hlmAlertTitle>Something went wrong...</h4>
      <p hlmAlertDescription>
        Lorem ipsum dolor sit amet, consectetur adipisicing elit. Aliquam aperiam at autem culpa debitis eius eveniet exercitationem, facilis illo magni mollitia, necessitatibus nesciunt quam quos recusandae tempore ullam velit veniam!
      </p>
     </div>
    `,
	}),
};

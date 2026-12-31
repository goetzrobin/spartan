import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { type BrnNavigationMenu } from '@spartan-ng/brain/navigation-menu-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmNavigationMenu, HlmNavigationMenuImports } from '@spartan-ng/helm/navigation-menu-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnNavigationMenu>({
	title: 'Navigation Menu Next',
	component: HlmNavigationMenu,
	imports: [HlmNavigationMenuImports, HlmButton, NgIcon],
	providers: [provideIcons({ lucideChevronDown })],
});

const chevron = `<ng-icon hlmNavigationMenuTriggerIcon name='lucideChevronDown' />`;

const items = `
        <li hlmNavigationMenuItem value='products'>
          <button id='products' hlmNavigationMenuTrigger>Products ${chevron}</button>
          <hlm-navigation-menu-content>
            <ul class='grid w-72 gap-1'>
              <li><a id='analytics' hlmNavigationMenuLink href='#analytics' (click)='$event.preventDefault()'>Analytics</a></li>
              <li><a id='automation' hlmNavigationMenuLink href='#automation' (click)='$event.preventDefault()'>Automation</a></li>
              <li><a id='reports' hlmNavigationMenuLink href='#reports' (click)='$event.preventDefault()' closeOnClick>Reports</a></li>
            </ul>
          </hlm-navigation-menu-content>
        </li>
        <li hlmNavigationMenuItem value='docs'>
          <button id='docs' hlmNavigationMenuTrigger>Docs ${chevron}</button>
          <hlm-navigation-menu-content>
            <ul class='grid w-96 grid-cols-2 gap-1'>
              <li><a id='guide' hlmNavigationMenuLink href='#guide' (click)='$event.preventDefault()'>Guide</a></li>
              <li><a id='api' hlmNavigationMenuLink href='#api' (click)='$event.preventDefault()'>API reference</a></li>
              <li><a id='examples' hlmNavigationMenuLink href='#examples' (click)='$event.preventDefault()'>Examples</a></li>
              <li><a id='changelog' hlmNavigationMenuLink href='#changelog' (click)='$event.preventDefault()'>Changelog</a></li>
            </ul>
          </hlm-navigation-menu-content>
        </li>
        <li hlmNavigationMenuItem>
          <a id='pricing' hlmNavigationMenuLink href='#pricing' (click)='$event.preventDefault()' active>Pricing</a>
        </li>`;

/**
 * Two items with content and a plain link. The content opens on hover and on press, in one shared popup.
 * The links cancel their navigation so the story stays on its page.
 */
export const Default: Story<BrnNavigationMenu> = {
	notes: {
		try: 'Hover Products, then Docs, move into the popup and leave. Then click the triggers, use the arrow keys, Enter, Tab and Escape, and click Reports.',
		expect:
			'The content opens in one shared popup on hover or click and switches between triggers. Enter moves focus inside, Escape returns it. Reports (closeOnClick) closes the menu; other links keep it open.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center gap-4 py-40'>
      <button id='before' variant='ghost' hlmBtn>Before</button>
      <nav id='nav' hlmNavigationMenu aria-label='Main'>
        <ul id='list' hlmNavigationMenuList>${items}
        </ul>
        <hlm-navigation-menu-popup id='popup' *hlmNavigationMenuPortal />
      </nav>
      <button id='after' variant='ghost' hlmBtn>After</button>
    </div>
    `,
	}),
};

/** A disabled trigger opens nothing and is skipped by the arrow keys. */
export const DisabledTrigger: Story<BrnNavigationMenu> = {
	notes: {
		try: 'Click the disabled trigger and move along the list with the arrow keys.',
		expect: 'The disabled trigger opens nothing and the arrow keys skip it.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <nav id='nav' hlmNavigationMenu aria-label='Main'>
        <ul id='list' hlmNavigationMenuList>
          <li hlmNavigationMenuItem>
            <button id='disabled' hlmNavigationMenuTrigger disabled>Disabled ${chevron}</button>
            <hlm-navigation-menu-content><a hlmNavigationMenuLink href='#never' (click)='$event.preventDefault()'>Never shown</a></hlm-navigation-menu-content>
          </li>${items}
        </ul>
        <hlm-navigation-menu-popup id='popup' *hlmNavigationMenuPortal />
      </nav>
    </div>
    `,
	}),
};

/** A vertical list: ArrowDown and ArrowUp move, and the content opens beside the list. */
export const Vertical: Story<BrnNavigationMenu> = {
	notes: {
		try: 'Focus a trigger, move with ArrowDown and ArrowUp, then press ArrowRight.',
		expect: 'The list moves vertically and its content opens to the right.',
	},
	render: () => ({
		template: `
    <div class='flex justify-center py-40'>
      <nav id='nav' hlmNavigationMenu orientation='vertical' aria-label='Main'>
        <ul id='list' hlmNavigationMenuList>${items}
        </ul>
        <hlm-navigation-menu-popup id='popup' *hlmNavigationMenuPortal />
      </nav>
    </div>
    `,
	}),
};

/** In a right-to-left page the list runs from the right and ArrowLeft moves to the next trigger. */
export const RightToLeft: Story<BrnNavigationMenu> = {
	notes: {
		try: 'Focus the list, press ArrowLeft and open a trigger.',
		expect: 'ArrowLeft moves to the next trigger and the popup lines up with the right edge of its trigger.',
	},
	render: () => ({
		template: `
    <div dir='rtl' class='flex justify-center py-40'>
      <nav id='nav' hlmNavigationMenu aria-label='Main'>
        <ul id='list' hlmNavigationMenuList>${items}
        </ul>
        <hlm-navigation-menu-popup id='popup' *hlmNavigationMenuPortal />
      </nav>
    </div>
    `,
	}),
};

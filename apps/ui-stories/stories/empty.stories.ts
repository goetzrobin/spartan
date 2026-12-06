import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFileX, lucideInbox, lucideSearch, lucideWifi } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import {
	HlmEmpty,
	HlmEmptyContent,
	HlmEmptyDescription,
	HlmEmptyHeader,
	HlmEmptyMedia,
	HlmEmptyTitle,
} from '@spartan-ng/helm/empty';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmEmpty>({
	title: 'Empty',
	component: HlmEmpty,
	imports: [
		NgIcon,
		HlmEmpty,
		HlmEmptyHeader,
		HlmEmptyTitle,
		HlmEmptyDescription,
		HlmEmptyContent,
		HlmEmptyMedia,
		HlmButton,
	],
	providers: [provideIcons({ lucideInbox, lucideSearch, lucideWifi, lucideFileX })],
});

export const Default: Story<HlmEmpty> = {
	render: () => ({
		template: `
      <div hlmEmpty>
        <div hlmEmptyMedia variant="icon">
          <ng-icon name="lucideInbox"/>
        </div>
        <div hlmEmptyContent>
          <div hlmEmptyHeader>
            <div hlmEmptyTitle>No items found</div>
            <div hlmEmptyDescription>
              You don't have any items yet. Create your first item to get started.
            </div>
          </div>
        </div>
      </div>
    `,
	}),
};

export const WithAction: Story<HlmEmpty> = {
	render: () => ({
		template: `
      <div hlmEmpty>
        <div hlmEmptyMedia>
          <ng-icon name="lucideInbox"/>
        </div>
        <div hlmEmptyContent>
          <div hlmEmptyHeader>
            <div hlmEmptyTitle>No items found</div>
            <div hlmEmptyDescription>
              You don't have any items yet. Create your first item to get started.
            </div>
          </div>
          <button hlmBtn>Add Item</button>
        </div>
      </div>
    `,
	}),
};

export const SearchResults: Story<HlmEmpty> = {
	render: () => ({
		template: `
      <div hlmEmpty>
        <div hlmEmptyMedia>
          <ng-icon name="lucideSearch"/>
        </div>
        <div hlmEmptyContent>
          <div hlmEmptyHeader>
            <div hlmEmptyTitle>No search results</div>
            <div hlmEmptyDescription>
              We couldn't find any results for your search. Try adjusting your search terms.
            </div>
          </div>
          <div class="flex gap-2">
            <button hlmBtn variant="outline">Clear Search</button>
            <button hlmBtn>Browse All</button>
          </div>
        </div>
      </div>
    `,
	}),
};

export const NoConnection: Story<HlmEmpty> = {
	render: () => ({
		template: `
      <div hlmEmpty>
        <div hlmEmptyMedia>
          <ng-icon name="lucideWifi"/>
        </div>
        <div hlmEmptyContent>
          <div hlmEmptyHeader>
            <div hlmEmptyTitle>No internet connection</div>
            <div hlmEmptyDescription>
              Please check your internet connection and try again.
            </div>
          </div>
          <button hlmBtn>Retry</button>
        </div>
      </div>
    `,
	}),
};

export const FileNotFound: Story<HlmEmpty> = {
	render: () => ({
		template: `
      <div hlmEmpty>
        <div hlmEmptyMedia>
          <ng-icon name="lucideFileX"/>
        </div>
        <div hlmEmptyContent>
          <div hlmEmptyHeader>
            <div hlmEmptyTitle>File not found</div>
            <div hlmEmptyDescription>
              The file you're looking for doesn't exist or has been moved.
            </div>
          </div>
          <div class="flex gap-2">
            <button hlmBtn variant="outline">Go Back</button>
            <button hlmBtn>Go Home</button>
          </div>
        </div>
      </div>
    `,
	}),
};

export const MinimalText: Story<HlmEmpty> = {
	render: () => ({
		template: `
      <div hlmEmpty>
        <div hlmEmptyContent>
          <div hlmEmptyHeader>
            <div hlmEmptyTitle>Nothing here yet</div>
          </div>
        </div>
      </div>
    `,
	}),
};

export const CustomLayout: Story<HlmEmpty> = {
	render: () => ({
		template: `
      <div class="max-w-md">
        <div hlmEmpty>
          <div hlmEmptyContent>
            <div hlmEmptyHeader>
              <div hlmEmptyTitle>Welcome to your dashboard</div>
              <div hlmEmptyDescription>
                This is where you'll see all your important information. Start by adding some data.
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2 mt-4">
              <button hlmBtn variant="outline">Import Data</button>
              <button hlmBtn>Create New</button>
            </div>
          </div>
        </div>
      </div>
    `,
	}),
};

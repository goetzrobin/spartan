import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGitBranch, lucideSearch } from '@ng-icons/lucide';
import { HlmMarkerImports } from '@spartan-ng/helm/marker';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { defineStories, type Story } from '../src/story';

export default defineStories({
	title: 'Marker',
	imports: [HlmMarkerImports, HlmSpinner, NgIcon],
	routeProviders: [provideIcons({ lucideGitBranch, lucideSearch })],
});

export const Default: Story = {
	render: () => ({
		template: `
			<div class="flex w-full max-w-sm flex-col gap-8 p-4">
				<div hlmMarker>
					<span hlmMarkerIcon><ng-icon name="lucideGitBranch" /></span>
					<span hlmMarkerContent>Switched to a new branch</span>
				</div>
				<div hlmMarker role="status">
					<span hlmMarkerIcon><hlm-spinner /></span>
					<span hlmMarkerContent class="shimmer">Thinking...</span>
				</div>
				<div hlmMarker variant="separator">
					<span hlmMarkerContent>Conversation compacted</span>
				</div>
				<div hlmMarker>
					<span hlmMarkerIcon><ng-icon name="lucideSearch" /></span>
					<span hlmMarkerContent>Explored 4 files</span>
				</div>
			</div>
		`,
	}),
};

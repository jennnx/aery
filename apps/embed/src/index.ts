/**
 * Aery Embed Loader v1
 *
 * This script scans the page for `.aery-embed` containers and injects
 * quiz iframes from quiz.tryaery.com. It handles auto-resize via postMessage
 * and provides callbacks for lifecycle events.
 */

interface AeryEmbedAPI {
  mount: (options: {
    el: HTMLElement;
    slug: string;
    mode?: 'inline' | 'fill';
  }) => void;
}

function main(): void {
  console.log('Aery Embed Loader initialized');

  // TODO: Implement loader scanning and iframe injection
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}

// Export minimal API for advanced usage
(window as typeof window & { AeryEmbed?: AeryEmbedAPI }).AeryEmbed = {
  mount: () => {
    console.log('AeryEmbed.mount() not yet implemented');
  },
};

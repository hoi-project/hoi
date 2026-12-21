// Connecting through a public node's link (routes/NodeLink.svelte). The person accepts the notice
// the page shows, then the link is opened. The node can send its configuration declaration
// before they click (it comes with its hello), which changes what accepting covers: the core
// then refuses the hash the page held. Reading the link again shows the notice and configuration
// that now apply, so the person accepts those words and not older ones.
import type { DirectoryStatus, HoiCore, NodeLinkPreview } from '@hoi/core-api';

export type NodeLinkCore = Pick<HoiCore, 'acceptNotice' | 'openNodeLink' | 'previewNodeLink'>;

export type ConnectResult = { kind: 'opened'; directory: DirectoryStatus } | { kind: 'reread'; preview: NodeLinkPreview };

export async function connectNodeLink(core: NodeLinkCore, link: string, preview: NodeLinkPreview): Promise<ConnectResult> {
  const notice = preview.notice;
  if (notice && notice.state !== 'accepted') {
    try {
      await core.acceptNotice(notice.node, notice.hash);
    } catch (err) {
      if ((err as { code?: string } | null)?.code !== 'invalid') throw err;
      const fresh = await core.previewNodeLink(link);
      // Only a changed notice is shown again; any other refusal stays an error.
      if (!fresh.notice || fresh.notice.hash === notice.hash) throw err;
      return { kind: 'reread', preview: fresh };
    }
  }
  return { kind: 'opened', directory: await core.openNodeLink(link) };
}

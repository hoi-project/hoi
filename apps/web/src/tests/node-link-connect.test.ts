import { describe, expect, it } from 'vitest';
import type { DirectoryStatus, NodeLinkPreview, NoticeView } from '@hoi/core-api';
import { connectNodeLink, type NodeLinkCore } from '../lib/node-link-connect';

const LINK = 'hoi://node?code=abc';
const directory: DirectoryStatus = { known: 0, waiting: 1, connected: 0, listings: 0 };

function notice(hash: string, state = 'pending'): NoticeView {
  return { node: 'a4'.repeat(32), hash, state } as NoticeView;
}

function preview(n?: NoticeView): NodeLinkPreview {
  return { host: '203.0.113.10:7844', scope: 'internet', verified: !!n, notice: n };
}

/** A core whose notice record now carries the node's configuration too: only `current` is accepted. */
function core(current: string, refusal = { code: 'invalid', message: "This node's notice or configuration changed since; read it again." }) {
  const calls: string[] = [];
  const c: NodeLinkCore = {
    async acceptNotice(_node, hash) {
      calls.push(`accept ${hash}`);
      if (hash !== current) throw refusal;
      return notice(hash, 'accepted');
    },
    async previewNodeLink() {
      calls.push('preview');
      return preview(notice(current));
    },
    async openNodeLink() {
      calls.push('open');
      return directory;
    },
  };
  return { c, calls };
}

describe('connecting through a node link', () => {
  it('accepts the notice the page shows, then opens the link', async () => {
    const { c, calls } = core('n1');
    expect(await connectNodeLink(c, LINK, preview(notice('n1')))).toEqual({ kind: 'opened', directory });
    expect(calls).toEqual(['accept n1', 'open']);
  });

  it('reads the link again when the configuration arrived after the page read it, and opens nothing', async () => {
    const { c, calls } = core('n1+config');
    const r = await connectNodeLink(c, LINK, preview(notice('n1')));
    expect(r.kind).toBe('reread');
    expect(r.kind === 'reread' && r.preview.notice?.hash).toBe('n1+config');
    expect(calls).toEqual(['accept n1', 'preview']);
  });

  it('then connects once the person accepts what they now read', async () => {
    const { c, calls } = core('n1+config');
    const r = await connectNodeLink(c, LINK, preview(notice('n1')));
    expect(r.kind === 'reread' && (await connectNodeLink(c, LINK, r.preview))).toEqual({ kind: 'opened', directory });
    expect(calls).toEqual(['accept n1', 'preview', 'accept n1+config', 'open']);
  });

  it('passes on any other refusal', async () => {
    const { c } = core('n1', { code: 'not-found', message: 'notice' });
    await expect(connectNodeLink(c, LINK, preview(notice('other')))).rejects.toMatchObject({ code: 'not-found' });
  });

  it('passes on the refusal when reading again shows the same notice', async () => {
    const { c } = core('n1');
    c.acceptNotice = async () => { throw { code: 'invalid', message: 'refused' }; };
    await expect(connectNodeLink(c, LINK, preview(notice('n1')))).rejects.toMatchObject({ message: 'refused' });
  });

  it('opens at once a link without a notice, or one accepted before', async () => {
    const { c, calls } = core('n1');
    await connectNodeLink(c, LINK, preview());
    await connectNodeLink(c, LINK, preview(notice('n1', 'accepted')));
    expect(calls).toEqual(['open', 'open']);
  });
});

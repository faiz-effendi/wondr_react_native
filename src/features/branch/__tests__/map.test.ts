import { describe, expect, it } from '@jest/globals';
import { branches } from '../branches';
import { mapCommand, parseMapMessage } from '../map/mapBridge';
import { buildMapHtml, mapScript } from '../map/mapHtml';

describe('parseMapMessage', () => {
  it('reads the messages of the page', () => {
    expect(parseMapMessage('{"type":"ready"}')).toEqual({ type: 'ready' });
    expect(parseMapMessage('{"type":"pinPress","id":"cikini"}')).toEqual({ type: 'pinPress', id: 'cikini' });
  });

  it.each(['', 'ready', 'null', '[]', '{}', '{"type":"other"}', '{"type":"pinPress"}', '{"type":"pinPress","id":7}'])(
    'ignores %p',
    data => {
      expect(parseMapMessage(data)).toBeNull();
    },
  );
});

describe('map page', () => {
  // The script is text, so the type check does not see a mistake in it.
  it('is valid JavaScript', () => {
    expect(() => new Function(mapScript(branches))).not.toThrow();
    expect(() => new Function(mapCommand.focus(branches, 120))).not.toThrow();
  });

  it('cannot be broken by a branch name', () => {
    const [branch] = branches;
    const html = buildMapHtml(branch ? [{ ...branch, name: '</script><b>' }] : []);
    expect(html.match(/<\/script>/g)).toHaveLength(2);
  });

  it('loads nothing but the map images', () => {
    expect(buildMapHtml(branches)).not.toMatch(/<(script|link|img)[^>]+(src|href)=/);
  });
});

import { describe, expect, test } from '@jest/globals';
import { branches } from '../branches';
import { mapCommand, parseMapMessage } from '../map/mapBridge';
import { buildMapHtml, mapScript } from '../map/mapHtml';

describe('parseMapMessage', () => {
  test('reads the messages of the page', () => {
    // Act & Assert
    expect(parseMapMessage('{"type":"ready"}')).toEqual({ type: 'ready' });
    expect(parseMapMessage('{"type":"pinPress","id":"cikini"}')).toEqual({ type: 'pinPress', id: 'cikini' });
  });

  test.each(['', 'ready', 'null', '[]', '{}', '{"type":"other"}', '{"type":"pinPress"}', '{"type":"pinPress","id":7}'])(
    'ignores %p',
    data => {
      // Act & Assert
      expect(parseMapMessage(data)).toBeNull();
    },
  );
});

describe('map page', () => {
  // The script is text, so the type check does not see a mistake in it.
  test('is valid JavaScript', () => {
    // Act & Assert
    expect(() => new Function(mapScript(branches))).not.toThrow();
    expect(() => new Function(mapCommand.focus(branches, 120))).not.toThrow();
  });

  test('cannot be broken by a branch name', () => {
    // Arrange
    const [branch] = branches;

    // Act
    const html = buildMapHtml(branch ? [{ ...branch, name: '</script><b>' }] : []);

    // Assert
    expect(html.match(/<\/script>/g)).toHaveLength(2);
  });

  test('loads nothing but the map images', () => {
    // Act & Assert
    expect(buildMapHtml(branches)).not.toMatch(/<(script|link|img)[^>]+(src|href)=/);
  });
});

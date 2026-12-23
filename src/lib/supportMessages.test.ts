import { describe, expect, it } from 'vitest';
import { sanitizeSupportMessages } from './supportMessages';

describe('sanitizeSupportMessages', () => {
  it('drops messages with empty or whitespace-only text', () => {
    const valid = { id: 'keep', label: 'Check in', text: 'Can we talk?' };

    expect(
      sanitizeSupportMessages([
        { id: 'empty', label: 'Empty', text: '' },
        valid,
        { id: 'blank', label: 'Blank', text: ' \t\n ' },
      ]),
    ).toEqual([valid]);
  });

  it('trims the label and text while preserving the existing id', () => {
    const messages = sanitizeSupportMessages([
      { id: 'm1', label: '  Check in  ', text: '\tCan we talk?\n' },
    ]);

    expect(messages).toEqual([
      { id: 'm1', label: 'Check in', text: 'Can we talk?' },
    ]);
  });

  it('numbers blank labels by position after empty messages are removed', () => {
    const messages = sanitizeSupportMessages([
      { id: 'm1', label: 'Skip', text: '' },
      { id: 'm2', label: '', text: 'Please call me.' },
      { id: 'm3', label: '   ', text: 'Can we talk?' },
    ]);

    expect(messages.map((message) => message.label)).toEqual([
      'Message 1',
      'Message 2',
    ]);
  });

  it('generates an id when the supplied id is empty', () => {
    const messages = sanitizeSupportMessages([
      { id: '', label: 'Check in', text: 'Can we talk?' },
    ]);

    expect(messages[0].id).toMatch(/^msg-\d+-0$/);
  });
});

import {
  collectUniqueTags,
  formatTagLabel,
  inferFlashcardSetTags,
  tagsForDisplay
} from './flashcard-set-tags.util';
import { FlashcardSet } from '../models';

describe('inferFlashcardSetTags', () => {
  it('tags the All set', () => {
    expect(
      inferFlashcardSetTags({
        id: 'set5',
        name: 'All',
        description: 'All flashcards',
      })
    ).toEqual(['all']);
  });

  it('tags letter sets with phonics', () => {
    const tags = inferFlashcardSetTags({
      id: 'set34',
      name: 'Letter Bb',
      description: 'Words with Bb',
    });
    expect(tags).toContain('letter');
    expect(tags).toContain('phonics');
  });

  it('tags consonant pattern sets', () => {
    const tags = inferFlashcardSetTags({
      id: 'set9',
      name: 'Consonant pattern: NG',
      description: 'NG pattern',
    });
    expect(tags).toContain('consonant pattern');
    expect(tags).toContain('phonics');
  });

  it('tags theme sets with topics when no other tags apply', () => {
    expect(
      inferFlashcardSetTags({
        id: 'set1',
        name: 'Nature',
        description: 'Nature-related vocabulary',
      })
    ).toEqual(['topics']);
  });

  it('does not add topics when phonics tags apply', () => {
    const tags = inferFlashcardSetTags({
      id: 'set34',
      name: 'Letter Bb',
      description: 'Words with Bb',
    });
    expect(tags).not.toContain('topics');
  });

  it('does not add topics when story tag applies', () => {
    expect(
      inferFlashcardSetTags({
        id: 'set41',
        name: 'Caterpillar story',
        description: 'Story set',
      })
    ).not.toContain('topics');
  });

  it('merges explicit tags with inferred tags', () => {
    const tags = inferFlashcardSetTags({
      id: 'set1',
      name: 'Nature',
      description: 'Nature-related vocabulary',
      tags: ['custom'],
    });
    expect(tags).toEqual(['custom']);
  });

  it('tags story sets with story only', () => {
    const tags = inferFlashcardSetTags({
      id: 'set41',
      name: 'Caterpillar story',
      description: 'Story set',
    });
    expect(tags).toEqual(['story']);
  });
});

describe('collectUniqueTags', () => {
  it('returns sorted unique tags', () => {
    const sets: FlashcardSet[] = [
      {
        id: 'a',
        name: 'A',
        description: '',
        flashcardIds: [],
        tags: ['letter', 'phonics'],
      },
      {
        id: 'b',
        name: 'B',
        description: '',
        flashcardIds: [],
        tags: ['story'],
      },
    ];
    expect(collectUniqueTags(sets)).toEqual([
      'letter',
      'phonics',
      'story',
    ]);
  });
});

describe('formatTagLabel', () => {
  it('capitalizes the first character', () => {
    expect(formatTagLabel('consonant pattern')).toBe('Consonant pattern');
  });
});

describe('tagsForDisplay', () => {
  it('omits the all tag on cards', () => {
    expect(tagsForDisplay(['all', 'letter'])).toEqual(['letter']);
  });
});

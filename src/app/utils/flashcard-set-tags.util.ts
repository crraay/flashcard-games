import { FlashcardSet } from '../models';

export type FlashcardSetTagInput = Pick<FlashcardSet, 'id' | 'name' | 'description'> & {
  tags?: string[];
};

function addTag(tags: Set<string>, tag: string): void {
  tags.add(tag);
}

function addPhonics(tags: Set<string>, tag: string): void {
  addTag(tags, tag);
  addTag(tags, 'phonics');
}

export function inferFlashcardSetTags(set: FlashcardSetTagInput): string[] {
  const tags = new Set<string>(set.tags ?? []);
  const name = set.name;

  if (set.id === 'set5' || name === 'All') {
    addTag(tags, 'all');
    return sortTags(tags);
  }

  if (/^Letter\s/i.test(name)) {
    addPhonics(tags, 'letter');
  }

  if (name.includes('Consonant pattern')) {
    addPhonics(tags, 'consonant pattern');
  }

  if (/Short vowel/i.test(name) || /Review short vowel/i.test(name)) {
    addPhonics(tags, 'short vowel');
  }

  if (/Long vowel/i.test(name) || /Long Vowel/i.test(name)) {
    addPhonics(tags, 'long vowel');
  }

  if (/Vowel pattern/i.test(name)) {
    addPhonics(tags, 'vowel pattern');
  }

  if (/Diagraph/i.test(name)) {
    addPhonics(tags, 'digraph');
  }

  if (/story/i.test(name)) {
    addTag(tags, 'story');
  }

  if (tags.size === 0) {
    addTag(tags, 'topics');
  }

  return sortTags(tags);
}

function sortTags(tags: Set<string>): string[] {
  return [...tags].sort((a, b) => a.localeCompare(b));
}

export function collectUniqueTags(sets: FlashcardSet[]): string[] {
  const tags = new Set<string>();
  for (const set of sets) {
    for (const tag of set.tags ?? []) {
      tags.add(tag);
    }
  }
  return sortTags(tags);
}

export function formatTagLabel(tag: string): string {
  if (!tag) {
    return tag;
  }
  return tag.charAt(0).toUpperCase() + tag.slice(1);
}

export function tagsForDisplay(tags: string[] | undefined): string[] {
  return (tags ?? []).filter(tag => tag !== 'all');
}

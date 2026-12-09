import { Injectable } from '@angular/core';
import { SightWordSet } from '../models';

@Injectable({
  providedIn: 'root'
})
export class SightWordService {
  private sets: SightWordSet[] = [
    {
      id: 'sw-his-give-is',
      name: 'his, give, is',
      description: 'Sight words: his, give, is',
      sightWords: ['his', 'give', 'is'],
      sentences: [
        'I give you a muffin.',
        'Tom is his cat.',
        'His cat is hungry so I give his cat a muffin.',
        'Give his dog a bone that is big.',
        'Is this his muffin to give?',
        'This is his hat I give to Sam.'
      ]
    },
    {
      id: 'sw-the-him-a-and',
      name: 'the, him, a, and',
      description: 'Sight words: the, him, a, and',
      sightWords: ['the', 'him', 'a', 'and'],
      sentences: [
        'The fuzzy bear is sleeping.',
        'I give him a muffin.',
        'I want a muffin and a fizzy soda.',
        'Give him a muffin and the soda.',
        'Look at him, a cat, and the dog.',
        'The frog and a bird sit with him.'
      ]
    },
    {
      id: 'sw-put-in',
      name: 'put, in',
      description: 'Sight words: put, in',
      sightWords: ['put', 'in'],
      sentences: [
        'I put them in a bag.',
        'Put the book in the box.',
        'Put the cat in the bag.',
        'I put a muffin in it.',
        'Put the hat in the chair.',
        'Can you put it in?'
      ]
    },
    {
      id: 'sw-has-at',
      name: 'has, at',
      description: 'Sight words: has, at',
      sightWords: ['has', 'at'],
      sentences: [
        'She has lunch at the beach.',
        'Tom has a muffin at home.',
        'Look at the muffin Tom has.',
        'Sam has a dog at home.',
        'She has a bag at the shop.',
        'He has fun at the park.'
      ]
    },
    {
      id: 'sw-give-us-the',
      name: 'give, us, the',
      description: 'Sight words: give, us, the',
      sightWords: ['give', 'us', 'the'],
      sentences: [
        'Give me a pen, please.',
        'Give us the muffin.',
        'Give us the book.',
        'Give the cat to us.',
        'Can you give us the bag?',
        'Give the bone to us.'
      ]
    }
  ];

  getAllSets(): SightWordSet[] {
    return this.sets.map(set => this.copySet(set));
  }

  getSetById(id: string): SightWordSet | undefined {
    const set = this.sets.find(s => s.id === id);
    if (!set) {
      return undefined;
    }
    return this.copySet(set);
  }

  private copySet(set: SightWordSet): SightWordSet {
    return {
      ...set,
      sightWords: [...set.sightWords],
      sentences: [...set.sentences]
    };
  }
}

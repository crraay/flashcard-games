import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';

import { FlashcardSetSelectorComponent } from './flashcard-set-selector.component';
import { FlashcardService } from '../../services/flashcard.service';
import { FlashcardSet } from '../../models';

const mockSets: FlashcardSet[] = [
  {
    id: 'set1',
    name: 'Nature',
    description: 'Nature vocabulary',
    flashcardIds: ['1'],
    tags: ['story'],
  },
  {
    id: 'set34',
    name: 'Letter Bb',
    description: 'Letter Bb',
    flashcardIds: ['2'],
    tags: ['letter', 'phonics'],
  },
  {
    id: 'set9',
    name: 'Consonant pattern: NG',
    description: 'NG',
    flashcardIds: ['3'],
    tags: ['consonant pattern', 'phonics'],
  },
  {
    id: 'set5',
    name: 'All',
    description: 'All flashcards',
    flashcardIds: ['1', '2', '3'],
    tags: ['all'],
  },
];

describe('FlashcardSetSelectorComponent', () => {
  let component: FlashcardSetSelectorComponent;
  let fixture: ComponentFixture<FlashcardSetSelectorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FlashcardSetSelectorComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParams: {} } }
        },
        {
          provide: FlashcardService,
          useValue: {
            getAllSets: () => mockSets.map(set => ({
              ...set,
              flashcardIds: [...set.flashcardIds],
              tags: [...(set.tags ?? [])],
            })),
          },
        },
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FlashcardSetSelectorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows all sets when no filter tags are selected', () => {
    expect(component.filteredSets.length).toBe(4);
  });

  it('filters sets with OR logic when tag chips are selected', () => {
    component.toggleFilterTag('letter');
    expect(component.filteredSets.map(s => s.id)).toEqual(['set34']);

    component.toggleFilterTag('story');
    expect(component.filteredSets.map(s => s.id).sort()).toEqual(['set1', 'set34']);
  });

  it('excludes the all tag from filter chips', () => {
    expect(component.availableTags).not.toContain('all');
    expect(component.availableTags).toContain('letter');
  });

  it('clears selected filter tags', () => {
    component.toggleFilterTag('letter');
    component.clearFilters();
    expect(component.selectedFilterTags).toEqual([]);
    expect(component.filteredSets.length).toBe(4);
  });
});

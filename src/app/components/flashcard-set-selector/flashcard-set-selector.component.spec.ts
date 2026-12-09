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

  it('shows the selected set count on the choose-a-game button', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.start-game-button');
    expect(button.textContent).toContain('Choose a Game (0)');

    component.toggleSet('set1');
    fixture.detectChanges();
    expect(button.textContent).toContain('Choose a Game (1)');

    component.toggleSet('set34');
    fixture.detectChanges();
    expect(button.textContent).toContain('Choose a Game (2)');
  });

  it('toggles selection when the set card is clicked', () => {
    const card: HTMLElement = fixture.nativeElement.querySelector('.set-set1');
    card.click();
    fixture.detectChanges();

    expect(component.isSetSelected('set1')).toBe(true);
    expect(card.classList.contains('selected')).toBe(true);

    card.click();
    fixture.detectChanges();

    expect(component.isSetSelected('set1')).toBe(false);
    expect(card.classList.contains('selected')).toBe(false);
  });

  it('toggles selection when the set checkbox is clicked', () => {
    const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('#set-set1');
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.start-game-button');

    checkbox.click();
    fixture.detectChanges();

    expect(component.isSetSelected('set1')).toBe(true);
    expect(checkbox.checked).toBe(true);
    expect(button.textContent).toContain('Choose a Game (1)');

    checkbox.click();
    fixture.detectChanges();

    expect(component.isSetSelected('set1')).toBe(false);
    expect(checkbox.checked).toBe(false);
    expect(button.textContent).toContain('Choose a Game (0)');
  });

  it('toggles selection when the checkbox label is clicked', () => {
    const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="set-set1"]');
    const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('#set-set1');
    const card: HTMLElement = fixture.nativeElement.querySelector('.set-set1');

    label.click();
    fixture.detectChanges();

    expect(component.isSetSelected('set1')).toBe(true);
    expect(checkbox.checked).toBe(true);
    expect(card.classList.contains('selected')).toBe(true);

    label.click();
    fixture.detectChanges();

    expect(component.isSetSelected('set1')).toBe(false);
    expect(checkbox.checked).toBe(false);
    expect(card.classList.contains('selected')).toBe(false);
  });
});

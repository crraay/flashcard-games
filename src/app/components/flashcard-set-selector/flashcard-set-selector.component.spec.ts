import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';

import { FlashcardSetSelectorComponent } from './flashcard-set-selector.component';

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
        }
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
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActivatedRoute } from '@angular/router';

import { LetterMatchingComponent } from './letter-matching.component';

describe('LetterMatchingComponent', () => {
  let component: LetterMatchingComponent;
  let fixture: ComponentFixture<LetterMatchingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LetterMatchingComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParams: { sets: 'set1' },
              url: [{ path: 'games' }, { path: 'letter-matching' }]
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LetterMatchingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

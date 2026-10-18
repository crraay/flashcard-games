import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { SightWordsHuntingComponent } from './sight-words-hunting.component';

describe('SightWordsHuntingComponent', () => {
  let component: SightWordsHuntingComponent;
  let fixture: ComponentFixture<SightWordsHuntingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SightWordsHuntingComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParams: { set: 'sw-his-give-is' },
              url: [{ path: 'games' }, { path: 'sight-words-hunting' }]
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SightWordsHuntingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

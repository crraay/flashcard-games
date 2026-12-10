import { TestBed } from '@angular/core/testing';

import { PrizeService } from './prize.service';

describe('PrizeService', () => {
  let service: PrizeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PrizeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('does not repeat a prize until every prize has been shown', () => {
    const allIds = service.getAllPrizes().map(prize => prize.id);
    const seen = new Set<string>();

    for (let i = 0; i < allIds.length; i++) {
      const prize = service.getRandomPrize();
      expect(seen.has(prize.id)).withContext(`duplicate ${prize.caption} at draw ${i + 1}`).toBeFalse();
      seen.add(prize.id);
    }

    expect(seen.size).toBe(allIds.length);
    expect([...seen].sort()).toEqual([...allIds].sort());
  });

  it('starts a new round after every prize has been shown', () => {
    const allIds = new Set(service.getAllPrizes().map(prize => prize.id));

    for (let i = 0; i < allIds.size; i++) {
      service.getRandomPrize();
    }

    const nextRoundPrize = service.getRandomPrize();
    expect(allIds.has(nextRoundPrize.id)).toBeTrue();
  });
});

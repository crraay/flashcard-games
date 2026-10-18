import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { SightWordSet } from '../../models';
import { SightWordService } from '../../services/sight-word.service';
import { FlashcardService } from '../../services/flashcard.service';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { GameCompletionComponent } from '../../components/game-completion/game-completion.component';

interface PoolWord {
  id: string;
  display: string;
  normalized: string;
  isSightWord: boolean;
  sightWordKey: string | null;
  found: boolean;
  rotation: number;
  scale: number;
  fontSizeRem: number;
  leftPct: number;
  topPct: number;
  centerPx: number;
  centerPy: number;
}

interface SightWordProgress {
  display: string;
  normalized: string;
  shapeIndex: number;
  foundCount: number;
  totalCount: number;
}

const SHAPE_COUNT = 6;

@Component({
  selector: 'fg-sight-words-hunting',
  standalone: true,
  imports: [CommonModule, GameCompletionComponent],
  templateUrl: './sight-words-hunting.component.html',
  styleUrl: './sight-words-hunting.component.scss'
})
export class SightWordsHuntingComponent implements OnInit, OnDestroy {
  private static readonly MIN_COPIES = 5;
  private static readonly MAX_COPIES = 7;

  @ViewChild('wordPool') wordPoolRef?: ElementRef<HTMLElement>;

  selectedSet: SightWordSet | null = null;
  poolLayoutReady = false;
  pool: PoolWord[] = [];
  progress: SightWordProgress[] = [];
  gameComplete = false;
  gameId = '';
  missPoolId: string | null = null;
  private missTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private poolLayoutTimer: ReturnType<typeof setTimeout> | null = null;
  private nextPoolId = 0;

  constructor(
    private sightWordService: SightWordService,
    private flashcardService: FlashcardService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const setId = this.route.snapshot.queryParams['set'];
    if (!setId) {
      this.router.navigate(['/']);
      return;
    }

    const urlSegments = this.route.snapshot.url;
    this.gameId = urlSegments.length > 1 ? urlSegments[1].path : '';

    this.selectedSet = this.sightWordService.getSetById(setId) ?? null;
    if (!this.selectedSet) {
      this.router.navigate(['/']);
      return;
    }

    this.initializeGame();
  }

  ngOnDestroy(): void {
    this.clearMiss();
    this.clearPoolLayoutTimer();
  }

  initializeGame(): void {
    if (!this.selectedSet) {
      return;
    }

    const sightWordLookup = new Map<string, string>();
    for (const word of this.selectedSet.sightWords) {
      const normalized = this.normalizeWord(word);
      if (normalized) {
        sightWordLookup.set(normalized, word);
      }
    }

    const totalsByKey = new Map<string, number>();
    const items: PoolWord[] = [];
    let targetCopyCount = 0;

    for (const [normalized, display] of sightWordLookup) {
      const copies = this.randomInt(
        SightWordsHuntingComponent.MIN_COPIES,
        SightWordsHuntingComponent.MAX_COPIES
      );
      totalsByKey.set(normalized, copies);
      targetCopyCount += copies;

      for (let i = 0; i < copies; i++) {
        items.push(this.createPoolWord(display, normalized, true, normalized));
      }
    }

    const { width: poolW, height: poolH } = this.estimatePoolDimensions();
    const distractorCount = this.computeDistractorCount(targetCopyCount, poolW, poolH);
    const distractors = this.pickDistractors(distractorCount, sightWordLookup);
    for (const display of distractors) {
      const normalized = this.normalizeWord(display);
      items.push(this.createPoolWord(display, normalized, false, null));
    }

    this.shuffleArray(items);
    this.assignScatterPositions(items);
    this.poolLayoutReady = false;
    this.pool = items;
    this.schedulePoolLayout();

    this.progress = this.selectedSet.sightWords.map((display, index) => {
      const normalized = this.normalizeWord(display);
      return {
        display,
        normalized,
        shapeIndex: index % SHAPE_COUNT,
        foundCount: 0,
        totalCount: totalsByKey.get(normalized) ?? 0
      };
    });

    this.gameComplete = false;
    this.clearMiss();
  }

  onWordClick(word: PoolWord): void {
    if (this.gameComplete || word.found) {
      return;
    }

    if (word.isSightWord && word.sightWordKey) {
      word.found = true;
      this.clearMiss();
      const entry = this.progress.find(p => p.normalized === word.sightWordKey);
      if (entry) {
        entry.foundCount++;
      }
      if (this.allTargetsFound()) {
        this.gameComplete = true;
      }
      return;
    }

    this.showMiss(word.id);
  }

  allTargetsFound(): boolean {
    return this.progress.every(p => p.foundCount >= p.totalCount && p.totalCount > 0);
  }

  isProgressComplete(item: SightWordProgress): boolean {
    return item.foundCount >= item.totalCount && item.totalCount > 0;
  }

  shapeClass(shapeIndex: number): string {
    return `shape-${shapeIndex % SHAPE_COUNT}`;
  }

  /** Padding scales with word length so clip-path shapes wrap short and long words. */
  shapeSizeStyle(display: string, shapeIndex: number): { padding: string } {
    const len = Math.max(display.length, 1);
    const padX = 0.52 + len * 0.125;
    const padY = 0.34 + Math.min(len, 12) * 0.034;
    const inset = 5;
    const idx = shapeIndex % SHAPE_COUNT;

    switch (idx) {
      case 0: {
        const heartPadX = 0.4 + len * 0.1;
        const heartPadY = 0.32 + Math.min(len, 12) * 0.032;
        return {
          padding: `calc(${heartPadY + 0.08}em + ${inset - 1}px) calc(${heartPadX + 0.12}em + ${inset}px) calc(${heartPadY + 0.14}em + ${inset + 1}px)`
        };
      }
      case 1: {
        const starPad = 0.36 + len * 0.085;
        const starInset = `${inset + 1}px`;
        return {
          padding: `calc(${starPad + 0.12}em + ${starInset}) calc(${starPad + 0.12}em + ${starInset})`
        };
      }
      case 2:
        return {
          padding: `calc(${padY + 0.24}em + ${inset + 2}px) calc(${padX + 0.16}em + ${inset + 1}px) calc(${padY + 0.1}em + ${inset}px)`
        };
      case 3: {
        const ovalPadX = 0.26 + len * 0.06;
        const ovalPadY = 0.2 + Math.min(len, 12) * 0.016;
        return {
          padding: `calc(${ovalPadY + 0.03}em + ${inset - 3}px) calc(${ovalPadX + 0.06}em + ${inset - 2}px)`
        };
      }
      case 4:
        return { padding: `calc(${padY + 0.12}em + ${inset}px) calc(${padX + 0.26}em + ${inset + 1}px)` };
      default:
        return { padding: `calc(${padY + 0.1}em + ${inset}px) calc(${padX + 0.22}em + ${inset + 1}px)` };
    }
  }

  poolWordLeft(word: PoolWord): string {
    return this.poolLayoutReady ? `${word.centerPx}px` : `${word.leftPct}%`;
  }

  poolWordTop(word: PoolWord): string {
    return this.poolLayoutReady ? `${word.centerPy}px` : `${word.topPct}%`;
  }

  poolWordTransform(word: PoolWord): string {
    const rotateScale = `rotate(${word.rotation}deg) scale(${word.scale})`;
    if (this.poolLayoutReady) {
      return `translate(-50%, -50%) ${rotateScale}`;
    }
    return rotateScale;
  }

  shapeIndexForPoolWord(word: PoolWord): number {
    if (!word.sightWordKey) {
      return 0;
    }
    const entry = this.progress.find(p => p.normalized === word.sightWordKey);
    return entry?.shapeIndex ?? 0;
  }

  restartGame(): void {
    this.initializeGame();
  }

  getCompletionMessage(): string {
    return 'You found all the sight words!';
  }

  goBack(): void {
    if (this.gameId) {
      this.router.navigate(['/sight-word-sets', this.gameId, 'select']);
    } else {
      this.router.navigate(['/']);
    }
  }

  normalizeWord(token: string): string {
    return token.toLowerCase().replace(/[^a-z0-9']/g, '');
  }

  private createPoolWord(
    display: string,
    normalized: string,
    isSightWord: boolean,
    sightWordKey: string | null
  ): PoolWord {
    return {
      id: `pw-${this.nextPoolId++}`,
      display,
      normalized,
      isSightWord,
      sightWordKey,
      found: false,
      rotation: this.randomInt(-38, 38),
      scale: 0.82 + Math.random() * 0.38,
      fontSizeRem: Math.round((0.85 + Math.random() * 1.05) * 20) / 20,
      leftPct: 0,
      topPct: 0,
      centerPx: 0,
      centerPy: 0
    };
  }

  /** Random seed across full pool; separation pass uses measured boxes. */
  private assignScatterPositions(items: PoolWord[]): void {
    for (const item of items) {
      item.leftPct = 2 + Math.random() * 84;
      item.topPct = 2 + Math.random() * 90;
    }
  }

  private estimatePoolDimensions(): { width: number; height: number } {
    const sidebarAndGap = 304;
    const horizontalInset = 48;
    const containerW = Math.min(1400, window.innerWidth * 0.98);
    const width = Math.max(300, containerW - sidebarAndGap - horizontalInset);
    const height = Math.max(280, window.innerHeight - 200);
    return { width, height };
  }

  private computeDistractorCount(
    targetCopyCount: number,
    poolW: number,
    poolH: number
  ): number {
    const avgCellW = 108;
    const avgCellH = 46;
    const cellArea = avgCellW * avgCellH;
    const usableArea = poolW * poolH * 0.8;
    const capacity = Math.floor(usableArea / cellArea);
    const desiredTotal = Math.floor(capacity * 0.68);
    const minTotal = targetCopyCount + Math.max(20, Math.round(targetCopyCount * 1.75));
    const totalWords = Math.max(minTotal, desiredTotal);
    const distractors = totalWords - targetCopyCount;
    return Math.min(200, Math.max(distractors, 12));
  }

  private schedulePoolLayout(): void {
    this.clearPoolLayoutTimer();
    this.poolLayoutTimer = setTimeout(() => {
      requestAnimationFrame(() => this.resolvePoolOverlaps());
    }, 0);
  }

  private resolvePoolOverlaps(): void {
    const poolEl = this.wordPoolRef?.nativeElement;
    if (!poolEl || this.pool.length === 0 || this.gameComplete) {
      return;
    }

    const poolW = poolEl.clientWidth;
    const poolH = poolEl.clientHeight;
    if (poolW < 20 || poolH < 20) {
      return;
    }

    const buttons = poolEl.querySelectorAll<HTMLElement>('.pool-word');
    if (buttons.length !== this.pool.length) {
      return;
    }

    interface LayoutBody {
      word: PoolWord;
      cx: number;
      cy: number;
      hw: number;
      hh: number;
    }

    const poolRect = poolEl.getBoundingClientRect();
    const gap = 6;
    const bodies: LayoutBody[] = [];

    buttons.forEach((el, index) => {
      const rect = el.getBoundingClientRect();
      bodies.push({
        word: this.pool[index],
        cx: rect.left - poolRect.left + rect.width / 2,
        cy: rect.top - poolRect.top + rect.height / 2,
        hw: rect.width / 2 + gap,
        hh: rect.height / 2 + gap
      });
    });

    const margin = 8;
    const iterations = 140;

    for (let iter = 0; iter < iterations; iter++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          this.separateBodies(bodies[i], bodies[j]);
        }
      }

      for (const body of bodies) {
        body.cx = Math.max(body.hw + margin, Math.min(poolW - body.hw - margin, body.cx));
        body.cy = Math.max(body.hh + margin, Math.min(poolH - body.hh - margin, body.cy));
      }
    }

    for (const body of bodies) {
      body.word.centerPx = body.cx;
      body.word.centerPy = body.cy;
    }

    this.poolLayoutReady = true;
  }

  private separateBodies(a: { cx: number; cy: number; hw: number; hh: number }, b: {
    cx: number;
    cy: number;
    hw: number;
    hh: number;
  }): void {
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    const overlapX = a.hw + b.hw - Math.abs(dx);
    const overlapY = a.hh + b.hh - Math.abs(dy);

    if (overlapX <= 0 || overlapY <= 0) {
      return;
    }

    if (overlapX < overlapY) {
      const shift = overlapX / 2 * (dx === 0 ? (Math.random() > 0.5 ? 1 : -1) : Math.sign(dx));
      a.cx -= shift;
      b.cx += shift;
    } else {
      const shift = overlapY / 2 * (dy === 0 ? (Math.random() > 0.5 ? 1 : -1) : Math.sign(dy));
      a.cy -= shift;
      b.cy += shift;
    }
  }

  private clearPoolLayoutTimer(): void {
    if (this.poolLayoutTimer !== null) {
      clearTimeout(this.poolLayoutTimer);
      this.poolLayoutTimer = null;
    }
  }

  private pickDistractors(count: number, exclude: Map<string, string>): string[] {
    const candidates = this.flashcardService
      .getAllFlashcards()
      .map(card => card.caption.trim())
      .filter(caption => caption.split(/\s+/).length === 1)
      .map(caption => this.normalizeWord(caption))
      .filter(normalized => normalized.length > 0 && !exclude.has(normalized));

    const unique = [...new Set(candidates)];
    this.shuffleArray(unique);

    const picked: string[] = [];
    if (unique.length === 0) {
      return picked;
    }

    for (let i = 0; i < count; i++) {
      picked.push(unique[i % unique.length]);
    }
    return picked;
  }

  private showMiss(poolId: string): void {
    this.clearMiss();
    this.missPoolId = poolId;
    this.missTimeoutId = setTimeout(() => {
      this.missPoolId = null;
      this.missTimeoutId = null;
    }, 600);
  }

  private clearMiss(): void {
    if (this.missTimeoutId !== null) {
      clearTimeout(this.missTimeoutId);
      this.missTimeoutId = null;
    }
    this.missPoolId = null;
  }

  private randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  private shuffleArray<T>(array: T[]): void {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }
}

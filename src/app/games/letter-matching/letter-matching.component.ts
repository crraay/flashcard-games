import { ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { CdkDragEnd, DragDropModule } from '@angular/cdk/drag-drop';
import { navigateToGameSelector, parseSetsQueryParam } from '../../utils/navigation.util';
import { GameCompletionComponent } from '../../components/game-completion/game-completion.component';

interface LetterChoice {
  letter: string;
  selected: boolean;
}

interface PlayTile {
  id: string;
  letter: string;
  display: string;
  isUppercase: boolean;
  x: number;
  y: number;
  zIndex: number;
  separating?: boolean;
}

interface FlyingMatch {
  id: number;
  pair: string;
  startX: number;
  startY: number;
  width: number;
  height: number;
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  active: boolean;
}

interface Point {
  x: number;
  y: number;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const MATCH_OVERLAP = 0.35;
const TILE_W = 80;
const TILE_H = 80;
const MATCHED_CHIP_W = 64;
const MATCHED_CHIP_H = 56;
const TRAY_GAP = 8;
const FLY_MS = 480;
const MISS_MS = 600;
const SEPARATE_PX = 36;

@Component({
  selector: 'fg-letter-matching',
  standalone: true,
  imports: [CommonModule, GameCompletionComponent, DragDropModule],
  templateUrl: './letter-matching.component.html',
  styleUrl: './letter-matching.component.scss'
})
export class LetterMatchingComponent implements OnInit, OnDestroy {
  @ViewChild('playArea') playAreaRef?: ElementRef<HTMLElement>;
  @ViewChild('trayChips') trayChipsRef?: ElementRef<HTMLElement>;

  phase: 'select' | 'play' = 'select';
  alphabet: LetterChoice[] = ALPHABET.map(letter => ({ letter, selected: false }));
  playTiles: PlayTile[] = [];
  matchedPairs: string[] = [];
  flyingMatches: FlyingMatch[] = [];
  missEmoji: Point | null = null;
  gameComplete = false;
  layoutReady = false;
  setIds: string[] = [];
  gameId = '';
  roundPairCount = 0;

  private nextZ = 1;
  private nextFlyId = 1;
  private scatterAttempts = 0;
  private scatterTimer: ReturnType<typeof setTimeout> | null = null;
  private missTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private flyTimeouts = new Map<number, ReturnType<typeof setTimeout>>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.setIds = parseSetsQueryParam(this.route.snapshot.queryParams['sets']);
    const urlSegments = this.route.snapshot.url;
    this.gameId = urlSegments.length > 1 ? urlSegments[1].path : '';
  }

  ngOnDestroy(): void {
    this.clearScatterTimer();
    this.clearMiss();
    this.clearFlyTimeouts();
  }

  get selectedCount(): number {
    return this.alphabet.filter(choice => choice.selected).length;
  }

  get totalPairs(): number {
    return this.roundPairCount;
  }

  get matchedCount(): number {
    return this.matchedPairs.length + this.flyingMatches.length;
  }

  toggleLetter(choice: LetterChoice): void {
    choice.selected = !choice.selected;
  }

  selectAll(): void {
    for (const choice of this.alphabet) {
      choice.selected = true;
    }
  }

  clearSelection(): void {
    for (const choice of this.alphabet) {
      choice.selected = false;
    }
  }

  startGame(): void {
    if (this.selectedCount === 0) {
      return;
    }

    this.phase = 'play';
    this.initializePlay();
  }

  restartGame(): void {
    this.initializePlay();
  }

  goBack(): void {
    if (this.phase === 'play') {
      this.resetPlayState();
      this.phase = 'select';
      return;
    }

    navigateToGameSelector(this.router, this.setIds);
  }

  getCompletionMessage(): string {
    const count = this.matchedPairs.length;
    const label = count === 1 ? 'pair' : 'pairs';
    return `You matched ${count} letter ${label}!`;
  }

  onDragStarted(tile: PlayTile): void {
    tile.separating = false;
    this.nextZ += 1;
    tile.zIndex = this.nextZ;
  }

  onDragEnded(event: CdkDragEnd, tile: PlayTile): void {
    const playEl = this.playAreaRef?.nativeElement;
    if (!playEl) {
      event.source.reset();
      return;
    }

    const tileEl = event.source.element.nativeElement;
    const playRect = playEl.getBoundingClientRect();
    const tileRect = tileEl.getBoundingClientRect();

    const maxX = Math.max(0, playEl.clientWidth - tileEl.offsetWidth);
    const maxY = Math.max(0, playEl.clientHeight - tileEl.offsetHeight);
    tile.x = Math.max(0, Math.min(tileRect.left - playRect.left, maxX));
    tile.y = Math.max(0, Math.min(tileRect.top - playRect.top, maxY));
    tileEl.style.left = `${tile.x}px`;
    tileEl.style.top = `${tile.y}px`;
    this.cdr.detectChanges();
    event.source.reset();

    this.tryMatch(tile, tileRect, playEl);
  }

  trackTile(_index: number, tile: PlayTile): string {
    return tile.id;
  }

  trackPair(index: number, pair: string): string {
    return `${index}-${pair}`;
  }

  private initializePlay(): void {
    this.resetPlayState();
    this.roundPairCount = this.selectedCount;
    this.playTiles = this.createPlayTiles();
    this.cdr.detectChanges();
    this.scatterTiles();
    if (!this.layoutReady) {
      this.scheduleScatter();
    }
  }

  private resetPlayState(): void {
    this.clearScatterTimer();
    this.clearMiss();
    this.clearFlyTimeouts();
    this.gameComplete = false;
    this.matchedPairs = [];
    this.flyingMatches = [];
    this.layoutReady = false;
    this.nextZ = 1;
    this.scatterAttempts = 0;
    this.playTiles = [];
  }

  private createPlayTiles(): PlayTile[] {
    const tiles: PlayTile[] = [];
    for (const choice of this.alphabet) {
      if (!choice.selected) {
        continue;
      }

      tiles.push({
        id: `${choice.letter}-upper`,
        letter: choice.letter,
        display: choice.letter,
        isUppercase: true,
        x: 0,
        y: 0,
        zIndex: 1
      });
      tiles.push({
        id: `${choice.letter}-lower`,
        letter: choice.letter,
        display: choice.letter.toLowerCase(),
        isUppercase: false,
        x: 0,
        y: 0,
        zIndex: 1
      });
    }

    this.shuffleArray(tiles);
    return tiles;
  }

  private scheduleScatter(): void {
    this.clearScatterTimer();
    this.scatterTimer = setTimeout(() => {
      this.scatterTimer = null;
      this.scatterTiles();
      if (!this.layoutReady && this.scatterAttempts < 30) {
        this.scatterAttempts++;
        this.scheduleScatter();
      }
    }, 16);
  }

  private scatterTiles(): void {
    const playEl = this.playAreaRef?.nativeElement;
    if (!playEl || this.playTiles.length === 0 || playEl.clientWidth < 20 || playEl.clientHeight < 20) {
      return;
    }

    const maxX = Math.max(0, playEl.clientWidth - TILE_W);
    const maxY = Math.max(0, playEl.clientHeight - TILE_H);

    for (const tile of this.playTiles) {
      tile.x = Math.random() * maxX;
      tile.y = Math.random() * maxY;
    }

    this.separateMatchingPairs(maxX, maxY);
    this.nudgeOverlaps(maxX, maxY);
    this.layoutReady = true;
  }

  private separateMatchingPairs(maxX: number, maxY: number): void {
    const byLetter = new Map<string, PlayTile[]>();
    for (const tile of this.playTiles) {
      const group = byLetter.get(tile.letter) ?? [];
      group.push(tile);
      byLetter.set(tile.letter, group);
    }

    for (const group of byLetter.values()) {
      if (group.length < 2) {
        continue;
      }
      const [a, b] = group;
      if (!this.boxesOverlap(a, b, TILE_W, TILE_H)) {
        continue;
      }
      b.x = Math.max(0, Math.min(maxX, a.x + TILE_W + 12));
      b.y = Math.max(0, Math.min(maxY, a.y + TILE_H + 12));
      if (this.boxesOverlap(a, b, TILE_W, TILE_H)) {
        b.x = Math.max(0, a.x - TILE_W - 12);
        b.y = Math.max(0, a.y - TILE_H - 12);
      }
    }
  }

  private nudgeOverlaps(maxX: number, maxY: number): void {
    const gap = 8;
    for (let pass = 0; pass < 40; pass++) {
      let moved = false;
      for (let i = 0; i < this.playTiles.length; i++) {
        for (let j = i + 1; j < this.playTiles.length; j++) {
          const a = this.playTiles[i];
          const b = this.playTiles[j];
          if (!this.boxesOverlap(a, b, TILE_W - 16, TILE_H - 16)) {
            continue;
          }
          const dx = a.x - b.x || (Math.random() - 0.5);
          const dy = a.y - b.y || (Math.random() - 0.5);
          const dist = Math.hypot(dx, dy) || 1;
          const push = gap / dist;
          a.x = Math.max(0, Math.min(maxX, a.x + dx * push));
          a.y = Math.max(0, Math.min(maxY, a.y + dy * push));
          b.x = Math.max(0, Math.min(maxX, b.x - dx * push));
          b.y = Math.max(0, Math.min(maxY, b.y - dy * push));
          moved = true;
        }
      }
      if (!moved) {
        break;
      }
    }
  }

  private boxesOverlap(a: PlayTile, b: PlayTile, width: number, height: number): boolean {
    return !(
      a.x + width <= b.x ||
      b.x + width <= a.x ||
      a.y + height <= b.y ||
      b.y + height <= a.y
    );
  }

  private tryMatch(dragged: PlayTile, draggedRect: DOMRect, playEl: HTMLElement): void {
    const others = Array.from(playEl.querySelectorAll<HTMLElement>('[data-tile-id]'));
    let bestTile: PlayTile | null = null;
    let bestEl: HTMLElement | null = null;
    let bestOverlap = 0;

    for (const el of others) {
      const id = el.getAttribute('data-tile-id');
      if (!id || id === dragged.id) {
        continue;
      }
      const other = this.playTiles.find(tile => tile.id === id);
      if (!other) {
        continue;
      }
      const overlap = this.overlapRatio(draggedRect, el.getBoundingClientRect());
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestTile = other;
        bestEl = el;
      }
    }

    if (!bestTile || !bestEl || bestOverlap < MATCH_OVERLAP) {
      return;
    }

    if (!this.isMatchingPair(dragged, bestTile)) {
      this.rejectPair(dragged, bestTile, playEl, draggedRect, bestEl.getBoundingClientRect());
      return;
    }

    this.flyMatchedPair(dragged, bestTile, draggedRect, bestEl.getBoundingClientRect());
  }

  private isMatchingPair(a: PlayTile, b: PlayTile): boolean {
    return a.letter === b.letter && a.isUppercase !== b.isUppercase;
  }

  private flyMatchedPair(
    a: PlayTile,
    b: PlayTile,
    aRect: DOMRect,
    bRect: DOMRect
  ): void {
    const pair = `${a.letter}${a.letter.toLowerCase()}`;
    const startX = (aRect.left + bRect.left) / 2;
    const startY = (aRect.top + bRect.top) / 2;
    const width = (aRect.width + bRect.width) / 2;
    const height = (aRect.height + bRect.height) / 2;
    const dest = this.nextTraySlot();

    this.playTiles = this.playTiles.filter(tile => tile.id !== a.id && tile.id !== b.id);

    const fly: FlyingMatch = {
      id: this.nextFlyId++,
      pair,
      startX,
      startY,
      width,
      height,
      dx: dest.x - startX,
      dy: dest.y - startY,
      scaleX: MATCHED_CHIP_W / width,
      scaleY: MATCHED_CHIP_H / height,
      active: false
    };
    this.flyingMatches = [...this.flyingMatches, fly];
    this.cdr.detectChanges();

    requestAnimationFrame(() => {
      fly.active = true;
      this.cdr.detectChanges();
    });

    const timeoutId = setTimeout(() => this.landFlyer(fly.id), FLY_MS);
    this.flyTimeouts.set(fly.id, timeoutId);
  }

  private nextTraySlot(): Point {
    const chipsEl = this.trayChipsRef?.nativeElement;
    if (!chipsEl) {
      return { x: 24, y: 24 };
    }

    const row = chipsEl.getBoundingClientRect();
    const index = this.matchedPairs.length + this.flyingMatches.length;
    const strideX = MATCHED_CHIP_W + TRAY_GAP;
    const strideY = MATCHED_CHIP_H + TRAY_GAP;
    const cols = Math.max(1, Math.floor((row.width + TRAY_GAP) / strideX));
    const col = index % cols;
    const rowIndex = Math.floor(index / cols);

    return {
      x: row.left + col * strideX,
      y: row.top + rowIndex * strideY
    };
  }

  private landFlyer(id: number): void {
    const timeoutId = this.flyTimeouts.get(id);
    if (timeoutId) {
      clearTimeout(timeoutId);
      this.flyTimeouts.delete(id);
    }

    const fly = this.flyingMatches.find(item => item.id === id);
    if (!fly) {
      return;
    }

    this.matchedPairs = [...this.matchedPairs, fly.pair];
    this.flyingMatches = this.flyingMatches.filter(item => item.id !== id);

    if (this.playTiles.length === 0 && this.flyingMatches.length === 0) {
      this.gameComplete = true;
    }
    this.cdr.detectChanges();
  }

  private rejectPair(
    dragged: PlayTile,
    other: PlayTile,
    playEl: HTMLElement,
    draggedRect: DOMRect,
    otherRect: DOMRect
  ): void {
    const playRect = playEl.getBoundingClientRect();
    const overlapLeft = Math.max(draggedRect.left, otherRect.left);
    const overlapRight = Math.min(draggedRect.right, otherRect.right);
    const overlapTop = Math.max(draggedRect.top, otherRect.top);
    const overlapBottom = Math.min(draggedRect.bottom, otherRect.bottom);
    this.missEmoji = {
      x: (overlapLeft + overlapRight) / 2 - playRect.left,
      y: (overlapTop + overlapBottom) / 2 - playRect.top
    };

    let dx = draggedRect.left + draggedRect.width / 2 - (otherRect.left + otherRect.width / 2);
    let dy = draggedRect.top + draggedRect.height / 2 - (otherRect.top + otherRect.height / 2);
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
      dx = 1;
    }
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    const maxDragX = Math.max(0, playEl.clientWidth - draggedRect.width);
    const maxDragY = Math.max(0, playEl.clientHeight - draggedRect.height);
    const maxOtherX = Math.max(0, playEl.clientWidth - otherRect.width);
    const maxOtherY = Math.max(0, playEl.clientHeight - otherRect.height);

    dragged.separating = true;
    other.separating = true;
    this.cdr.detectChanges();

    requestAnimationFrame(() => {
      dragged.x = Math.max(0, Math.min(maxDragX, dragged.x + ux * SEPARATE_PX));
      dragged.y = Math.max(0, Math.min(maxDragY, dragged.y + uy * SEPARATE_PX));
      other.x = Math.max(0, Math.min(maxOtherX, other.x - ux * SEPARATE_PX));
      other.y = Math.max(0, Math.min(maxOtherY, other.y - uy * SEPARATE_PX));
      this.cdr.detectChanges();
    });

    this.clearMissTimerOnly();
    this.missTimeoutId = setTimeout(() => {
      this.missEmoji = null;
      dragged.separating = false;
      other.separating = false;
      this.missTimeoutId = null;
    }, MISS_MS);
  }

  private overlapRatio(a: DOMRect, b: DOMRect): number {
    const left = Math.max(a.left, b.left);
    const right = Math.min(a.right, b.right);
    const top = Math.max(a.top, b.top);
    const bottom = Math.min(a.bottom, b.bottom);
    const width = Math.max(0, right - left);
    const height = Math.max(0, bottom - top);
    const intersection = width * height;
    if (intersection <= 0) {
      return 0;
    }
    const smaller = Math.min(a.width * a.height, b.width * b.height);
    return smaller > 0 ? intersection / smaller : 0;
  }

  private shuffleArray<T>(array: T[]): void {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  private clearScatterTimer(): void {
    if (this.scatterTimer !== null) {
      clearTimeout(this.scatterTimer);
      this.scatterTimer = null;
    }
  }

  private clearMiss(): void {
    this.clearMissTimerOnly();
    this.missEmoji = null;
  }

  private clearMissTimerOnly(): void {
    if (this.missTimeoutId !== null) {
      clearTimeout(this.missTimeoutId);
      this.missTimeoutId = null;
    }
  }

  private clearFlyTimeouts(): void {
    for (const timeoutId of this.flyTimeouts.values()) {
      clearTimeout(timeoutId);
    }
    this.flyTimeouts.clear();
  }
}

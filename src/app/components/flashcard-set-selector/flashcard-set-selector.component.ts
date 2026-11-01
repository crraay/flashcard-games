import { Component, OnInit } from '@angular/core';
import { FlashcardSet } from '../../models';
import { FlashcardService } from '../../services/flashcard.service';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { navigateToGameSelector, parseSetsQueryParam } from '../../utils/navigation.util';
import {
  collectUniqueTags,
  formatTagLabel,
  tagsForDisplay
} from '../../utils/flashcard-set-tags.util';

@Component({
  selector: 'fg-flashcard-set-selector',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './flashcard-set-selector.component.html',
  styleUrl: './flashcard-set-selector.component.scss'
})
export class FlashcardSetSelectorComponent implements OnInit {
  allSets: FlashcardSet[] = [];
  availableTags: string[] = [];
  selectedFilterTags: string[] = [];
  selectedSetIds: string[] = [];

  constructor(
    private flashcardService: FlashcardService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.allSets = this.flashcardService.getAllSets();
    this.availableTags = collectUniqueTags(this.allSets).filter(tag => tag !== 'all');
    this.selectedSetIds = parseSetsQueryParam(this.route.snapshot.queryParams['sets']);
  }

  get filteredSets(): FlashcardSet[] {
    if (this.selectedFilterTags.length === 0) {
      return this.allSets;
    }
    return this.allSets.filter(set =>
      (set.tags ?? []).some(tag => this.selectedFilterTags.includes(tag))
    );
  }

  toggleFilterTag(tag: string): void {
    const index = this.selectedFilterTags.indexOf(tag);
    if (index > -1) {
      this.selectedFilterTags.splice(index, 1);
    } else {
      this.selectedFilterTags.push(tag);
    }
  }

  isFilterTagActive(tag: string): boolean {
    return this.selectedFilterTags.includes(tag);
  }

  clearFilters(): void {
    this.selectedFilterTags = [];
  }

  formatTagLabel(tag: string): string {
    return formatTagLabel(tag);
  }

  displayTagsForSet(set: FlashcardSet): string[] {
    return tagsForDisplay(set.tags);
  }

  toggleSet(setId: string): void {
    const index = this.selectedSetIds.indexOf(setId);
    if (index > -1) {
      this.selectedSetIds.splice(index, 1);
    } else {
      this.selectedSetIds.push(setId);
    }
  }

  isSetSelected(setId: string): boolean {
    return this.selectedSetIds.includes(setId);
  }

  continueToGames(): void {
    if (this.selectedSetIds.length === 0) {
      return;
    }
    navigateToGameSelector(this.router, this.selectedSetIds);
  }
}

import { Component, OnInit } from '@angular/core';
import { FlashcardSet } from '../../models';
import { FlashcardService } from '../../services/flashcard.service';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { navigateToGameSelector, parseSetsQueryParam } from '../../utils/navigation.util';

@Component({
  selector: 'fg-flashcard-set-selector',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './flashcard-set-selector.component.html',
  styleUrl: './flashcard-set-selector.component.scss'
})
export class FlashcardSetSelectorComponent implements OnInit {
  sets: FlashcardSet[] = [];
  selectedSetIds: string[] = [];

  constructor(
    private flashcardService: FlashcardService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.sets = this.flashcardService.getAllSets();
    this.selectedSetIds = parseSetsQueryParam(this.route.snapshot.queryParams['sets']);
  }

  toggleSet(setId: string): void {
    const index = this.selectedSetIds.indexOf(setId);
    if (index > -1) {
      // Deselect
      this.selectedSetIds.splice(index, 1);
    } else {
      // Select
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

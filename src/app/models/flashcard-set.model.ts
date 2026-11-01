export interface FlashcardSet {
  id: string;
  name: string;
  description: string;
  flashcardIds: string[];
  highlightPatterns?: string[];
  tags?: string[];
}


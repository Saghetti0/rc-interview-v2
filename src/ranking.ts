import type { ReadonlyTag, UniqueId } from "./models";
import { Notebook } from "./notebook";
import { strcmp } from "./util";

/*
 * features to add:
 * fuzzy search (instead of just matching at the start)
 * ranking based on probability (markov chains?)
 */

export interface TagRanker {
  load(notebook: Notebook): void;
  suggest(currentTags: Set<UniqueId>, currentSearch: string): ReadonlyTag[];
};

export class BasicTagRanker implements TagRanker {
  private notebookTags: ReadonlyTag[] = [];

  constructor() {}
  
  load(notebook: Notebook): void {
    this.notebookTags = notebook.getTags();
  }

  suggest(currentTags: Set<UniqueId>, currentSearch: string): ReadonlyTag[] {
    const results = this.notebookTags
      .toSorted((a, b) => strcmp(a.name, b.name))
      .filter(i => i.name.startsWith(currentSearch))
      .filter(i => !currentTags.has(i.id));

    return results;
  }
}

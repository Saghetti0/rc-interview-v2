import type { ReadonlyNote, ReadonlyTag, UniqueId } from "./models";
import { select, search, input } from "@inquirer/prompts";
import { BasicTagRanker, TagRanker } from "./ranking";
import { Notebook } from "./notebook";
import { formatMs } from "./util";

function convertTagsToDisplay(tags: ReadonlySet<UniqueId>, notebook: Notebook): string[] {
  return Array.from(tags)
    .map(i => notebook.getTag(i)!)
    .map(i => i.name)
    .toSorted()
    .map(i => `#${i}`);
}

function displayNote(note: ReadonlyNote, notebook: Notebook) {
  const now = new Date().getTime();
  console.log(`  n${note.id} ${formatMs(now - note.timestamp)} - ${note.content}`);

  if (note.tags.size > 0) {
    const tagDisplayNames = convertTagsToDisplay(note.tags, notebook);
    console.log("    " + tagDisplayNames.join(" "));
  }
}

async function tagPicker(ranker: TagRanker): Promise<Set<UniqueId>> {
  const selectedTags: Set<UniqueId> = new Set();
  let keepGoing = true;

  while (keepGoing) {
    // inquirer only gives us the string the user chose, so we maintain a map
    // to convert tag names back into their ids
    const tagMap: Map<string, UniqueId> = new Map();

    const choice = await search<string>({
      message: "Tag:",
      source: (term => {
        const suggestions = ranker.suggest(selectedTags, term ?? "");
        const suggestionsText: string[] = [];

        for (const tag of suggestions) {
          const displayName = `#${tag.name}`;
          tagMap.set(displayName, tag.id);
          suggestionsText.push(displayName);
        }

        // only show (done) if the user isn't actively searching
        if (term === undefined) {
          return ["(done)", ...suggestionsText];
        } else {
          return suggestionsText;
        }
      }),
    });

    if (choice === "(done)") {
      keepGoing = false;
    } else {
      selectedTags.add(tagMap.get(choice)!);
    }
  }

  return selectedTags;
}

async function writeNotesMenu(notebook: Notebook) {
  while (true) {
    // initialize inside the loop, every note creation may change the ranker
    const ranker = new BasicTagRanker();
    ranker.load(notebook);

    const content = await input({
      message: "Content:"
    });

    if (content === "") break;

    const tags = await tagPicker(ranker);
    const timestamp = new Date().getTime();

    notebook.createNote({ content, tags, timestamp })
  }
}

async function findNotesMenu(notebook: Notebook) {
  const ranker = new BasicTagRanker();
  ranker.load(notebook);

  const queryTags = await tagPicker(ranker);
  const filteredNotes = notebook.queryNotes(queryTags);

  if (queryTags.size > 0) {
    console.log("📝Notes matching tags:");
  } else {
    console.log(`📝All notes:`);
  }

  for (const note of filteredNotes) {
    displayNote(note, notebook);
  }

  console.log();
}

async function deleteNotesMenu(notebook: Notebook) {
  while (true) {
    const noteToDelete = await input({
      message: "Note ID:"
    });

    if (noteToDelete === "") break;

    if (!notebook.deleteNote(noteToDelete))
      console.log("⚠️Couldn't find that note");
  }
}

async function createTagsMenu(notebook: Notebook) {
  while (true) {
    const tagName = await input({
      message: "Tag name:"
    });

    if (tagName === "") break;

    // todo: case insensitive?
    if (notebook.getTags().find(i => i.name == tagName)) {
      console.log("⚠️That tag already exists");
      continue;
    }

    notebook.createTag(tagName);
  }
}

async function listTagsMenu(notebook: Notebook) {
  // TODO: display in proper order
  const tags = notebook.getTags();

  console.log("🏷️Tags in notebook:");
  for (const tag of tags) {
    console.log(`  #${tag.name}`);
  }
}

async function deleteTagsMenu(notebook: Notebook) {
  while (true) {
    const tagName = await input({
      message: "Tag name:"
    });

    if (tagName === "") break;

    const tagId = notebook.getTags().find(i => i.name === tagName)?.id;

    if (tagId === undefined) {
      console.log("⚠️Couldn't find that tag");
      continue;
    }

    notebook.deleteTag(tagId);
  }
}

async function manageTagsMenu(notebook: Notebook) {
  let keepGoing = true;

  while (keepGoing) {
    const choice = await select<string>({
      message: "What would you like to do?",
      choices: [
        "Create tags",
        "List tags",
        "Delete tags",
        "Back",
      ]
    });

    switch (choice) {
      case "Create tags":
        await createTagsMenu(notebook);
        break;
      case "List tags":
        await listTagsMenu(notebook);
        break;
      case "Delete tags":
        await deleteTagsMenu(notebook);
        break;
      case "Back":
        keepGoing = false;
        break;
    }
  }
}

export async function rootMenu(notebook: Notebook) {
  let keepGoing = true;

  while (keepGoing) {
    const choice = await select<string>({
      message: "What would you like to do?",
      choices: [
        "Write notes",
        "Find notes",
        "Delete notes",
        "Manage tags",
        "Quit"
      ]
    });

    switch (choice) {
      case "Write notes":
        await writeNotesMenu(notebook);
        break;
      case "Find notes":
        await findNotesMenu(notebook);
        break;
      case "Delete notes":
        await deleteNotesMenu(notebook);
        break;
      case "Manage tags":
        await manageTagsMenu(notebook);
        break;
      case "Quit":
        keepGoing = false;
        break;
    }
  }
}

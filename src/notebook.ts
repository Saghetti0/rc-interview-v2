import type { NotebookData, Note, Tag, UniqueId, ReadonlyNote, ReadonlyTag } from "./models";
import { isSupersetOf } from "./util";

export class Notebook {
  private readonly notes: Map<UniqueId, Note> = new Map();
  private readonly tags: Map<UniqueId, Tag> = new Map();
  private nextId: number = 0;

  private constructor(data: NotebookData) {
    for (const tag of data.tags) {
      this.tags.set(tag.id, tag);
    }

    for (const note of data.notes) {
      this.notes.set(note.id, note);
    }

    this.nextId = data.nextId;
  }

  /// Create a new empty notebook
  static new() {
    return new this({
      notes: [],
      tags: [],
      nextId: 0,
    });
  }

  static fromJson(json: string) {
    // more jank to handle Set
    const data: NotebookData = JSON.parse(json, (key, value) => {
      if (typeof value === "object" && value._type === "set") {
        return new Set(value._data);
      }

      return value;
    });

    return new Notebook(data);
  }

  toJson(): string {
    // custom replace to handle Set properly
    return JSON.stringify(
      {
        tags: Array.from(this.tags.values()),
        notes: Array.from(this.notes.values()),
        nextId: this.nextId
      } satisfies NotebookData,
      (_key, value) => (value instanceof Set ? {"_type": "set", "_data": [...value]} : value),
      2,
    );
  }

  createTag(name: string): ReadonlyTag {
    const id = this.makeUniqueId();
    const tag: Tag = { id, name };

    this.tags.set(id, tag);
    return tag;
  }

  getTag(id: UniqueId): ReadonlyTag | null {
    return this.tags.get(id) ?? null;
  }

  /// Returns true if the tag was successfully renamed, or false otherwise
  renameTag(id: UniqueId, newName: string): boolean {
    const tag = this.tags.get(id);
    if (tag === undefined) return false;

    tag.name = newName;
    return true;
  }

  deleteTag(id: UniqueId): boolean {
    return this.tags.delete(id);
  }

  getNote(id: UniqueId): ReadonlyNote | null {
    return this.notes.get(id) ?? null;
  }

  createNote(data: Omit<Note, "id">): ReadonlyNote {
    // validate tag ids
    for (const tagId of data.tags) {
      if (!this.tags.has(tagId))
        throw new Error(`unknown tag id: ${tagId}`);
    }

    const id = this.makeUniqueId();
    const note: Note = {...data, id};

    this.notes.set(id, note);
    return note;
  }

  /// Returns true if the note was successfully modified, or false otherwise
  modifyNote(id: UniqueId, data: Omit<Note, "id">): boolean {
    const note = this.notes.get(id);
    if (note === undefined) return false;

    this.notes.set(note.id, {...data, id: note.id});
    return true;
  }

  deleteNote(id: UniqueId): boolean {
    return this.notes.delete(id);
  }

  queryNotes(tags: Set<UniqueId>): ReadonlyNote[] {
    const notes = Array.from(this.notes.values())
      .filter(i => isSupersetOf(i.tags, tags))
      .toSorted((a, b) => a.timestamp - b.timestamp);

    return notes;
  }

  getTags(): ReadonlyTag[] {
    return Array.from(this.tags.values());
  }

  // util

  private makeUniqueId(): string {
    return (this.nextId++).toString();
  }
}

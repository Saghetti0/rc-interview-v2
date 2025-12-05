export type UniqueId = string;

export type Tag = {
  id: UniqueId,
  name: string,
};

export type ReadonlyTag = Readonly<Tag>;

export type Note = {
  id: UniqueId,
  timestamp: number,
  content: string,
  tags: Set<UniqueId>,
};

export type ReadonlyNote = Readonly<Omit<Note, "tags"> & {
  tags: ReadonlySet<UniqueId>
}>;

export type NotebookData = {
  tags: Tag[],
  notes: Note[],
  nextId: number,
};

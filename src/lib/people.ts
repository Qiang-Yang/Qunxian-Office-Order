const NAME_SPLITTER = /[\s,，、;；\n\r\t]+/g;

export function parsePersonNames(input: string) {
  return Array.from(
    new Set(
      input
        .split(NAME_SPLITTER)
        .map((name) => name.trim())
        .filter(Boolean),
    ),
  );
}

export function mergePersonNames(...groups: Array<string[]>) {
  return Array.from(new Set(groups.flat().map((name) => name.trim()).filter(Boolean)));
}

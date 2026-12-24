// License files are wrapped at about 80 characters, which leaves ragged lines
// on a phone. Joining each paragraph's lines lets it wrap to the screen
// instead. The words stay exactly the same; blank lines, list items, copyright
// lines, short ALL-CAPS headings and ----- rules keep their own lines.
const JOINABLE_LINE_BREAK = /(?<!\n|-{3,}|^[A-Z][A-Z &]{0,30})\n(?!\n|[-*#]|Copyright|\(?\w{1,3}[).] |-{3,}|[ \t]+[-*\d(])[ \t]*/gm

export const reflow = (text: string) => text.replace(/\r\n/g, '\n').replace(JOINABLE_LINE_BREAK, ' ')

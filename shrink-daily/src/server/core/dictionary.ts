import { ONE_LETTER_WORDS, unpack, type Dictionary } from '../../shared/game';
import { WORDS as W2 } from '../../shared/data/words-2';
import { WORDS as W3 } from '../../shared/data/words-3';
import { WORDS as W4 } from '../../shared/data/words-4';
import { WORDS as W5 } from '../../shared/data/words-5';
import { WORDS as W6 } from '../../shared/data/words-6';
import { WORDS as W7 } from '../../shared/data/words-7';

const PACKED: readonly (readonly [string, number])[] = [
  [W2, 2],
  [W3, 3],
  [W4, 4],
  [W5, 5],
  [W6, 6],
  [W7, 7],
];

let dictionary: Set<string> | null = null;

/** Every valid word up to 7 letters, built once per server instance. */
export const getDictionary = (): Dictionary => {
  if (!dictionary) {
    dictionary = new Set(ONE_LETTER_WORDS);
    for (const [packed, length] of PACKED) {
      for (const word of unpack(packed, length)) dictionary.add(word);
    }
  }
  return dictionary;
};

# Worked examples

The answers below are real, shortened to what matters. Always ask the API again: entries change.

## A name

> Write "Wayan Sudarma" in Balinese script.

A name keeps its letters, so convert it as it is: `convert_to_balinese("Wayan Sudarma")`.

Answer with the script, ᬯᬬᬦ᭄​ᬲᬸᬤᬃᬫ, and the reading "Wayan Sudarma". Many names come from Sanskrit and the family may use the older spelling, here ᬥ for d (see `script.md`), so ask when it is for a sign or print. There is no meaning or speech level to give for a name.

## One word, and who it is about

> How do I say "eat" in Balinese?

`search_dictionary("makan")` returns more than one entry. The first:

| Level | Latin | Script |
|---|---|---|
| andap | madaar | ᬫᬤᬅᬃ |
| alus singgih | marayunan | ᬫᬭᬬᬸᬦᬦ᭄ |
| alus sor | ngajeng | ᬗᬚᬾᬂ |

Give the levels with their use: *madaar* among friends, *marayunan* for someone you honour, *ngajeng* for yourself when speaking to them. The next entry lists *ngajeng* as mider, polite for anyone. Entries can disagree like this: say so instead of hiding it.

## Two forms in one field

> The polite word for "house"?

`search_dictionary("rumah")` gives andap *umah* and alus singgih *geria/puri*. The slash separates two words. They are not interchangeable, so do not convert "geria/puri" as one text. Tell the user there are two, and ask whose house it is.

## A sentence

> Translate "I am eating at home" into Balinese script.

1. Ask who it is said to, or give the everyday version and say so.
2. Look up each word: *saya*, *makan*, *di*, *rumah*.
3. Build the Latin sentence from forms of the same level only.
4. Show it in Latin letters, then convert that sentence.
5. Say that it was assembled word by word and that a Balinese speaker should check it.

## Script to Latin

> What does ᬩᬮᬶ say?

`convert_to_latin("ᬩᬮᬶ")` gives "bali". Reading is not translating: look the word up if the user wants its meaning.

## A word that is not there

Say it is missing and stop there. Offer a near word only if the dictionary has it, or offer to suggest the word once the user knows the Balinese form. Do not derive a form from Indonesian or Javanese.

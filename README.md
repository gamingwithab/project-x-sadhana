# Project X

[Open the interactive project](https://project-x-sadhana.officialgamingwithab.workers.dev/)

You can know a prayer by heart and still wonder what you're asking for. Project X brings the words, the stories behind them and a place to ask questions into one reading and listening experience.

## Try it in 90 seconds

1. Open the app as a guest. Look up Gayatri in the library. Read the Sanskrit beside its meaning.
2. Open Listen. Play the beginning of the Ramayana and watch the Hindi follow Siya's voice. Jump to another scene and return home to resume.
3. During the live pilot, ask Tara how the Gita's wandering mind relates to checking work messages. Add “I work nights and need to stay reachable. What changes?” Ask which part comes from the verse and which part is a suggestion.

## Run locally

Use Python 3.11 or later. From the repository root run

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Visit [the local app](http://127.0.0.1:8000/) or [the listening reader](http://127.0.0.1:8000/listen/). There is no install or build step. For local audio, first run `python restore_media.py` while online. This downloads about 666 MB from the demo, checks SHA-256 hashes and skips verified files on subsequent runs. The catalogue and reading texts work without downloading the recordings. Keep the local server running for offline use.

This repository contains the web client, content and reader. The original development workspace, Android project and operated backend are separate. Public history starts with the reviewed web export. Live chat, calls and sign-in require the hosted service and an allowed origin. Use the public demo for them. Guest calls have a six-turn limit and shared quotas. Tara's current pilot closes on 4 January 2027 at 04:40 UTC. The static reader remains usable. Use fictional examples for testing.

## How it works

* `app.js` handles routes, reading, practice and saved progress. `talk.js` manages guest sessions, streamed answers and voice playback. `bloom.js` draws Tara.
* `data.json` indexes 176 narrated chapters across portions of two books. `catalog/` loads individual chapters on demand. `siya-lines.js` synchronizes the Hindi text with playback and seeking.
* `gita.json` includes 701 numbered entries in this edition, including 13.1. `lessons.json` contains the guided learning material.

## Verify

Run these from the repository root with Python and Node 22 or later.

```sh
python -m unittest discover -s tests -v
node --test tests/lines.test.js
```

Tests check the media index, verse fields, invalid download paths and synchronized reading. They make no paid requests. In a separate 25-turn pilot test with prerecorded input, median time to scheduled speech was 3.64 seconds. One family question received an unhelpful fallback. Voice is experimental.

## Credits

The in-app Sources & credits page identifies editions and artwork. English Gita text follows [Annie Besant's fourth edition](https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Footnotes were omitted, line breaks merged and numbering aligned. Transliteration is generated. Ramayana Sanskrit draws on [Oliver Hellwig's Digital Corpus of Sanskrit](https://github.com/OliverHellwig/sanskrit) via Visvarupa by Himanshu Mohanty under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Siya's synthesized Hindi retellings are adaptations.

Artwork includes Cleveland Museum of Art open access paintings, [Paul Kapischka's Langtang photograph](https://unsplash.com/photos/a-mountain-range-with-a-pink-and-purple-sky-A7pxKIXnMNw) under the Unsplash License and generated landscape art. Font and LiveKit notices are in `assets/`. Third-party terms continue to apply.

# Working on Project X

Use Python 3.11+ and Node 22+. Serve the root over HTTP. The release has no build step.

* Run `python verify.py` from this directory. For a changed asset update its version query in each importer with the first 12 lowercase hex digits of its SHA-256 digest. Work from leaf modules toward index.html.
* Verify desktop and narrow screens, keyboard access, reduced motion, and back navigation. Use fixtures for voice tests unless live usage has been authorized. Never commit credentials, real conversations, login codes or microphone captures.
* Keep source quotations, translations and narrative retellings distinct. Preserve edition references. Time cues are UTF-16 offsets paired with milliseconds into one specific Hindi recording. When editing narration, verify text against audio and regenerate the affected cues and hashes together.
* Keep reading available without a Tara session. Stop microphone tracks on disconnect. Do not retry a streamed reply after speech has begun.
* Keep third-party notices. The media manifest points to optional downloads. Do not commit restored audio.

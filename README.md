# Fretboard Explorer

[![Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20me-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/robertjooste)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**[Try it live](https://robertjooste.github.io/fretboard-explorer/)**

An interactive guitar fretboard for exploring scales, modes, chords and the chords of a key. Pick a root, a scale or chord and a tuning, and see every matching note across the neck. Click a note, or press Play, to hear it.

It is a small web app with no build step and no dependencies.

![Scale with a highlighted chord](docs/screenshots/scale-and-chord.png)

## Features

- **Scales and modes:** major, natural minor, both pentatonics, blues, the church modes, harmonic and melodic minor (12 in total)
- **Chords:** 13 chord types with the chord tones highlighted across the neck
- **Chords in the key:** for any 7-note scale, show its triads or seventh chords with names and numerals (I ii iii IV V vi vii°). Click one to hear it and see its notes on top of the scale
- **Chord shapes:** playable fingerings with chord diagrams for the chord on screen, in any tuning. Click a shape to hear it
- **Correct note spelling:** F# major shows E#, not F; Db major uses flats
- **Tunings:** standard, drop D, half step down, DADGAD, open G, open D
- **Playback:** a scale up and down, or a chord as arpeggio and strum, at three speeds. Notes light up as they sound
- **Fret range filter** to focus on one position of the neck
- **Labels:** note names, intervals (b3, #4, 9 ...) or none; sharps or flats; 12, 15 or 22 frets; left-handed view
- **Shareable links:** the whole view is stored in the URL, and your last view is remembered in the browser
- **Keyboard accessible:** Tab to a note and press Enter to play it

![Chord shapes](docs/screenshots/chord-shapes.png)

New to the app? Read the [user guide](docs/HOWTO.md), or open the "How to use" box at the top of the page.

## Run it

You need any static web server. With Python (already on most machines):

```bash
python3 -m http.server 8000     # or: npm start
# open http://localhost:8000
```

Opening `index.html` directly from disk does not work, because browsers block ES modules on `file://`.

### Host it

It is a folder of static files, so any web server works: copy `index.html` and the `src/` folder to the web root (Nginx, Apache, Caddy, GitHub Pages, Netlify ...). No server-side code and no configuration are needed. Audio works over plain HTTP, but the "Copy link" button needs HTTPS (or localhost) because browsers only allow clipboard access on secure pages. On plain HTTP it asks you to copy the address from the bar instead.

To test on your phone from your own computer, run `python3 -m http.server 8000 --bind 0.0.0.0` and open `http://<your-computer-ip>:8000` on the phone (same Wi-Fi).

## Browser support

Any current browser with ES modules and Web Audio: Chrome, Edge, Firefox and Safari. Checked in Chrome, Edge, Firefox and Safari, and in a browser on a phone. If something looks or sounds wrong in your browser, an [issue](https://github.com/RobertJooste/fretboard-explorer/issues) with what you saw is welcome.

## Development

```bash
npm test      # Node's built-in test runner, no install needed (Node 20+)
```

There is nothing to install or build. Edit a file and reload the page.

| File | Purpose |
|---|---|
| `src/theory.js` | Pure music theory: scales, chords, tunings, note spelling, diatonic chords |
| `src/voicings.js` | Chord shape finder (pure, tested) |
| `src/state.js` | App state: validation and URL serialisation |
| `src/fretboard.js` | SVG fretboard renderer (a pure function of its input) |
| `src/diagram.js` | Chord-box diagram renderer |
| `src/audio.js` | Small Web Audio synth and sequencer |
| `src/app.js` | Wiring: controls, rendering, playback |
| `tests/` | Tests for theory, shapes and state |

The music theory and state logic have no DOM or audio dependencies, which keeps them easy to test.

## Known limitations

- Chord shapes are root-position only (the lowest note is the root), with one shape per neck position. There are no finger numbers or barre markers yet.
- Six-string guitar only. Bass, 7-string and ukulele are planned.
- The built-in sound is a simple synthesised tone, not a recording of a guitar.
- The layout works on a phone but has no dedicated small-screen design (for example an optional vertical neck).

## Contributing

Issues and suggestions are welcome. For code changes, please keep the theory code pure (no DOM) and add a test for new theory or state behaviour.

## Roadmap

See [ROADMAP.md](ROADMAP.md) and [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE). If you find it useful, you can [support me on Ko-fi](https://ko-fi.com/robertjooste).

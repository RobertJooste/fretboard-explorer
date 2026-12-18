# User guide

Fretboard Explorer shows where the notes of a scale or chord are on a guitar neck. This guide explains each part of the page.

## The basics

1. **Mode:** choose *Scale* or *Chord*.
2. **Root:** the key or chord root. The black keys are shown as `C#/Db`; the **Flats** checkbox chooses which spelling is used.
3. **Scale / Chord:** what to show, for example *Natural minor* or *Dominant 7*.
4. **Tuning:** standard, drop D, half step down, DADGAD, open G or open D.

Every matching note appears on the neck. **Gold** is the root, **blue** is every other note of the scale or chord.

Click any note to hear it. Press **▶ Play** to hear the whole scale (up and down) or the chord (arpeggio, then strummed). **Speed** changes the tempo. The **Play** button turns into **■ Stop** while it plays.

## Labels

- **Note names:** C, D, E ... spelled correctly for the key (F# major has E#, Db major has Gb).
- **Intervals:** how each note relates to the root: `1` root, `b3` minor third, `5` fifth, `b7` minor seventh, `9` ninth, and so on. This is useful for learning patterns that work in any key.
- **None:** dots only.

## Fretboard options

- **Frets:** 12, 15 or 22 frets.
- **From fret / To fret:** show only a section of the neck. For example 5 to 9 shows one position. Playback starts from the lowest root in that range.
- **Left-handed:** mirrors the neck.

## Chords in this key

When a 7-note scale is selected (major, minor, the modes, harmonic and melodic minor), a row of buttons shows the chords you get by stacking thirds on each scale note:

- Choose **Triads** or **Seventh chords**.
- The small text above each chord is its Roman numeral. Capital letters are major chords, lowercase are minor, `°` is diminished and `ø` is half-diminished.
- **Click a chord** to hear it and to see its notes in purple on the neck. The rest of the scale fades back so you can see how the chord sits inside the scale. Click it again to clear it.

Pentatonic and blues scales do not have this row, because they have fewer than seven notes.

## Chord shapes

In **Chord** mode, or after you click a chord in a key, a "Ways to play" row appears under the neck:

- Each box is a chord diagram: **×** is a muted string, **○** an open string, gold dots are root notes. A number such as `5fr` shows where on the neck the box starts.
- Below each box is the fret for each string, from the low E string to the high E string, for example `x32010` (muted, 3, 2, open, 1, open).
- **Click a box** to hear the shape.
- Shapes are root position (the lowest note is the root) and listed from the nut up the neck. The finder works in whichever tuning you have selected.

## Sharing and saving

The whole view (root, scale, tuning, options, highlighted chord) is stored in the page address. Use **Copy link** to share the exact view with someone, or bookmark it (if the button asks you to copy from the address bar, the page is served over plain HTTP; copy the address by hand). The page also remembers your last view in the browser.

## Keyboard

- **Tab** moves between controls and notes.
- **Enter** or **Space** on a note plays it.

## Troubleshooting

- **No sound:** browsers only allow audio after you click something on the page. Click a note first, and check that your device is not muted.
- **The page is blank when opened from a file:** it needs a web server. See "Run it" in the [README](../README.md).
- **Strange note names:** the app spells notes by music theory rules, so you can see `E#`, `Cb` or `Bbb` in some keys. This is correct. Switch **Labels** to *Intervals* if you prefer.

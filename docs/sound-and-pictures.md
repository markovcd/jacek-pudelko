# Sound and pictures

## The band

There are no samples. `public/band.js` calculates every note of every instrument once, as a short recording, and the game plays those back.

- Plucked strings (double bass, guitar, pizzicato) are a burst of noise going round a loop that dulls it, known as Karplus-Strong.
- Winds, brass, bowed strings and the choir are sums of overtones that open up as a note begins.
- Vibraphone, marimba, bells and timpani are struck bars: a few tones that fade at different speeds.
- Drums and warehouse noises are shaped noise and sliding tones.

Everything is made while the start page is visible, in slices of 9 ms, so that nothing stutters.

`public/tunes.js` is the sheet music. A bar is a chord and a melody such as `E4:2 -:2 G4:2`, in sixteenths. Rhythms are strings of 16 characters. A part with `from: 2` only joins in at tension 2, and the tension rises as the time runs out. When Jacek shouts *freeze*, the band stops dead and only the echo goes on.

`public/filmscore.js` is the music of the film, written in seconds, because the pictures are cut to it.

## The voice

Jacek's unchanging lines are in `public/voice`, recorded with Kokoro-82M. `lines.json` says which file holds which line. After changing `src/lines.js`:

```bash
npm run voice:install   # once: the program from npm, the model from Hugging Face
npm run voice:record    # needs ffmpeg; only records what is new
```

Names cannot be recorded in advance. With `npm start` and the voice installed, lines with names are recorded as players join. Otherwise Jacek uses lines without names, and the screen shows who is meant.

The voice only speaks English. `voice/polish.js` spells Polish words out in phonetic symbols, and that is how he can say his own name.

If a recording cannot be loaded, the browser's own voice reads the line. Subtitles are always there.

## The drawings

`public/art.js` holds all characters, snacks and boxes as SVG, once for both pages. For use on a canvas they are turned into pixels once, because drawing SVG anew in every frame is slow.

`public/scene.js` paints the warehouse. The floor is drawn once into a picture of its own. Boxes turn, lean, squash and blink, and all of it is calculated only from what everyone can see anyway.

`public/intro.js` is the film: a small 3D stage of flat surfaces, painted from far to near, with the characters standing on it. `paint(t)` draws any moment directly, so a single frame can be looked at without playing the rest.

When a box is opened, its owner sees it from inside on the phone: the blade comes through the cardboard, or the crane takes them away in the last shift. That is done with CSS alone, in `#grab` in `public/phone.css`. On the big screen Jacek comes to look, on the side where nothing is happening.

If a computer is too slow, `pace` in `scene.js` lowers the resolution step by step. Shaking and flying confetti stop when the system asks for reduced motion.

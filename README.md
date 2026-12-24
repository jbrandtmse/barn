# Little Texas Ranch

A 3D country barn you can walk around and explore in your browser. There are horses in the stalls, cats in the hayloft, an owl in the rafters and a farmhouse up on the hill.

## Run it

**[Play it in your browser](https://jbrandtmse.github.io/barn/)**, on a computer, a phone or a tablet.

Or download [`barn.html`](barn.html) and open it. It is one self-contained file: nothing to install, and it works offline. It has been tested in Chrome on a Mac, including at iPhone and iPad screen sizes, but not yet on a real phone or in Safari.

| Key | Action |
| --- | --- |
| Arrow keys | Walk and turn |
| Space | Use whatever you're facing (pet, feed, ring, open, play, ride) |
| Shift | Walk faster |
| Drag | Look around |
| N | Next season |
| T | Next time of day |
| M | Music on or off |
| H | Help |

On a phone or tablet, the arrow buttons walk and turn, dragging looks around, and the big red button does what Space does. Either way up works.

Ten lucky horseshoes are hidden around the farm.

The farmhouse door is never locked. Follow the lane up the hill from the barn, press Space at the door and walk in. Nobody is home, and nearly everything inside does something.

The kitchen's back door opens onto an outdoor kitchen with a grill, a smoker and a long table. The camp fire is out past the front gate, with a tent, a guitar and marshmallows to roast.

If it runs slowly, add `?q=low` to the address. `?q=tiny` is lighter still, and `?q=med` and `?q=high` also work. Phones and tablets start on `low`, and drop to `tiny` by themselves if the browser runs out of memory.

## Build it

```sh
npm install
npm run build
```

This bundles `src/` into `barn.html`. The models, textures, music and sound effects are all generated in code, so there are no asset files.

## Credits

Built with [three.js](https://threejs.org) (MIT, see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)). The tunes are traditional and in the public domain.

## License

[MIT](LICENSE)

# Little Texas Ranch

A 3D country barn you can walk around and explore in your browser. There are horses in the stalls, cats in the hayloft, an owl in the rafters and a farmhouse up on the hill.

## Run it

**[Play it in your browser](https://jbrandtmse.github.io/barn/)**, on a computer, a phone or a tablet.

Or download [`barn.html`](barn.html) and open it. It is one self-contained file: nothing to install, and it works offline. It has been tested in Chrome on a Mac and in Safari on simulated iPhones and iPads, but not yet on a real phone. The first visit takes the longest, because the browser prepares all the graphics once.

| Key | Action |
| --- | --- |
| Arrow keys | Walk and turn |
| Space | Use whatever you're facing (pet, feed, ring, open, play, ride, drive) |
| Shift | Walk faster |
| Drag | Look around |
| N | Next season |
| T | Next time of day |
| Y | Change the weather |
| M | Music on or off |
| C | Take a picture |
| P | Your progress and save code |
| H | Help |

On a phone or tablet, the arrow buttons walk and turn, dragging looks around, and the big red button does what Space does. Either way up works.

Ten lucky horseshoes are hidden around the farm.

**Your progress is saved by itself**, in your own browser on your own device: the horseshoes, Scout's ribbons and best time, the fish you have caught, the trail book, the season, the time of day and whether the music is on. There is no account, and nothing is sent anywhere. Press P, or click the horseshoe counter, to see how you are doing. The same page gives you a twelve-character **save code** to type in on another device, and a way to start over.

To give the farm its own icon on an iPhone or iPad, open it in Safari, tap Share (on newer iPhones it is inside the menu button beside the web address) and choose Add to Home Screen. It then fills the whole screen. The icon keeps its own progress, separate from Safari's, so carry yours over with a save code. Chrome on Android and on a computer can install it too.

The farmhouse door is never locked. Follow the lane up the hill from the barn, press Space at the door and walk in. Nobody is home, and nearly everything inside does something.

**Take pictures and hang your own.** The camera button saves what you see, without the buttons, ready to keep or share. A dozen places on the farmhouse walls will take a photo of your own: walk up to a frame marked “saving this spot for you”, or look up at a picture that is already hanging, press Space and choose one. It gets a frame made to fit and, if you like, a brass nameplate. Your photos stay in your browser on your device. They are never uploaded, and a save code does not carry them.

Maple is hitched up in front of the barn. Climb aboard and she takes you around the farm, in a sleigh in winter and a hay wagon the rest of the year. She knows the way: Up asks for a trot, and Down slows her, then stops her.

Wild animals come and go as they please, so you never quite know who will be about:

- **Around the farmhouse:** deer, and rabbits in the kitchen garden. After dark, raccoons raid the outdoor kitchen.
- **At the bottom of the driveway:** a mother bear and her two cubs. In winter they sleep in their den.
- **At the pond:** a great blue heron in the shallows, turtles in a row on their log, frogs, dragonflies and visiting geese.
- **By the big oak:** squirrels and chipmunks around the bird feeder, and a hawk on the dead tree.
- **In the orchard:** wild turkeys. In spring the toms fan their tails.
- **Out in the fields:** a fox, from late afternoon on.
- **In the high meadow, out on the trail:** a band of wild horses.
- **In the garden:** butterflies, bees and hummingbirds in the warm months. Bats come out at dusk.

There is weather too: rain, thunderstorms, morning fog and sometimes a rainbow. On clear nights watch for shooting stars, and in winter for the northern lights.

Scout will carry you anywhere, and he likes to jump. His course is in the pasture past the corral: open the corral gate, climb up, and ride in under the arch. Hold Up and he canters. Press Space as he comes to a rail, then follow the arrow over five jumps and in and out of three barrels. There are five ribbons to win, and a board for them in the barn. If you would rather watch, hop down by the course board and send him round by himself.

**Somebody left the keys in the truck and the tractor.** Walk up to either one and climb in. Up goes, Down stops and then backs up, and Left and Right steer. The truck knows the lanes and will follow one by itself, Space is the horn, and Bandit rides along. The tractor carries four bales of hay: stop near the horses or the cattle and Space tosses one down. When you have stopped, Space lets you out, and they stay where you leave them.

**There is a rod at the end of the dock.** Press Space to sit down, again to cast, and once more when the float goes under. Then tap or hold Space to reel in. There are eight kinds of catch in the pond, and what bites depends on the season, the hour and the rain. Everything goes back in the water. In winter there is a hole in the ice, a bucket to sit on and a thermos.

**Ride out for the afternoon.** There is a back gate in the far corner of Scout's pasture, and a trail on the other side of it. It goes through the woods, over a creek and around a hill to Supper Bell Point, where the whole ranch is laid out below you, then home by the high meadow, a little waterfall and a footbridge. Scout keeps to the path by himself, so all you have to do is hold Up and look around. Let him have a drink at the ford, ring the bell at the top, sit on the bench and sign the trail book. It looks different in every season, and golden hour is the time to be up there. If you are on foot, whistle and he will come. Some days there is a band of wild horses in the meadow. Ride up slowly.

Bandit the collie keeps watch. When he stops with one paw in the air, press Space to see what he sees.

**Saturday night there is a dance in the barn.** Turn to the chalk sign by the front doors on any evening you like and press Space. The neighbors come up the drive by lantern light, the Little Texas String Band is already playing, and the horses watch over their stall doors. Clap along. Take Hank's hand and dance the reel yourself: he knows the steps for both of you. Stand beside Miss Opal and call the figures, and they will dance whatever you say. Or borrow Wendell's fiddle, hold Space, and play. When it is late, call the last waltz.

Every season has its occasions:

- **Winter:** Christmas, with trees, stockings and a toy train.
- **Spring:** Juniper has a newborn foal who is just learning to stand, and Goldie's eggs hatch in the feed room. There is an egg hunt too: take the basket by the barn door.
- **Summer:** Fourth of July. After dark, light the long fuse by the pond, pull up a chair and look up.
- **Fall:** jack-o'-lanterns and friendly ghosts outside, a pumpkin to carve by the barn, and Thanksgiving dinner on the farmhouse table.

The kitchen's back door opens onto an outdoor kitchen with a grill, a smoker and a long table. The camp fire is out past the front gate, with a tent, a guitar and marshmallows to roast.

If it runs slowly, add `?q=low` to the address. `?q=tiny` is lighter still, and `?q=med` and `?q=high` also work. Phones and tablets start on `low`, and drop to `tiny` by themselves if the browser runs out of memory.

## Build it

```sh
npm install
npm run build
```

This bundles `src/` into `barn.html`. The models, textures, music and sound effects are all generated in code, so there are no asset files. The only pictures are the app icons in `icons/`, and those are portraits of Scout taken in the farm itself.

## Credits

Built with [three.js](https://threejs.org) (MIT, see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)). The tunes are traditional and in the public domain. Several of the dance tunes were read from old settings collected in [The Fiddler's Companion](https://www.ibiblio.org/fiddlers/) and on [Nigel Gatherer's site](http://www.nigelgatherer.com/tunes/abc/abc3.html).

## License

[MIT](LICENSE)

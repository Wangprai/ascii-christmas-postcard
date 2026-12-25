# ASCII Christmas

A Christmas tree and a snowman in ASCII, in colour and in motion.

![3D version on a wide screen: a lit Christmas tree, a snowman and a wooden sign that says Merry Christmas, drawn in ASCII](docs/3d-1280x800.png)

![2D version on a wide screen: a Christmas tree and a snowman drawn with coloured characters](docs/2d-1280x800.png)

| 3D on a phone | 2D on a phone |
|---|---|
| <img src="docs/3d-390x844.png" width="260" alt="3D version on a phone in portrait"> | <img src="docs/2d-390x844.png" width="260" alt="2D version on a phone in portrait"> |

## How to open it

Unzip the files and double-click `3d/index.html` or `2d/index.html`.
There is nothing to install and no internet connection is needed. The 3D version needs a browser with WebGL2 turned on.

## Structure

    3d/index.html       page and control card of the 3D version
    3d/style.css        look of the card and the background
    3d/main.js          models, lights, animation and the shader that turns the scene into ASCII
    3d/lib/             Three.js r128 (MIT License)
    2d/                 2D version, uses no library
    docs/               screenshots used in this file
    MASTER_PROMPT.md    prompt for having an AI build a scene like this one

## Control card

| Wide screen | Phone |
|---|---|
| <img src="docs/card-wide.png" width="290" alt="Open control card on a wide screen"> | <img src="docs/card-phone.png" width="260" alt="Control card opened from the bottom of a phone screen"> |

On wide screens the card sits in the top left corner and is open. The arrow next to the title folds it.
Below 640px it starts as a red Christmas bauble in the top right corner. The bauble opens the card from the bottom of the screen. Close it with the X, a tap outside the card, or Esc.
In low windows, such as a phone held sideways, the card starts folded so it does not cover the sign.
The snow, lights, holly and candy cane line are decoration only. The lights stop twinkling when the system asks for reduced motion.

| Control | Options |
|---|---|
| View (3D version only) | ASCII, 3D |
| Detail (3D version only, off in the 3D view) | Normal, High, Ultra |
| Snow | Light, Medium, Heavy |
| Pause / Play | stops and resumes the animation |

With the keyboard, Tab moves between the controls and the arrow keys change the selected option.

## Moving around in the 3D version

- Drag, or arrow keys: rotate
- Mouse wheel, two fingers, or the + and - keys: zoom
- Tap or click: a gust of wind

After a mouse or touch press in the control card, the arrow keys rotate the camera right away. When you move into the card with Tab, they change its options instead.

When nobody is controlling it, the camera swings slowly: 0.6 radians to each side in landscape and 0.25 in portrait. In portrait the camera distance is worked out from the size of the scene, so that nothing is cut off.

## Customising

Edit the values in `CONFIG` at the top of `main.js`.

| Value (3D) | Meaning |
|---|---|
| `text` | text on the wooden sign, split into two rows at a space |
| `cell` | character width in px for the 3 detail levels. Smaller means finer |
| `snow` | number of snowflakes for the 3 levels |
| `fps` | maximum frames per second |
| `bulbs`, `ornaments`, `bows` | number of lights, ornaments and bows |
| `bulbColors`, `ornamentColors` | colours, there must be 4 |

The 2D version (`2d/main.js`) has its own `CONFIG`. Every colour is written as `[R, G, B]` with values 0-255.

| Value (2D) | Meaning |
|---|---|
| `text` | text in front of the tree (uses the `FONT` in the same file) |
| `fps` | maximum frames per second (default 15) |
| `snow` | number of snowflakes for the 3 levels light / medium / heavy (scaled with the screen width) |
| `twinkle` | speed of the twinkling lights, 1 is normal |
| `wave` | speed of the snowman's wave, 1 is normal |
| `leafDark`, `leafLit` | needle colours: background of the dark cells, and characters lit by the bulbs |
| `garland` | colour of the garland around the tree |
| `bow` | colour of the bows and the scarf |
| `star` | colour of the star on top of the tree |
| `bulbs` | colours of the light bulbs, there must be 4 |

### Letters

The text can only use letters that exist in `FONT`, plus spaces.

- 3D version: all letters A-Z. Lower case is turned into capitals, and long texts shrink to fit the sign.
- 2D version: all letters A-Z, capitals only. Long texts do not shrink, so keep them about as long as the default.

To add another character, add it to `FONT` as 0s and 1s, row by row, 5 rows high.
For example, `L:'100100100100111'` is 3 wide and 5 high.

If the picture stutters, increase `cell` or lower `snow`.

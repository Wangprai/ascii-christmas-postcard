# Master Prompt: ASCII Christmas 3D

Give the text in the box to an AI as it is. Only change the values in [ ].

```text
# Role
You are a creative developer who specialises in Three.js, GLSL shaders and ASCII art.

# Goal
Create a 3D Christmas scene that is displayed as ASCII, in colour and in continuous motion.
It contains a Christmas tree and a snowman.

# Platform
- [HTML + JavaScript that opens directly in a browser]. Three.js is allowed.
- Works on computers and phones
- Works offline: no fonts, icons or scripts loaded from outside

# Mood
A snowy pine forest at night. Warm light from the tree against cool blue moonlight.

# Models
1. Christmas tree: needles are separate strands, thousands of branches with InstancedMesh.
   About 230 lights, 70 reflective ornaments, 15 red bows,
   a fluffy purple garland wound in a spiral, and an 8-pointed star on top
2. Snowman: 3 snowballs with an uneven surface, top hat, coal eyes and mouth,
   carrot nose, red and white striped scarf, twig arms
3. Setting: gifts on both sides of the sign, snowy hills, pine forest, moon, stars.
   Gifts must not sink into the tree or touch the snowman
4. A dark wooden 3D sign standing in the snow in front of the tree, with snow on its top edge.
   It says "[MERRY CHRISTMAS]" in two rows, in thick letters of a single bright cream colour
   with a constant glow that does not flicker, and a border of bare wood around the text

# Lighting
- Moonlight casts shadows, warm light from the tree reaches the snowman
- Each light brightens the needles around it according to distance
- The snow is blue-violet, not glaring white, and hex colours are converted to linear correctly

# Animation
- 3 groups of lights twinkle at different rhythms, sparkles run along the garland
- The star turns slowly while it brightens and dims
- The snowman waves, blinks and tilts its head, the scarf flutters
- Snow falls at several depths, tapping the picture makes the wind blow.
  Snowflakes never pass in front of the text on the sign
- The camera swings slowly when nobody is controlling it, less in portrait than in landscape

# ASCII technique
- Do everything with shaders on the GPU. Do not draw characters one by one with canvas 2D
- Pass 1: render the scene at 4x6 pixels per character cell
- Pass 2: measure the brightness of 2x3 points in each cell, then pick the character
  with the closest shape out of the 95 ASCII characters, not by brightness alone
- Pass 3: draw from a font atlas using the scene colour, with a darker cell background
- Character cells are 3-7 px wide, adjustable in 3 levels

# Controls
- Can be rotated, zoomed and used with the keyboard
- One control card with a title and a fold button. Every option is visible at the same time
  as segmented controls: View (ASCII, 3D), Detail (Normal, High, Ultra), Snow (Light, Medium, Heavy).
  Below them, a full-width Pause/Play button with an inline SVG icon
- Christmas look for the card: dark pine green #0f3d2a, cream text #fff4e0, thin gold border #d9b45b,
  red #c8203a for the selected option and the Pause/Play button.
  Uneven snow with a few drips on the top edge, a string of 6-8 slowly twinkling lights below it,
  holly next to the title and one thin candy cane line under the header.
  Decorations are inline SVG or CSS, never clickable, hidden from screen readers and never cover a button
- Wide screens: card about 260px wide, top left, open.
  Below 640px: a round button that looks like a red bauble with a gold cap, top right, opens the card from the bottom of the screen
- Buttons at least 44px high, text contrast at least 4.5:1, visible keyboard focus.
  Arrow keys change the options when the card is reached with the keyboard,
  and rotate the camera right after a mouse or touch press in the card
- No backdrop-filter, because it makes phones stutter

# Requirements
- Limit to 30 fps and support prefers-reduced-motion
- Collect the adjustable values in CONFIG at the top of the code
- Show an easy to understand message when WebGL is not available

# Check before delivery
- The text on the sign is readable in ASCII: letter strokes at least 3 cells wide at 1280x800
  and 2 cells at 390x844, contrast against the sign at least 4.5:1
- Nothing is cut off on wide screens or phones, even at both ends of the camera swing
- Colours are neither glaring nor washed out, and every part really moves

# Result
Deliver the complete code, ready to run. Do not shorten or leave out any part.
```

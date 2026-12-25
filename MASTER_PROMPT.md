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

# Intro
- Plays once when the page loads, on real time so that slow devices do not stretch it
- 0-1.6 s: character cells settle from the bottom up. Cells that are not there yet are dark with a few
  snowflakes, and the edge that is forming shows random snow characters. The sign appears with the scene
- 1.35-2.45 s: lights, their glow and the lit needles come on from the foot of the tree to the top,
  together with the warm light on the snow
- 2.35-2.6 s: the star lights up with a flash that fades away
- 2.5 s: the menu tag, open or folded, drops from above the window in 0.45 s, then swings gently until it
  rests at -1.5 degrees. Use translate and rotate. While hidden it cannot be clicked or reached with Tab
- A click, tap, key or mouse wheel jumps to the final state at once, menu included,
  and that press still does its normal work
- Does not play again after resizing, rotating the phone or changing View or Detail
- No intro with prefers-reduced-motion or with intro: false in CONFIG
- While loading, show a * in the middle that blinks with CSS opacity, only when loading takes longer than 0.3 s.
  Never make the loading itself longer

# ASCII technique
- Do everything with shaders on the GPU. Do not draw characters one by one with canvas 2D
- Pass 1: render the scene at 4x6 pixels per character cell
- Pass 2: measure the brightness of 2x3 points in each cell, then pick the character
  with the closest shape out of the 95 ASCII characters, not by brightness alone
- Pass 3: draw from a font atlas using the scene colour, with a darker cell background
- Character cells are 3-7 px wide, adjustable in 3 levels: Normal, High and Ultra.
  Starts at Ultra, the finest, on every screen size

# Controls
- Can be rotated, zoomed and used with the keyboard
- The menu is a flat cream gift tag (#f3e3c8) that hangs from the top edge at the left on a red string,
  tilted by 1.5 degrees. Brown Georgia text #5d3a31, no shadows, gradients or icons.
  Rows: View (ASCII, 3D), Detail (Normal, High, Ultra), Snow (Light, Medium, Heavy), then Pause/Play and Hide.
  Every option is visible at the same time. A hand-drawn red pen circle #b3122a marks the current choice
- Hide or Esc folds it into a small tag that says Menu. Opening it makes the tag swing briefly,
  but not with prefers-reduced-motion
- Starts open from 640px wide. Starts folded below that, and wherever the open tag would cover
  the text on the sign or is taller than the window.
  In a window lower than the tag, scale the whole tag down. Never show a scrollbar
- Rows are 36px high with a mouse and 44px on touch screens, text contrast at least 4.5:1,
  visible keyboard focus. Detail is disabled in the 3D view.
  Arrow keys change the options when the menu is reached with the keyboard,
  and rotate the camera right after a mouse or touch press in the menu
- No backdrop-filter, because it makes phones stutter

# Requirements
- Limit to 30 fps and support prefers-reduced-motion
- Collect the adjustable values in CONFIG at the top of the code. The starting detail level is
  one value there, read by both the scene and the menu
- Show an easy to understand message when WebGL is not available

# Check before delivery
- The sign stays small, so it hides little of the tree. Every letter on it is still readable in ASCII
  at the default Ultra detail at 1280x800 and 390x844, with a contrast against the sign of at least 4.5:1
- Nothing is cut off on wide screens or phones, even at both ends of the camera swing
- The intro looks right at 0.4, 0.8, 1.5, 2.0, 2.6, 2.8 and 4.0 seconds, and the scene after it
  is exactly the same as without an intro
- Colours are neither glaring nor washed out, and every part really moves

# Result
Deliver the complete code, ready to run. Do not shorten or leave out any part.
```

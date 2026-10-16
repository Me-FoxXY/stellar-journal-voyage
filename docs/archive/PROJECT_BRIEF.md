# Original creative brief (archive)

This document preserves the early design input and scaffold notes. It includes
aspirational features and historical setup guidance; use the current
[project overview](../../README.md) and [development guide](../DEVELOPMENT.md)
for implemented behavior and supported commands.

# Stellar Journal Voyage

Build: Cosmic Observatory — An Immersive 3D Universe

Create a premium, highly immersive 3D interactive astronomy experience called Cosmic Observatory.

This should NOT feel like a normal educational website, dashboard, or collection of cards.

The goal is to make the user feel like they have entered a futuristic observatory and are physically exploring the universe.

The experience should combine:

3D space exploration

Interactive planets and stars

A solar-system simulator

A cosmic discovery journal

Educational storytelling

Missions and progression

Atmospheric animations

Premium cinematic UI

The overall feeling should be:

“I am inside an observatory at night, and I can explore the universe.”

1. TECHNOLOGY & 3D

Use a modern web stack.

Prioritize:

React

TypeScript

Three.js / React Three Fiber where appropriate

Three.js loaders for textures/models

Framer Motion for UI animation

CSS animations for lightweight effects

WebGL for the main 3D scenes

Use procedural 3D objects whenever possible instead of relying on external copyrighted assets.

The site must remain usable on normal laptops and phones.

Implement performance-conscious 3D:

Instanced stars

Efficient particle systems

Level-of-detail where appropriate

Lazy-load heavy 3D scenes

Reduce particle count on mobile

Respect prefers-reduced-motion

Do NOT make every UI element 3D. The 3D environment should be the focus, while the interface remains readable and elegant.

2. GLOBAL VISUAL STYLE

Create a cinematic deep-space aesthetic.

Color direction:

Near-black space background

Very dark navy

Soft white text

Subtle blue/violet astronomical accents

Occasional warm amber from stars

Avoid excessive neon

The interface should feel:

Premium

Minimal

Scientific

Cinematic

Mysterious

Calm

Futuristic

Avoid:

Generic SaaS layouts

Bright gradients everywhere

Huge rounded cards

Excessive glassmorphism

Cartoon-style planets

Cheap-looking space graphics

Cluttered dashboards

Use subtle glass panels only when they improve readability.

Typography:

Elegant display/serif style for major astronomical headings

Clean modern sans-serif for UI/data

Large typography with generous spacing

3. ENTRY EXPERIENCE

When the website loads, do not immediately show a conventional webpage.

Create an immersive opening scene.

The user enters a dark observatory.

Scene

A large circular observatory dome occupies the screen.

Inside:

Telescope silhouette

Large observation window

Stars visible through the dome

Subtle dust particles

Moonlight entering the room

Slowly moving star field

Very subtle volumetric light

The telescope should slowly move as if tracking an object in the sky.

Display:

COSMIC OBSERVATORY

"A living atlas of the universe."

Then:

[ ENTER THE OBSERVATORY ]

When clicked, animate the camera forward through the telescope / observatory window and transition into outer space.

Make this transition cinematic.

4. MAIN 3D UNIVERSE

The main experience is a full-screen interactive 3D universe.

Do NOT make it a flat background with planets pasted on top.

Create a genuine 3D environment.

The camera should be able to:

Orbit

Zoom

Pan

Move between celestial objects

Create thousands of procedurally generated stars at multiple depth layers.

Stars should have:

Different sizes

Different brightness

Different colors

Slight parallax

Occasional twinkling

Add subtle cosmic dust.

Add distant nebula clouds using procedural shaders or lightweight particle effects.

5. SOLAR SYSTEM

The initial location should be the Solar System.

Show:

☀️ Sun
🌍 Earth
🌙 Moon
🔴 Mars
🟠 Jupiter
🪐 Saturn
🔵 Uranus
🔵 Neptune

Create realistic-ish relative motion rather than static objects.

Planets should:

Rotate slowly

Orbit

Cast subtle light/shadows

Have atmospheric effects where appropriate

Saturn must have visible rings.

Earth should have:

Blue atmosphere

Cloud layer

Night lights if performance allows

The Sun should have animated surface noise and a subtle glowing corona.

6. 3D INTERACTION

Every major celestial body should be clickable.

When the user hovers over a planet:

Slightly increase its glow

Display its name

Show a subtle targeting ring

Change cursor

Example:

EARTH

"Home"

Clicking should smoothly move the camera toward Earth.

Do not instantly teleport.

Use cinematic camera interpolation.

7. OBJECT INSPECTION

When a celestial object is selected, show a compact floating information panel.

Example:

EARTH

Planet · Solar System

Radius
6,371 km

Temperature
15°C average

Moons
1

Then:

[ INVESTIGATE ]

Do not cover the entire screen with the information panel.

The 3D object should remain visible.

8. PLANET CLOSE-UP

When the user investigates a planet, transition into a close-up 3D scene.

For Earth:

Rotate the globe

Animated clouds

Atmosphere

Day/night boundary

City lights on night side

For Mars:

Red terrain texture

Dust atmosphere

Craters

Polar ice

For Jupiter:

Animated cloud bands

Great Red Spot

Subtle atmospheric movement

For Saturn:

Detailed rings

Ring shadows

Multiple moons visible in the distance

Allow:

Rotate

Zoom

Inspect

Return to orbit

9. COSMIC JOURNAL

Create a persistent "Cosmic Journal."

The journal should feel like a beautiful digital field notebook rather than a normal database.

Header:

COSMIC JOURNAL

47 / 300 DISCOVERED

Progress bar.

Categories:

ALL
STARS
PLANETS
MOONS
GALAXIES
NEBULAE
EXTREME

Each discovered object has a visual card.

Example:

TITAN

Moon · Saturn

Discovered

Temperature: −179°C

Interesting Fact:
Titan has lakes and seas of liquid methane and ethane.

Use high-quality generated/procedural visual representations.

Undiscovered objects should appear as mysterious silhouettes or blurred placeholders.

10. DISCOVERY ANIMATION

When the user discovers a new object, create a cinematic discovery sequence.

The object should:

Glow

Rotate slowly

Emit particles

Become highlighted

Show:

NEW DISCOVERY

TITAN

+100 DISCOVERY XP

Then:

[ ADD TO JOURNAL ]

Make this feel rewarding but sophisticated.

Avoid childish game UI.

11. COSMIC MAP

Create a separate full-screen 3D navigation mode.

The user starts at:

EARTH

Zooming out reveals:

SOLAR SYSTEM

↓

ORION ARM

↓

MILKY WAY

↓

LOCAL GROUP

↓

LARGE-SCALE UNIVERSE

Create a procedural star/galaxy visualization.

Use a deep zoom effect.

The user should feel like they are traveling enormous distances.

Discovered areas should become visually highlighted.

Undiscovered areas should remain dim.

12. SOLAR SYSTEM BUILDER

Create a major interactive section called:

BUILD A WORLD

This is a 3D planetary-system simulator.

Start with:

CHOOSE YOUR STAR

Options:

Red Dwarf
Orange Dwarf
Sun-like
Blue Giant

Show each star as a 3D animated object.

After selecting a star, enter a 3D orbital workspace.

The user can add planets.

Planet types:

Rocky
Ocean
Ice
Gas Giant
Lava

Allow users to drag planets into different orbital positions.

Display orbital paths.

Planets should visibly orbit the star.

13. PLANET CUSTOMIZATION

When creating a planet, allow the user to adjust:

Distance from star
Planet size
Atmosphere
Water
Rotation
Gravity
Temperature

Use sliders.

Every adjustment should immediately update the 3D planet.

For example:

Increasing water should visibly increase ocean coverage.

Increasing atmosphere should change atmospheric thickness.

Changing temperature should subtly alter the planet's appearance.

14. HABITABILITY ENGINE

Create a dynamic analysis panel.

Show:

HABITABILITY

78%

ORBITAL STABILITY

91%

LIQUID WATER

YES

TEMPERATURE

18°C

ATMOSPHERE

SUITABLE

MAGNETIC FIELD

MODERATE

Then provide an explanation:

"This world has several conditions compatible with life as we know it."

Make the calculations deterministic and explainable.

15. STELLAR LIFE SIMULATOR

Create another major experience:

THE LIFE OF A STAR

Display a large 3D star.

At the bottom, create a timeline:

NEBULA
→
PROTOSTAR
→
MAIN SEQUENCE
→
RED GIANT
→
SUPERNOVA
→
REMNANT

Dragging the timeline should visually transform the star.

The star should change:

Size

Color

Brightness

Particle emission

Surrounding environment

At the end, branch based on star mass:

Low mass:

RED GIANT → WHITE DWARF

High mass:

RED SUPERGIANT → SUPERNOVA → NEUTRON STAR / BLACK HOLE

Show concise educational information alongside the simulation.

16. BLACK HOLE EXPERIENCE

Create a dedicated immersive black-hole scene.

This should be one of the most visually impressive sections.

The user enters a dark region of space.

Create:

Black hole

Accretion disk

Gravitational lensing effect

Distorted background stars

Orbiting particles

Allow the user to move closer using a distance slider:

10 light-years
→
1 light-year
→
1 AU
→
1 million km
→
Event Horizon

As the user approaches:

Background stars distort

Accretion disk becomes larger

Time visualization changes

UI explains gravitational effects

Keep this educational rather than purely decorative.

17. OBSERVATORY MISSIONS

Create missions that encourage exploration.

Example:

TODAY'S MISSION

FIND A RED GIANT

"Locate a red giant and add it to your journal."

Reward:

+100 Discovery XP

Other missions:

DISCOVER 3 MOONS

VISIT JUPITER

FIND A NEBULA

DISCOVER A NEUTRON STAR

EXPLORE 5 GALAXIES

BUILD A HABITABLE WORLD

Create mission completion animations.

18. PLAYER PROGRESSION

Give the user an exploration rank.

Start:

CURIOUS OBSERVER

Then:

STAR SEEKER

COSMIC EXPLORER

STELLAR CARTOGRAPHER

ASTRONOMICAL NAVIGATOR

COSMIC SCIENTIST

Display:

Level
XP
Discoveries
Missions completed

Keep the design sophisticated.

19. PERSONAL OBSERVATORY

Create a personal space where the user can see their progress.

MY OBSERVATORY

Level 12

73 Discoveries

18 Missions

9 Badges

84% Solar System explored

Allow the user to display discovered objects as floating holographic exhibits.

For example:

Miniature planets

Star models

Galaxy models

Mission badges

The room itself should be a subtle 3D environment.

20. 3D HOLOGRAPHIC UI

Where appropriate, use subtle holographic visualization.

For example:

When inspecting Earth, show a floating orbital diagram.

When inspecting Saturn, show moon trajectories.

When inspecting a star, show:

Mass
Temperature
Age
Life stage

Use thin lines and minimal glowing accents.

Do not turn the entire interface into sci-fi HUD clutter.

21. CAMERA SYSTEM

Implement smooth camera transitions throughout the application.

Examples:

Earth → Moon
Moon → Earth orbit
Earth → Solar System
Solar System → Milky Way
Milky Way → Universe

Camera movement should use easing.

Avoid abrupt jumps.

The transition itself should be part of the experience.

22. MICRO-INTERACTIONS

Add subtle interaction feedback:

Hovering planets

Selection rings

Soft particles

UI fade/slide

Camera movement

Discovery pulses

Progress animations

Button feedback

Loading transitions

Everything should feel responsive and alive.

23. SOUND

Add optional ambient audio.

Default:

Muted.

Provide a sound toggle.

Possible sounds:

Observatory ambience

Telescope movement

Very subtle cosmic ambience

Discovery chimes

UI interaction sounds

Never make sound necessary for understanding the interface.

24. RESPONSIVE DESIGN

Desktop:

Full immersive 3D experience.

Tablet:

Reduced 3D complexity with simplified controls.

Mobile:

Use touch gestures.

Drag to rotate

Pinch to zoom

Tap objects to inspect

Reduce star count and particle effects automatically.

The website must remain beautiful and usable on mobile.

25. NAVIGATION

Use a minimal floating navigation.

Top-left:

COSMIC OBSERVATORY

Top/right:

EXPLORE
BUILD
JOURNAL
MISSIONS
MY OBSERVATORY

Bottom/right:

Sound
Settings

The navigation should disappear or become less prominent while the user is deeply exploring the 3D environment.

26. LOADING EXPERIENCE

Because the site contains 3D assets, create a beautiful loading screen.

Show:

LOADING THE OBSERVATORY

with an animated star field.

Progress:

Loading stars...
Loading planetary systems...
Calibrating telescope...
Preparing the universe...

Then:

"Ready."

[ ENTER ]

Do not show a generic browser loading state.

27. DATA

Create structured data for at least:

20 celestial objects.

Include:

Name

Type

Description

Radius

Temperature

Distance

Discovery information

Interesting fact

Category

Image/3D representation

Unlock requirements

Include at least:

Earth
Moon
Mars
Jupiter
Saturn
Titan
Europa
Io
Neptune
Uranus
Venus
Mercury
Sun
Betelgeuse
Sirius
Andromeda Galaxy
Orion Nebula
Crab Nebula
Pulsar
Black Hole

28. IMPORTANT UX RULE

Do NOT make this a page where the user scrolls through:

Hero
→ Cards
→ Cards
→ Cards
→ Footer.

The primary experience should be spatial and interactive.

Scrolling can be used for supporting educational sections, but the main product should feel like a digital environment.

Think:

Interactive museum + planetarium + simulation game + scientific field guide.

29. QUALITY BAR

The final result should feel closer to:

A premium interactive museum

A modern planetarium

A cinematic science experience

An experimental digital art installation

and NOT:

A school project

A generic AI-generated landing page

A SaaS dashboard

A template website

Every section should have a reason to exist.

Prioritize depth of interaction over number of sections.

Make the 3D experience the hero.

30. FIRST VERSION PRIORITY

If the full implementation is too large, build the following first and make them excellent:

Immersive Observatory entrance

Interactive 3D Solar System

Clickable planets with smooth camera movement

Cosmic Journal

Planet Builder

Mission system

Responsive controls

After these are stable, add:

Cosmic Map

Stellar Life Simulator

Black Hole experience

Personal Observatory

Do not sacrifice the quality of the core 3D experience just to create more pages.

FINAL DESIGN PRINCIPLE

The user should never feel like they are simply browsing an astronomy website.

They should feel like they are inside a digital observatory with a telescope pointed at the universe.

The emotional progression should be:

Wonder → Curiosity → Exploration → Discovery → Experimentation → Understanding

Build the experience around that progression.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

Recent improvements include searchable destinations (Ctrl/⌘ + K), saved display
preferences, on-demand loading of the 3D engine and workspaces, and lighter
simulation updates. Open the settings icon in the observatory to select automatic,
high, balanced, or power-saving graphics.

Use Node.js 24 LTS for development and the store regression tests:

```sh
npm test
npm run typecheck
npm run build
```

Discovery progress and display preferences stay in this browser's local storage.
Active flights, temporary selections, and discovery overlays do not resume after
a reload. The 3D engine loads on entry; the journal, builder, and other workspaces
load when opened.

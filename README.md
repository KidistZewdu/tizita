# Tizita · ትዝታ

[**Play the transformation**](https://kidistzewdu.github.io/tizita/#years) · [Visit 2016](https://kidistzewdu.github.io/tizita/#2016) · [Fly over 2050](https://kidistzewdu.github.io/tizita/#2050) · [Run from source](#run-from-source)

[![An imagined 2050 skyline over Lake Tana, with a marina and bridge at sunset](docs/tizita-2050.jpg)](https://kidistzewdu.github.io/tizita/#2050)

I built Tizita to explore how Bahir Dar might grow around Lake Tana. My 3D waterfront begins in 2016. By 2050, a tram crosses the harbor, lights shimmer on the water and a new skyline rises behind the market.

I imagined the dates and designs for this city. The [research and calculations](#background-research) behind the separate housing experiment use published observations and explicit assumptions.

## Run from source

Use Node.js 24. From the project directory, run

```sh
npm ci
npm run demo
```

Open [Tizita](http://127.0.0.1:4200/?cinema) on the computer running the server. The scene links below use this local address. Keep the terminal open while exploring. Press Ctrl+C to stop the server.

After the first build, use `npm start` or double-click **Start Tizita.cmd** on Windows. For a single offline file, run `npm run portable` and open **dist/Tizita.html**. I keep the full demo ZIP and its six films separate from the source. See [the one-minute walkthrough](DEMO.md) for a suggested route.

## Explore the waterfront

Choose the amber play button for a camera tour or select any of the seven pictures along the bottom. Move the pointer or tap once on a phone to bring the controls back. The speaker enables the soundtrack. The light control cycles through sunset, night and daylight. The four corners enter full screen.

I marked a few places you can enter with floating icons. Hover over one to preview the room, then click or tap it to go inside. The map pin in the upper right hides the markers. They also step out of the way when you move the camera. Select the map pin again to restore the view and its markers.

Tap a house, church, market stall, boat or vehicle to go inside. You can also point at it and keep zooming until the interior opens. Tap a tree or another outdoor detail to focus on it. Drag to orbit, pinch or scroll to zoom, and Shift and drag to pan. With the canvas focused, Enter opens the place in the center, the arrow keys orbit, Shift and arrows pan, + and − zoom, and Home resets the camera.

The sun over the waves in the top left returns to the shore. The sailboat picture takes you onto the water. The church picture opens a route to [Narga Selassie](http://127.0.0.1:4200/#narga), [Ura Kidane Mehret](http://127.0.0.1:4200/#ura) and the town’s round church. Use the arrows to visit each stop. At Ura, the curved clock arrow switches between two roof coverings.

Choose the clock for [2016 through 2050](https://kidistzewdu.github.io/tizita/#years). The camera pulls back to follow the rising skyline. Pause, scrub through the years or use the skip button to jump to 2050. With reduced motion enabled, press play to start. You can share a particular year by dragging the slider and copying the address.

Select the plane on the timeline to fly. Drag to look around. Hold **W A S D** to move, **Q** to descend and **E** to climb. On a phone, hold the arrow buttons. Use the plane again to return to the panorama. Try changing the light when you reach the bridge.

![Illuminated towers, moving traffic and lights reflected in Lake Tana](docs/tizita-night.jpg)

The storefront opens [the animated market](http://127.0.0.1:4200/#market), where the timeline lets you revisit the handoff. The shirt opens [the textile gallery](http://127.0.0.1:4200/#clothing). Choose a swatch, turn the garment and zoom in to inspect a seam.

The split screen compares years or layouts. The clock holds 2016 on the left and shows the selected year on the right, using the same camera. The building icon compares growing upward on the left with expanding outward on the right. Use the bottom slider to change the year or number of additional floors. Drag the divider to see the difference.

## Inside the buildings

Select the four squares at the top left for [the gallery](http://127.0.0.1:4200/?cinema#rooms). Pick any of the 15 interiors from across the century. The gallery also supports the arrow keys and Enter. When you reopen it inside, a check marks your current room.

Try [a thatched home](http://127.0.0.1:4200/?cinema#inside/tukul). Drag to turn the cutaway. The walls nearest you lower as you turn. Tap the coffee pot or woven basket for a closer look. Choose the eye to look around from a fixed spot indoors and the cube to return to the cutaway. The side arrows visit other places from the same era. Use × or Escape to step back outside. If you entered from the waterfront, browser Back also restores that view.

In [a multistory apartment](https://kidistzewdu.github.io/tizita/#inside/solar), the stack on the left switches floors. From the street, select a window to open its floor. I use a representative solar apartment when you enter one of the new towers. The marina yachts, tram, aircraft and electric cars are exterior models.

I designed 15 kinds of interiors for this imagined waterfront. I used the furniture, roof beams and views through the windows to tell a story about each place. The layouts are artistic interpretations. In the churches I kept the sanctuary doors closed and modeled the public galleries.

## Lake Tana

![My 3D interpretation of Narga Selassie and its bell tower at sunset](docs/lake-tana.png)

I brought two monastic sites closer to the town so visitors can travel between them in a short camera move. I used [Jean-Claude Latombe’s Lake Tana photographs](https://ai.stanford.edu/~latombe/mountain/photo/ethiopia-2012/tana/index.htm) to study the stone colonnade and tower at Narga Selassie on Dek Island. I drew on the [Lake Tana Biosphere Reserve guide](https://www.laketana-biosphere.com/visit/monasteries/) for Ura Kidane Mehret on the Zege Peninsula. [Ludo Kuipers’s 1973 photograph and caption](https://ozoutback.com.au/Ethiopia/zege/slides/1973022317.html) document an earlier thatched roof and a later metal covering. I chose 2000 as a visual transition in the model. The actual replacement year is unverified.

I modeled the exteriors, decorative motifs, terrain, paths and boat landings as artistic interpretations. The four stages of the waterfront, construction dates and 2050 solar shelter illustrate a possible story. The two monastic sites stay outside the town’s development parcels.

## The clothing

I designed the garments as artistic interpretations using descriptions of [Gondar](https://www.pinterest.com/pin/gondar-amhara--609534130828339640/) and [Yifat Shewa](https://www.pinterest.com/pin/339388521938304722/) clothing, a [Powerhouse Museum garment record](https://collection.powerhouse.com.au/object/8506) and a [textile study](https://doi.org/10.1080/14759756.2021.1922971).

## Background research

I keep my source notes and calculations here so the cinematic view can stay free of captions.

I use four published Landsat classifications for the same study area from Kenu Getu, [Spatio-temporal analysis of urban growth and heat island effects in Bahir Dar, Ethiopia](https://doi.org/10.1007/s42452-026-08485-5), Discover Applied Sciences 8, 402 (2026), section 3.1 and Table 4. The source is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). I selected the built-up category and created a new chart, CSV and calculations. The category includes roads, buildings and other artificial surfaces.

| Image year | Built-up area in hectares |
| --- | ---: |
| 1984 | 243.94 |
| 1994 | 357.56 |
| 2009 | 1,768.09 |
| 2019 | 2,529.98 |

For areas A and B separated by n years, the research module computes B − A, B / A, and a compound annual rate of 100 × ((B / A)^(1/n) − 1). Annualized results summarize unequal intervals. The source contains no annual series, so the calculator only accepts the actual observation years. No trend is extrapolated into 2050.

## How the experiment works

The street is a fictional composition. Its buildings, positions, road changes and opening dates illustrate history. The model has no cadastral or survey coordinates. The church interprets regional architectural traditions. The sailboat is an artistic addition. The three landmark stories and historical setting draw on the [Lake Tana Biosphere Reserve’s account of papyrus boats](https://www.laketana-biosphere.com/explore/living-sustainably/handicrafts/), [its Bahir Dar guide](https://www.laketana-biosphere.com/visit/bahir-dar/), [UNESCO’s account of Lake Tana churches](https://whc.unesco.org/en/activities/157/) and [Seltene Seyoum’s account of the town’s growth](https://ejol.aau.edu.et/index.php/EJDR/article/view/3589).

I modeled 36 buildable sites for the experiment. The 2026 starting layout has 60 floors distributed across 24 sites. Each equivalent floor measures 9 × 8 metres. I kept the new skyline district, marina, church, roads, market and pier outside this calculation. Both designs receive identical additional demand, from 1 to 120 floors. Each building on the 36 sites is capped at six floors.

1. **Build up** adds a floor to the shortest occupied building with room. It opens another site only after filling the existing ones.
2. **Build out** adds a floor to the shortest site, including empty sites. This uses the vacant sites first.

The total floor area is 72 m² times the number of floors. The footprint is 72 m² times the number of occupied sites. I represented open sites with trees. At 46 extra floors, both plans provide 7,632 m² of floor space. Building up leaves 12 sites open and building out uses all 36. The 24 original sites can take another 84 floors before reaching six floors each.

The optional housing calculation assumes all floor space is residential. The research model accepts an allowance between 12 and 72 m² per person. Capacity is floor area divided by the allowance, rounded down. At 36 m² per person and 46 additional floors, each layout fits 212 people. The density comparison uses only the combined building footprints as its denominator. The possible planted area assumes every open site is planted. No real occupancy, canopy or future population is inferred.

## Implementation and testing

- Next.js, React and TypeScript provide the interface. All scenes run in the browser. I kept accessible names on the controls and a numeric year on the timeline.
- I built 61 towers from shared procedural designs and four landmarks with custom facades. The street loop, bridge traffic, tram, airliner and lake reflections respond to the timeline. GitHub Pages serves the single-file build as `index.html` on the `gh-pages` branch.
- Three.js meshes form the shore, distant ridges, sky objects and waves. A perspective camera brings the foreground past the hills. WebGL 2 and the software renderer share the same models. The market and textile gallery use orthographic cameras to frame the smaller details.
- The [model](lib/model.ts) supplies the comparison. Both sides share a frozen moment, lighting and camera. The [research module](lib/evidence.ts) is independent of the fictional geometry.
- Use `npm run check`, `npm test` and `npm run build` to verify the project. The Windows build uses the matching Next.js WebAssembly compiler.

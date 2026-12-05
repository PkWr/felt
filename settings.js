/*
 * Felt (motion into fibre) — settings.js
 *
 * THE ONE PLACE every control is defined, in the same shape as Spot's
 * settings.js: SETTINGS (one entry per control) and LAYOUT (tabs >
 * sections / cards > items). buildPanel() turns them into the Controls
 * panel; app.js reads values by `param`.
 *
 * Fields: id, type (switch | range | select), label, help, default,
 * min/max/step, int, format, param (key in app.js's S), after (action).
 */
(function () {
  "use strict";

  // ---------------------------------------------------------------------
  // SETTINGS
  // ---------------------------------------------------------------------
  const SETTINGS = [
    // Felting
    { id: "ctrlAuto", type: "switch", label: "Run the process", default: false, param: "auto", after: "auto",
      help: "Takes one piece through card, lay out, wet, rub and full in turn. Same as A." },
    { id: "ctrlStageSec", type: "range", label: "Each stage lasts", min: 5, max: 60, step: 1, default: 18, int: true, format: "seconds", param: "stageSec" },
    { id: "ctrlKeep", type: "switch", label: "Keep layers", default: true, param: "keep",
      help: "Nothing fades, and the process does not wipe the piece when it starts again." },
    { id: "ctrlFade", type: "range", label: "Fade between layers", min: 0, max: 10, step: 0.1, default: 1.5, format: "fade", param: "fade",
      help: "How quickly older fibre fades. 0 = everything stays." },
    { id: "ctrlDens", type: "range", label: "Density", min: 0, max: 100, step: 1, default: 50, int: true, format: "percent", param: "dens" },

    // Resistance (stackable, on top of any mode)
    { id: "ctrlResK", type: "chip", label: "9 Keratin", default: false, param: "resK", help: "Odour in the room, bound by the felt. Same as 9." },
    { id: "ctrlResL", type: "chip", label: "0 Lanolin", default: false, param: "resL", help: "Bacteria in the room, held back by the felt. Same as 0." },

    { id: "ctrlResW", type: "chip", label: "W Shed", default: false, param: "resW", help: "Rain: clings to dense felt and runs down it, wrapping round edges and under; only heavy drops fall from the lowest points; thin or wet felt soaks it up. Same as W." },

    { id: "ctrlFlock", type: "chip", label: "G Flock", default: false, param: "flk", help: "Loose fibres herd round the body on top of any stage or mode; they scatter from gestures, follow the lead hand, then settle and mat into the felt. Same as G." },
    { id: "ctrlMoth", type: "chip", label: "M Moths", default: false, param: "moth", help: "Clothes moths: adults are drawn to the thickest felt and lay eggs; the larvae eat holes in it, then become moths and breed. Same as M." },
    { id: "ctrlMothBreed", showIf: "ctrlMoth", type: "range", label: "Moth breeding", min: 0, max: 100, step: 1, default: 40, int: true, format: "percent", param: "mothBreed", help: "How fast the moths reproduce." },
    { id: "ctrlMothAmt", showIf: "ctrlMoth", type: "range", label: "Moth amount", min: 0, max: 100, step: 1, default: 30, int: true, format: "percent", param: "mothAmt", help: "How many moths and larvae there can be at once." },
    { id: "ctrlCarve", type: "chip", label: "Carve back", default: false, param: "carve", help: "Once the canvas is felted past the threshold, the moving body and the robe's hem peel the felt back layer by layer (newest first, then older dyes, then the ground) until it falls 8 points below or 20 seconds pass." },
    { id: "ctrlCarveAt", showIf: "ctrlCarve", type: "range", label: "Carve above", min: 10, max: 100, step: 1, default: 70, int: true, format: "percent", param: "carveAt", help: "How much of the canvas must be felted before carving starts." },
    { id: "ctrlCarveRand", showIf: "ctrlCarve", type: "switch", label: "Random threshold", default: false, param: "carveRand", help: "Each time, carving starts at a new random level between 30% and 95%." },
    { id: "ctrlShearAt", showIf: "mode:shear", type: "range", label: "Shear above", min: 10, max: 100, step: 1, default: 70, int: true, format: "percent", param: "shearAt", help: "Shear: the body felts as usual until this much of the canvas is covered; then the nib starts to cut." },
    { id: "ctrlShearRand", showIf: "mode:shear", type: "switch", label: "Random threshold", default: false, param: "shearRand", help: "Shear: each time, cutting starts at a new random level between 50% and 95%." },
    { id: "ctrlNibW", showIf: "mode:shear", type: "range", label: "Nib width", min: 2, max: 80, step: 1, default: 24, int: true, param: "nibW", help: "Shear: how broad the blade is, from a fine pointed nib to a wide chisel edge (pixels)." },
    { id: "ctrlShArc", showIf: "mode:shear", type: "range", label: "Fraktur curves", min: 0, max: 100, step: 5, default: 30, int: true, format: "percent", param: "shArc", help: "Shear, Fraktur: how often a turn is cut as a compass arc (a fixed-radius 45° or 90° bowl) instead of a sharp corner. 0%: straight strokes only." },
    { id: "ctrlShLoose", showIf: "mode:shear", type: "switch", label: "Loose locks fall", default: false, param: "shLoose", help: "Shear: besides what the nib cuts, small locks come away by themselves wherever the felt is thick and fall to the pile (leaving small round holes)." },
    { id: "ctrlShStroke", showIf: "mode:shear", type: "select", label: "Stroke", default: "flow", param: "shStroke", options: [["flow", "Flowing (follows the limb)"], ["fraktur", "Fraktur (point to point, angular)"]], help: "Shear: Flowing follows each limb's curve. Fraktur moves point to point in straight strokes at 45° steps, so curves break into facets, like blackletter." },
    { id: "ctrlShSeg", showIf: "mode:shear", type: "range", label: "Segment length", min: 6, max: 120, step: 1, default: 30, int: true, param: "shSeg", help: "Shear, Fraktur: how far the limb moves before the pen cuts the next straight stroke (pixels). Short: fine angular texture. Long: bold, broken strokes." },
    { id: "ctrlNibA", showIf: "mode:shear", type: "range", label: "Nib angle", min: 0, max: 180, step: 5, default: 40, int: true, format: "degrees", param: "nibA", help: "Shear: the angle the nib is held at. Movement across it cuts the full width; movement along it only a hairline." },
    { id: "ctrlGraze", type: "chip", label: "B Graze", default: false, param: "graze", help: "Once the canvas is felted past the threshold, a flock comes in and grazes it like grass: spreading out to eat, then packing to move on, startled by fast gestures. Their bites crop the felt layer by layer; they leave when it is cropped back or after a minute. Same as B." },
    { id: "ctrlGrazeAt", showIf: "ctrlGraze", type: "range", label: "Graze above", min: 10, max: 100, step: 1, default: 80, int: true, format: "percent", param: "grazeAt", help: "How much of the canvas must be felted before the flock comes in." },
    { id: "ctrlGrazeN", showIf: "ctrlGraze", type: "range", label: "Flock size", min: 4, max: 200, step: 1, default: 24, int: true, param: "grazeN", help: "How many sheep come in." },
    { id: "ctrlGrazeStep", showIf: "ctrlGraze", type: "range", label: "Reappear every", min: 0.2, max: 12, step: 0.1, default: 1.1, format: "times", param: "grazeStep", help: "How far a sheep moves before it fades and reappears where it now is, in body lengths. Low: they reappear often and the flock almost glides. High: they appear seldom, in long still beats." },
    { id: "ctrlGrazeClear", showIf: "ctrlGraze", type: "range", label: "Sheep transparency", min: 0, max: 95, step: 1, default: 0, int: true, format: "percent", param: "grazeClear", help: "How see-through the sheep are, from as they are now to almost invisible." },
    { id: "ctrlGrazeRand", showIf: "ctrlGraze", type: "switch", label: "Random threshold", default: false, param: "grazeRand", help: "Each time, the flock comes in at a new random level between 50% and 95%." },
    { id: "ctrlResS", type: "chip", label: "S Sound", default: false, param: "resS", after: "sound", help: "Threads make sound as they are laid; the denser the felt, the more muffled. Same as S." },

    // Colour
    { id: "ctrlPal", type: "select", label: "Wool", default: "undyed", param: "pal", after: "palette",
      options: [["undyed", "Undyed"], ["indigo", "Indigo (blue)"], ["madder", "Madder (red)"], ["weld", "Weld (yellow)"], ["onion", "Onion skin (amber)"], ["walnut", "Walnut (brown)"], ["cochineal", "Cochineal (crimson)"], ["lichen", "Lichen (orchil violet)"], ["logwood", "Logwood (purple)"], ["oakgall", "Oak gall and iron (grey)"], ["fleece", "Fleece (light ground)"]] },
    { id: "ctrlCycle", type: "switch", label: "Cycle dyes", default: true, param: "cycle", after: "cycle",
      help: "Changes the dye on a timer without clearing, so each pass lands in a new colour." },
    { id: "ctrlVol", type: "range", label: "Volume", min: 0, max: 100, step: 1, default: 70, int: true, format: "percent", param: "vol" },
    { id: "ctrlInst", type: "select", label: "Instrument", default: "threads", param: "inst", options: [["threads", "Threads (brushed noise and plucked tones)"], ["bowed", "Bowed strings"], ["plucked", "Plucked strings"]], help: "What the laid threads sound like. Height still sets the pitch, and the felt still damps and muffles them." },
    { id: "ctrlSndSus", type: "range", label: "Sustain", min: 0, max: 200, step: 5, default: 100, int: true, format: "percent", param: "sndSus", help: "How long threads ring where the felt is thin. Thick felt always stops them short." },
    { id: "ctrlSndMuf", type: "range", label: "Muffle", min: 0, max: 200, step: 5, default: 100, int: true, format: "percent", param: "sndMuf", help: "How strongly the felt dulls the sound as the canvas fills. 0% means no muffling." },
    { id: "ctrlSndRate", type: "range", label: "Activity", min: 0, max: 300, step: 5, default: 100, int: true, format: "percent", param: "sndRate", help: "How often movement sets off a sound." },
    { id: "ctrlSndPluck", type: "range", label: "Plucked tones", min: 0, max: 100, step: 5, default: 35, int: true, format: "percent", param: "sndPluck", help: "Share of sounds that are plucked tones; the rest are brushed noise." },
    { id: "ctrlSndPitch", type: "range", label: "Pitch", min: -12, max: 12, step: 1, default: 0, int: true, format: "semis", param: "sndPitch", help: "Shifts the plucked tones up or down, in semitones." },
    { id: "ctrlSndVerb", type: "range", label: "Room", min: 0, max: 100, step: 5, default: 40, int: true, format: "percent", param: "sndVerb", help: "How much reverb, before the felt soaks it up." },
    { id: "ctrlCycleRand", type: "switch", label: "Random length", default: false, param: "cycleRand", help: "Each dye lasts a random time, from 3 seconds to twice the length set below." },
    { id: "ctrlCycleSec", type: "range", label: "Each dye lasts", min: 3, max: 60, step: 1, default: 12, int: true, format: "seconds", param: "cycleSec" },

    // Body
    { id: "ctrlSource", type: "select", label: "Source", default: "perform", param: "src", after: "source",
      options: [["perform", "Performer in place (synthetic)"], ["camera", "Device camera (body and hands)"], ["synth", "Walker, travelling (synthetic)"], ["bvh", "BVH file"], ["live", "Live feed"]] },
    { id: "ctrlCamBody", type: "select", label: "Camera tracks", default: "upper", param: "camBody", after: "camBody", options: [["full", "Full body"], ["upper", "Upper body"]], help: "Upper body: only head, arms, hands and torso lay felt; the legs are folded away, and your reach fills the canvas: arms out to the side touch the side edges, up the top, hanging down the bottom. With the camera on, the figure is always kept on screen. Clicking the camera picture switches between the two: upper body in landscape, full body in portrait." },
    { id: "ctrlCamPv", type: "switch", label: "Show camera picture", default: true, param: "campv", after: "campv",
      help: "A small mirrored picture in the corner, so you can see what the tracking sees." },
    { id: "ctrlRobe", type: "chip", label: "R Robe", default: false, param: "robe", help: "A faceted felt robe that follows the body and acts as a lens on the felt behind it, as Spot's 3D forms do. Same as R." },
    { id: "ctrlRobeLens", showIf: "ctrlRobe", type: "range", label: "Lens ↔ Liquid", min: 0, max: 100, step: 1, default: 30, int: true, format: "percent", param: "robeLens", help: "Lens: each facet magnifies the felt behind it. Liquid: facets bend the light along their slope instead." },
    { id: "ctrlRobeFacets", showIf: "ctrlRobe", type: "range", label: "Facets across", min: 3, max: 24, step: 1, default: 8, int: true, format: "int", param: "robeFacets" },
    { id: "ctrlRobeFacet", showIf: "ctrlRobe", type: "range", label: "Facet tilt", min: 0, max: 100, step: 1, default: 45, int: true, format: "percent", param: "robeFacet", help: "How far neighbouring facets point different ways." },
    { id: "ctrlRobeFull", showIf: "ctrlRobe", type: "range", label: "Fullness", min: 0, max: 100, step: 1, default: 40, int: true, format: "percent", param: "robeFull", help: "How much cloth stands off the body and flares towards the hem." },
    { id: "ctrlRobeRim", showIf: "ctrlRobe", type: "range", label: "Rim light", min: 0, max: 100, step: 1, default: 55, int: true, format: "percent", param: "robeRim" },
    { id: "ctrlRobeAlpha", showIf: "ctrlRobe", type: "range", label: "Opacity", min: 0, max: 100, step: 1, default: 90, int: true, format: "percent", param: "robeAlpha" },
    { id: "ctrlRobeFringe", showIf: "ctrlRobe", type: "switch", label: "Colour fringe", default: false, param: "robeFringe", help: "Split red, green and blue slightly, as glass does." },
    { id: "ctrlWander", type: "range", label: "Height wander", min: 0, max: 100, step: 1, default: 40, int: true, format: "percent", param: "wander", help: "The figure drifts slowly up and down at random, wrapping from the bottom edge to the top, so the felt does not build in the same bands. 0% keeps it still." },
    { id: "ctrlDrag", type: "range", label: "Robe drag", min: 0, max: 100, step: 1, default: 60, int: true, format: "percent", param: "drag",
      help: "Stands in for the felted robe: holds back hands, feet and the hem." },
    { id: "ctrlSpread", type: "range", label: "Gesture spread", min: 1, max: 3, step: 0.05, default: 1.6, format: "times", param: "spread",
      help: "Enlarges movement around the hips, so small gestures draw large." },
    { id: "ctrlSpeed", type: "range", label: "Speed", min: 0.1, max: 2.5, step: 0.05, default: 1, format: "times", param: "speed" },
    { id: "ctrlDist", type: "range", label: "Distance from viewer", min: 1, max: 5, step: 0.1, default: 1.8, format: "metres", param: "dist" },

    // Show
    { id: "ctrlProj", type: "select", label: "Projection", default: "wrap", param: "proj", after: "clear",
      options: [["wrap", "360° wrap (viewer at the centre)"], ["front", "Front"]] },
    { id: "ctrlDrift", type: "range", label: "Room drift", min: 0, max: 30, step: 1, default: 4, int: true, format: "drift", param: "drift",
      help: "Slowly turns the image around the room, so layers wrap the 360°." },
    { id: "ctrlVfov", type: "range", label: "Vertical view", min: 30, max: 180, step: 1, default: 100, int: true, format: "degrees", param: "vfov",
      help: "How much of the vertical field the screen height shows in 360° wrap. Smaller = a larger figure." },
    { id: "ctrlZoom", type: "range", label: "Zoom", min: 1, max: 6, step: 0.1, default: 1, format: "times", param: "zoom",
      help: "Magnifies the view around the body and follows it. Display only. Same as Z, or the mouse wheel." },
    { id: "ctrlSkel", type: "switch", label: "Show skeleton", default: true, param: "skel", help: "Same as K." },
    { id: "ctrlHideFelt", type: "switch", label: "Hide felt", default: false, param: "hideFelt", help: "Hide the felt so only the movement shows: skeleton, flock and the resistances. The felt keeps building underneath and comes back when you switch this off. Same as H." },
    { id: "ctrlHemRing", type: "switch", label: "Show hem ring", default: false, param: "hemRing",
      help: "The ring of points hanging below the hips stands in for the robe's hem. Hidden or not, it still sheds fibre into the piece." },
  ];

  const byId = {};
  for (const s of SETTINGS) byId[s.id] = s;

  // ---------------------------------------------------------------------
  // LAYOUT — tabs > sections / cards > items
  // ---------------------------------------------------------------------
  const LAYOUT = [
    { tab: "felting", label: "Felting", icon: "layers", blocks: [
      { section: "Felting stages", items: [{ widget: "stages" },
        { note: "The stages follow wet felting. How each maps to movement is a first guess, to test in the studio." }] },
      { section: "Free modes", items: [{ widget: "free" }] },
      { section: "Flock", items: [{ chips: ["ctrlFlock", "ctrlGraze"] }, "ctrlGrazeAt", "ctrlGrazeN", "ctrlGrazeStep", "ctrlGrazeClear", "ctrlGrazeRand", { widget: "flock" }, { note: "The sheep behind the felt. G Flock: loose fibres herd round the body and mat into whatever is running. B Graze: when the felt is full, a flock grazes it back. Sheep cycle and Flock year are modes: the year told in fibre, and told with the flock." }] },
      { section: "Explore", items: [{ widget: "explore" }, "ctrlShearAt", "ctrlShearRand", "ctrlNibW", "ctrlNibA", "ctrlShStroke", "ctrlShSeg", "ctrlShArc", "ctrlShLoose", { note: "Readings of wool and felting, from the fleece to the finished piece. E steps through them." }] },
      { section: "Resistance", items: [{ chips: ["ctrlResK", "ctrlResL", "ctrlMoth"] }, "ctrlMothBreed", "ctrlMothAmt",
        { note: "Switch on any together; they run on top of the stage or mode above. Keratin: odour drifts and is wafted by gestures, and the felt binds it. Lanolin: bacteria multiply in open air but not inside the felt. The Info panel (D) shows the % of the start still in the air." }] },
      { section: "Carve", items: [{ chips: ["ctrlCarve"] }, "ctrlCarveAt", "ctrlCarveRand", { note: "When the piece gets too full, movement takes it back. Info (D) shows how felted the canvas is." }] },
      { section: "Process", items: ["ctrlAuto", "ctrlStageSec", "ctrlKeep", "ctrlFade", "ctrlDens"] },
    ] },
    { tab: "sound", label: "Sound", icon: "graphic_eq", blocks: [
      { section: "Sound", items: [{ chips: ["ctrlResS"] }, "ctrlVol", "ctrlInst", { note: "Threads make sound as they are laid; the felt muffles it as the canvas fills. Same as S." }] },
      { section: "Character", items: ["ctrlSndSus", "ctrlSndMuf", "ctrlSndRate", "ctrlSndPluck", "ctrlSndPitch", "ctrlSndVerb"] },
    ] },
    { tab: "colour", label: "Colour", icon: "palette", blocks: [
      { section: "Dye", items: ["ctrlPal", "ctrlCycle", "ctrlCycleRand", "ctrlCycleSec"] },
    ] },
    { tab: "body", label: "Body", icon: "animation", blocks: [
      { section: "Motion data", items: ["ctrlSource", { widget: "camera" }, "ctrlCamBody", "ctrlCamPv", { widget: "bvh" }] },
      { section: "Robe", items: [{ chips: ["ctrlRobe"] }, "ctrlRobeLens", "ctrlRobeFacets", "ctrlRobeFacet", "ctrlRobeFull", "ctrlRobeRim", "ctrlRobeAlpha", "ctrlRobeFringe", { note: "As on Spot's 3D forms: each facet magnifies or bends the felt just behind it. It hangs from the shoulders to the hem and lags like heavy cloth (Robe drag below)." }] },
      { section: "Robe and gesture", items: ["ctrlWander", "ctrlDrag", "ctrlSpread", "ctrlSpeed", "ctrlDist"] },
    ] },
    { tab: "show", label: "Show", icon: "slideshow", group: true, blocks: [
      { section: "Room", items: ["ctrlProj", "ctrlDrift", "ctrlVfov", "ctrlZoom", "ctrlSkel", "ctrlHideFelt", "ctrlHemRing"] },
      { section: "Profile", items: [{ widget: "profile" }] },
      { section: "Scenes", items: [{ widget: "scenes" }] },
      { section: "Output", items: [{ widget: "output" }] },
      { section: "Keys", items: [{ widget: "keys" }] },
    ] },
  ];

  // ---------------------------------------------------------------------
  // ICONS — Google Material Symbols (Outlined, weight 300), Apache-2.0,
  // from @material-symbols/svg-300. Inlined so everything works offline.
  // ---------------------------------------------------------------------
  const ICONS = {
    qr_code_2: "M520-139.23v-76.16h76.15v76.16H520Zm-76.15-76.16v-188.46H520v188.46h-76.15Zm300.76-127.69V-480h76.16v136.92h-76.16ZM668.46-480v-76.15h76.15V-480h-76.15Zm-453.07 76.15V-480h76.15v76.15h-76.15ZM139.23-480v-76.15h76.16V-480h-76.16ZM480-744.61v-76.16h76.15v76.16H480ZM179.62-632.69h147.69v-147.69H179.62v147.69Zm-40.39 40.38v-228.46h228.46v228.46H139.23Zm40.39 412.69h150.77v-147.69H179.62v147.69Zm-40.39 40.39v-228.46h231.54v228.46H139.23Zm493.46-493.46h147.69v-147.69H632.69v147.69Zm-40.38 40.38v-228.46h228.46v228.46H592.31Zm76.15 453.08v-127.7h-76.15v-76.15h152.3v127.69h76.16v76.16H668.46ZM520-403.85V-480h148.46v76.15H520Zm-152.31 0V-480h-76.15v-76.15H520V-480h-76.15v76.15h-76.16Zm36.16-188.46v-152.3H480v76.15h76.15v76.15h-152.3Zm-178.08-86.54v-55.38h55.38v55.38h-55.38Zm2.69 450.39v-55.39h55.39v55.39h-55.39Zm450.39-450.39v-55.38h55.38v55.38h-55.38Z",
    content_copy: "M318.46-230.77q-23.53 0-40.61-17.08t-17.08-40.61v-513.85q0-23.53 17.08-40.61T318.46-860h393.85q23.52 0 40.61 17.08Q770-825.84 770-802.31v513.85q0 23.53-17.08 40.61-17.09 17.08-40.61 17.08H318.46Zm0-45.39h393.85q4.61 0 8.46-3.84 3.84-3.85 3.84-8.46v-513.85q0-4.61-3.84-8.46-3.85-3.84-8.46-3.84H318.46q-4.61 0-8.46 3.84-3.85 3.85-3.85 8.46v513.85q0 4.61 3.85 8.46 3.85 3.84 8.46 3.84ZM207.69-120q-23.52 0-40.61-17.08Q150-154.17 150-177.7v-559.22h45.39v559.22q0 4.62 3.84 8.47 3.85 3.84 8.46 3.84h439.23V-120H207.69Zm98.46-156.16v-538.45 538.45Z",
    photo_library: "M352.31-389.31h367.15L603.23-545.69l-103 132.31L433-496.15l-80.69 106.84Zm-73.85 158.54q-23.53 0-40.61-17.08t-17.08-40.61v-513.85q0-23.53 17.08-40.61T278.46-860h513.85q23.52 0 40.61 17.08Q850-825.84 850-802.31v513.85q0 23.53-17.08 40.61-17.09 17.08-40.61 17.08H278.46Zm0-45.39h513.85q4.61 0 8.46-3.84 3.84-3.85 3.84-8.46v-513.85q0-4.61-3.84-8.46-3.85-3.84-8.46-3.84H278.46q-4.61 0-8.46 3.84-3.85 3.85-3.85 8.46v513.85q0 4.61 3.85 8.46 3.85 3.84 8.46 3.84ZM167.69-120q-23.52 0-40.61-17.08Q110-154.17 110-177.7v-559.22h45.39v559.22q0 4.62 3.84 8.47 3.85 3.84 8.46 3.84h559.23V-120H167.69Zm98.46-694.61v538.45-538.45Z",
    blur_on: "M120.62-380.62q-8.62 0-14.62-5.94t-6-14.86q0-8.93 6-14.87 6-5.94 14.62-5.94 9 0 15 5.94t6 14.87q0 8.92-6 14.86-6 5.94-15 5.94Zm0-157.15q-8.62 0-14.62-5.94t-6-14.87q0-8.92 6-14.86 6-5.94 14.62-5.94 9 0 15 5.94t6 14.86q0 8.93-6 14.87-6 5.94-15 5.94Zm119.49 333.08q-14.97 0-25.19-10.12-10.23-10.12-10.23-25.08 0-14.97 10.12-25.19 10.12-10.23 25.08-10.23 14.97 0 25.19 10.12 10.23 10.12 10.23 25.08 0 14.97-10.12 25.19-10.12 10.23-25.08 10.23Zm0-161.23q-14.97 0-25.19-10.23-10.23-10.24-10.23-25.36 0-14.96 10.12-25.19 10.12-10.22 25.08-10.22 14.97 0 25.19 10.16 10.23 10.17 10.23 25.19 0 15.03-10.12 25.34t-25.08 10.31Zm0-157.16q-14.97 0-25.19-10.16-10.23-10.17-10.23-25.19 0-15.03 10.12-25.34t25.08-10.31q14.97 0 25.19 10.23 10.23 10.24 10.23 25.36 0 14.96-10.12 25.19-10.12 10.22-25.08 10.22Zm0-161.61q-14.97 0-25.19-10.12-10.23-10.12-10.23-25.08 0-14.97 10.12-25.19 10.12-10.23 25.08-10.23 14.97 0 25.19 10.12 10.23 10.12 10.23 25.08 0 14.97-10.12 25.19-10.12 10.23-25.08 10.23Zm161.4 332.84q-20.47 0-35.07-14.49-14.59-14.49-14.59-35.18 0-20.29 14.49-34.88 14.49-14.6 35.18-14.6 20.29 0 34.88 14.51 14.6 14.5 14.6 34.98 0 20.47-14.51 35.07-14.5 14.59-34.98 14.59Zm0-157.15q-20.47 0-35.07-14.51-14.59-14.5-14.59-34.98 0-20.47 14.49-35.07 14.49-14.59 35.18-14.59 20.29 0 34.88 14.49 14.6 14.49 14.6 35.18 0 20.29-14.51 34.88-14.5 14.6-34.98 14.6Zm.06 304.31q-15.03 0-25.34-10.12t-10.31-25.08q0-14.97 10.23-25.19 10.24-10.23 25.36-10.23 14.96 0 25.19 10.12 10.22 10.12 10.22 25.08 0 14.97-10.16 25.19-10.17 10.23-25.19 10.23Zm0-480q-15.03 0-25.34-10.12t-10.31-25.08q0-14.97 10.23-25.19 10.24-10.23 25.36-10.23 14.96 0 25.19 10.12 10.22 10.12 10.22 25.08 0 14.97-10.16 25.19-10.17 10.23-25.19 10.23Zm.05 584.69q-9 0-15-5.94t-6-14.87q0-8.92 6-14.86 6-5.95 15-5.95 8.61 0 14.61 5.95 6 5.94 6 14.86 0 8.93-6 14.87-6 5.94-14.61 5.94Zm0-718.38q-9 0-15-5.95-6-5.94-6-14.86 0-8.93 6-14.87 6-5.94 15-5.94 8.61 0 14.61 5.94t6 14.87q0 8.92-6 14.86-6 5.95-14.61 5.95Zm156.86 466.53q-20.29 0-34.88-14.49-14.6-14.49-14.6-35.18 0-20.29 14.51-34.88 14.5-14.6 34.98-14.6 20.47 0 35.07 14.51 14.59 14.5 14.59 34.98 0 20.47-14.49 35.07-14.49 14.59-35.18 14.59Zm0-157.15q-20.29 0-34.88-14.51-14.6-14.5-14.6-34.98 0-20.47 14.51-35.07 14.5-14.59 34.98-14.59 20.47 0 35.07 14.49 14.59 14.49 14.59 35.18 0 20.29-14.49 34.88-14.49 14.6-35.18 14.6Zm.01 304.31q-14.96 0-25.19-10.12-10.22-10.12-10.22-25.08 0-14.97 10.16-25.19 10.17-10.23 25.19-10.23 15.03 0 25.34 10.12t10.31 25.08q0 14.97-10.23 25.19-10.24 10.23-25.36 10.23Zm0-480q-14.96 0-25.19-10.12-10.22-10.12-10.22-25.08 0-14.97 10.16-25.19 10.17-10.23 25.19-10.23 15.03 0 25.34 10.12t10.31 25.08q0 14.97-10.23 25.19-10.24 10.23-25.36 10.23ZM562.85-100q-8.62 0-14.62-5.94t-6-14.87q0-8.92 6-14.86 6-5.95 14.62-5.95 9 0 15 5.95 6 5.94 6 14.86 0 8.93-6 14.87-6 5.94-15 5.94Zm-4.47-718.38q-8.61 0-14.61-5.95-6-5.94-6-14.86 0-8.93 6-14.87 6-5.94 14.61-5.94 9 0 15 5.94t6 14.87q0 8.92-6 14.86-6 5.95-15 5.95Zm161.73 613.69q-14.97 0-25.19-10.12-10.23-10.12-10.23-25.08 0-14.97 10.12-25.19 10.12-10.23 25.08-10.23 14.97 0 25.19 10.12 10.23 10.12 10.23 25.08 0 14.97-10.12 25.19-10.12 10.23-25.08 10.23Zm0-161.23q-14.97 0-25.19-10.23-10.23-10.24-10.23-25.36 0-14.96 10.12-25.19 10.12-10.22 25.08-10.22 14.97 0 25.19 10.16 10.23 10.17 10.23 25.19 0 15.03-10.12 25.34t-25.08 10.31Zm0-157.16q-14.97 0-25.19-10.16-10.23-10.17-10.23-25.19 0-15.03 10.12-25.34t25.08-10.31q14.97 0 25.19 10.23 10.23 10.24 10.23 25.36 0 14.96-10.12 25.19-10.12 10.22-25.08 10.22Zm0-161.61q-14.97 0-25.19-10.12-10.23-10.12-10.23-25.08 0-14.97 10.12-25.19 10.12-10.23 25.08-10.23 14.97 0 25.19 10.12 10.23 10.12 10.23 25.08 0 14.97-10.12 25.19-10.12 10.23-25.08 10.23Zm119.27 304.07q-9 0-15-5.94t-6-14.86q0-8.93 6-14.87 6-5.94 15-5.94 8.62 0 14.62 5.94t6 14.87q0 8.92-6 14.86-6 5.94-14.62 5.94Zm0-157.15q-9 0-15-5.94t-6-14.87q0-8.92 6-14.86 6-5.94 15-5.94 8.62 0 14.62 5.94t6 14.86q0 8.93-6 14.87-6 5.94-14.62 5.94Z",
    graphic_eq: "M280-240v-480h80v480h-80ZM440-80v-800h80v800h-80ZM120-400v-160h80v160h-80Zm480 160v-480h80v480h-80Zm160-160v-160h80v160h-80Z",
    palette: "M479.23-100q-77.77 0-146.92-29.96-69.16-29.96-120.77-81.58-51.62-51.61-81.58-120.96T100-480q0-80.38 30.46-149.73t83.27-120.65q52.81-51.31 123.85-80.46Q408.62-860 489.38-860q74.39 0 141.54 24.77 67.16 24.77 117.96 69.08 50.81 44.3 80.96 105.15Q860-600.15 860-527.77q0 98.77-56.65 158.19-56.66 59.42-156.04 59.42h-73.08q-23.77 0-41 17.66Q516-274.85 516-251.69q0 29.69 14.69 47.15 14.69 17.46 14.69 40.54 0 30.69-17.15 47.34-17.15 16.66-49 16.66Zm.77-380Zm-229.54 19.85q16.92 0 29.81-12.89 12.88-12.88 12.88-29.81 0-16.92-12.88-29.8-12.89-12.89-29.81-12.89-16.92 0-29.81 12.89-12.88 12.88-12.88 29.8 0 16.93 12.88 29.81 12.89 12.89 29.81 12.89Zm124.46-167.31q16.93 0 29.81-12.89 12.88-12.88 12.88-29.8 0-16.93-12.88-29.81-12.88-12.89-29.81-12.89-16.92 0-29.8 12.89-12.89 12.88-12.89 29.81 0 16.92 12.89 29.8 12.88 12.89 29.8 12.89Zm210.16 0q16.92 0 29.8-12.89 12.89-12.88 12.89-29.8 0-16.93-12.89-29.81-12.88-12.89-29.8-12.89-16.93 0-29.81 12.89-12.88 12.88-12.88 29.81 0 16.92 12.88 29.8 12.88 12.89 29.81 12.89ZM713-460.15q16.92 0 29.81-12.89 12.88-12.88 12.88-29.81 0-16.92-12.88-29.8-12.89-12.89-29.81-12.89-16.92 0-29.81 12.89-12.88 12.88-12.88 29.8 0 16.93 12.88 29.81 12.89 12.89 29.81 12.89ZM479.23-145.39q11 0 15.89-4.5Q500-154.39 500-164q0-14-14.69-26.39-14.69-12.38-14.69-51.84 0-45.62 29.8-79.46 29.81-33.85 74.66-33.85h72.23q77.92 0 122.61-45.84 44.69-45.85 44.69-126.39 0-129.31-98.46-208.08-98.46-78.76-226.77-78.76-144.46 0-244.23 96.96-99.76 96.96-99.76 237.65 0 138.69 97.76 236.65 97.77 97.96 236.08 97.96Z",
    animation: "M355.54-100q-52.54 0-99.08-19.35-46.54-19.34-82.46-55.27-35.31-35.3-54.65-81.53Q100-302.39 100-355.54q0-75.38 39.58-137.92 39.58-62.54 107.04-92.23 19.23-42.39 51.65-75 32.42-32.62 76.04-52.69 30.08-68.31 91.15-107.46Q526.54-860 605.08-860q52.53 0 98.77 19.35 46.23 19.34 81.53 55.27 34.93 36.3 54.77 82.03Q860-657.61 860-605.08q0 79-37.16 138.23-37.15 59.23-109.46 92.54-19.23 44-51.15 75.73-31.92 31.73-76.54 51.96-29.69 68.31-90.96 107.46Q433.46-100 355.54-100Zm.77-45.39q47.69 0 93.42-22.57 45.73-22.58 71.35-62.27-63 10.07-120.5-8.66t-100.73-60.57Q257-342.08 238.58-399.69q-18.42-57.62-8.35-120.62-39.92 26.39-62.38 71.35-22.46 44.96-22.46 93.42 0 44.23 16 82.46t45.23 66.85q29.61 28.61 67.53 44.73 37.93 16.11 82.16 16.11ZM480-270.46q53.85 0 97.54-24.58 43.69-24.58 68.61-60.27-63 10.08-120.19-9.27-57.19-19.34-99.42-62.19-43.23-43.85-62.27-101.15-19.04-57.31-7.96-120.31-42.31 33.38-63.69 73.11-21.39 39.73-21.39 95.12 0 43.23 15.81 81.46t45.04 67.46q28.61 29 66.65 44.81 38.04 15.81 81.27 15.81Zm128.69-126.69q17.39 0 34.69-3.31 17.31-3.31 36.54-10.92 21-59.39 6.81-116.12-14.19-56.73-57.65-100.19-40.85-40.85-102.23-55.85-61.39-15-116.93 4.39-5.38 17-8.07 34.61-2.7 17.62-2.7 39.46 0 42 16 80.23 16 38.23 45.23 68.08 29.24 30.85 67.47 45.23 38.23 14.39 80.84 14.39ZM734-438.46q39.38-27.85 60-67.96 20.61-40.12 20.61-98.66 0-42.61-15.8-80.54-15.81-37.92-45.43-67.15-29.84-30.23-67.76-46.04-37.93-15.8-80.54-15.8-53.23 0-95.73 21.11-42.5 21.12-74.12 61.5 63-10.08 121.81 9.27t103.27 62.81q44.46 43.84 64.3 101.15 19.85 57.31 9.39 120.31Z",
    slideshow: "M392.77-326.39 630.31-480 392.77-633.61v307.22ZM197.69-140q-23.53 0-40.61-17.08T140-197.69v-564.62q0-23.53 17.08-40.61T197.69-820h564.62q23.53 0 40.61 17.08T820-762.31v564.62q0 23.53-17.08 40.61T762.31-140H197.69Zm0-45.39h564.62q4.61 0 8.46-3.84 3.84-3.85 3.84-8.46v-564.62q0-4.61-3.84-8.46-3.85-3.84-8.46-3.84H197.69q-4.61 0-8.46 3.84-3.84 3.85-3.84 8.46v564.62q0 4.61 3.84 8.46 3.85 3.84 8.46 3.84Zm-12.3-589.22v589.22-589.22Z",
    pause: "M533.85-220v-520H740v520H533.85ZM220-220v-520h206.54v520H220Zm359.23-45.39h115.38v-429.22H579.23v429.22Zm-313.84 0h115.76v-429.22H265.39v429.22Zm0-429.22v429.22-429.22Zm313.84 0v429.22-429.22Z",
    play_arrow: "M340-238.39v-487.68l383.07 243.84L340-238.39Zm45.39-243.84Zm0 161 253.99-161-253.99-161v322Z",
    keyboard_arrow_down: "M480-357.85 253.85-584l32.61-32.61L480-423.08l193.54-193.53L706.15-584 480-357.85Z",
    fullscreen: "M140-140v-183.39h45.39v138h138V-140H140Zm497 0v-45.39h138v-138h45.38V-140H637ZM140-636.61V-820h183.39v45.39h-138v138H140Zm635 0v-138H637V-820h183.38v183.39H775Z",
    videocam: "M167.31-180q-23.53 0-40.61-17.08t-17.08-40.61v-484.62q0-23.53 17.08-40.61T167.31-780h484.61q23.53 0 40.61 17.08t17.08 40.61v208.46l140.77-140.76v348.84L709.61-446.54v208.85q0 23.53-17.08 40.61T651.92-180H167.31Zm0-45.39h484.61q5.39 0 8.85-3.46t3.46-8.84v-484.62q0-5.38-3.46-8.84t-8.85-3.46H167.31q-5.39 0-8.85 3.46t-3.46 8.84v484.62q0 5.38 3.46 8.84t8.85 3.46Zm-12.31 0v-509.22 509.22Z",
    videocam_off: "M851.54-305.77 710.77-446.54v108.31l-45.38-45.39v-338.69q0-5.38-3.47-8.84-3.46-3.46-8.84-3.46H314.39L269-780h384.08q23.53 0 40.61 17.08t17.08 40.61v208.46l140.77-140.76v348.84ZM818-74.31 70.93-821.38l31.99-32L850-106.31l-32 32Zm-325.92-483Zm-80.85 75.46ZM177.08-779.23l44.61 44.62h-53.23q-5.38 0-8.84 3.46t-3.46 8.84v484.62q0 5.38 3.46 8.84t8.84 3.46h484.62q5.38 0 8.84-3.46 3.47-3.46 3.47-8.84v-53.23L710-246.31v14q-1.92 21.22-18.43 36.77Q675.07-180 653.08-180H168.46q-23.53 0-40.61-17.08t-17.08-40.61v-484.62q0-21.99 15.31-38.49 15.31-16.51 37-18.43h14Z",
    cameraswitch: "M327.23-310.16q-23.98 0-40.83-17.04-16.86-17.05-16.86-40.65v-224.3q0-23.6 16.86-40.65 16.85-17.04 40.83-17.04h38.85l32.69-32.7h164.69l32.69 32.7H635q23.59 0 40.64 17.04 17.05 17.05 17.05 40.65v224.3q0 23.6-17.05 40.65-17.05 17.04-40.64 17.04H327.23Zm0-45.38H635q5.38 0 8.85-3.65 3.46-3.66 3.46-8.66v-224.3q0-5-3.46-8.66-3.47-3.65-8.85-3.65H327.23q-5.38 0-8.84 3.65-3.47 3.66-3.47 8.66v224.3q0 5 3.47 8.66 3.46 3.65 8.84 3.65Zm153.56-70q22.52 0 38.09-15.75 15.58-15.76 15.58-38.27 0-22.13-15.75-37.9-15.76-15.77-38.27-15.77-22.13 0-37.9 15.95-15.77 15.94-15.77 38.07 0 22.52 15.95 38.09 15.94 15.58 38.07 15.58ZM390-931.23q22.35-5.23 44.91-7 22.55-1.77 44.94-1.77 89.15 0 169.5 31.96 80.34 31.96 142.34 88.45t101.46 133.1q39.46 76.6 47.46 164.87h-45.38q-6.38-78-40.96-145.5t-89.04-117.42q-54.46-49.92-125.04-79.27-70.58-29.34-148.96-31.8l79.85 79.84-32.62 32.62L390-931.23ZM570.61-28.77q-22.1 5.23-44.4 7Q503.9-20 481.38-20q-89.76 0-169.8-31.96t-142.15-88.35q-62.12-56.38-101.77-132.84Q28-349.62 19.39-438.38h45.9q6.86 78 41.44 145.5t88.85 117.42q54.27 49.92 124.84 79.27Q391-66.85 469.77-64.39l-80.23-79.84 32.61-32.62L570.61-28.77ZM481.62-480Z",
    tune: "M440.46-130v-209.23h45.39V-257H830v45.38H485.85V-130h-45.39ZM130-211.62V-257h225.08v45.38H130Zm179.69-164.07v-81.62H130v-45.38h179.69v-82.85h45.39v209.85h-45.39Zm130.77-81.62v-45.38H830v45.38H440.46Zm164.46-163.84V-830h45.39v81.62H830V-703H650.31v81.85h-45.39ZM130-703v-45.38h389.54V-703H130Z",
    spot: "M480-200q-117 0-198.5-81.5T200-480q0-117 81.5-198.5T480-760q117 0 198.5 81.5T760-480q0 117-81.5 198.5T480-200Z",
    info: "M459.54-290h45.38v-230h-45.38v230Zm20.44-294q11.52 0 19.39-7.56 7.86-7.57 7.86-19.05 0-11.95-7.85-19.9-7.85-7.95-19.36-7.95-11.9 0-19.58 7.95-7.67 7.95-7.67 19.9 0 11.48 7.85 19.05 7.85 7.56 19.36 7.56Zm.35 484q-78.95 0-147.89-29.92-68.95-29.92-120.76-81.71-51.81-51.79-81.75-120.78Q100-401.39 100-480.43q0-78.66 29.92-147.87 29.92-69.21 81.71-120.52 51.79-51.31 120.78-81.25Q401.39-860 480.43-860q78.66 0 147.87 29.92 69.21 29.92 120.52 81.21 51.31 51.29 81.25 120.63Q860-558.9 860-480.33q0 78.95-29.92 147.89-29.92 68.95-81.21 120.57-51.29 51.63-120.63 81.75Q558.9-100 480.33-100Zm.17-45.39q139.19 0 236.65-97.76 97.46-97.77 97.46-237.35 0-139.19-97.27-236.65-97.27-97.46-237.34-97.46-139.08 0-236.85 97.27-97.76 97.27-97.76 237.34 0 139.08 97.76 236.85 97.77 97.76 237.35 97.76ZM480-480Z",
    skip_previous: "M220-240v-480h60v480h-60Zm520 0L360-480l380-240v480Zm-60-109v-262L474-480l206 131Z",
    skip_next: "M680-240v-480h60v480h-60Zm-460 0v-480l380 240-380 240Zm60-109 206-131-206-131v262Z",
    title: "M240-760h480v45H502.3V-200h-44.6v-515H240v-45Z",
    remove: "M200-450v-60h560v60H200Z",
    add: "M450-200v-250H200v-60h250v-250h60v250h250v60H510v250h-60Z",
    restart_alt: "M447.92-142.77q-113.77-11.15-190.84-96Q180-323.62 180-439.38q0-68.93 31.08-130.2 31.07-61.26 86.23-102.34l32.23 32.61q-49.85 33-77 86.46-27.15 53.47-27.15 113.47 0 96.92 63.49 167.99 63.5 71.08 159.04 83.24v45.38Zm65.39.77v-45.39q96.15-14.3 159.04-84.88 62.88-70.58 62.88-167.11 0-106.7-73.96-180.66T480.62-694h-26.54l65.77 65.77-32.62 32.61-121.07-121.07 121.07-121.08 32.62 32.62-65.77 65.77h26.54q125.53 0 212.76 87.73 87.23 87.73 87.23 212.27 0 115.76-76.76 200.42-76.77 84.65-190.54 96.96Z",
    view_in_ar: "M449.54-177.77 237.23-302.15q-13-8.43-20.42-21.64-7.42-13.21-7.42-28.44v-248.15q0-15.23 7.42-28.45 7.42-13.21 20.42-21.63l213.31-126q13.61-7.62 29.46-7.62 15.85 0 29.46 7.62l213.31 126q13 8.42 20.42 21.63 7.42 13.22 7.42 28.45v248.15q0 15.23-7.49 28.44t-21.35 21.64L507.23-177.77q-13.94 8-29.01 8-15.07 0-28.68-8Zm7.77-48.61v-237.85L255.38-579.39v225.54q0 3.47 1.54 6.16t4.62 4.23l195.77 117.08Zm45.38 0 196.39-117.08q3.07-1.54 4.61-4.23 1.54-2.69 1.54-6.16v-225.54L502.69-464.23v237.85ZM100-687.92v-114.39q0-23.59 17.05-40.64T157.69-860h114.39v45.39H157.69q-5.38 0-8.84 3.46t-3.46 8.84v114.39H100ZM272.08-100H157.69q-23.59 0-40.64-17.05T100-157.69v-114.39h45.39v114.39q0 5.38 3.46 8.84t8.84 3.46h114.39V-100Zm415.84 0v-45.39h114.39q5.38 0 8.84-3.46t3.46-8.84v-114.39H860v114.39q0 23.59-17.05 40.64T802.31-100H687.92Zm126.69-587.92v-114.39q0-5.38-3.46-8.84t-8.84-3.46H687.92V-860h114.39q23.59 0 40.64 17.05T860-802.31v114.39h-45.39ZM480-504.77l202.31-116.92-196.16-112.46q-3.07-1.54-6.15-1.54-3.08 0-6.15 1.54L277.69-621.69 480-504.77Zm0 18.46Zm0-18.46Zm22.69 40.54Zm-45.38 0Z",
    timer: "M367.69-864.62V-910h224.62v45.38H367.69Zm89.62 447.39h45.38v-217.31h-45.38v217.31ZM348-127.58q-61.85-26.96-108.15-73.07-46.31-46.12-73.08-108.16-26.77-62.04-26.77-132 0-69.96 26.77-131.8 26.77-61.85 73.08-108.16 46.3-46.31 108.15-73.07 61.85-26.77 132-26.77 63.92 0 121 22.11 57.08 22.12 101.92 61.73l46-46.38 32 32-46.38 46.38q36.77 40 61.11 95.66Q820-513.46 820-440.62q0 69.77-26.77 131.81-26.77 62.04-73.08 108.16-46.3 46.11-108.15 73.07-61.85 26.96-132 26.96t-132-26.96Zm340.65-104.38q85.96-85.96 85.96-208.66 0-122.69-85.96-208.65-85.96-85.96-208.65-85.96-122.69 0-208.65 85.96-85.96 85.96-85.96 208.65 0 122.7 85.96 208.66T480-146q122.69 0 208.65-85.96ZM480-440Z",
    gradient: "M437.77-438.38v-84.47h83.85v84.47h-83.85Zm-84.46 84.07v-84.07h84.46v84.07h-84.46Zm168.31 0v-84.07h84.07v84.07h-84.07Zm84.07-84.07v-84.47h84.46v84.47h-84.46Zm-335.84 0v-84.47h83.46v84.47h-83.46ZM197.69-140q-23.59 0-40.64-17.05T140-197.69v-564.62q0-23.59 17.05-40.64T197.69-820h564.62q23.59 0 40.64 17.05T820-762.31v564.62q0 23.59-17.05 40.64T762.31-140H197.69Zm72.16-45.39h83.46v-84.46h-83.46v84.46Zm167.92 0h83.85v-84.46h-83.85v84.46Zm336.84 0v-84.46 84.46Zm-589.22-84.46h84.46v-84.46h83.79v84.46h83.8v-84.46h84.18v84.46h84.26v-84.46h84.27v84.46h84.46v-84.33h-84.46v-84.33h84.46v-323.8q0-4.61-3.84-8.46-3.85-3.84-8.46-3.84H197.69q-4.61 0-8.46 3.84-3.84 3.85-3.84 8.46v323.93h84.46v84.26h-84.46v84.27Zm12.3 84.46h-12.3v-589.22h12.3q-4.61 0-8.46 3.84-3.84 3.85-3.84 8.46v564.62q0 4.61 3.84 8.46 3.85 3.84 8.46 3.84Zm576.92-252.99v84.07-84.07ZM605.69-269.85v84.46h84.46v-84.46h-84.46Z",
    colors: "M348.38-157.62 117.62-388.38q-8.62-8.78-13.12-19.7T100-430.2q0-11.97 4.5-22.5t13.12-19.53L358.39-713 242.08-828.15l32.61-32.23 387.58 388.56q9.43 8.97 13.7 19.53 4.26 10.55 4.26 22.54 0 11.23-4.26 22.11-4.27 10.89-13.74 19.64l-230 230.38q-9 8.62-19.53 13.12-10.53 4.5-22.5 4.5-11.2 0-22.12-4.5-10.92-4.5-19.7-13.12Zm41.85-523.53L147.92-438.46q-2.3 2.31-3.07 4.61-.77 2.31-.77 4.62h492.69q0-2.31-.77-4.62-.77-2.3-3.08-4.61L390.23-681.15ZM787.73-140q-29.88 0-50.54-21.05-20.65-21.06-20.65-51.26 0-23.97 8.84-45.41 8.85-21.43 24.08-39.51l38.62-49.31 39.38 49.31q14.62 18.08 23.77 39.51 9.15 21.44 9.15 45.41 0 30.59-21.19 51.45Q818-140 787.73-140Z",
    layers: "M480-173.08 152.31-427.69l37.31-28.16L480-230.62l290.38-225.23 37.31 28.16L480-173.08Zm0-140.85L152.31-568.54 480-823.15l327.69 254.61L480-313.93Zm0-269.84Zm0 212.31 253.54-197.08L480-765.23 226.46-568.54 480-371.46Z",
    contrast: "M331.86-129.92q-69.37-29.92-120.68-81.21-51.31-51.29-81.25-120.63Q100-401.1 100-479.93q0-78.84 29.92-148.21t81.21-120.68q51.29-51.31 120.63-81.25Q401.1-860 479.93-860q78.84 0 148.21 29.92t120.68 81.21q51.31 51.29 81.25 120.63Q860-558.9 860-480.07q0 78.84-29.92 148.21t-81.21 120.68q-51.29 51.31-120.63 81.25Q558.9-100 480.07-100q-78.84 0-148.21-29.92ZM495.38-145q134.31-8.08 226.77-102.73 92.46-94.65 92.46-232.27t-92.07-232.08Q630.46-806.54 495.38-815v670Z",
    grid_view: "M140-512.69V-820h307.31v307.31H140ZM140-140v-307.31h307.31V-140H140Zm372.69-372.69V-820H820v307.31H512.69Zm0 372.69v-307.31H820V-140H512.69Zm-327.3-418.08h216.53v-216.53H185.39v216.53Zm372.69 0h216.53v-216.53H558.08v216.53Zm0 372.69h216.53v-216.53H558.08v216.53Zm-372.69 0h216.53v-216.53H185.39v216.53Zm372.69-372.69Zm0 156.16Zm-156.16 0Zm0-156.16Z",
    scatter_plot: "M591.04-182.54q-38.19-37.91-38.19-93.07t38.19-93.35q38.19-38.19 93.35-38.19t93.07 38.19q37.92 38.19 37.92 93.35t-37.92 93.07q-37.91 37.92-93.07 37.92t-93.35-37.92Zm154.34-32.08Q770-239.23 770-275.89q0-36.65-24.62-61.26-24.61-24.62-61.27-24.62-36.65 0-61.26 24.62-24.62 24.61-24.62 61.26 0 36.66 24.62 61.27Q647.46-190 684.11-190q36.66 0 61.27-24.62Zm-562.84-95.22q-37.92-37.92-37.92-93.08t37.92-93.35q37.91-38.19 93.07-38.19t93.35 38.19q38.19 38.19 38.19 93.35t-38.19 93.08q-38.19 37.92-93.35 37.92t-93.07-37.92Zm154.31-32.33q24.92-24.86 24.92-60.96t-24.86-61.02q-24.86-24.93-60.96-24.93t-61.03 24.86Q190-439.36 190-403.26q0 36.11 24.86 61.03t60.96 24.92q36.1 0 61.03-24.86Zm7.76-285.79q-37.92-38.19-37.92-93.35t37.92-93.08q37.92-37.92 93.08-37.92t93.35 37.92q38.19 37.92 38.19 93.08t-38.19 93.35q-38.19 38.19-93.35 38.19t-93.08-38.19Zm154.62-31.81q24.62-24.61 24.62-61.27 0-36.65-24.62-61.27-24.61-24.61-61.27-24.61-36.65 0-61.27 24.61-24.61 24.62-24.61 61.27 0 36.66 24.61 61.27 24.62 24.62 61.27 24.62 36.66 0 61.27-24.62Zm185.08 384.08ZM275.69-403Zm162.08-318.23Z",
    abc: "M671.23-366.15q-13.81 0-22.36-8.75-8.56-8.75-8.56-22.18v-165.84q0-13.43 8.56-22.18 8.55-8.75 22.36-8.75h130.92q13.43 0 22.18 8.75t8.75 22.18V-520h-38.77v-35.08H679.08v150.16h115.23V-440h38.77v42.92q0 13.43-8.75 22.18t-22.18 8.75H671.23Zm-285.08 0v-227.7H548q13.81 0 22.36 8.75 8.56 8.75 8.56 22.18v53.54q0 12.69-7 20.46-7 7.77-20.07 8.92 13.07 1.15 20.07 8.92t7 20.46v53.54q0 13.43-8.56 22.18-8.55 8.75-22.36 8.75H386.15Zm38.77-133.23h115.23v-55.7H424.92v55.7Zm0 94.46h115.23v-55.7H424.92v55.7Zm-298 38.77v-196.77q0-13.43 8.75-22.18t22.18-8.75h130.92q13.81 0 22.36 8.75 8.56 8.75 8.56 22.18v196.77h-38.77v-76.24H165.69v76.24h-38.77Zm38.77-115.39h115.23v-73.54H165.69v73.54Z",
    image: "M197.69-140q-23.53 0-40.61-17.08T140-197.69v-564.62q0-23.53 17.08-40.61T197.69-820h564.62q23.53 0 40.61 17.08T820-762.31v564.62q0 23.53-17.08 40.61T762.31-140H197.69Zm0-45.39h564.62q4.61 0 8.46-3.84 3.84-3.85 3.84-8.46v-564.62q0-4.61-3.84-8.46-3.85-3.84-8.46-3.84H197.69q-4.61 0-8.46 3.84-3.84 3.85-3.84 8.46v564.62q0 4.61 3.84 8.46 3.85 3.84 8.46 3.84Zm69.47-102.38h429.76L567.23-460.31 446.38-306.23l-82.23-107.38-96.99 125.84Zm-81.77 102.38v-589.22 589.22Z",
    close: "m250.92-218.92-32-32L448-480 218.92-709.08l32-32L480-512l229.08-229.08 32 32L512-480l229.08 229.08-32 32L480-448 250.92-218.92Z",
  };
  function iconSvg(name, size = 24) {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 -960 960 960" ` +
      `fill="currentColor" aria-hidden="true" focusable="false"><path d="${ICONS[name]}"/></svg>`
    );
  }

  // ---------------------------------------------------------------------
  // FORMATTING — the value labels next to sliders
  // ---------------------------------------------------------------------
  const FORMATS = {
    seconds: (v) => `${v}s`,
    px: (v) => `${v}px`,
    percent: (v) => `${v}%`,
    semis: (v) => (v == 0 ? "0" : `${v > 0 ? "+" : ""}${v} st`),
    fixed2: (v) => Number(v).toFixed(2),
    int: (v) => String(v),
    degrees: (v) => `${v}°`,
    fade: (v) => (v == 0 ? "none" : `${v}%`),
    times: (v) => `${Number(v).toFixed(2)}×`,
    metres: (v) => `${Number(v).toFixed(1)} m`,
    drift: (v) => (v == 0 ? "off" : `${v}°/s`),
    textForm: (v) => (v < 12 ? "flat" : v < 40 ? "extruded" : "inflated"),
    compass: (v) => {
      const names = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
      return `${v}° ${names[Math.round(((v % 360) + 360) % 360 / 45) % 8]}`;
    },
    roamSpread: (v, angle) => (v >= 180 ? "wandering" : v === 0 ? (angle != null ? `together, ${FORMATS.compass(+angle)}` : "together") : v < 45 ? "loose flock" : "scattered"),
    glassName: (v) => (v < 20 ? "lens" : v < 45 ? "glass lens" : v < 70 ? "glass" : v < 90 ? "soft liquid" : "liquid"),
    rockName: (v) => (v < 14 ? "pyramid" : v < 43 ? "few triangles" : v < 70 ? "faceted" : "rock"),
    formName: (v) => (v < 12 ? "cube" : v < 40 ? "rounded box" : v < 60 ? "sphere" : v < 85 ? "soft blob" : "globular"),
    moveH: (v) => (v === 0 ? "off" : `${Math.abs(v)}% ${v < 0 ? "left" : "right"}`),
    moveV: (v) => (v === 0 ? "off" : `${Math.abs(v)}% ${v < 0 ? "down" : "up"}`),
    moveZ: (v) => (v === 0 ? "off" : `${Math.abs(v)}% ${v < 0 ? "out" : "in"}`),
  };

  function formatValue(s, v) {
    const f = FORMATS[s.format];
    return f ? f(v) : String(v);
  }

  // Reads an element's current value as the setting's type (bool / number / string).
  function readValue(s, el) {
    if (s.type === "switch" || s.type === "chip" || s.type === "palette-on" || s.type === "hidden") return el.checked;
    if (s.type === "range") return s.int ? parseInt(el.value, 10) : parseFloat(el.value);
    return el.value;
  }

  // ---------------------------------------------------------------------
  // BUILD — LAYOUT + SETTINGS -> panel HTML
  // ---------------------------------------------------------------------
  const esc = (t) =>
    String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const titleAttr = (s) => (s.help ? ` title="${esc(s.help)}"` : "");
  const checkedAttr = (s) => (s.default ? " checked" : "");

  function valSpan(s) {
    return `<span class="val" data-for="${s.id}">${esc(formatValue(s, s.default))}</span>`;
  }

  function rangeInput(s, extraClass) {
    return (
      `<input type="range"${extraClass ? ` class="${extraClass}"` : ""}${s.centre ? " data-centre" : ""} id="${s.id}" ` +
      `min="${s.min}" max="${s.max}" step="${s.step}" value="${s.default}" aria-label="${esc(s.label)}">`
    );
  }

  function settingHtml(id) {
    const s = byId[id];
    if (!s) return `<!-- unknown setting ${esc(id)} -->`;
    switch (s.type) {
      case "switch":
        return `<label class="cp-row"${titleAttr(s)}><span>${esc(s.label)}</span><input type="checkbox" class="cp-switch" id="${s.id}"${checkedAttr(s)}></label>`;
      case "range":
        return (
          `<div class="cp-range-head"${titleAttr(s)}><label for="${s.id}">${esc(s.label)}</label>${valSpan(s)}</div>` +
          rangeInput(s, "cp-range")
        );
      case "select":
        return (
          `<label class="cp-field" for="${s.id}">${esc(s.label)}</label><div class="cp-select"><select id="${s.id}">` +
          s.options.map(([v, l]) => `<option value="${esc(v)}"${v === s.default ? " selected" : ""}>${esc(l)}</option>`).join("") +
          `</select><span data-icon="keyboard_arrow_down"></span></div>`
        );
      case "color":
        // Palette colours are placed by the palette block; a loose one gets a row with a swatch.
        if (/^ctrlPalette/.test(s.id)) return `<!-- ${esc(s.id)} is placed by its block -->`;
        return `<div class="cp-row"${titleAttr(s)}><span>${esc(s.label)}</span><label class="cp-colour-swatch"><input type="color" id="${s.id}" value="${s.default}" aria-label="${esc(s.label)}"></label></div>`;
      case "text":
        return `<label class="cp-field" for="${s.id}">${esc(s.label)}</label><input type="text" class="cp-text" id="${s.id}" value="${esc(s.default)}" maxlength="${s.maxlength || 40}" autocomplete="off" spellcheck="false">`;
      case "hidden":
        return `<input type="checkbox" class="cp-hidden-input" id="${s.id}" tabindex="-1" aria-hidden="true"${checkedAttr(s)}>`;
      case "chip":
        return `<label class="cp-chip"${titleAttr(s)}><input type="checkbox" id="${s.id}"${checkedAttr(s)}>${esc(s.label)}</label>`;
      default:
        return `<!-- ${esc(s.type)} ${esc(s.id)} is placed by its block -->`;
    }
  }

  function itemHtml(item, opts) {
    if (typeof item === "string") return byId[item] && byId[item].showIf ? `<div data-show-if="${byId[item].showIf}">${settingHtml(item)}</div>` : settingHtml(item);
    if (item.note) return `<p class="cp-note">${esc(item.note)}</p>`;
    if (item.dual) {
      const [a, b] = item.dual.map((id) => byId[id]);
      return (
        `<div class="cp-range-head"><span>${esc(item.label)}</span><span>${valSpan(a)}–${valSpan(b)}</span></div>` +
        `<div class="cp-dual">${rangeInput(a)}${rangeInput(b)}</div>`
      );
    }
    if (item.pair) {
      // Two independent settings in one control. On the panel: two handles on
      // one track (cp-twin). On the remote (phone): a square pad, x and y.
      const [a, b] = item.pair.map((id) => byId[id]);
      const head = `<div class="cp-range-head"><span>${esc(item.label)}</span><span>${valSpan(a)} · ${valSpan(b)}</span></div>`;
      if (!(opts && opts.mode === "remote")) {
        return (
          head +
          `<div class="cp-twin">${rangeInput(a)}${rangeInput(b)}</div>` +
          `<p class="cp-twin-key"><i class="k1"></i>${esc(item.xLabel || a.label)} <i class="k2"></i>${esc(item.yKey || b.label)}</p>`
        );
      }
      return (
        head +
        `<div class="cp-pad" tabindex="0" role="group" aria-label="${esc(a.label)} (left to right) and ${esc(b.label)} (down to up)" data-x="${a.id}" data-y="${b.id}">` +
        `<span class="cp-pad-dot"></span><span class="cp-pad-tag cp-pad-r">${esc(item.xLabel || a.label)} →</span>` +
        `<span class="cp-pad-tag cp-pad-t">${esc(item.yTop || "")}</span><span class="cp-pad-tag cp-pad-b">${esc(item.yBottom || "")}</span></div>` +
        rangeInput(a, "cp-pad-input") + rangeInput(b, "cp-pad-input")
      );
    }
    if (item.chips) {
      return (
        (item.label ? `<p class="cp-field">${esc(item.label)}</p>` : "") +
        `<div class="cp-chips">${item.chips.map(settingHtml).join("")}</div>`
      );
    }
    if (item.proxyChips) {
      return (
        `<div class="cp-chips">` +
        item.proxyChips.map((id) => `<button type="button" class="cp-chip" data-for="${id}">${EFFECT_ICONS[id] ? `<span data-icon="${EFFECT_ICONS[id]}"></span>` : ""}${esc(byId[id].label)}</button>`).join("") +
        `</div>`
      );
    }
    if (item.palettes) {
      let html = `<div class="cp-palettes">`;
      for (let n = 1; n <= 4; n++) {
        const fg = byId[`ctrlPalette${n}Fg`];
        const bg = byId[`ctrlPalette${n}Bg`];
        const on = byId[`ctrlPalette${n}Enabled`];
        html +=
          `<div class="cp-pal">` +
          `<label class="cp-pal-swatch" title="Highlights"><input type="color" id="${fg.id}" value="${fg.default}" aria-label="${esc(fg.label)}"></label>` +
          `<label class="cp-pal-swatch" title="Shadows"><input type="color" id="${bg.id}" value="${bg.default}" aria-label="${esc(bg.label)}"></label>` +
          `<label class="cp-pal-on" title="Palette ${n} in rotation"><input type="checkbox" id="${on.id}"${checkedAttr(on)}>${esc(on.label)}</label>` +
          `</div>`;
      }
      return html + `</div>`;
    }
    if (item.when) {
      return `<div class="cp-when"${whenAttrs(item.when)}>${item.items.map((it) => itemHtml(it, opts)).join("")}</div>`;
    }
    if (item.widget) return opts.mode === "display" ? widgetHtml(item.widget) : "";
    return "";
  }

  // Display-page extras: buttons and info that act on the display itself,
  // so they're not settings and don't appear on the remote page.
  // Display-page extras: buttons that act on the display itself.
  const MODE_BTN = (list) => `<div class="cp-chips">` + list.map(([v, l, i]) => `<button type="button" class="cp-chip" data-mode="${v}" aria-pressed="false"><span data-icon="${i}"></span>${l}</button>`).join("") + `</div>`;
  function widgetHtml(name) {
    switch (name) {
      case "stages":
        return MODE_BTN([["card", "1 Card", "tune"], ["lay", "2 Lay out", "layers"], ["wet", "3 Wet", "blur_on"], ["rub", "4 Rub", "scatter_plot"], ["full", "5 Full", "contrast"]]);
      case "scenes":
        return (
          `<div class="cp-scenes" id="cpScenes"></div>` +
          `<div class="cp-scene-save">` +
          `<input type="text" id="cpSceneName" maxlength="40" placeholder="Name this look…" aria-label="Scene name" autocomplete="off">` +
          `<button type="button" class="cp-btn" id="cpSceneSave">Save scene</button></div>` +
          `<p class="cp-note" id="cpSceneStatus">Shift + 1–9 switch scenes. A scene keeps every control and the stage or mode, not the picture. Saving with an existing name updates it. Scenes are kept in this browser: Link copies a link that opens Felt in that scene; Export makes a scenes.json to put on the site so every machine has them.</p>` +
          `<div class="cp-btns"><button type="button" class="cp-btn" id="cpSceneExport">Export scenes.json</button></div>`
        );
      case "free":
        return MODE_BTN([["fibres", "6 Fibres", "gradient"], ["felt", "7 Felt", "scatter_plot"], ["field", "8 Field", "blur_on"]]);
      case "flock":
        return MODE_BTN([["sheep", "Sheep cycle", "tune"], ["year", "Flock year", "scatter_plot"]]) + `<p class="cp-note cp-felt" id="cpFlockNote"></p>`;
      case "explore":
        return MODE_BTN([["staple", "Staple", "gradient"], ["crimp", "Crimp", "gradient"], ["batt", "Batt", "layers"], ["agitate", "Agitation", "scatter_plot"], ["fulling", "Fulling", "contrast"], ["migrate", "Migration", "blur_on"], ["nuno", "Nuno", "layers"], ["resist", "Resist", "contrast"], ["shear", "Shear", "blur_on"]]) + `<p class="cp-note cp-felt" id="cpExploreNote">Choose one to read about it.</p>`;
      case "camera":
        return (
          `<div class="cp-btns"><button type="button" class="cp-btn" id="cpCamera" title="Track your body and hands with this device's camera. Same as V">Camera on / off</button></div>` +
          `<p class="cp-note">Body and hand tracking runs in the browser on this device. Nothing is recorded, saved or sent.</p>`
        );
      case "bvh":
        return (
          `<div class="cp-btns"><button type="button" class="cp-btn" id="cpBvh" title="Load a BVH motion-capture file. Nothing is uploaded. You can also drop one onto the picture">Load BVH file…</button></div>` +
          `<p class="cp-note" id="cpBvhStatus">Most mocap software exports BVH. The synthetic bodies are scripted, not real capture.</p>`
        );
      case "profile":
        return (
          `<label class="cp-field" for="cpProfile">Profile</label><div class="cp-select"><select id="cpProfile">` +
          `<option value="desktop">Desktop — fits this window</option>` +
          `<option value="phone">Phone — 1080 × 1920 portrait</option>` +
          `<option value="igloo">Igloo walls — 11520 × 1038</option>` +
          `<option value="igloo-preview">Igloo preview — panning</option>` +
          `</select><span data-icon="keyboard_arrow_down"></span></div>` +
          `<p class="cp-note">Changing profile reloads the page at the new size.</p>` +
          `<p class="cp-stat"><span>Now</span><span id="cpStage">—</span></p>`
        );
      case "output":
        return (
          `<div class="cp-btns">` +
          `<button type="button" class="cp-btn" id="cpFullscreen">Fullscreen</button>` +
          `<button type="button" class="cp-btn" id="cpClear">Clear the piece</button>` +
          `<button type="button" class="cp-btn" id="cpResetAll">Reset all controls</button>` +
          `</div><p class="cp-links"><a href="about.html" target="_blank">About ↗</a></p>`
        );
      case "keys":
        return (
          `<dl class="cp-keys">` +
          [["V", "Camera on / off"], ["Z", "Zoom 1× / 2× / 4×"], ["C", "Controls"], ["P", "Pause / resume"], ["A", "Run the process"], ["X", "Clear the piece"], ["K", "Skeleton"],
            ["F", "Fullscreen"], ["H", "Hide felt"], ["R", "Robe on / off"], ["M", "Moths on / off"], ["D", "Info panel"], ["1–8, G, E", "Stages and modes; G Flock on / off, E next Explore mode"], ["⇧ 1–9", "Scenes"], ["9, 0, S", "Keratin, Lanolin, Sound on / off"]]
            .map(([k, l]) => `<dt><kbd>${k}</kbd></dt><dd>${l}</dd>`).join("") +
          `</dl>`
        );
      default:
        return "";
    }
  }
  function whenAttrs(w) {
    return (
      ` data-when-id="${esc(w.id)}"` +
      (w.is ? ` data-when-is="${esc(w.is.join("|"))}"` : "") +
      (w.not ? ` data-when-not="${esc(w.not.join("|"))}"` : "")
    );
  }

  function inputState(id) {
    const el = document.getElementById(id);
    if (!el) return "";
    return el.type === "checkbox" ? (el.checked ? "on" : "off") : String(el.value);
  }

  // Live one-line summaries in card headers, so the tab reads at a glance.
  const SUMMARIES = {};
  const EFFECT_ICONS = {};
  const RESET_TABS = [];
  function blockHtml(block, opts) {
    if (block.displayOnly && opts.mode !== "display") return "";
    const items = block.items.map((it) => itemHtml(it, opts)).join("");
    if (block.card) {
      const sw = block.switch ? byId[block.switch] : null;
      return (
        `<section class="cp-card${block.open ? " is-open" : ""}"${block.when ? whenAttrs(block.when) : ""}${block.summarize ? ` data-summary="${block.summarize}"` : ""}><div class="cp-card-head">` +
        `<button type="button" class="cp-card-toggle" aria-expanded="${block.open ? "true" : "false"}"><span data-icon="keyboard_arrow_down"></span>` +
        `<b>${esc(block.card)}</b><small>${esc(block.summary || "")}</small></button>` +
        (RESET_TABS.includes(opts.tab) ? `<button type="button" class="cp-icon cp-reset" aria-label="Reset ${esc(block.card)} to defaults" title="Reset to defaults" data-icon="restart_alt"></button>` : "") +
        (sw ? `<input type="checkbox" class="cp-switch" id="${sw.id}"${checkedAttr(sw)} aria-label="${esc(block.card)} on">` : "") +
        `</div><div class="cp-card-body">${items}</div></section>`
      );
    }
    return `<section class="cp-sec${block.className ? " " + block.className : ""}"><h3>${esc(block.section)}</h3>${items}</section>`;
  }

  function buildPanel(root, opts = {}) {
    const mode = opts.mode || "display";
    const display = mode === "display";
    root.innerHTML =
      (display ? `<button type="button" class="cp-grab" id="cpGrab" aria-label="Close controls"><span></span></button>` : "") +
      `<div class="cp-head"><div class="cp-title"><h2>${display ? "Controls" : "Remote controls"}</h2>` +
      `<div class="cp-now" id="cpNow">${display ? "starting…" : "mirrors the display page"}</div></div>` +
      (display
        ? `<button type="button" class="cp-icon" id="cpInfoHead" aria-label="Info (D)" title="Info (D)" aria-pressed="false" data-icon="info"></button>` +
          `<button type="button" class="cp-icon" id="cpClearHead" aria-label="Clear the piece (X)" title="Clear the piece (X)" data-icon="restart_alt"></button>` +
          `<button type="button" class="cp-icon" id="cpPause" aria-label="Pause (P)" title="Pause (P)" data-icon="pause"></button>` +
          `<button type="button" class="cp-icon cp-close" id="cpClose" aria-label="Close controls (C)" title="Close (C)" data-icon="close"></button>`
        : "") +
      `</div>` +
      `<nav class="cp-tabs" aria-label="Control groups">` +
      (() => {
        const btn = (t) => `<button type="button" data-tab="${t.tab}"><span data-icon="${t.icon}"></span>${esc(t.label)}</button>`;
        return `<div class="cp-tabrow">${LAYOUT.filter((t) => !t.group).map(btn).join("")}</div>` +
          `<div class="cp-tabrow cp-tabrow-setup">${LAYOUT.filter((t) => t.group).map(btn).join("")}` +
          `</div>`;
      })() +
      `</nav><div class="cp-body">` +
      LAYOUT.map((t) => `<div class="cp-tab" data-tab="${t.tab}">${t.blocks.map((b) => blockHtml(b, { mode, tab: t.tab })).join("")}</div>`).join("") +
      `</div>`;
    enhancePanel(root);
  }

  // ---------------------------------------------------------------------
  // BEHAVIOUR — generic panel interactions (both pages)
  // ---------------------------------------------------------------------
  const TAB_KEY = "feltPanelTab";

  function setTab(root, tab) {
    if (!root || !root.querySelector(`.cp-tab[data-tab="${tab}"]`)) tab = "felting";
    root.querySelectorAll(".cp-tabs [data-tab]").forEach((b) => {
      b.setAttribute("aria-current", b.dataset.tab === tab ? "page" : "false");
    });
    root.querySelectorAll(".cp-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.tab === tab));
    try {
      localStorage.setItem(TAB_KEY, tab);
    } catch (e) {
      /* remembering the tab is only a convenience */
    }
  }

  function rangePct(el) {
    const min = parseFloat(el.min);
    const max = parseFloat(el.max);
    return ((parseFloat(el.value) - min) / (max - min)) * 100;
  }

  // Re-derives the visual state (chip highlights, slider fills) from the
  // real inputs. Cheap; call after anything changes values.
  function syncPanel(root) {
    if (!root) return;
    root.querySelectorAll("[data-when-id]").forEach((el) => {
      const v = inputState(el.dataset.whenId);
      let show = true;
      if (el.dataset.whenIs) show = el.dataset.whenIs.split("|").includes(v);
      if (el.dataset.whenNot) show = show && !el.dataset.whenNot.split("|").includes(v);
      el.hidden = !show;
    });
    root.querySelectorAll(".cp-card[data-summary]").forEach((card) => {
      const fn = SUMMARIES[card.dataset.summary];
      const small = card.querySelector(".cp-card-toggle small");
      if (fn && small) small.textContent = fn();
    });
    root.querySelectorAll(".cp-chip[data-for]").forEach((chip) => {
      const input = document.getElementById(chip.dataset.for);
      chip.setAttribute("aria-pressed", String(!!(input && input.checked)));
    });
    root.querySelectorAll('input[type="range"]').forEach((r) => {
      if (r.closest(".cp-dual")) return;
      const p = rangePct(r);
      const centre = r.hasAttribute("data-centre");
      r.style.setProperty("--from", `${centre ? Math.min(50, p) : 0}%`);
      r.style.setProperty("--to", `${centre ? Math.max(50, p) : p}%`);
    });
    root.querySelectorAll(".cp-dual").forEach((box) => {
      const [lo, hi] = box.querySelectorAll('input[type="range"]');
      const a = rangePct(lo);
      const b = rangePct(hi);
      box.style.setProperty("--from", `${Math.min(a, b)}%`);
      box.style.setProperty("--to", `${Math.max(a, b)}%`);
      lo.style.zIndex = a > 90 ? "2" : ""; // both handles at the top end: keep the lower one draggable
    });
    root.querySelectorAll(".cp-pad").forEach((pad) => {
      const xi = document.getElementById(pad.dataset.x);
      const yi = document.getElementById(pad.dataset.y);
      if (!xi || !yi) return;
      pad.style.setProperty("--px", `${rangePct(xi)}%`);
      pad.style.setProperty("--py", `${100 - rangePct(yi)}%`);
    });
  }

  function enhancePanel(root) {
    root.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = iconSvg(el.dataset.icon, el.closest(".cp-tabs") ? 22 : 20);
    });

    root.querySelectorAll(".cp-tabs [data-tab]").forEach((b) => {
      b.addEventListener("click", () => setTab(root, b.dataset.tab));
    });
    let tab = "felting";
    try {
      tab = localStorage.getItem(TAB_KEY) || tab;
    } catch (e) {
      /* default tab */
    }
    setTab(root, tab);

    root.querySelectorAll(".cp-card").forEach((card) => {
      const toggle = card.querySelector(".cp-card-toggle");
      toggle.addEventListener("click", () => {
        const open = !card.classList.contains("is-open");
        card.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
      });
    });

    // Reset button on a card: every control in the card (and its on/off switch) back to its default.
    root.querySelectorAll(".cp-reset").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = btn.closest(".cp-card");
        card.querySelectorAll("input, select").forEach((el) => {
          if (el.type === "text" || el.type === "file" || el.type === "button") return;
          if (el.type === "checkbox" || el.type === "radio") el.checked = el.defaultChecked;
          else if (el.tagName === "SELECT") for (const o of el.options) o.selected = o.defaultSelected;
          else el.value = el.defaultValue;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        });
      });
    });

    // Chips that flip a checkbox elsewhere (e.g. "In rotation" row ->
    // each effect card's switch), so both always agree.
    root.querySelectorAll(".cp-chip[data-for]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const input = document.getElementById(chip.dataset.for);
        if (!input) return;
        input.checked = !input.checked;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });

    // Two-handle sliders: handles can't cross — pushing one past the other
    // drags the other along.
    root.querySelectorAll(".cp-dual").forEach((box) => {
      const [lo, hi] = box.querySelectorAll('input[type="range"]');
      lo.addEventListener("input", () => {
        if (parseFloat(lo.value) > parseFloat(hi.value)) {
          hi.value = lo.value;
          hi.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
      hi.addEventListener("input", () => {
        if (parseFloat(hi.value) < parseFloat(lo.value)) {
          lo.value = hi.value;
          lo.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
    });

    // Pads: one square, two drags (x and y each drive a hidden range input).
    root.querySelectorAll(".cp-pad").forEach((pad) => {
      const xi = document.getElementById(pad.dataset.x);
      const yi = document.getElementById(pad.dataset.y);
      if (!xi || !yi) return;
      const snap = (el, f) => {
        const st = +el.step || 1;
        const v = Math.round((+el.min + f * (+el.max - +el.min)) / st) * st;
        return String(Math.min(+el.max, Math.max(+el.min, v)));
      };
      const push = (el, v) => {
        if (el.value === v) return;
        el.value = v;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      };
      const done = () => [xi, yi].forEach((el) => el.dispatchEvent(new Event("change", { bubbles: true })));
      const fromPointer = (e) => {
        const r = pad.getBoundingClientRect();
        const fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        const fy = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
        push(xi, snap(xi, fx));
        push(yi, snap(yi, 1 - fy));
      };
      pad.addEventListener("pointerdown", (e) => {
        pad.setPointerCapture(e.pointerId);
        fromPointer(e);
        e.preventDefault();
      });
      pad.addEventListener("pointermove", (e) => {
        if (pad.hasPointerCapture(e.pointerId)) fromPointer(e);
      });
      pad.addEventListener("pointerup", done);
      pad.addEventListener("dblclick", () => {
        push(xi, xi.defaultValue);
        push(yi, yi.defaultValue);
        done();
      });
      pad.addEventListener("keydown", (e) => {
        const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (!k) return;
        e.preventDefault();
        const n = e.shiftKey ? 10 : 1;
        const clamp = (el, v) => String(Math.min(+el.max, Math.max(+el.min, v)));
        push(xi, clamp(xi, +xi.value + k[0] * n));
        push(yi, clamp(yi, +yi.value + k[1] * n));
        done();
      });
    });

    root.addEventListener("input", () => syncPanel(root));
    root.addEventListener("change", () => syncPanel(root));
    syncPanel(root);
  }

  window.FeltSettings = {
    SETTINGS, LAYOUT, byId, ICONS, iconSvg,
    formatValue, readValue, buildPanel, syncPanel, setTab,
  };
})();

# Mossmere 4.5 · A city on the wind

[**Play Mossmere**](https://emollick.github.io/mossmere/) · [Fly with the sky whales](https://emollick.github.io/mossmere/?saga=clouds) · [Visit the inn](https://emollick.github.io/mossmere/?scene=twilight) · [Explore the Choir of Tides](https://emollick.github.io/mossmere/?scene=choirhall)

[**Game downloads and videos**](https://github.com/emollick/mossmere/releases/tag/v4.5.0) · [Sky whales and interiors · 54s](https://raw.githubusercontent.com/emollick/mossmere/78c7205387037bc0733615479f60dc5b67703e7c/Mossmere-v4.5-sky-and-interiors.mp4) · [Two fates of Willow House · 38s](https://raw.githubusercontent.com/emollick/mossmere/78c7205387037bc0733615479f60dc5b67703e7c/Mossmere-v4.5-gameplay.mp4)

A living miniature rendered in 3D with Three.js. Open the deployed site in a WebGL 2 browser with hardware acceleration enabled. No account or external service is required to play.

| Lara and the flying city | An evening at the Gilded Hare |
| --- | --- |
| ![Lara carrying Ivorybell over the valley](public/moments/whalesong.webp) | ![The Gilded Hare at supper](public/moments/twilight.webp) |

## Play

Open the offline HTML file from the release in a desktop browser, or [start the development server](#development). Your saves live in your browser. Use **Settings → Move a town → Save to file** before switching devices or site addresses.

| Where to go | In town | Replay at any time |
| --- | --- | --- |
| Sky whales | **Sky** or **A**, then **Fly beside Lara** during a migration | **Moments → Sagas → A city on the wind** |
| Interiors | **Inside** or **I**, then the building name. Look for **Sleeping loft** in homes. | **Moments → Sagas → By the hands of Mossmere** |
| Underground | **Ruins** or **D**, then **Sea** or **U** | **Moments → Sagas → The Sunless Sea** |

Press **O** for Moments. Choose **Explore** in any chapter to control the camera and clock. Replays leave your town untouched. The paths in this guide work on a running copy of the web app.

## Start with the sky whale

In town, choose **Sky** or press **A** to open the sky post. When the whale arrives, fly alongside her, visit the gardens on her back or follow the ferry. Between visits, explore the mooring and check when she will return. Look for the calf as trust grows. The ferry pays local makers in river pearls. The harbour and gardens each spend their share on new construction.

In the flying city’s panel, choose **Enter the Choir of Tides** to visit the sanctuary. Select **The book of calls** to hear the songs the keepers have learned. For a quick visit, open `/?scene=choirhall`, select **Explore**, then **Hear the latest song**.

## Two fates of Willow House

Open **Moments → Sagas → Two fates of Willow House**, select one of six dates and drag the divider. Both towns start from the same seed. In one, the chapel spends 40 favour on a three-day ward just before Daeir’s raid. In the other, watch Theo Briar replace the shattered rafters and add a stained-glass beacon. Check the final date to see how the choice affected the wider town.

In your own town, open the crest and choose **The roof builders**. Select a building to find the work site, meet the people behind the repairs or replay a dated entry in the work book. Storms halt repairs and shortages slow them down. Once the scaffold comes down, the roof keeps a memento of the attack.

| Open | What to try |
| --- | --- |
| `/?saga=clouds` | Ride the Copper Heron and follow Lara and her calf over eight chapters. |
| `/?moments=sagas&story=rebuild` | Compare the warded and unwarded town on six dates. |
| `/?saga=rebuild` | Play the story in 3D. Use **Raise the ward** or **Without the ward** to switch outcomes at the same chapter. |
| `/?saga=rebuild&ward=1` | Begin with the ward in place. Both versions run separately from your save. |

## Follow a story through the world

- **Ruins → Sea** or **U** boards the ferry below the valley. The first relic sends the divers out. Each seed has five or six islands. The crew charts landings, recovers treasures, restores buildings and wakes the islands. Watch for seasonal pilgrimages. Open **Chart** to choose an island or **Crew** to follow the boat, see who has saved a shipmate and read the log.
- **Vault** visits the Tide Vault at Highkeep. Select a plinth to trace a discovery to the person who made it. A treasure stays aboard until the return voyage ends. Each new arrival changes the room.
- Press **Q** for the district guilds. Enter the observatory, weaving hall or trading house once the district has built it. Open a ledger to check an order, follow a mentor or inspect finished pieces. The guilds accept commissions from merchants and visiting captains. They keep their own accounts in marks, pay stipends, upgrade the halls and fund independent makers. These private accounts are separate from the town treasury.
- Open the town crest and select **Lairs & clearings**. Visit the same spot during an incursion, after an offering and weeks after the last sighting. A later creature in that habitat can reclaim the site.
- Select **Inside**, then the room name to change buildings. Watch residents use the wings as they are built. Follow the organist during supper or look for a bedtime story in a family home. With sound enabled, the inn theme moves to the pipes when a player takes the keyboard.

These links launch stories in a separate replay. Use **Explore** to inspect the live 3D scene. Return to town to resume your save.

| Story | What to watch |
| --- | --- |
| `/?saga=sunless` | From the empty quay to the pilgrimage of lights and a full collection |
| `/?saga=makers` | A visit to the three halls, supper in the inn and a family story |
| `/?saga=gossamer` | One patch of ground before and after Saffra’s visit |

## See the town change

Press **Y** or use the hourglass beside the clock. **Time-lapse** follows three years at 11 am each day. Switch between Town, Inn, Home, Ruins and Sea without moving the date. Use **More** to choose the sky post, Choir of Tides, Willow House repairs, the Tide Vault, a guild or another building. If the guild you pick is under construction the view stays in town until its doors open. The slider seeks to a day. Dragging back reconstructs the earlier world by reloading. Press Space to pause, skip to the next season or choose a year. **Explore** lets you inspect a paused replay. **Return to town** takes you back to your save.

This is an independent run from the selected seed, with no player blessings. The clock still runs all twelve simulation steps per day. The simulation in ordinary play continues past the three years shown here.

| Open | What to look for |
| --- | --- |
| `/?timelapse=sky&day=72&hold=1` | Pause over the sky road, then drag the slider back to the first mooring. |
| `/?timelapse=sanctum` | Watch the sanctuary change as the choir learns new songs. |
| `/?timelapse=roof` | Follow Willow House through three years of town life. |
| `/?timelapse=sea` | Compare the first landing with the last restoration. |
| `/?timelapse=vault` | See which treasure arrives first. |
| `/?timelapse=guild-ridge&day=96&hold=1` | Start at the observatory in year three and use the slider to go back to its founding. |
| `/?timelapse=town` | Four architectural stages, roads and terraces. New districts gain upper storeys as trade, time and capacity grow. Open the town crest and choose **New districts** to inspect their trades. Press **Q** to visit the district guild halls once their doors open. |
| `/?moments=sagas&story=tavern` | Drag the divider across the Gilded Hare to reveal a gallery, organ and banquet wing. Sales and upgrades drive renovations. |
| `/?moments=sagas&story=hearth` | Suppers, guests and friendships furnish the Long Hearth. Household portraits, tree cuttings and preserves reflect the family. New side wings are display spaces around existing paths. |
| `/?moments=sagas&story=crossings` | Compare the cavern on four visits. **D** opens the local cave. Its bridges, tunnels, height, forks and station names follow the seed. Surveyors leave camps, repair crossings and restore mechanisms. |
| `/?saga=magic` | See Tidecalling, Hearthsong, Greenweaving and Starlore with the teacher and pupil recorded in the journal. Select **Watch the lesson** on an eligible event in your own chronicle. |

Seven relic objectives and their unlock conditions remain compatible with earlier replays. Older saves can recover prior crossing dates when the replay matches. Otherwise the next expedition starts the crossing record. In the town view, spell effects remain on the ground for a short time. Ordinary sightings no longer paint a beam between people.

## Watch a lifetime

Open **Moments → Sagas** or visit `/?moments=sagas`. Drag the divider in **A valley through time** to compare the first spring with five later views from the same spot. The two photographs are rendered by the game. Their population and cottage counts come from the dates shown. Choose a chapter to visit the valley in 3D.

The 15 featured sagas follow the sky whale, the rebuilding of Willow House, the sea, the guilds, a widow’s lair, the settlement, the inn, a household, the underground workings, four apprentices, a marriage, an encounter with a wraith, a stormwing family, an heirloom apple tree and a year of astronomical observations. Play a whole saga or start from a chapter. The book remembers the last chapter in this browser. Bookmark a scene or copy a link to a saga to return to it later.

**From your town** assembles up to eight stories from your recorded events. A rescue, a creature’s return, a growing friendship or a gift between households may supply the next chapter. Links include the seed and the history of your blessings up to the date when you opened the book. Recollections such as a wedding or a gift are staged in the bell garden with the actual people from the recorded event. The decorations and gestures illustrate the memory.

## Start with Moments

Press **O** in town or open `/?moments=1` to visit the gallery. Try **Bringing Redwake home** for a winter morning on the water, then **The river of wishes** for a summer festival at the bridge. Each moment replays a date in the 3D simulation and leaves your saved town untouched.

- **Discover** collects 56 short scenes from Mossmere. Search by name, place or date, or filter by Magic, Townsfolk, Wilds, Adventures and Seasons. **Play all** runs through the current selection. **Surprise me** picks one scene from it. When a scene ends, **Up next** offers the next scene in the list.
- **Town history** selects up to 30 highlights from your own town’s journals. As the town grows, you might revisit a rescue below the ruins, the arrival of a treasure, a guild commission, a room where a child learned a trade or a rare bloom in the conservatory.
- **Saved** holds bookmarks and views you name yourself. Use the bookmark on a card, or frame a scene in town, press **O** and select **Keep this view**. The browser stores your keepsakes locally. The link button copies a playable replay you can share.

### During playback

| Key | Action |
| --- | --- |
| Space | Play or pause |
| R | Restart the current moment |
| ← / → | Skip to the previous or next moment |
| H | Hide or reveal playback controls |
| K | Save the current view |
| M | Toggle audio |
| O or Escape | Open the gallery |

Choose **Town** to return to your settlement. The ordinary town and vista shortcuts below apply outside the Moments player.

### Scenes to try

Append a path to the address of a running copy of the game. The catalogue of dates and cameras lives in [src/momentIndex.js](src/momentIndex.js) and [src/sagaIndex.js](src/sagaIndex.js).

| Path | What to watch for |
| --- | --- |
| `/?moments=sagas&story=verse` | Browse the seven chapters of **The missing verse**. |
| `/?saga=pippin&chapter=5` | Visit Alma and Rowan on harvest day. Then choose **Explore** and press **E** to see what happened to the fruit. |
| `/?saga=frostflower` | Follow Ida from her first spell to two encounters with the same omen. |
| `/?saga=nest` | Meet a hatchling and follow her over the pass. |
| `/?scene=orrery` | Watch three orbiting worlds trace a winged constellation above the tower. |
| `/?scene=borealis` | Look for meteors against the northern lights. |
| `/?scene=lilies` | Watch a dragonfly dart between the lilies by the falls. |
| `/?scene=flight` | Ride the morning patrol with Zarys as the stormwing banks above Highkeep. |
| `/?scene=eclipse` | Watch the sun’s corona and the windows of Highkeep as a solar eclipse darkens the valley. The sky almanac gives the time of the next eclipse in your town. |
| `/?scene=clock` | Look above the dial for Highkeep’s two gilded wardens. Their clockwork performance follows town time at noon and sunset. |
| `/?scene=lanterns` | Follow paper lanterns on tiny boats and floating flowers under the Glass Bridge. Rain, storms, snow, heavy ice and flooding can keep the lanterns ashore on festival nights. |
| `/?scene=harbour` | Sail into the expanded harbour with Captain Dara Flint aboard Redwake. The camera swings around the stern as the ship turns between the piers. Look for the seabirds, embroidered canvas and gilded compass on the stern. |
| `/?scene=monster` | Meet Saffra, a Runespine widow whose arrival has divided the town. |
| `/?scene=ruins` | Join the Silver Foxes at the Turquoise Font beneath the Elder Ruins. |

## Heirloom orchards

Press **E** and choose **Cottage orchards**. Lasting marriages can lead to apple trees, and kept promises can lead to pears. Each has a cultivar, a site by a real home, a keeper and possible heirs. **Beneath the branches** takes the camera down to the tree. Select a tree in the diorama to read its journal.

The trees grow, blossom, set fruit and lose their leaves. Frost, drought, pollution, flooding and raids can ruin a crop or kill a tree. On Autumn 8 the keeper counts the surviving fruit and can send some to kin, friends or a household with a lean pantry. The household ledger accounts for every piece. These private gifts stay separate from the public granary.

## From the water to the rooftops

- **Vistas** or V changes from the tabletop lens to a perspective camera in the same 3D world. Drag to look around, scroll or pinch to zoom, and use the bracket keys or the arrows beside the view name to travel between twelve scenes. V or the Town button takes you back to the diorama.
- **Atlas** or J opens an illustrated map. Its river, relief, roads and rooftops follow this town’s seed and growth. Select any numbered marker. The entries below the map lead to the wyvern roost, island rose gardens, theatre and sky almanac.
- **Walk** starts in the marketplace. W steps ahead, S turns back, and A and D choose the road closest to your left or right. The arrow buttons work on touchscreens. The routes follow residents’ paths and the actual height of the terrain and bridge deck. Drag to aim towards the road you want. Walking is restricted to the public lanes.
- **Fly** appears during a patrol. The camera travels alongside a wyvern, looking back towards town. Drag to orbit the animal. Select a wyvern from the town directory to follow it even when it lands. Time and camera controls never change patrol decisions.
- **Postcard** or K saves a framed PNG locally. The picture keeps its place name, date and town clock. The link icon copies a replay including the viewpoint and lens. The image contains no interface or private save data.
- Select the clock for the **sky almanac**. The valley follows a twelve-night lunar cycle with meteor showers, occasional aurora, cloud and mist. Watch the evening lamplight spread from the shore.

## The wyverns, the theatre and the island

Open the town crest for the local names of the aerie, conservatory and travelling company.

- **The eastern aerie** has two adult stormwings, an egg and a succession of hatchlings. Riders build trust and skill. The family takes shifts, shelters in storms, guards the pass and can rescue ships. Riders can recognise a friendly visiting monster or buy the town more time before a dangerous encounter. Follow the family journal to see the outcomes.
- **The conservatory** keeps four rose beds and a seed archive. Each keeper has a name and a life elsewhere in town. Crosses can reconcile rivals. Visits by monsters may leave rare pollen or damage a planting. Water, pollution, winter, war and healing magic affect plant health. Cuttings supply the chapel’s herb garden.
- **The travelling theatre** brings a horse, pipe organ, four performers, puppets and a play commissioned by a resident. Local history, heroes, monster grudges and wars influence the play. Guests can change their opinions, make a friend or leave as rivals. The first show is free. Later tips come from actual household savings. Between performances, inspect the playbills and the performers’ memories. Enable sound to hear the company’s refrain in the square.
- Individual **personal journals** draw on all three histories. Select a dated memory to revisit it without changing a save.

## Life inside the town

- **Inside** or I opens the Gilded Hare. Select the building name to visit any other room. Bracket keys and the two arrows move between buildings. You can also select a building directly in the town, then choose **Step inside**. Drag to change the angle and scroll to examine the furnishings. All 14 opening buildings above ground have interiors. Up to nine additional cottages and their sleeping lofts can appear. The Elder Ruins have a separate underground map.
- **Room journal** lists visitors, meals, lessons, friendships and incidents. A cottage has stairs to its sleeping loft. At night you can see people tucked under handmade covers. Open a person's profile to follow them between scenes or read their **Personal journal**. Revisit a conversation in the room where it happened. A replay opens paused. It does not overwrite your saved game.
- **Workshops** or G opens the order book. Inspect one of nine goods, follow its ingredients and see who made it. Households order blankets, bakers need millers, elixirs help patients and tools ease construction. Makers earn commissions and improve at their trade. A shortage, a storm or a departing ship can spoil an order. Household accounts link to each home.
- **Feasts and festivals** or T reveals upcoming gatherings, hosts, awards and guests. Some occasions are seasonal. Others grow out of weddings, births or peace treaties. A shortage can force supper indoors. Watch the evening sky after a successful feast.
- **Wetland families** or N follows individual cranes and herons. Read their parentage and habits, follow the flock in flight or visit the keeper who watches over them. Logging, fishing, clean water and predation affect the next generation.
- Select the **clock** to see a five-day weather forecast, seasonal daylight and soil moisture. Trees slow runoff. Stored water helps fields through drought. Snow builds up on rooftops and across the fields, then drains into the river in spring. The river responds to ice, floods and damage to the weir.
- The player still has just two ways to intervene. The villagers decide where to live, who to visit, what to make and whom to help.

## Watch a world unfold

- **Watch the valley** with F or the aperture button. The camera follows live incidents, meetings, workshops, festivals, wetland families, ships and expeditions. Use the right arrow for the next scene, select the caption for a closer look, and press Escape to leave. Watch mode pauses with the town.
- **Ruins** or D opens the second 3D scene. Follow a moving company with the locator at lower left. Select a chamber to inspect its seals, hazards, passages and survey progress. Guild members keep injuries, friendships, levels and discoveries across visits. Local surveyors leave guides for later parties. Recovered relics have permanent effects.
- **Harbour** or P opens the waterfront. Six returning captains sail three types of vessel. View a manifest or follow a ship. Trade, weather, pollution and sieges affect catches and crossings. As the town can afford construction, raised piers and a fishery grow into a district with a chandlery, shipyard, warehouse, customs house and lighthouse. Workers walk to paid shifts.
- **Stories** or S shows four ongoing promises. Inspect a chapter to see its participants, deadline, costs and obstacles. A personal goal can change a career, mend a rivalry or leave an heirloom. Families can inherit unfinished promises. Follow a resident from their profile.
- **Chronicle → Seasonal archive** opens the town on an earlier morning. You can also revisit a dated event. The replay starts paused and lets you try different blessings. The original save stays intact. Use **Return to town** to resume it.
- **Settings → Copy this moment** shares a playable replay of a particular date. It recreates the simulation from the seed and the timed blessings in the link. This covers up to 1,200 days (25 game years) for worlds started in this version. A link copied indoors reopens that room and floor. A vista link also saves the viewing direction, zoom and focus distance. Tabletop camera angles, walking poses and individual particles are not recorded. A replay is temporary. Copy its new moment link to keep an alternate history.

## Moving your town

Previous saves recover their sea voyages from the dates of relic discoveries. On an older save, guild ledgers are reconstructed if the town can be replayed exactly. If it falls outside the replay window or has a different history, the guilds start keeping records from the migration date.

A town is saved in the current browser at this site address. Under **Settings → Move a town**, download the small JSON file or restore one you saved earlier. On an older site, use **Copy this moment** and paste that full replay link into **Move a town** on the new site. Review the seed and date before accepting a replacement. The tool reconstructs the town locally from a replayable history of up to 1,200 days and 900 blessings. Bookmarks, personal photographs and reading progress stay in the original browser.

## Playing offline

Download the standalone HTML file and open it in a desktop browser that supports WebGL 2 and local files. The gallery, fonts, illustrations, sound and 3D game are bundled together. Browser storage for local files varies. Use **Move a town** to save a backup before moving the HTML file or changing browsers. If your browser blocks local files, use the hosted version or the local server below.

Build your own standalone file with `npm run offline`. To give its share buttons a public destination, use `npm run offline -- https://your-site.example/`. Without a destination the buttons copy only the search and replay parameters. The path to your local file stays private.

## Open a paused replay

For a longer visit with the regular simulation controls, use a dated replay link. Press Space to start time. These paths also work with older replay formats.

- `/?seed=1234&view=shore#moment=v4~0` opens at sunrise across the valley.
- `/?seed=1234&view=voyage-sail-1#moment=v4~91.025` follows Redwake from the approach to the berth. The camera returns to the fishing quay when the ship leaves the area.
- `/?seed=1234&view=flight-sun#moment=v4~0.04` flies with Zarys on the first patrol. Resume time to move.
- `/?seed=1234&view=square#moment=v4~0.5` visits the puppet theatre at curtain call.
- `/?seed=1234&view=glass#moment=v4~24.07` visits the rose beds in autumn.
- `/?seed=1234&view=shore#moment=v4~12.57` looks out on the night of the Silver Lance. Resume time to see the streaks.
- `/?seed=1234&room=inn#moment=v3~0.53` visits six people at the inn on the first festival night. Go outside to see the lights.
- `/?seed=1234&room=home0#moment=v3~8.5` visits Mira and Iona at the hearth. The journal remembers the story Mira told.
- `/?seed=1234#moment=v3~41.09` visits a snowy morning in the first winter.

## Explore

- Drag to orbit. Scroll or pinch to zoom. Use Shift-drag, a right-button drag or two fingers to pan. R returns to the town. Use the map button to find the three neighboring settlements.
- Click a building, person or visiting company. Open a profile and choose Follow to track a moving figure. A town crest opens the town directory.
- The clock face opens River & woodland. Check the weir, flow, pollution, woodland age, fish stocks and recent changes. Use View the river to visit the spillway.
- Select Economy or press E for account histories, trade records, household savings and living expenses. Select Bonds or press B to navigate the relationship graph. Select Legends or press L for the bestiary, magic and quests. Each entry in the bestiary leads to individual animals.
- Open the chronicle with C. Select an event to meet the people in it. The history keeps the 160 most recent entries. Each resident retains personal memories.
- Press Space to pause and resume. Keys 1 through 4 select 1×, 2×, 4× and 12×. A day at normal speed is 48 seconds. There are 12 days per season. M toggles procedurally composed music and environmental sound. H hides the interface.
- The two interventions are Harvest and Ward. Each costs 40 favour and lasts three days. Villagers handle the rest, including building, planting, trade, magic and river management.
- Use Settings → Generate a town to roll a new seed, enter a seed or reopen a saved town. The opening seed is 1234. A shared seed recreates the initial conditions on another device. Existing saves on the same origin resume automatically. Earlier saves upgrade in place when the build is deployed at the same address. Version 2 and version 3 moment links recreate the original simulation before upgrading. Version 1 saves lack a record of past blessings, so they have no historical replay.

## Simulation and artwork

All models, terrain meshes, vegetation, procedural surface textures, skies, effects and sounds are generated locally. Authored building plans, story themes, landmark anchors and a connected seven-room graph guide the generators. A seed changes the cave elevations, bridge spans, stonework and chamber names as well as the surface world. The initial settlement has 38 residents and 15 places. Nine expansion lots support new homes, and public buildings can grow to level four. The cottages have individual designs. The six waterfront lots are additional to those 24 town sites. The three neighboring settlements have their own architecture, stocks and diplomatic relations.

Each world generates 12 species across six body plans. Each species has three to five named members with inherited features and individual temperaments. Returning creatures retain their histories. Encounters, shared meals, apprenticeships and arguments can change relationships. The natural environment includes permanent mature woodland plus stands of individually aging trees. Dams, storms, seasonal rainfall, runoff, fish populations, forestry and monster incursions affect the landscape and economy.

The simulation saves to localStorage per seed. It runs while the tab is visible and pauses in the background. There is no hosted simulation or cross-device account. Clearing site data deletes local saves and keepsakes. The generated world is finite. Town life continues through successive generations.

## Development

Use Node.js 22.12 or newer. From this directory run the following commands.

```sh
npm ci
npm run dev
```

The development server listens on port 3000. Production builds have no development controls.

```sh
npm test
npm run build
npm run preview -- --port 3210
```

To run the end-to-end browser tests, leave the production preview running and open a second terminal.

```sh
npx playwright install chromium
node tests/play.mjs
node tests/expansion.mjs
node tests/sunless.mjs
node tests/clouds.mjs
node tests/life.mjs
node tests/scenery.mjs
node tests/moments.mjs
node tests/tour.mjs
node tests/sagas.mjs
node tests/orchard.mjs
GAME_URL=http://localhost:3210/ node tests/transfer.mjs
GAME_URL=http://localhost:3210/ node tests/timelapse.mjs
npm run offline
node tests/offline.mjs
```

The browser tests accept CHROMIUM_PATH for a system browser, GAME_URL for the test site and SHOTS for screenshots. The default address is http://localhost:3210/ except for the transfer test, which defaults to the development server on port 3000. In a managed browser that blocks all local file addresses, use `MOCK_DOCUMENT=1 node tests/offline.mjs` to provide only the standalone document to an offline browser.

### Optional gallery illustrations

With `npm run dev` running on port 3000 and Playwright Chromium installed, render the gallery artwork from the game in a second terminal.

```sh
node tests/plates.mjs flight,0.04,flight-sun lanterns,15.585,lanterns harbour,91.025,voyage-sail-1
```

Each argument uses `name,day,route[,pan,pitch]`. A route can be a vista ID, `table`, `sea`, `depths`, `room:vault`, `room:inn` or a target such as `see:monster`. The script writes WebP files to `public/moments` and replaces files with matching names. Set `PLATES` to a different output directory for trial renders. Rebuild after updating the published illustrations.

## Netlify

The static build is the contents of `dist`. Deploy the production ZIP through Netlify Drop or link this source directory to Netlify. The included `netlify.toml` sets the build command and publish directory. No API key or database is needed. Third-party license notices are bundled in `public/third-party-notices.txt`.

import { bondLabel, speciesLabel } from './lore.js'
import './relationships.css'

const marks = {
  Spouse: ['family', 'Heart'], Parent: ['family', 'House'], Child: ['family', 'Sprout'],
  Sibling: ['family', 'UsersRound'], Sweetheart: ['love', 'Heart'],
  Rival: ['rival', 'Flame'], Friend: ['friend', 'Leaf'],
  Teacher: ['magic', 'WandSparkles'], Apprentice: ['magic', 'Sparkles']
}
const types = ['Spouse', 'Sweetheart', 'Parent', 'Child', 'Sibling', 'Rival', 'Teacher', 'Apprentice', 'Friend']
const trades = {
  Farmer: 'Wheat', Miller: 'Wind', Baker: 'Wheat', Mage: 'WandSparkles', Scholar: 'BookOpen',
  Guard: 'Shield', Herbalist: 'Sprout', Smith: 'Anvil', Healer: 'Flower2', Carpenter: 'House',
  Woodcutter: 'Trees', Fisher: 'Bird', Bard: 'Sparkles', Mason: 'Landmark', Innkeeper: 'Store',
  Priest: 'Church', Child: 'Sun', Ranger: 'Compass', Merchant: 'Coins', Beekeeper: 'Flower2',
  Brewer: 'Store', Weaver: 'Scroll'
}
const firstName = p => p.name.split(' ')[0]
const mark = type => marks[type] || ['friend', 'UsersRound']
const route = p => 'relationships:' + p.id
const slots = {
  1: [[17, 44]],
  2: [[16, 44], [84, 44]],
  3: [[50, 20.6], [81, 66], [19, 66]],
  4: [[23, 21], [77, 21], [77, 72], [23, 72]],
  5: [[50, 20.6], [84, 36], [71, 75], [29, 75], [16, 36]],
  6: [[30, 21], [70, 21], [85, 44], [69, 77], [31, 77], [15, 44]]
}

function survey(t) {
  const living = new Map(t.people.map(p => [p.id, p]))
  const links = new Map(t.people.map(p => [p.id, []]))
  const groups = { family: [], love: [], rival: [], friend: [] }
  const families = new Map(t.people.map(p => [p.id, p.id]))
  function root(id) {
    while (families.get(id) !== id) id = families.get(id)
    return id
  }
  // Count each mutual bond once. A family is a connected group of living
  // spouses and relatives, even when they live in different buildings.
  for (const p of t.people) {
    for (const r of p.relations) {
      const peer = living.get(r.id)
      if (!peer || p.id === peer.id) continue
      links.get(p.id).push({ peer, type: r.type })
      if (p.id > peer.id) continue
      const [group] = mark(r.type)
      if (group === 'family') families.set(root(peer.id), root(p.id))
      else groups[group]?.push([p, peer])
    }
    const teacher = living.get(p.lore?.teacherId)
    if (teacher && teacher !== p) {
      links.get(p.id).push({ peer: teacher, type: 'Teacher' })
      links.get(teacher.id).push({ peer: p, type: 'Apprentice' })
    }
  }
  const households = new Map()
  for (const p of t.people) {
    const id = root(p.id)
    if (!households.has(id)) households.set(id, [])
    households.get(id).push(p)
  }
  groups.family = [...households.values()].filter(g => g.length > 1).sort((a, b) => b.length - a.length)
  let hub, best = -1
  for (const p of t.people) {
    const list = links.get(p.id)
    list.sort((a, b) => types.indexOf(a.type) - types.indexOf(b.type) || a.peer.id - b.peer.id)
    const variety = new Set(list.map(r => mark(r.type)[0])).size
    const score = new Set(list.map(r => r.peer.id)).size + variety * 1.4
    if (score > best) { hub = p; best = score }
  }
  return { living, links, groups, hub }
}

function circles(selected, links, { icon, escape }) {
  const center = { peer: selected, point: [50, 44] }
  const direct = []
  const seen = new Set([selected.id])
  // Several strands may connect the same two people, such as friend and
  // teacher. Give each person one seat and spell out all roles in the roster.
  for (const r of links.get(selected.id)) {
    if (seen.has(r.peer.id)) continue
    seen.add(r.peer.id)
    if (direct.length < 6) direct.push({ ...r, parent: center })
  }
  const nodes = [center, ...direct]
  direct.forEach((node, i) => { node.point = slots[direct.length][i] })
  if (direct.length <= 2) {
    const remaining = [[40, 20.6], [60, 77]]
    for (const node of direct) {
      const extra = links.get(node.peer.id).find(r => !seen.has(r.peer.id))
      if (!extra) continue
      seen.add(extra.peer.id)
      nodes.push({ ...extra, parent: node, point: remaining.shift() })
    }
  }
  const pos = ([x, y]) => 'left:' + x + '%;top:' + y + '%'
  const bindings = [], seals = [], medallions = []
  for (const node of nodes) {
    const { peer, point, parent, type } = node
    const [x, y] = point
    const principal = node === center
    const distant = parent && parent !== center
    const [colour, pictogram] = principal ? ['focus', trades[peer.job] || 'UsersRound'] : mark(type)
    if (parent) {
      const [a, b] = parent.point
      bindings.push(`<path class="kin-${colour}" d="M${a} ${b} L${x} ${y}" vector-effect="non-scaling-stroke"/>`)
      seals.push(`<i class="kin-seal kin-${colour}" style="${pos([(a + x) / 2, (b + y) / 2])}" aria-hidden="true">${icon(pictogram, 12)}</i>`)
    }
    const act = principal ? 'person:' + peer.id : route(peer)
    const label = principal ? 'View ' + peer.name : 'Explore ' + peer.name + ' · ' + type + ' of ' + parent.peer.name
    const note = principal ? peer.job : distant ? 'Via ' + firstName(parent.peer) : type
    const monogram = peer.name.split(' ').slice(0, 2).map(w => w[0]).join('')
    medallions.push(`<button class="kin-node kin-${colour}${distant ? ' kin-outer' : ''}${y < 25 ? ' kin-upper' : ''}" style="${pos(point)}" data-act="${act}" aria-label="${escape(label)}" data-tip="${escape(label)}">
      <span class="kin-coin">${principal ? icon(pictogram, 26) : escape(monogram)}</span>
      <span class="kin-caption"><strong>${escape(firstName(peer))}</strong><small>${escape(note)}</small></span>
    </button>`)
  }
  const count = new Set(links.get(selected.id).map(r => r.peer.id)).size
  const tip = count === 0 ? 'No ties recorded yet. Explore other townsfolk below.' :
    count > 6 ? 'Select a name to explore. All ' + count + ' connections are listed below.' :
      'Select a name to explore their connections.'
  return `<div class="kin-chart" role="group" aria-label="Connections of ${escape(selected.name)}">
    <svg class="kin-threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <ellipse cx="50" cy="44" rx="35" ry="33"/><ellipse cx="50" cy="44" rx="24" ry="22"/>
      ${bindings.join('')}
    </svg>${seals.join('')}${medallions.join('')}
  </div><div class="kin-help">${tip}</div>`
}

function community(groups, selected, { icon, format, escape }) {
  return '<div class="kin-totals">' + [
    ['family', 'Families', 'House'], ['love', 'Sweethearts', 'Heart'],
    ['friend', 'Friendships', 'Leaf'], ['rival', 'Rivalries', 'Flame']
  ].map(([key, label, glyph]) => {
    const list = groups[key]
    const current = list.findIndex(pair => pair.includes(selected))
    const next = list.length ? list[(current + 1) % list.length] : null
    const person = next?.find(p => p !== selected)
    const attrs = person ? ` data-act="${route(person)}" data-tip="Explore ${escape(person.name)}’s connections"` : ' disabled'
    return `<button class="kin-${key}"${attrs}>${icon(glyph, 16)}<span>${label}</span><b>${format(list.length)}</b>${icon('ChevronRight', 13)}</button>`
  }).join('') + '</div>'
}

export function relationshipPanel(t, personId, helpers) {
  const { item, titleLine, icon, escape, personLink } = helpers
  const title = 'Relationships'
  const { living, links, groups, hub } = survey(t)
  const selected = living.get(Number(personId)) || hub
  if (!selected) return { title, sub: escape(t.name), html: '<p>The town is waiting for its first residents.</p>' }
  const ties = links.get(selected.id)
  const people = [...new Set(ties.map(r => r.peer))]
  const sub = escape(selected.name) + ' · ' + people.length + (people.length === 1 ? ' connection' : ' connections')
  let html = '<section class="kin-panel">' + circles(selected, links, helpers)
  html += titleLine('Across ' + escape(t.name)) + community(groups, selected, helpers)
  const memory = t.events.find(e => e.type === 'society' && e.otherId &&
    (e.personId === selected.id || e.otherId === selected.id))
  if (memory) {
    html += `<button class="kin-memory" data-act="event:${memory.id}">${icon('BookOpen', 16)}<span><strong>${escape(memory.title)}</strong>${escape(memory.text)}</span>${icon('ChevronRight', 14)}</button>`
  }
  html += titleLine('Personal ties') + personLink(selected, escape(selected.job) + ' · View profile')
  for (const peer of people) {
    const kinds = ties.filter(r => r.peer === peer).map(r => r.type)
    const [colour, glyph] = mark(kinds[0])
    html += `<div class="kin-row kin-${colour}">${item('person:' + peer.id, glyph, escape(peer.name), escape(kinds.join(' · ') + ' · ' + peer.job))}
      <button data-act="${route(peer)}" aria-label="Explore ${escape(peer.name)}’s connections" data-tip="Explore connections">${icon('UsersRound', 17)}</button></div>`
  }
  const beasts = Object.entries(selected.lore?.bonds || {}).filter(([, b]) => b && Number.isFinite(b.score))
    .sort(([, a], [, b]) => Math.abs(b.score) - Math.abs(a.score))
  if (beasts.length) {
    html += titleLine('Creature bonds')
    for (const [species, b] of beasts) {
      const affection = bondLabel(b.score)
      const title = affection + ' ' + speciesLabel(t,species).toLowerCase()
      const context = [b.name, b.reason].filter(Boolean).join(' · ')
      html += item('beast:' + escape(species), 'PawPrint', escape(title), escape(context))
    }
  }
  html += item('people', 'UsersRound', 'All townsfolk') + '</section>'
  return { title, sub, html }
}

import {schools} from './lore.js'

export const schoolOf=color=>Object.keys(schools).find(key=>schools[key][1]===color)

// Old chronicles stored both mundane encounters and true spells as a "thread".
// A sighting is no reason to conjure a spell, even if the scout knows one.
export function magicSchool(e){
 if(e.lesson||e.landscape||e.truce||e.title==='A divided watch')return schoolOf(e.thread)
}

// @ts-check
// JSDoc typedefs only (spec 3.2, 4.1, 6.2). Nothing is exported at runtime.

/**
 * @typedef {Object} Hit
 * @property {[number,number]} range
 * @property {'mid'|'low'|'overhead'|'grab'} height
 * @property {number} damage
 * @property {number} guardDamage
 * @property {number} hitstun
 * @property {number} blockstun
 * @property {number} knockback
 * @property {number} [pull]
 * @property {boolean} [multi]
 */

/**
 * @typedef {Object} MoveDef
 * @property {string} id
 * @property {string} name
 * @property {string} text
 * @property {'strike'|'grab'|'guard'|'parry'|'movement'|'utility'} kind
 * @property {number} cost
 * @property {number} startup
 * @property {number} active
 * @property {number} recovery
 * @property {Hit|null} hit
 * @property {number[]} motion
 * @property {'stand'|'crouch'|'air'} posture
 * @property {number} [airTicks]
 * @property {number} [armor]
 * @property {number[]} [invuln]
 * @property {number[]} [invulnAir]   ticks of invulnerability against airborne attackers only
 * @property {number} [empower]
 * @property {number} [restoreStamina]
 * @property {number} [selfStunOnWhiff]
 * @property {any} [hazard]          a hazard the move creates when it starts: {kind, damage, delay, lasts, cells}
 * @property {'behindFoe'} [teleport]  the user jumps to this place when the move starts
 * @property {'hold'|'step'|'guard'|'dir'|'throw'|'vault'} [paramKind]
 * @property {{key:string, options:any[]}[]} [params]
 * @property {string[]} tags
 * @property {Object[]} [upgrades]
 * @property {'common'|'uncommon'|'rare'} rarity
 * @property {string} [classId]
 * @property {number} [kiCost]       Ki spent when the move is chosen (class resource)
 * @property {number} [kiPerTick]    Ki gained each tick the move is held
 * @property {string} [form]         entering this form when the move starts
 * @property {string} [requiresForm] only usable while in this form
 * @property {{kind: 'bomb'|'tripwire', offset: number}} [place]  puts an entity on the cell in front when the move starts
 * @property {boolean} [punt]        kicks an adjacent bomb or crate forward (param cells)
 * @property {Object<string, number>} [gain]  class-resource gain when the move starts ({hype: 3})
 * @property {boolean} [weapon]      an improvised weapon move (needs the weapon equipped)
 * @property {number} [perCharge]    damage per tick of charge (chargeable moves)
 */

/**
 * @typedef {Object} EnemyDef
 * @property {string} id
 * @property {string} name
 * @property {string} title
 * @property {number} hp
 * @property {number} guard
 * @property {number} act
 * @property {'common'|'elite'|'boss'} tier
 * @property {MoveDef[]} moves
 * @property {Object[]} behavior
 * @property {Object} look
 * @property {number} embers
 * @property {number} gold
 * @property {string} flavor
 */

/**
 * @typedef {Object} ActionState
 * @property {string} moveId
 * @property {Object} params
 * @property {number} tick        1-based tick within the move
 * @property {boolean} hasHit
 * @property {number} hitsLanded
 * @property {number} armorLeft
 */

/**
 * @typedef {Object} StunState
 * @property {'hit'|'block'|'guardbreak'|'parried'|'knockdown'|'whiff'} kind
 * @property {number} ticksLeft
 * @property {boolean} [fresh]   applied this tick: not decremented until the next one
 * @property {'stand'|'crouch'} [stance]   for blockstun
 */

/**
 * @typedef {Object} FighterState
 * @property {'player'|'enemy'} id
 * @property {string} defId
 * @property {'human'|'ai'} controller
 * @property {boolean} usesStamina
 * @property {number} pos
 * @property {1|-1} facing
 * @property {number} hp
 * @property {number} maxHp
 * @property {number} stamina
 * @property {number} maxStamina
 * @property {number} guard
 * @property {number} maxGuard
 * @property {'stand'|'crouch'|'air'|'down'} posture
 * @property {ActionState|null} action
 * @property {StunState|null} stun
 * @property {string[]} [charms]
 * @property {number} airTicks
 * @property {{moveId:string, params:Object}|null} queued
 * @property {number} comboHitsTaken
 * @property {number} ticksOutOfHitstun
 * @property {boolean} wallSplatUsed
 * @property {number} staminaTicks
 * @property {number} guardTicks
 * @property {Object<string,number>} statuses
 * @property {Object} classData
 * @property {string[]} loadout
 * @property {Object<string,number>} upgrades
 * @property {string|null} lastMoveId
 * @property {number} lastDir
 * @property {number} freeTick
 * @property {boolean} wasFree
 */

/**
 * @typedef {Object} BattleState
 * @property {number} tick
 * @property {number} turn
 * @property {'single'|'versus'} mode
 * @property {import('./rng.js').RngState} rng
 * @property {{id:string,width:number,edges:{left:string,right:string},features:any[]}} stage
 * @property {FighterState[]} fighters   [player, enemy]
 * @property {any[]} projectiles
 * @property {any} [setup]        the setup this battle was created from (for replays)
 * @property {Hazard[]} hazards
 * @property {any[]} [entities]     board entities: bombs, crates, tripwires (spec 9.8)
 * @property {string[]} [achieved] achievement ids earned this battle
 * @property {number} [nextEntityId]
 * @property {{turn:number,fighterId:string,moveId:string,params:Object}[]} choiceLog
 * @property {{damageDealt:number, damageTaken:number}} stats
 * @property {number} exchangeStart
 * @property {null|{winner:'player'|'enemy'|'draw'}} result
 */

/**
 * A hazard: cells that hurt whoever stands in them on the ground during its active ticks (spec 7.4).
 * @typedef {Object} Hazard
 * @property {number[]} cells
 * @property {'rock'|'fire'|'poison'} kind
 * @property {number} damage       per active tick
 * @property {number} activeOnTick first tick it hurts
 * @property {number} lasts        number of active ticks
 * @property {string|null} ownerId who made it
 * @property {'all'|'enemies'} harms
 */

export {};

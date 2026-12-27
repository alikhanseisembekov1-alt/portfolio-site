"""Builds public/assets/draft/data.js from OpenDota's dotaconstants (MIT).
Usage: npm i dotaconstants && python3 tools/draft-data.py node_modules/dotaconstants/build public/assets/draft/data.js
Only names, numbers and rules facts are kept: no artwork and no game text."""
import json, re, sys
src, out = sys.argv[1], sys.argv[2]
L = lambda n: json.load(open(f'{src}/{n}.json'))
H, A, HA, patch = L('heroes'), L('abilities'), L('hero_abilities'), L('patch')[-1]['name']
# heroes whose kits don't split into three abilities and an ultimate
SKIP = {'invoker', 'kez', 'largo', 'lone_druid', 'morphling', 'meepo', 'rubick', 'monkey_king', 'troll_warlord', 'arc_warden', 'bex', 'earth_spirit', 'phoenix', 'ringmaster', 'nevermore'}
BASIC = {'phantom_assassin': ['phantom_assassin_stifling_dagger', 'phantom_assassin_phantom_strike', 'phantom_assassin_blur'], 'beastmaster': ['beastmaster_wild_axes', 'beastmaster_summon_razorback', 'beastmaster_inner_beast'], 'wisp': ['wisp_tether', 'wisp_spirits', 'wisp_overcharge']}
ULT = {'bristleback': 'bristleback_warpath', 'dragon_knight': 'dragon_knight_elder_dragon_form', 'drow_ranger': 'drow_ranger_marksmanship', 'lycan': 'lycan_shapeshift', 'ogre_magi': 'ogre_magi_multicast', 'phantom_assassin': 'phantom_assassin_coup_de_grace', 'tiny': 'tiny_grow', 'templar_assassin': 'templar_assassin_psionic_trap', 'clinkz': 'clinkz_wind_walk', 'doom_bringer': 'doom_bringer_doom', 'life_stealer': 'life_stealer_infest', 'techies': 'techies_land_mines', 'medusa': 'medusa_stone_gaze', 'wisp': 'wisp_relocate', 'furion': 'furion_wrath_of_nature', 'dark_seer': 'dark_seer_wall_of_replica', 'keeper_of_the_light': 'keeper_of_the_light_spirit_form', 'windrunner': 'windrunner_focusfire', 'ember_spirit': 'ember_spirit_fire_remnant', 'zuus': 'zuus_thundergods_wrath', 'nyx_assassin': 'nyx_assassin_vendetta', 'undying': 'undying_flesh_golem', 'terrorblade': 'terrorblade_sunder', 'dawnbreaker': 'dawnbreaker_solar_guardian', 'spectre': 'spectre_haunt', 'tusk': 'tusk_walrus_punch', 'brewmaster': 'brewmaster_primal_split', 'puck': 'puck_dream_coil', 'visage': 'visage_summon_familiars', 'ancient_apparition': 'ancient_apparition_ice_blast', 'broodmother': 'broodmother_spawn_spiderlings', 'dazzle': 'dazzle_nothl_projection', 'snapfire': 'snapfire_mortimer_kisses', 'pangolier': 'pangolier_gyroshell', 'hoodwink': 'hoodwink_sharpshooter', 'enchantress': 'enchantress_untouchable'}
lst = lambda v: v if isinstance(v, list) else [v] if v else []
def nums(v):
    r = []
    for x in lst(v):
        m = re.match(r'-?\d+(\.\d+)?$', str(x).strip())
        if not m: return None
        r.append(float(x))
    return r or None
f = lambda r: '/'.join(('%g' % round(x, 2)) for x in r)
TAGS = [('stun', r'\bstun'), ('slow', r'\bslow'), ('silence', r'silenc'), ('root', r'\broot|entangl|ensnar|leash|shackl|unable to move'), ('disable', r'\bhex|sleep|taunt|fear|forc(es|ing) .*attack|cyclone|banish|knock|toss|lift'), ('heal', r'\bheal|restor|lifesteal|regenerat'), ('shield', r'barrier|shield|absorb|block|damage reduction|reduc\w+ .*damage|invulnerab|immun'), ('move', r'teleport|blink|leap|dash|rush|charg(es|ing) |movement speed|move speed|pulls? h(im|er)'), ('invis', r'invisib'), ('summon', r'summon|illusion|creates? (a |an )?(copy|image|ward)|familiar|spawn'), ('hit', r'attack damage|attack speed|critical|each attack|attacks? (deal|cause|have|apply|slow)|with (each|every) attack|bash|cleav|bonus damage'), ('armor', r'armor')]
EXTRA = {'bristleback_bristleback': 'shield', 'clinkz_searing_arrows': 'hit', 'dawnbreaker_luminosity': 'hit heal', 'death_prophet_silence': 'silence area', 'doom_bringer_devour': 'heal', 'faceless_void_time_lock': 'hit stun', 'grimstroke_soul_chain': 'root', 'kunkka_x_marks_the_spot': 'disable', 'lich_sinister_gaze': 'disable', 'lion_voodoo': 'disable', 'shadow_shaman_voodoo': 'disable', 'luna_moon_glaive': 'hit area', 'muerta_gunslinger': 'hit', 'muerta_pierce_the_veil': 'hit shield', 'naga_siren_mirror_image': 'summon', 'naga_siren_song_of_the_siren': 'disable area', 'night_stalker_midnight_feast': 'heal', 'nyx_assassin_jolt': 'nuke', 'oracle_fates_edict': 'shield', 'obsidian_destroyer_arcane_orb': 'hit', 'razor_static_link': 'hit', 'shadow_demon_disseminate': 'area', 'spectre_dispersion': 'shield', 'storm_spirit_electric_vortex': 'disable', 'templar_assassin_psi_blades': 'hit area', 'tiny_tree_grab': 'hit', 'vengefulspirit_command_aura': 'hit', 'weaver_time_lapse': 'heal', 'phantom_assassin_coup_de_grace': 'hit', 'phantom_assassin_blur': 'invis shield', 'weaver_geminate_attack': 'hit', 'windrunner_focusfire': 'hit', 'drow_ranger_marksmanship': 'hit'}
THEMES = [('fire', r'fire|flam|burn|lava|magma|scorch|ember|lina_|phoenix|sear|napalm|blaz|solar|infern'), ('ice', r'\bice|frost|cold|freez|snow|arctic|crystal|winter|glacial|chill|avalanche'), ('bolt', r'lightning|thunder|storm|static|electr|plasma|shock\b|spark|laser'), ('water', r'water|torrent|wave_?form|tidal|gush|ghostship|ravage|ocean|splash|rip_tide|snake|bubble'), ('leaf', r'tree|nature|leech_seed|sprout|vine|thorn|bramble|forest|wind|bush|acorn|living|overgrow|shackleshot|powershot'), ('poison', r'poison|venom|toxi|acid|plague|gas|ooze|goo|viper|corros|web|spider|swarm'), ('star', r'star|moon|luna|lunar|lucent|eclipse|light|holy|purif|guardian|divine|heaven|celest|chakra|sun|degen'), ('soul', r'soul|death|necro|ghost|spirit|grave|reap|haunt|curse|doom|dark|shadow|nether|night|void|black|demon|terror|exorc|dismember'), ('mind', r'mind|arcane|mana|silence|astral|telekin|illusory|phase|psi|dream|orb|rift|chrono|time|glimpse|reflection|mirror|phantasm'), ('blood', r'blood|rage|berserk|rupture|feast|life_|flesh|thirst|battle|duel|fury|frenzy|enrage|swipes'), ('earth', r'earth|stone|rock|fissure|quake|stomp|slam|crush|epicenter|burrow|sand|golem|hoof|totem|echo|petrif|boulder|crash'), ('steel', r'blade|dagger|arrow|slash|axe|spear|hook|shuriken|cleave|shot|hammer|sword|glaive|saw|chakram|gun|rocket|missile|bomb|mine|cog|battery|flak|armor|shell|shield|cannon|bullet|punch|strike')]
heroes = []
for hid, h in sorted(H.items(), key=lambda x: x[1]['localized_name']):
    k = h['name'][14:]
    if k in SKIP: continue
    ab = [a for a in HA[h['name']]['abilities'] if a in A and A[a].get('dname') and not A[a].get('is_innate') and a != 'generic_hidden' and 'empty' not in a]
    basic = BASIC.get(k, ab[:3]); rest = [a for a in ab if a not in basic]
    ult = ULT.get(k)
    if not ult:
        three = [a for a in rest if len(lst(A[a].get('cd'))) == 3 or len(lst(A[a].get('mc'))) == 3]
        ult = (three or rest or [None])[0]
    if len(basic) < 3 or not ult or ult not in A: print('left out', k, ab); continue
    kit = []
    for i, a in enumerate(basic + [ult]):
        x = A[a]; beh = lst(x.get('behavior')); d = re.sub(r'<[^>]+>', '', x.get('desc') or '').lower()
        info = []; at = {q['key']: nums(q.get('value')) for q in x.get('attrib', []) if q.get('value') is not None}
        dmg = nums(x.get('dmg')) or next((v for key, v in at.items() if v and max(v) > 0 and re.search(r'damage$|^damage', key) and not re.search(r'pct|percent|delay|interval|radius|reduc|bonus|creep|type|incoming|outgoing', key)), None)
        rad = next((v for key, v in at.items() if v and re.search(r'radius|aoe', key) and max(v) >= 100), None); dur = next((v for key, v in at.items() if v and re.search(r'stun', key) and re.search(r'dur', key) and 0 < max(v) < 9), None); rng = at.get('abilitycastrange')
        passive = 'Passive' in beh or not beh
        if dmg: info.append(['Damage', f(dmg)])
        if dur: info.append(['Stun', f(dur) + ' s'])
        if rad: info.append(['Radius', f(rad)])
        if rng and max(rng) > 0: info.append(['Range', f(rng)])
        cd, mc = nums(x.get('cd')), nums(x.get('mc'))
        if cd and max(cd) > 0: info.append(['Cooldown', f(cd) + ' s'])
        if mc and max(mc) > 0: info.append(['Mana', f(mc)])
        tags = [t for t, r in TAGS if re.search(r, d)]
        tags += [t for t in EXTRA.get(a, '').split() if t not in tags]
        if rad and dmg and 'area' not in tags: tags.append('area')
        if dmg and not passive: tags.append('nuke')
        nm = (a + ' ' + x['dname']).lower(); body = nm[len(k):]
        th = next((t for t, r in THEMES if re.search(r, body)), None) or next((t for t, r in THEMES if re.search(r, d)), 'steel')
        use = 'Passive' if passive else 'Channelled' if 'Channeled' in beh else 'Toggle' if 'Toggle' in beh else 'Attack modifier' if 'Attack Modifier' in beh else 'Targets a unit' if 'Unit Target' in beh else 'Targets a point' if 'Point Target' in beh else 'Instant'
        kit.append({'id': a, 'n': x['dname'], 'u': 1 if i == 3 else 0, 'k': use, 'd': x.get('dmg_type') if isinstance(x.get('dmg_type'), str) else '', 'i': info, 't': tags, 'g': th, 'p': [round(max(dmg)) if dmg else 0, max(dur) if dur else 0, min(cd) if cd else 0]})
    if len({q['id'] for q in kit}) < 4: print('left out', k); continue
    heroes.append({'n': h['localized_name'], 'k': k, 'a': h['primary_attr'], 'r': 1 if h['attack_type'] == 'Ranged' else 0, 's': [h['base_str'], h['base_agi'], h['base_int']], 'g': [h['str_gain'], h['agi_gain'], h['int_gain']], 'm': h['move_speed'], 'e': h['attack_range'], 'l': [h['base_attack_min'], h['base_attack_max']], 'ar': h['base_armor'], 'b': kit})
open(out, 'w').write('/* Dota 2 names and numbers, patch %s, from OpenDota dotaconstants (MIT licence, github.com/odota/dotaconstants). Built by tools/draft-data.py */\nwindow.DRAFT = %s;\n' % (patch, json.dumps({'patch': patch, 'heroes': heroes}, separators=(',', ':'), ensure_ascii=False)))
print(len(heroes), 'heroes')
import collections; print(collections.Counter(q['g'] for h in heroes for q in h['b'])); print([h['n'] + ': ' + ' | '.join(q['n'] for q in h['b']) for h in heroes])
print('no tags:', [q['n'] for h in heroes for q in h['b'] if not q['t']])

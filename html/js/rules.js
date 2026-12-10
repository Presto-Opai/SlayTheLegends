// ===================== HOW TO PLAY =====================
// A tabbed rules window opened from the sidebar button (or H / ?).
// Numbers here mirror game.js — keep them in sync if the rules change.

const RULE_POWERS = {
  steal_energy: "30% chance each turn to steal 1 energy from your next turn.",
  trickster: "35% chance each turn to trick you: inflict Weak, hide behind 6 Block, or snatch a card from your draw pile for the rest of the fight.",
  nightmare: "30% chance each turn: you draw 1 fewer card next turn.",
  pack_hunter: "Each hit deals +3 damage if you have no Block left.",
  thorns: "Spiked shell: you take 2 damage every time you hit it.",
  life_drain: "Heals for half the damage it deals you.",
  multi_hit: "Strikes twice per attack (half damage each hit) — Block soaks both.",
  weaken_player: "40% chance each turn to make you Weak.",
  auto_block: "Bear hide: gains 3 → 6 Block every turn, on top of its action.",
  petrify: "25% chance each turn: you become Weak and Vulnerable.",
  crush: "30% of its attacks are crushing blows dealing ×1.5 damage.",
  regen: "Regenerates about 4% of its max HP every turn.",
  enrage: "Gets angrier: +1 damage per hit every turn, forever.",
  venom: "Venom burns you every turn for 3 + the turn number, ignoring Block.",
  stone_skin: "Stone skin: your weak hits (5 or less, more on later floors) deal only 1.",
  summon_hounds: "Every 3rd turn his hounds bite you for 4, ignoring Block.",
  mirror: "25% chance each turn to raise a mirror shield (+8 Block).",
  soul_drain: "Drains your soul: −2 max HP every turn it survives.",
  sovereign: "All at once: drains life, grows stronger every turn, crushes your max HP, unleashes shadow hounds and shields itself.",
};

function _rulesTerm(icon, title, text) {
  const d = document.createElement("div");
  d.className = "rules-term";
  if (icon) d.appendChild(renderSprite(icon, 2));
  const t = document.createElement("div");
  t.innerHTML = `<b>${title}</b>${text}`;
  d.appendChild(t);
  return d;
}

const RULES_TABS = [
  ["Basics", body => {
    body.innerHTML = `
      <h3>The goal</h3>
      <p>Climb <b>40 floors</b> of French folklore, one fight per floor, and defeat
      <b>L'Ombre Souveraine</b> waiting at the top. If your HP reaches 0, the run is over —
      but you keep <b>Legacy points</b> to grow stronger for the next one.</p>
      <h3>Reading the battle</h3>
      <ul>
        <li>The <b>enemy</b> is at the top, with its HP bar, its <b>special power</b> (✦ in red) and a bit of lore.</li>
        <li>The <b>bubble above it is its intent</b>: what it will do when you end your turn.
          A sword means an attack — the number is the <b>HP you will actually lose</b> after your current Block.
          A shield means it will gain Block instead.</li>
        <li>Your <b>HP bar</b>, <b>energy orb</b> (the blue number) and your statuses are under the enemy.</li>
        <li><b>Draw</b> / <b>Discard</b> show your piles — click them to see what's inside.</li>
        <li>Your <b>hand</b> of cards is at the bottom. Greyed-out cards cost more energy than you have.</li>
      </ul>
      <h3>Card types</h3>`;
    const g = document.createElement("div");
    g.className = "rules-grid";
    g.appendChild(_rulesTerm("icon_attack", "Attack", "Deals damage. The number shown already includes your Strength, Weak and the enemy's Vulnerable."));
    g.appendChild(_rulesTerm("icon_skill", "Skill", "Block, card draw, debuffs, energy… the tools that keep you alive."));
    g.appendChild(_rulesTerm("icon_power", "Power", "Permanent upgrades (Strength, Armor…). Most Exhaust: they're used once per fight."));
    body.appendChild(g);
  }],

  ["Your turn", body => {
    body.innerHTML = `
      <ol class="rules-steps">
        <li><b>You draw 5 cards</b> and get <b>3 energy</b>. Some relics and Legacy upgrades raise these.</li>
        <li><b>Play cards</b> by clicking them. Each costs the energy shown in its top-left circle.
          Play as many as your energy allows, in any order.</li>
        <li><b>Drink potions</b> from the sidebar (or keys <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>) — they're free.</li>
        <li>Press <b>END TURN</b> (or <kbd>E</kbd>). Your leftover cards go to the discard pile,
          poison ticks on the enemy, then <b>the enemy does what its intent said</b>.</li>
        <li>A new turn begins. When your draw pile is empty, your discard pile is shuffled back into it.</li>
      </ol>
      <h3>Good habits</h3>
      <ul>
        <li><b>Check the intent before spending energy.</b> If it says you'll lose 12 HP, Block now — if it's shielding, go all-in on attacks.</li>
        <li><b>Block mostly fades:</b> only 25% of your Block carries over to your next turn. The enemy's Block stays until you break it.</li>
        <li>After every victory you <b>heal 6 HP</b> and your deck is fully reshuffled for the next fight.</li>
        <li>A small, focused deck draws its best cards more often — skipping a reward is often a good move.</li>
      </ul>`;
  }],

  ["Keywords", body => {
    body.innerHTML = `<p>Statuses appear as little chips under the enemy and under your HP. Hover a chip for a reminder.</p>`;
    const g = document.createElement("div");
    g.className = "rules-grid";
    [
      ["icon_block", "Block", "Absorbs damage before HP. 25% of yours carries over to your next turn."],
      ["icon_energy", "Energy", "Spent to play cards. Refills to 3 each turn."],
      ["icon_strength", "Strength", "+1 damage on every attack hit per point."],
      ["icon_armor", "Armor", "Bonus Block added every time you gain Block."],
      ["icon_weak", "Weak", "Deals 25% less attack damage. Loses 1 stack per turn."],
      ["icon_vuln", "Vulnerable", "Takes 50% more attack damage. Loses 1 stack per turn."],
      ["icon_poison", "Poison", "Deals its value at the end of your turn, ignoring Block, then drops by 1."],
      [null, "Exhaust", "A card that Exhausts is removed until the end of the fight once played."],
    ].forEach(([i, t, x]) => g.appendChild(_rulesTerm(i, t, x)));
    body.appendChild(g);
  }],

  ["The run", body => {
    body.innerHTML = `
      <h3>The climb</h3>
      <ul>
        <li><b>Floors 0–2:</b> common creatures. Regional legends join from floor 3, legendary terrors from floor 6, and the great <b>bosses</b> from floor 9.</li>
        <li>Enemies get about <b>10% stronger every floor</b>.</li>
        <li><b>Elite</b> fights (◆) on floors 4, 7, 10, 13…: 50% more HP, harder hits — and a <b>guaranteed relic</b>.</li>
        <li><b>Floor 40:</b> L'Ombre Souveraine, scaled on the strongest foe you've beaten. ★</li>
      </ul>
      <h3>Rewards</h3>
      <ul>
        <li>After each win: <b>gold</b>, and a choice of <b>3 cards</b> (sometimes 3 potions or 3 relics). You can always <b>Skip Reward</b>.</li>
        <li>Some floors guarantee a <b>scaling card</b> (Rally, Fortify…) — those are what win long runs.</li>
        <li><b>Relics</b> are permanent passive bonuses. <b>Potions</b> are one-shot helpers (3 slots).</li>
      </ul>
      <h3>The shop</h3>
      <p>Every third victory opens a <b>shop</b>: 5 cards (always one scaling card), a potion, a relic,
      and the service of <b>removing a card</b> from your deck — great for thinning out weak Strikes and Defends.</p>
      <h3>Legacy &amp; challenges</h3>
      <ul>
        <li>Each run earns <b>Legacy points</b> (more for higher floors, +100 for a victory).
          Spend them in <b>Legacy</b> (<kbd>L</kbd>) on lasting upgrades: max HP, starting gold, Strength, card draw…</li>
        <li>Beat the game once to unlock <b>challenges</b>: no potions, no healing, a 15-card deck, single-region decks…</li>
        <li>Your run is saved automatically after each victory; <b>Save</b>/<b>Load</b> work at any time.</li>
      </ul>
      <h3>Shortcuts</h3>
      <p><kbd>E</kbd> end turn · <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> potions · <kbd>L</kbd> legacy · <kbd>S</kbd> save ·
      <kbd>R</kbd> restart run · <kbd>H</kbd> this help · <kbd>Esc</kbd> close</p>`;
  }],

  ["Bestiary", body => {
    body.innerHTML = `<p>The legends you will meet, and the special power each one brings to the fight.</p>`;
    const tiers = { 1: "Common creature", 2: "Regional legend", 3: "Legendary terror", 4: "Boss", 5: "Final boss — floor 40" };
    const grid = document.createElement("div");
    grid.className = "bestiary";
    ENEMIES.concat([FINAL_BOSS_TEMPLATE]).forEach(e => {
      const c = document.createElement("div");
      c.className = "beast";
      c.appendChild(renderSprite(e.name, 3));
      const tier = e === FINAL_BOSS_TEMPLATE ? 5 : e.tier;
      c.insertAdjacentHTML("beforeend",
        `<div class="beast-name">${e.name}</div><div class="beast-tier">${tiers[tier]}</div>` +
        `<div class="beast-power">${e.special ? "✦ " + (RULE_POWERS[e.special] || e.special) : "No special power — just teeth and claws."}</div>`);
      if (e.lore) c.title = e.lore;
      grid.appendChild(c);
    });
    body.appendChild(grid);
  }],
];

let _rulesTab = 0;

function showRules(tab) {
  if (typeof tab === "number") _rulesTab = tab;
  hideRules();
  const overlay = document.createElement("div");
  overlay.className = "rules-overlay";
  overlay.id = "rules-overlay";
  overlay.addEventListener("click", e => { if (e.target === overlay) hideRules(); });

  const panel = document.createElement("div");
  panel.className = "rules-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "How to play");
  const head = document.createElement("div");
  head.className = "rules-head";
  head.innerHTML = "<h2>📖 How to Play</h2>";
  const close = document.createElement("button");
  close.className = "btn";
  close.textContent = "Close ✕";
  close.addEventListener("click", hideRules);
  head.appendChild(close);

  const tabs = document.createElement("div");
  tabs.className = "rules-tabs";
  const body = document.createElement("div");
  body.className = "rules-body";
  const select = i => {
    _rulesTab = i;
    [...tabs.children].forEach((b, j) => b.classList.toggle("active", j === i));
    body.innerHTML = "";
    RULES_TABS[i][1](body);
    body.scrollTop = 0;
  };
  RULES_TABS.forEach(([label], i) => {
    const b = document.createElement("button");
    b.className = "rules-tab";
    b.textContent = label;
    b.addEventListener("click", () => select(i));
    tabs.appendChild(b);
  });

  panel.append(head, tabs, body);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
  select(_rulesTab);
  close.focus();
}

function hideRules() {
  const o = document.getElementById("rules-overlay");
  if (o) o.remove();
}

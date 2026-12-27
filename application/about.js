/* ============================================================================
   Pass 6T.7a.2, Pass 6T.30c & Pass M7u.22: Exhaustive Researched About/Credits Attribution Modal
   Lazy-loaded via loadLazyScript("application/about.js"); precached in sw.js.
   Offline-first app/PWA info, named SW5e creators/Jedi Council/website/contributors,
   per-author Game-icons.net CC BY 3.0 attribution (Lorc & Delapouite), verified
   local .woff2 font designers/licenses, and Star Wars vector/artwork sources.
   Zero external CDN dependencies; strict docs/ui-style-guide.md compliance.
   ============================================================================ */

const SW5E_ABOUT_CREDITS = Object.freeze({
  app: Object.freeze({
    name: "SW5e Datapad",
    summary: "Offline-first Progressive Web App for Star Wars 5th Edition character sheets, companions, statblocks, and GM encounter tracking.",
    facts: Object.freeze([
      Object.freeze({ label: "Architecture", value: "Vanilla HTML, CSS, and JavaScript PWA — zero external CDNs or telemetry" }),
      Object.freeze({ label: "Development", value: "Built using Google Neon for coding only — all artwork is gathered from existing SW5e projects" }),
      Object.freeze({ label: "Storage & Backups", value: "Saved locally in your browser with portable JSON export and import" }),
      Object.freeze({ label: "Import Support", value: "Compatible with SW5e Website Builder 0.7.6 JSON exports and Markdown statblocks" })
    ])
  }),
  sections: Object.freeze([
    Object.freeze({
      id: "sw5e-community",
      heading: "SW5e Community & Source Material",
      badge: "Community Ruleset",
      items: Object.freeze([
        Object.freeze({
          name: "Star Wars 5e (SW5e)",
          credit: "Created by Galiphile · Stewards: Delta Squad",
          detail: "Comprehensive Star Wars 5th Edition ruleset overhaul including the Player's Handbook, Wretched Hives, Expanded Content, Scum and Villainy, Starships of the Galaxy, and Fisto's Codex.",
          url: "https://sw5e.com/",
          urlLabel: "sw5e.com",
          licenseUrl: "https://sw5e.com/credits",
          licenseLabel: "Official SW5e Credits"
        }),
        Object.freeze({
          name: "The SW5e Jedi Council",
          credit: "Rulebooks, Website, Tools & Art Leads",
          roles: Object.freeze([
            Object.freeze({ name: "Karbacca", role: "Cover art & SW5e logo" }),
            Object.freeze({ name: "Speedreeder", role: "SW5e website architecture" }),
            Object.freeze({ name: "Tyrzaphir", role: "Character creator & website" }),
            Object.freeze({ name: "DarkMesa", role: "Archetypes" }),
            Object.freeze({ name: "Hugehuman", role: "Archetypes & content" }),
            Object.freeze({ name: "Fynikz", role: "Powers overhaul" }),
            Object.freeze({ name: "Heresy", role: "Species" }),
            Object.freeze({ name: "Grelite", role: "Editing & content creation" }),
            Object.freeze({ name: "Legobis", role: "Monsters & statblocks" }),
            Object.freeze({ name: "Vesh", role: "Monsters & rules Q&A" }),
            Object.freeze({ name: "Stormchaser6", role: "Starships of the Galaxy" }),
            Object.freeze({ name: "Tomato-andrew", role: "Enhanced items" }),
            Object.freeze({ name: "Bob the Builder", role: "Strongholds & feats" }),
            Object.freeze({ name: "DrakeRyzer", role: "Factions & starships" }),
            Object.freeze({ name: "Toddmoonbounce", role: "Print prep & podcast" }),
            Object.freeze({ name: "Aeryn", role: "SW5e podcast" }),
            Object.freeze({ name: "LordAelfric", role: "Theme design" }),
            Object.freeze({ name: "Mishy", role: "Dawn of Defiance conversion" }),
            Object.freeze({ name: "Playking57", role: "Artwork curation" }),
            Object.freeze({ name: "Zheadings", role: "Content review & moderation" })
          ])
        }),
        Object.freeze({
          name: "Website Team & Community Contributors",
          credit: "Speedreeder, Tyrzaphir, November, James & 50+ contributors",
          detail: "Content development and review by a_dnd_guy, AbsoluteHerasy, ATrolllol, Aziz, Big_D_McGee, BioRemnant, Charrmeleon, Creator, Croceus, Dark-Lark, Deb, Encorre, EskrimadorNC, GAdvance, Jawa, J_Elliot, Jondragonskin, Luijenp, MayB_259, mowliegrowlie, Noxlux013, OberonGypsy, Professorpenquin, ReykjavikPersonified, Rhylith, Samuel_L_Blackson, Shock3600, Slen, spacenavy, Spiderguy21, SpiketailDrake, Squee755, Stoneward13, Stygian Emperor, Thanny Devitots, TheGentGamer, TLHikan, Xorius5, Zepavil, Zodd, and SW5e patrons."
        }),
        Object.freeze({
          name: "SW5e Foundry VTT Community",
          credit: "unrealkakeman89, Ikaguia, supervj, jtljac, afwolfe, zeldafreak6245 & contributors",
          detail: "Open-source SW5e Foundry VTT system and community SVG iconography for Force/Tech schools, conditions, and ion damage.",
          url: "https://github.com/sw5e-foundry/sw5e",
          urlLabel: "github.com/sw5e-foundry/sw5e"
        })
      ])
    }),
    Object.freeze({
      id: "game-icons",
      heading: "Iconography",
      badge: "CC BY 3.0",
      items: Object.freeze([
        Object.freeze({
          name: "Game-icons.net — Lorc",
          credit: "Lorc (CC BY 3.0 Unported)",
          detail: "Encounter fallbacks (aberration, beast, droid / robot-golem, force-manifestation, swarm, undead) and play-view micro-icons (blaster / reticule, concentration / orbit, lightsaber / energy-sword, shield-ac, short-rest / campfire, tech-cog / cog). Normalized locally to fill=\"currentColor\" with preserved viewBox for offline theming.",
          url: "https://game-icons.net/",
          urlLabel: "game-icons.net",
          licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
          licenseLabel: "CC BY 3.0 License"
        }),
        Object.freeze({
          name: "Game-icons.net — Delapouite",
          credit: "Delapouite (CC BY 3.0 Unported)",
          detail: "Encounter fallbacks (humanoid, plant / carnivorous-plant, starfighter, turret / laser-turret, vehicle-walker / battle-mech) and play-view micro-icons (holocron-jedi / cube, holocron-sith / mayan-pyramid, long-rest / night-sleep, superiority-die / dice-eight-faces-eight). Normalized locally to fill=\"currentColor\" with preserved viewBox for offline theming.",
          url: "https://game-icons.net/",
          urlLabel: "game-icons.net",
          licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
          licenseLabel: "CC BY 3.0 License"
        })
      ])
    }),
    Object.freeze({
      id: "local-fonts",
      heading: "Bundled Local Fonts (.woff2)",
      badge: "Offline Local",
      items: Object.freeze([
        Object.freeze({
          name: "Oxanium",
          credit: "Severin Meyer (The Oxanium Project Authors)",
          detail: "Ship HUD display headers and cockpit labels (assets/fonts/oxanium/). Licensed under SIL Open Font License 1.1.",
          url: "https://github.com/sevmeyer/oxanium",
          urlLabel: "github.com/sevmeyer/oxanium",
          licenseUrl: "https://openfontlicense.org/",
          licenseLabel: "SIL OFL 1.1"
        }),
        Object.freeze({
          name: "Share Tech Mono",
          credit: "Ralph du Carrois (Carrois Type Design)",
          detail: "Ship HUD tabular numeric readouts and telemetry (assets/fonts/share-tech-mono/). Licensed under SIL Open Font License 1.1.",
          url: "https://www.carrois.com/",
          urlLabel: "carrois.com",
          licenseUrl: "https://openfontlicense.org/",
          licenseLabel: "SIL OFL 1.1"
        }),
        Object.freeze({
          name: "AurebeshAF (Canon & CanonTech)",
          credit: "AurekFonts (u/Ender_HappyLeviathan)",
          detail: "Bundled locally for Star Wars theme Aurebesh decode-flash micro-interactions (assets/fonts/aurebesh-af/). Released under CC0 1.0 Public Domain.",
          url: "https://aurekfonts.github.io/",
          urlLabel: "aurekfonts.github.io",
          licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
          licenseLabel: "CC0 1.0"
        }),
        Object.freeze({
          name: "SF Distant Galaxy",
          credit: "Derek Vogelpohl (ShyFoundry Fonts)",
          detail: "Bundled locally for sparing Star Wars theme display headers (assets/fonts/sf-distant-galaxy/).",
          url: "https://www.shyfoundry.com/",
          urlLabel: "shyfoundry.com",
          licenseUrl: "https://www.shyfoundry.com/licensing",
          licenseLabel: "ShyFoundry EULA"
        })
      ])
    }),
    Object.freeze({
      id: "vector-crests",
      heading: "Star Wars Vector Crests, Class Emblems & Artwork",
      badge: "Offline SVG & Art",
      items: Object.freeze([
        Object.freeze({
          name: "Faction Crests (23 Primary + 14 Bonus)",
          credit: "Font Awesome Free (CC BY 4.0) & Star Wars / SW5e Fan Community",
          detail: "Normalized offline currentColor SVGs (assets/factions/ & bonus/) powering portrait presets and faction skins, combining Font Awesome Free Star Wars brand emblems (Galactic Republic, Galactic Senate, Jedi Order, Old Republic, Rebel Alliance, Galactic Empire, Sith, Trade Federation, Mandalorian, First Order, Fulcrum) with canon and Legends community vector sets.",
          url: "https://fontawesome.com/license/free",
          urlLabel: "Font Awesome Free License"
        }),
        Object.freeze({
          name: "SW5e Class Emblems & UI Glyphs (10 Classes + 15 UI SVGs)",
          credit: "Karbacca, SW5e Community & SW5e Foundry VTT",
          detail: "Normalized offline currentColor SVGs for all 10 Star Wars 5e classes (assets/classes/), the SW5e logo (Karbacca), Galactic Credit symbol, and Force/Tech school, condition, and ion damage icons (assets/icons/sw5e-ui/)."
        }),
        Object.freeze({
          name: "Rulebook, Character & Statblock Artwork",
          credit: "SW5e Credited Illustrators & Community Artists",
          detail: "All artwork is gathered from existing SW5e projects (SW5e rulebooks, website assets, and community art packs — never AI-generated), crediting illustrators and references on sw5e.com/credits including Darren Tan, Chris Trevas, Brian Rood, Dave Seeley, Jake Murray, Terryl Whitlatch, Cristi Balanescu, Jacob Blackmon, Jason Edmiston, David Kegg, Anna Christenson, Arden Beckwith, William O'Connor, Sam Wood, Fantasy Flight Games, Playking57, Karbacca, Zodd, and additional credited artists.",
          url: "https://sw5e.com/credits",
          urlLabel: "Full SW5e Art Credits"
        }),
        Object.freeze({
          name: "Showcase Hero Portrait Artwork",
          credit: "Robynn Frauhn, Renaud Scheidt, Darren Tan & Paolo Puggioni",
          detail: "Offline showcase portraits bundled in sw5e_artwork_pack.zip (zero external CDN calls): rey.webp — \"Rey — Skywalker\", Star Wars: Unlimited — A Lawless Time (LAW 149/264, 2026), © LFL © FFG, art by Robynn Frauhn; finn.webp — \"Finn — This Is a Rescue\", Star Wars: Unlimited — Shadows of the Galaxy (SHD 003/262, 2024), © LFL © FFG, art by Renaud Scheidt; chirrut-imwe.webp — \"Chirrut Îmwe — Blind Warrior\", Star Wars: Destiny — Spirit of Rebellion (#035, 2017), © LFL © FFG, art by Darren Tan; poe-dameron.webp — \"Mutiny\", Fantasy Flight Games Star Wars illustration (2018, © LFL © FFG), art by Paolo Puggioni.",
          url: "https://www.paolopuggioni.com/star-wars-mutiny/",
          urlLabel: "Paolo Puggioni — \"Mutiny\" (paolopuggioni.com)"
        })
      ])
    })
  ]),
  disclaimer: "This is an unofficial, non-commercial fan-made utility for tabletop play. It is not affiliated with, endorsed by, or sponsored by Lucasfilm Ltd., Fantasy Flight Games (FFG), or Wizards of the Coast LLC. Star Wars and related marks are trademarks of Lucasfilm Ltd. Dungeons & Dragons 5th Edition is a trademark of Wizards of the Coast LLC. All showcase portrait artwork remains strictly offline inside local sw5e_artwork_pack.zip."
});

function _createAboutLink(href, label) {
  const a = document.createElement("a");
  a.className = "aboutLink";
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = label;
  return a;
}

function _ensureAboutModal() {
  let dlg = document.getElementById("aboutModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "aboutModal";
  dlg.className = "sheetDialog modalReading";
  dlg.setAttribute("aria-modal", "true");
  dlg.setAttribute("aria-labelledby", "aboutModalTitle");
  dlg.innerHTML = [
    '<div class="dialogHeader">',
    '  <div><h2 id="aboutModalTitle" tabindex="-1">About &amp; credits</h2><div id="aboutModalSub" class="muted">Offline-first SW5e Datapad PWA</div></div>',
    '  <button type="button" id="closeAboutModal" class="dialogClose" aria-label="Close"><svg class="dialogCloseIcon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4L12 12M12 4L4 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>',
    '</div>',
    '<div id="aboutModalBody" class="dialogBody aboutBody"></div>',
    '<footer class="row wrap dialogFooter">',
    '  <button type="button" id="closeAboutDone" class="aboutDoneBtn">Done</button>',
    '</footer>'
  ].join("\n");
  document.body.appendChild(dlg);

  const closeDlg = () => {
    if (dlg.open) dlg.close();
  };
  dlg.querySelector("#closeAboutModal").addEventListener("click", closeDlg);
  dlg.querySelector("#closeAboutDone").addEventListener("click", closeDlg);
  dlg.addEventListener("click", ev => {
    if (ev.target === dlg) closeDlg();
  });
  dlg.addEventListener("close", () => {
    const trig = dlg._trigger || null;
    dlg._trigger = null;
    restoreDialogFocus(trig, document.getElementById("aboutBtn") || document.getElementById("sheetMenuBtn"));
  });
  return dlg;
}

function renderAboutModal() {
  const dlg = _ensureAboutModal();
  const body = dlg.querySelector("#aboutModalBody");
  if (!body) return;
  body.textContent = "";

  // 1. App / PWA info section
  const appSec = document.createElement("section");
  appSec.className = "aboutSection";
  appSec.setAttribute("aria-labelledby", "aboutAppHeading");

  const appHead = document.createElement("div");
  appHead.className = "aboutSectionHead aboutAppHead";
  const appBrand = document.createElement("div");
  appBrand.className = "aboutAppBrand";
  const appEmblem = document.createElement("img");
  appEmblem.className = "aboutBrandEmblem";
  appEmblem.src = "./assets/icons/sw5e-ui/sw5e-datapad-logo.svg";
  appEmblem.alt = "";
  appEmblem.width = 44;
  appEmblem.height = 44;
  appEmblem.decoding = "async";
  appEmblem.draggable = false;
  appEmblem.setAttribute("aria-hidden", "true");
  const appTitle = document.createElement("h3");
  appTitle.id = "aboutAppHeading";
  appTitle.textContent = SW5E_ABOUT_CREDITS.app.name;
  appBrand.append(appEmblem, appTitle);
  const appBadge = document.createElement("span");
  appBadge.className = "aboutBadge";
  appBadge.textContent = "Offline PWA";
  appHead.append(appBrand, appBadge);
  appSec.appendChild(appHead);

  const appLead = document.createElement("p");
  appLead.className = "aboutLead muted";
  appLead.textContent = SW5E_ABOUT_CREDITS.app.summary;
  appSec.appendChild(appLead);

  const factsDl = document.createElement("dl");
  factsDl.className = "aboutFacts";
  for (const fact of SW5E_ABOUT_CREDITS.app.facts) {
    const row = document.createElement("div");
    row.className = "aboutFactEntry";
    const dt = document.createElement("dt");
    dt.textContent = fact.label;
    const dd = document.createElement("dd");
    dd.textContent = fact.value;
    row.append(dt, dd);
    factsDl.appendChild(row);
  }
  appSec.appendChild(factsDl);
  body.appendChild(appSec);

  // 2. Attribution sections
  for (const sec of SW5E_ABOUT_CREDITS.sections) {
    const el = document.createElement("section");
    el.className = "aboutSection";
    el.dataset.aboutSection = sec.id;
    const headingId = "aboutSecHeading-" + sec.id;
    el.setAttribute("aria-labelledby", headingId);

    const head = document.createElement("div");
    head.className = "aboutSectionHead";
    const h3 = document.createElement("h3");
    h3.id = headingId;
    h3.textContent = sec.heading;
    head.appendChild(h3);
    if (sec.badge) {
      const badge = document.createElement("span");
      badge.className = "aboutBadge";
      badge.textContent = sec.badge;
      head.appendChild(badge);
    }
    el.appendChild(head);

    const list = document.createElement("ul");
    list.className = "aboutList";
    for (const item of sec.items) {
      const li = document.createElement("li");
      li.className = "aboutItem";

      const itemHead = document.createElement("div");
      itemHead.className = "aboutItemHead";
      const nameEl = document.createElement("span");
      nameEl.className = "aboutItemName";
      nameEl.textContent = item.name;
      itemHead.appendChild(nameEl);
      if (item.credit) {
        const creditEl = document.createElement("span");
        creditEl.className = "aboutItemCredit muted";
        creditEl.textContent = item.credit;
        itemHead.appendChild(creditEl);
      }
      li.appendChild(itemHead);

      if (item.detail) {
        const detailEl = document.createElement("p");
        detailEl.className = "aboutItemDetail muted";
        detailEl.textContent = item.detail;
        li.appendChild(detailEl);
      }

      if (Array.isArray(item.roles) && item.roles.length > 0) {
        const roleList = document.createElement("dl");
        roleList.className = "aboutRoleGrid";
        for (const entry of item.roles) {
          const row = document.createElement("div");
          row.className = "aboutRoleRow";
          const dt = document.createElement("dt");
          dt.className = "aboutRoleName";
          dt.textContent = entry.name;
          const dd = document.createElement("dd");
          dd.className = "aboutRoleDesc muted";
          dd.textContent = entry.role;
          row.append(dt, dd);
          roleList.appendChild(row);
        }
        li.appendChild(roleList);
      }

      if (item.url || item.licenseUrl) {
        const linksRow = document.createElement("div");
        linksRow.className = "aboutLinks";
        if (item.url) linksRow.appendChild(_createAboutLink(item.url, item.urlLabel || item.url));
        if (item.licenseUrl) linksRow.appendChild(_createAboutLink(item.licenseUrl, item.licenseLabel || item.licenseUrl));
        li.appendChild(linksRow);
      }

      list.appendChild(li);
    }
    el.appendChild(list);
    body.appendChild(el);
  }

  // 3. Fan-project disclaimer
  const disc = document.createElement("p");
  disc.className = "aboutDisclaimer muted";
  disc.textContent = SW5E_ABOUT_CREDITS.disclaimer;
  body.appendChild(disc);
}

function openAboutModal(trigger) {
  const dlg = _ensureAboutModal();
  if (!dlg.open) dlg._trigger = trigger || document.activeElement || null;
  renderAboutModal();
  if (!dlg.open) dlg.showModal();
  const body = dlg.querySelector("#aboutModalBody");
  if (body) body.scrollTop = 0;
  dlg.querySelector("#aboutModalTitle")?.focus();
}

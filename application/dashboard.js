function showCharacterInfo() {
 if (!app.character) return;
 if (app.character.profile?.isStatblock && typeof showStatblockInfo === "function") {
 showStatblockInfo(app.character.profile, app.character.session, getElementById("formTitle"));
 return;
 }
 const {profile, session} = app.character;
 const scores = effectiveScores(profile, session);
 const speciesHp = speciesHpBonus(profile, session);
 const featHp = featHpBonus(profile, session);
 const sp = speciesRecord(profile.species);
 const maxHp = hitPointMaximum(profile, session);

 const speciesTraitsMd = (sp?.traits || [])
 .filter(t => normalizeName(t.name) !== "languages")
 .map(t => "### " + t.name + "\n" + t.description)
 .join("\n\n");

 const hpParts = [
 profile.hpDice ? profile.hpDice + " hit dice" : "",
 signed(profile.level * modifier(scores.Constitution)) + " CON",
 speciesHp ? signed(speciesHp) + " species" : "",
 featHp ? signed(featHp) + " feat" : "",
 profile.extraHpBonus ? signed(profile.extraHpBonus) + " bonus" : "",
 profile.hpOverride ? "override " + profile.hpOverride : ""
 ].filter(Boolean).join(" · ");
 const _mkNode = (parts) => {
 if (typeof document === "undefined") return parts.map(p => typeof p === "string" ? p : p.textContent).join("");
 const span = document.createElement("span");
 for (const p of parts) if (p) span.append(typeof p === "string" ? document.createTextNode(p) : p);
 return span;
 };
 const clsEntries = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
 const isMulti = clsEntries.length > 1;
 let clsLabel = "Class";
 let clsVal = "";
 let archLabel = profile.archetypeFlavor || "Archetype";
 let archVal = "";
 let hitDiceRow = "";
 if (isMulti) {
 clsLabel = "Classes";
 const clsParts = ["Level " + profile.level + " · "];
 clsEntries.forEach((cEntry, i) => {
  if (i > 0) clsParts.push(" / ");
  if (typeof createRuleLink === "function") {
  clsParts.push(createRuleLink(cEntry.name, { kind: "class", name: cEntry.name }, { push: true, profile, session }), " " + cEntry.levels);
  } else {
  clsParts.push(cEntry.name + " " + cEntry.levels);
  }
 });
 clsVal = _mkNode(clsParts);

 archLabel = "Archetypes";
 const archParts = [];
 clsEntries.forEach((cEntry, i) => {
  if (i > 0) archParts.push(" · ");
  archParts.push(cEntry.name + ": ");
  if (cEntry.archetype && typeof createRuleLink === "function") {
  archParts.push(createRuleLink(cEntry.archetype, { kind: "archetype", name: cEntry.archetype, className: cEntry.name }, { push: true, profile, session }));
  } else {
  archParts.push(cEntry.archetype || "Not selected");
  }
 });
 archVal = _mkNode(archParts);

 } else {
 clsVal = (profile.className && typeof createRuleLink === "function")
  ? _mkNode(["Level " + profile.level + " ", createRuleLink(profile.className, { kind: "class", name: profile.className }, { push: true, profile, session })])
  : ("Level " + profile.level + " " + profile.className);
 archVal = (session.approach && typeof createRuleLink === "function")
  ? createRuleLink(session.approach, { kind: "archetype", name: session.approach, className: profile.className }, { push: true, profile, session })
  : session.approach;
 }
 const hdInfo = typeof hitDiceState === "function" ? hitDiceState(profile, session) : null;
 if (hdInfo?.pools?.length) {
 hitDiceRow = hdInfo.pools.map(p => p.current + "/" + p.max + " " + p.key).join(" · ");
 }
 const restOnlyNonHd = (typeof restOnlyResources === "function"
 ? restOnlyResources(profile, session)
 : (typeof characterResources === "function" ? characterResources(profile, session).filter(r => r && r.restOnly) : []))
 .filter(r => !r.isHitDiePool);
 const restPoolsRow = restOnlyNonHd.length
 ? restOnlyNonHd.map(r => {
  const tag = r.resetOn === "short" ? "SR" : r.resetOn === "long" ? "LR" : "";
  return r.label + " " + r.value + "/" + r.max + (tag ? " (" + tag + ")" : "");
  }).join(" · ")
 : "";
 const spVal = (profile.species && typeof createRuleLink === "function")
 ? _mkNode([createRuleLink(profile.species, { kind: "species", name: profile.species }, { push: true, profile, session }), sp?.size ? " (" + sp.size + ")" : ""])
 : (profile.species + (sp?.size ? " (" + sp.size + ")" : ""));
 const bgVal = (profile.background && typeof createRuleLink === "function")
 ? createRuleLink(profile.background, { kind: "background", name: profile.background }, { push: true, profile, session })
 : profile.background;
 const chars = profile.characteristics || {};
 const appearanceParts = [
 chars.age ? ("Age " + chars.age) : "",
 chars.height ? ("Height " + chars.height) : "",
 chars.weight ? ("Weight " + chars.weight) : "",
 chars.eyes ? ("Eyes " + chars.eyes) : "",
 chars.skin ? ("Skin " + chars.skin) : "",
 chars.hair ? ("Hair " + chars.hair) : "",
 chars.appearance || ""
 ].filter(Boolean).join(" · ");
 const bioSections = [];
 if (chars.personalityTraits) bioSections.push("### Personality Traits\n" + chars.personalityTraits);
 if (chars.ideals) bioSections.push("### Ideals\n" + chars.ideals);
 if (chars.bonds) bioSections.push("### Bonds\n" + chars.bonds);
 if (chars.flaws) bioSections.push("### Flaws\n" + chars.flaws);
 if (chars.backstory) bioSections.push("### Backstory\n" + chars.backstory);
 if (profile.notes) bioSections.push("### Notes\n" + profile.notes);
 if (speciesTraitsMd) bioSections.push(speciesTraitsMd);
 showInfo(profile.name, [
 [clsLabel, clsVal],
 [archLabel, archVal],
 ...(hitDiceRow ? [["Hit Dice", hitDiceRow]] : []),
 ...(restPoolsRow ? [["Rest resources", restPoolsRow]] : []),
 ["Species", spVal],
 ["Background", bgVal],
 ["Alignment", chars.alignment || ""],
 ["Sex / Gender", chars.gender || ""],
 ["Place of Birth", chars.placeOfBirth || ""],
 ["Appearance", appearanceParts],
 ["Inspiration", session.inspiration ? "Active — spend for advantage on 1 attack, save, or check, or pass to an ally" : ""],
 ["Experience", profile.experiencePoints ? profile.experiencePoints.toLocaleString() + " XP" : ""],
 ["Maximum HP", String(maxHp)],
 ["HP breakdown", hpParts],
 ["Imported from", profile.filename]
 ], bioSections.join("\n\n"), {
 navKey: "character:" + normalizeName(profile.name),
 readOnly: true,
 afterRender: body => {
  const bar = appendText(body, "div", "");
  bar.className = "row wrap";
  bar.style.marginBottom = "10px";
  const editBtn = appendText(bar, "button", "Edit profile");
  editBtn.type = "button";
  editBtn.id = "editProfileFromInfoBtn";
  editBtn.addEventListener("click", ev => {
  const dlg = getElementById("infoModal");
  if (dlg && dlg.open) dlg.close();
  openEditProfileModal(ev.currentTarget, () => showCharacterInfo());
  });
  if (typeof createArtworkFigure === "function") {
  const strip = document.createElement("div");
  strip.id = "characterInfoArtwork";
  strip.className = "swArtStrip swArtStrip--info";
  strip.hidden = true;
  const syncStripVisibility = () => {
   const anyVisible = [...strip.children].some(ch => !ch.hidden && ch.childElementCount > 0);
   strip.hidden = !anyVisible;
  };
  if (profile.species && typeof mountSpeciesArtworkAsync === "function") {
   const spHost = document.createElement("div");
   spHost.className = "swArtStripItem";
   spHost.hidden = true;
   strip.append(spHost);
   const heritageName = typeof resolveSpeciesHeritageName === "function" ? resolveSpeciesHeritageName(profile) : "";
   mountSpeciesArtworkAsync(spHost, profile.species, heritageName, {
   variant: "infoStrip",
   caption: heritageName ? (profile.species + " · " + heritageName) : profile.species,
   onMounted: syncStripVisibility,
   onLoaded: syncStripVisibility,
   onAllFailed: syncStripVisibility,
   onEmpty: syncStripVisibility
   });
   syncStripVisibility();
  }
  const artClasses = isMulti ? clsEntries.map(c => c.name) : (profile.className ? [profile.className] : []);
  if (typeof resolveClassArtwork === "function") {
   for (const cName of artClasses) {
   const cArt = resolveClassArtwork(cName);
   if (!cArt) continue;
   const cHost = document.createElement("div");
   cHost.className = "swArtStripItem";
   const fig = createArtworkFigure(cArt, {
    variant: "infoStrip",
    caption: cArt.name,
    onLoaded: syncStripVisibility,
    onAllFailed: () => {
    cHost.hidden = true;
    syncStripVisibility();
    }
   });
   if (fig) {
    cHost.append(fig);
    strip.append(cHost);
   }
   }
   syncStripVisibility();
  }
  if (typeof resolveArchetypeArtwork === "function") {
   const archPairs = isMulti
   ? clsEntries.filter(c => c.archetype).map(c => ({ arch: c.archetype, cls: c.name }))
   : ((session.approach || profile.approach) ? [{ arch: session.approach || profile.approach, cls: profile.className || "" }] : []);
   const seenArch = new Set();
   for (const pair of archPairs) {
   const key = normalizeName(pair.arch);
   if (!key || seenArch.has(key)) continue;
   seenArch.add(key);
   const aArt = resolveArchetypeArtwork(pair.arch, pair.cls);
   if (!aArt) continue;
   const aHost = document.createElement("div");
   aHost.className = "swArtStripItem";
   const fig = createArtworkFigure(aArt, {
    variant: "infoStrip",
    caption: aArt.name,
    onLoaded: syncStripVisibility,
    onAllFailed: () => {
    aHost.hidden = true;
    syncStripVisibility();
    }
   });
   if (fig) {
    aHost.append(fig);
    strip.append(aHost);
   }
   }
   syncStripVisibility();
  }
  body.prepend(strip);
  }
  body.prepend(bar);
 }
 });
}

const SW5E_ALIGNMENT_OPTIONS = [
 ...(typeof SW5E_CANONICAL_ALIGNMENTS !== "undefined" ? SW5E_CANONICAL_ALIGNMENTS : [
 "Lawful Light", "Neutral Light", "Chaotic Light",
 "Lawful Balanced", "Neutral Balanced", "Chaotic Balanced",
 "Lawful Dark", "Neutral Dark", "Chaotic Dark"
 ]),
 "Light", "Balanced", "Dark"
];

function openEditProfileModal(trigger = null, onSave = null) {
 if (!app?.character?.profile) return;
 const prof = app.character.profile;
 const chars = prof.characteristics || {};
 const { dialog, form, body, confirm } = createModalFrame("Edit character profile", trigger, { size: "reading" });
 confirm.textContent = "Save profile";

 const flavorDetails = document.createElement("details");
 flavorDetails.id = "editProfileSpeciesFlavorDetails";
 flavorDetails.className = "creatorOptionalDetails";
 flavorDetails.hidden = true;
 const flavorSum = document.createElement("summary");
 flavorSum.textContent = "Species physical & name suggestions";
 const flavorWrap = document.createElement("div");
 flavorWrap.id = "editProfileSpeciesFlavorWrap";
 flavorDetails.append(flavorSum, flavorWrap);
 body.append(flavorDetails);

 const idGrid = appendText(body, "div", "");
 idGrid.className = "profileFormGrid";

 const makeInput = (parent, id, labelText, val, opts = {}) => {
 const lbl = appendText(parent, "label", "");
 lbl.className = "profileField" + (opts.wide ? " is-wide" : "");
 appendText(lbl, "span", labelText).className = "muted";
 const el = document.createElement(opts.multiline ? "textarea" : "input");
 if (!opts.multiline) el.type = "text";
 else el.rows = opts.rows || 3;
 el.id = id;
 el.className = opts.multiline ? "profileTextarea" : "";
 el.value = String(val || "");
 if (opts.placeholder) el.placeholder = opts.placeholder;
 if (opts.listId) el.setAttribute("list", opts.listId);
 lbl.append(el);
 return el;
 };

 const nameIn = makeInput(idGrid, "editProfileName", "Character Name", prof.name || "", { placeholder: "Character name" });
 const alignListId = "sw5eAlignmentSuggestions";
 const dl = document.createElement("datalist");
 dl.id = alignListId;
 for (const al of SW5E_ALIGNMENT_OPTIONS) {
 const opt = document.createElement("option");
 opt.value = al;
 dl.append(opt);
 }
 body.append(dl);
 const alignLbl = appendText(idGrid, "label", "");
 alignLbl.className = "profileField";
 appendText(alignLbl, "span", "Alignment").className = "muted";
 const alignRow = appendText(alignLbl, "div", "");
 alignRow.className = "alignInputRow";
 const alignIn = document.createElement("input");
 alignIn.type = "text";
 alignIn.id = "editProfileAlignment";
 alignIn.value = String(chars.alignment || "");
 alignIn.placeholder = "e.g., Lawful Light, Neutral Balanced, Chaotic Dark";
 alignIn.setAttribute("list", alignListId);
 const alignRollNote = appendText(alignLbl, "span", "");
 alignRollNote.id = "editProfileAlignmentRollNote";
 alignRollNote.className = "alignRollNote muted";
 alignRollNote.hidden = true;
 alignIn.addEventListener("input", () => { alignRollNote.hidden = true; });
 const alignRollBtn = appendText(alignRow, "button", "Roll");
 alignRollBtn.type = "button";
 alignRollBtn.id = "editProfileRollAlignmentBtn";
 alignRollBtn.className = "alignRollBtn";
 alignRollBtn.setAttribute("aria-label", "Roll random alignment (2d6)");
 alignRollBtn.addEventListener("click", () => {
 const rolled = typeof rollSw5eAlignment === "function" ? rollSw5eAlignment() : null;
 if (!rolled) return;
 alignIn.value = rolled.alignment;
 alignRollNote.textContent = "Morality d6: " + rolled.moralityRoll + " (" + rolled.morality + ") · Society d6: " + rolled.societyRoll + " (" + rolled.society + ")";
 alignRollNote.hidden = false;
 });
 alignRow.prepend(alignIn);
 const genderIn = makeInput(idGrid, "editProfileGender", "Sex / Gender", chars.gender || "", { placeholder: "e.g., Female, Male, Non-binary" });
 const pobIn = makeInput(idGrid, "editProfilePlaceOfBirth", "Place of Birth", chars.placeOfBirth || "", { placeholder: "e.g., Corellia, Coruscant" });
 const ageIn = makeInput(idGrid, "editProfileAge", "Age", chars.age || "", { placeholder: "e.g., 28" });
 const heightIn = makeInput(idGrid, "editProfileHeight", "Height", chars.height || "", { placeholder: "e.g., 5'10\"" });
 const weightIn = makeInput(idGrid, "editProfileWeight", "Weight", chars.weight || "", { placeholder: "e.g., 165 lb" });
 const eyesIn = makeInput(idGrid, "editProfileEyes", "Eyes", chars.eyes || "", { placeholder: "Eye color" });
 const skinIn = makeInput(idGrid, "editProfileSkin", "Skin", chars.skin || "", { placeholder: "Skin tone" });
 const hairIn = makeInput(idGrid, "editProfileHair", "Hair", chars.hair || "", { placeholder: "Hair color/style" });
 const appIn = makeInput(idGrid, "editProfileAppearance", "Appearance", chars.appearance || "", { multiline: true, wide: true, rows: 2, placeholder: "Distinguishing marks, attire, posture..." });
 const persIn = makeInput(idGrid, "editProfilePersonality", "Personality Traits", chars.personalityTraits || "", { multiline: true, wide: true, rows: 2, placeholder: "Mannerisms, habits, outlook..." });
 const idealsIn = makeInput(idGrid, "editProfileIdeals", "Ideals", chars.ideals || "", { multiline: true, wide: true, rows: 2, placeholder: "Core principles and beliefs..." });
 const bondsIn = makeInput(idGrid, "editProfileBonds", "Bonds", chars.bonds || "", { multiline: true, wide: true, rows: 2, placeholder: "Allies, loyalties, debts..." });
 const flawsIn = makeInput(idGrid, "editProfileFlaws", "Flaws", chars.flaws || "", { multiline: true, wide: true, rows: 2, placeholder: "Weaknesses, vices, blind spots..." });
 const backIn = makeInput(idGrid, "editProfileBackstory", "Backstory", chars.backstory || "", { multiline: true, wide: true, rows: 3, placeholder: "History and background story..." });
 const notesIn = makeInput(idGrid, "editProfileNotes", "Notes", prof.notes || "", { multiline: true, wide: true, rows: 3, placeholder: "Session notes, contacts, reminders..." });

 const heritageParent = prof.speciesHalfHumanParent || prof.choices?.halfHumanParent || "";
 const applyProfileSpeciesFlavor = () => {
 if (!prof.species || typeof resolveSpeciesFlavor !== "function" || typeof buildSpeciesPhysicalPlaceholders !== "function") {
  flavorDetails.hidden = true;
  return;
 }
 const flavor = resolveSpeciesFlavor(prof.species, heritageParent);
 if (!flavor) {
  flavorDetails.hidden = true;
  return;
 }
 const phs = buildSpeciesPhysicalPlaceholders(flavor);
 heightIn.placeholder = phs.height;
 weightIn.placeholder = phs.weight;
 eyesIn.placeholder = phs.eyes;
 skinIn.placeholder = phs.skin;
 hairIn.placeholder = phs.hair;
 if (flavor.distinctions) appIn.placeholder = phs.appearance;
 flavorSum.textContent = (flavor.heritageName
  ? (flavor.name + " (" + flavor.heritageName + ")")
  : flavor.name) + " physical & name suggestions";
 if (typeof renderSpeciesFlavorSuggestions === "function") {
  const rendered = renderSpeciesFlavorSuggestions(flavorWrap, {
  speciesName: prof.species,
  heritageParent,
  onPickName: (picked, role) => {
   nameIn.value = typeof applySpeciesNameChip === "function"
   ? applySpeciesNameChip(nameIn.value, picked, role)
   : picked;
  },
  onRollHeightWeight: rolled => {
   heightIn.value = rolled.height;
   weightIn.value = rolled.weight;
  }
  });
  flavorDetails.hidden = !rendered;
 }
 };
 if (prof.species) {
 if (typeof SW5E_SPECIES_FLAVOR !== "undefined") {
  applyProfileSpeciesFlavor();
 } else if (typeof loadLazyScript === "function") {
  loadLazyScript("catalogs/species-flavor.js").then(() => {
  if (dialog.open) applyProfileSpeciesFlavor();
  }).catch(() => {});
 }
 }

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 dialog.close();
 const clean = el => String(el?.value || "").trim();
 const nextName = clean(nameIn) || prof.name || "Character";
 const fieldMap = {
  alignment: clean(alignIn),
  gender: clean(genderIn),
  placeOfBirth: clean(pobIn),
  age: clean(ageIn),
  height: clean(heightIn),
  weight: clean(weightIn),
  eyes: clean(eyesIn),
  skin: clean(skinIn),
  hair: clean(hairIn),
  appearance: clean(appIn),
  personalityTraits: clean(persIn),
  ideals: clean(idealsIn),
  bonds: clean(bondsIn),
  flaws: clean(flawsIn),
  backstory: clean(backIn)
 };
 const nextNotes = clean(notesIn);
 update("Updated character profile", (nextSess, nextProf) => {
  nextProf.name = nextName;
  nextProf.characteristics = typeof normalizeCharacteristics === "function"
  ? normalizeCharacteristics(nextProf.characteristics)
  : { ...(nextProf.characteristics || {}) };
  for (const [k, v] of Object.entries(fieldMap)) {
  if (v) nextProf.characteristics[k] = v;
  else delete nextProf.characteristics[k];
  }
  nextProf.notes = nextNotes;
 });
 if (typeof onSave === "function") onSave();
 });
 dialog.showModal();
 nameIn.focus();
}

function openEditProficienciesModal(kind, trigger = null) {
 if (!app?.character?.profile) return;
 const isLang = kind === "languages";
 const isTool = kind === "tools";
 if (!isLang && !isTool && typeof SW5E_EQUIPMENT === "undefined" && typeof ensureLazyCatalogs === "function") {
 return ensureLazyCatalogs(["equipment"]).then(() => openEditProficienciesModal(kind, trigger));
 }
 const { profile } = app.character;
 const title = isLang ? "Edit Languages" : isTool ? "Edit Tool Proficiencies" : "Edit Weapon & Armor Proficiencies";
 const { dialog, form, body, confirm } = createModalFrame(title, trigger, { size: "reading" });
 confirm.textContent = "Save changes";

 const isWeaponArmorStr = s => typeof classifyCustomProficiency === "function" ? classifyCustomProficiency(s) !== "tool" : /armor|shield|blaster|vibro|lightweapon|saber|sword|pistol|rifle|axe|spear|whip|weapon/i.test(String(s || ""));
 const otherCustomProfs = isLang ? [] : (profile.customProficiencies || []).filter(cp => isTool ? isWeaponArmorStr(cp) : !isWeaponArmorStr(cp));
 let customList = isLang
 ? [...(profile.customLanguages || [])]
 : (profile.customProficiencies || []).filter(cp => isTool ? !isWeaponArmorStr(cp) : isWeaponArmorStr(cp));

 const intro = appendText(body, "p", isLang
 ? "Add or remove custom and bonus languages. Species and background choice slots can also be changed directly in their cards."
 : isTool
  ? "Add or remove custom and bonus tool proficiencies. Changes update your character sheet immediately."
  : "Add or remove custom weapon and armor proficiencies. Changes update weapon and armor proficiency calculations live.");
 intro.className = "muted";

 const pillsWrap = appendText(body, "div", "");
 pillsWrap.className = "directChips";

 const pickerHost = appendText(body, "div", "");
 const getPickerOpts = () => {
 if (isLang) {
  if (typeof resolveSelectableLanguages === "function") {
  const baseProfile = { ...profile, customLanguages: [] };
  return resolveSelectableLanguages(baseProfile, app.character.session, [], {
   includeRuleLanguages: true,
   extraKnown: customList,
   sort: true
  });
  }
  return [...new Set([
  ...(typeof SW5E_LANGUAGES !== "undefined" ? SW5E_LANGUAGES : []),
  ...(typeof SW5E_LANGUAGE_RULES !== "undefined" ? Object.keys(SW5E_LANGUAGE_RULES) : [])
  ])].sort();
 }
 if (isTool) {
  return typeof SW5E_ALL_TOOLS !== "undefined" ? [...SW5E_ALL_TOOLS].sort() : [];
 }
 const catNames = [
  "Light armor", "Medium armor", "Heavy armor", "Shields", "All armor",
  "Simple blasters", "Martial blasters", "All blasters",
  "Simple vibroweapons", "Martial vibroweapons", "All vibroweapons",
  "Simple lightweapons", "Martial lightweapons", "All lightweapons"
 ];
 const weaponNames = (typeof SW5E_EQUIPMENT !== "undefined" ? SW5E_EQUIPMENT : [])
  .filter(e => e.category === "Weapon")
  .map(e => e.name)
  .sort();
 return [...catNames, ...weaponNames];
 };

 const renderPicker = () => {
 pickerHost.replaceChildren();
 const pickerOpts = getPickerOpts();
 if (!pickerOpts.length) return;
 const picker = createSearchablePicker({
  options: pickerOpts,
  value: "",
  selectLabel: "Add",
  placeholder: isLang ? "Search SW5e languages to add" : isTool ? "Search tools & kits to add" : "Search weapon or armor proficiencies to add",
  onSelect: val => addEntry(val),
  getCategory: isTool
  ? (opt => typeof categoryForGrantKind === "function" ? categoryForGrantKind("allTools", opt) : "")
  : (!isLang ? (opt => typeof itemRule === "function" && itemRule(opt) ? humanizeEnum(itemRule(opt).classification || "Weapon") : "Category") : null),
  getPreview: opt => {
  if (isLang) return typeof previewForGrantKind === "function" ? previewForGrantKind("languages", opt) : "";
  if (isTool) return typeof previewForGrantKind === "function" ? previewForGrantKind("allTools", opt) : "";
  const catRule = typeof SW5E_PROFICIENCY_CATEGORY_RULES !== "undefined"
   ? SW5E_PROFICIENCY_CATEGORY_RULES[Object.keys(SW5E_PROFICIENCY_CATEGORY_RULES).find(k => normalizeName(k) === normalizeName(opt))]
   : "";
  return catRule || (typeof previewForChoiceKind === "function" ? previewForChoiceKind("weapon", opt) : "");
  }
 });
 pickerHost.append(picker.element);
 };

 const syncPills = () => {
 pillsWrap.replaceChildren();
 if (!customList.length) {
  appendText(pillsWrap, "span", "No custom entries added yet.").className = "muted";
 } else {
  for (const val of customList) {
  const btn = appendText(pillsWrap, "button", val + " ×");
  btn.type = "button";
  btn.className = "pickerChip";
  btn.setAttribute("aria-pressed", "true");
  btn.setAttribute("aria-label", "Remove " + val);
  btn.addEventListener("click", () => {
   customList = customList.filter(x => normalizeName(x) !== normalizeName(val));
   syncPills();
  });
  }
 }
 if (isLang) renderPicker();
 };

 const addEntry = val => {
 const clean = String(val || "").trim();
 if (!clean) return;
 if (!customList.some(x => normalizeName(x) === normalizeName(clean))) {
  customList.push(clean);
  syncPills();
 }
 };

 syncPills();
 if (!isLang) renderPicker();

 const customRow = appendText(body, "div", "");
 customRow.className = "row wrap";
 customRow.style.marginTop = "8px";
 const customIn = document.createElement("input");
 customIn.type = "text";
 customIn.placeholder = isLang ? "Or type a custom language" : isTool ? "Or type a custom tool" : "Or type a custom proficiency";
 customIn.setAttribute("aria-label", customIn.placeholder);
 customIn.style.flex = "1 1 180px";
 const customAddBtn = appendText(customRow, "button", "Add custom");
 customAddBtn.type = "button";
 customAddBtn.addEventListener("click", () => {
 addEntry(customIn.value);
 customIn.value = "";
 });
 customRow.prepend(customIn);

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 dialog.close();
 update("Updated " + (isLang ? "languages" : isTool ? "tool proficiencies" : "weapon & armor proficiencies"), (nextSess, nextProf) => {
  if (isLang) {
  nextProf.customLanguages = [...customList];
  } else {
  nextProf.customProficiencies = [...otherCustomProfs, ...customList];
  }
 });
 });
 dialog.showModal();
}

function _attachRespecFooterHint(confirmBtn, hintId) {
 return attachInlineDisabledHint(confirmBtn, hintId, { before: confirmBtn });
}

function openChangeSpeciesModal(trigger = null) {
 if (!app.character?.profile || !app.character?.session || app.character.profile.isStatblock) return;
 if (typeof SW5E_SPECIES === "undefined" && typeof ensureLazyCatalogs === "function") {
 return ensureLazyCatalogs(["species"]).then(() => openChangeSpeciesModal(trigger));
 }
 const { profile, session } = app.character;
 const allSpecies = (typeof SW5E_SPECIES !== "undefined" && Array.isArray(SW5E_SPECIES))
 ? [...SW5E_SPECIES].sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")))
 : [];
 if (!allSpecies.length) return;

 const oldSp = typeof speciesRecord === "function" ? speciesRecord(profile.species) : null;
 const oldParent = String(profile.speciesHalfHumanParent || profile.choices?.halfHumanParent || "").trim();
 const prevAsiTracked = (profile.speciesAsi && typeof profile.speciesAsi === "object" && Object.keys(profile.speciesAsi).length)
 ? { ...profile.speciesAsi }
 : (typeof inferFixedSpeciesAsi === "function" ? inferFixedSpeciesAsi(oldSp, oldParent) : null);

 let pickedSpecies = oldSp?.name || allSpecies[0].name;
 let pickedParent = oldParent;
 let pickedSize = session.sizeOverride || "";
 let reallocateAsi = true;
 let asiOptionIndex = 0;
 let asiPicks = {};

 const { dialog, form, body, confirm } = createModalFrame("Change species", trigger, { size: "catalog" });
 dialog.id = "changeSpeciesModal";
 confirm.textContent = "Apply species";
 const setSpeciesHint = _attachRespecFooterHint(confirm, "speciesRespecHint");

 const intro = appendText(body, "p", "Click any species name to preview its traits and ability increases, then click Select. Stale species choices and active effects from the previous species are cleaned up automatically.");
 intro.className = "muted";

 const speciesPickerHost = appendText(body, "div", "");
 speciesPickerHost.className = "respecSection";
 const spLabel = appendText(speciesPickerHost, "h3", "Species");
 spLabel.className = "respecSectionTitle";

 const configHost = appendText(body, "div", "");
 configHost.id = "speciesRespecConfig";
 configHost.className = "respecConfig";

 const formatSpeciesPreview = name => {
 const sp = typeof speciesRecord === "function" ? speciesRecord(name) : null;
 if (!sp) return "";
 const lines = [];
 const meta = [sp.size || "Medium", (sp.speed || 30) + " ft. walk", sp.source || ""].filter(Boolean);
 lines.push("**" + meta.join(" · ") + "**");
 const asiTxt = typeof formatSpeciesAsiSpecSummary === "function" ? formatSpeciesAsiSpecSummary(sp, "") : "";
 if (asiTxt) lines.push("**Ability Score Increases:** " + asiTxt);
 if (sp.languagesText) lines.push("**Languages:** " + sp.languagesText);
 const traitNames = (sp.traits || []).map(t => t.name).filter(n => n && !/^languages$/i.test(n));
 if (traitNames.length) lines.push("**Traits:** " + traitNames.join(", "));
 return lines.join("\n\n");
 };

 const spPicker = createSearchablePicker({
 options: allSpecies.map(s => s.name),
 value: pickedSpecies,
 placeholder: "Search species by name or source...",
 getCategory: name => (typeof speciesRecord === "function" ? speciesRecord(name)?.source : "") || "",
 getPreview: formatSpeciesPreview,
 selectLabel: "Select",
 selectedLabel: "Selected",
 onSelect: name => {
  if (!name) return;
  const changed = normalizeName(name) !== normalizeName(pickedSpecies);
  pickedSpecies = name;
  if (changed) {
  const nextSp = typeof speciesRecord === "function" ? speciesRecord(name) : null;
  if (!hasHalfHumanHeritageSpec(nextSp)) pickedParent = "";
  pickedSize = "";
  asiOptionIndex = 0;
  asiPicks = {};
  }
  renderConfig();
 }
 });
 spPicker.element.dataset.picker = "species";
 speciesPickerHost.append(spPicker.element);

 const renderConfig = () => {
 configHost.replaceChildren();
 const sp = typeof speciesRecord === "function" ? speciesRecord(pickedSpecies) : null;
 if (!sp) {
  confirm.disabled = true;
  setSpeciesHint("Select a species first");
  return;
 }

 const isHeritage = typeof hasHalfHumanHeritageSpec === "function" && hasHalfHumanHeritageSpec(sp);
 const hh = isHeritage && typeof resolveHalfHumanHeritageSpec === "function"
  ? resolveHalfHumanHeritageSpec(sp, pickedParent)
  : null;

 if (isHeritage) {
  const hhSec = appendText(configHost, "div", "");
  hhSec.className = "respecSection";
  appendText(hhSec, "h3", "Non-human heritage").className = "respecSectionTitle";
  const hhHint = appendText(hhSec, "p", hh?.parentKey
  ? ("Selected heritage: " + hh.parentKey + (hh.inheritedTraitLabel ? " · Inherited trait: " + hh.inheritedTraitLabel : ""))
  : "Choose the non-human parent species to inherit its speed, languages, trait, and ability score increase options.");
  hhHint.className = "muted";

  const parentKeys = Object.keys(sp.halfHumanTableEntries || {}).sort((a, b) => a.localeCompare(b));
  const hhPicker = createSearchablePicker({
  options: parentKeys,
  value: hh?.parentKey || "",
  placeholder: "Search parent species...",
  getPreview: pKey => {
   const rec = typeof resolveHalfHumanHeritageSpec === "function" ? resolveHalfHumanHeritageSpec(sp, pKey) : null;
   if (!rec) return "";
   const lines = [];
   if (rec.inheritedTraitLabel) lines.push("**Inherited trait:** " + rec.inheritedTraitLabel);
   lines.push("**Speed:** " + rec.speed + " ft. · **Size:** " + rec.sizeOptions.join(" or "));
   if (rec.languages?.length) lines.push("**Languages:** " + rec.languages.join(", "));
   const asiSum = typeof formatSpeciesAsiSpecSummary === "function" ? formatSpeciesAsiSpecSummary(sp, pKey) : "";
   if (asiSum) lines.push("**ASI options:** " + asiSum);
   return lines.join("\n\n");
  },
  selectLabel: "Select",
  selectedLabel: "Selected",
  onSelect: pKey => {
   if (normalizeName(pKey) !== normalizeName(pickedParent)) {
   pickedParent = pKey;
   pickedSize = "";
   asiOptionIndex = 0;
   asiPicks = {};
   }
   renderConfig();
  }
  });
  hhPicker.element.dataset.picker = "halfHumanParent";
  hhSec.append(hhPicker.element);

  if (hh?.parentKey && Array.isArray(hh.sizeOptions) && hh.sizeOptions.length > 1) {
  const szWrap = appendText(hhSec, "div", "");
  szWrap.className = "respecSubRow";
  appendText(szWrap, "strong", "Size choice");
  const curSz = pickedSize && hh.sizeOptions.includes(pickedSize) ? pickedSize : hh.sizeOptions[0];
  pickedSize = curSz;
  const szGroup = createChoiceChipGroup({
   options: hh.sizeOptions,
   selected: [curSz],
   multi: false,
   onToggle: sz => { pickedSize = sz; renderConfig(); }
  });
  szWrap.append(szGroup.element);
  }
 }

 // Species ASI reallocation section
 const asiSec = appendText(configHost, "div", "");
 asiSec.id = "speciesRespecAsiSection";
 asiSec.className = "respecSection";
 const asiToggleRow = appendText(asiSec, "label", "");
 asiToggleRow.className = "respecToggleRow";
 const asiCheck = document.createElement("input");
 asiCheck.type = "checkbox";
 asiCheck.id = "respecSpeciesAsiToggle";
 asiCheck.checked = reallocateAsi;
 asiCheck.addEventListener("change", () => {
  reallocateAsi = asiCheck.checked;
  renderConfig();
 });
 asiToggleRow.append(asiCheck, document.createTextNode(" Reallocate species ability score increases"));

 let asiRes = { bonuses: {}, complete: true, remaining: 0, option: null, options: [] };
 if (reallocateAsi) {
  if (prevAsiTracked && Object.keys(prevAsiTracked).length) {
  const prevParts = Object.entries(prevAsiTracked).map(([ab, v]) => ab + " +" + v);
  appendText(asiSec, "p", "Replacing previous species increases: " + prevParts.join(", ") + ".").className = "muted";
  } else {
  appendText(asiSec, "p", "Previous species increases were not tracked separately; applying the new species increases directly to base ability scores.").className = "muted";
  }

  asiRes = typeof resolveSpeciesAsiAllocation === "function"
  ? resolveSpeciesAsiAllocation(sp, { halfHumanParent: pickedParent, optionIndex: asiOptionIndex, picks: asiPicks })
  : { bonuses: {}, complete: true, remaining: 0, option: null, options: [] };

  if (asiRes.options.length > 1) {
  const optWrap = appendText(asiSec, "div", "");
  optWrap.className = "respecSubRow";
  appendText(optWrap, "strong", "Ability score increase pattern");
  const optLabels = asiRes.options.map((o, idx) => ({ idx, label: o.label }));
  if (optLabels.length <= 14) {
   const optGroup = createChoiceChipGroup({
   options: optLabels.map(o => o.label),
   selected: [asiRes.option?.label || optLabels[0].label],
   multi: false,
   onToggle: lbl => {
    const found = optLabels.find(o => o.label === lbl);
    if (found && found.idx !== asiOptionIndex) {
    asiOptionIndex = found.idx;
    asiPicks = {};
    renderConfig();
    }
   }
   });
   optWrap.append(optGroup.element);
  } else {
   const optPicker = createSearchablePicker({
   options: optLabels.map(o => o.label),
   value: asiRes.option?.label || optLabels[0].label,
   placeholder: "Filter ASI pattern...",
   onSelect: lbl => {
    const found = optLabels.find(o => o.label === lbl);
    if (found && found.idx !== asiOptionIndex) {
    asiOptionIndex = found.idx;
    asiPicks = {};
    renderConfig();
    }
   }
   });
   optWrap.append(optPicker.element);
  }
  }

  if (asiRes.option) {
  const takenByOther = slotId => {
   const used = new Set();
   for (const sl of asiRes.option.slots) {
   if (sl.id === slotId) continue;
   if (sl.fixed && sl.ability) used.add(sl.ability);
   else if (asiPicks[sl.id]) used.add(asiPicks[sl.id]);
   }
   return used;
  };
  for (const sl of asiRes.option.slots) {
   const slWrap = appendText(asiSec, "div", "");
   slWrap.className = "respecSubRow";
   if (sl.fixed) {
   appendText(slWrap, "span", "Fixed: " + sl.label).className = "muted";
   } else {
   appendText(slWrap, "strong", sl.label);
   const used = takenByOther(sl.id);
   const grp = createChoiceChipGroup({
    options: sl.options,
    selected: asiPicks[sl.id] ? [asiPicks[sl.id]] : [],
    multi: false,
    isDisabled: ab => used.has(ab) ? "Already selected for another species ability increase" : false,
    onToggle: ab => {
    asiPicks = { ...asiPicks, [sl.id]: asiPicks[sl.id] === ab ? "" : ab };
    renderConfig();
    }
   });
   grp.element.dataset.asiSlot = sl.id;
   slWrap.append(grp.element);
   }
  }
  }

  // Live base score preview
  const grid = appendText(asiSec, "div", "");
  grid.className = "respecScoreGrid";
  const prevMap = prevAsiTracked || {};
  const baseMap = profile.baseScores || profile.scores || {};
  for (const ab of abilities) {
  const cur = Number.isFinite(Number(baseMap[ab])) ? Number(baseMap[ab]) : 10;
  const delta = (asiRes.bonuses[ab] || 0) - (prevMap[ab] || 0);
  const nextVal = clamp(cur + delta, 1, 30);
  const cell = appendText(grid, "div", "");
  cell.className = "respecScoreCell" + (delta !== 0 ? " is-changed" : "");
  appendText(cell, "span", ab).className = "respecScoreName";
  const valStr = delta === 0
   ? String(cur)
   : (cur + " → " + nextVal + " (" + (delta > 0 ? "+" + delta : "\u2212" + Math.abs(delta)) + ")");
  appendText(cell, "strong", valStr).className = "respecScoreVal";
  }
 }

 const needsHeritage = isHeritage && !hh?.parentKey;
 const needsAsi = reallocateAsi && !asiRes.complete;
 confirm.disabled = Boolean(needsHeritage || needsAsi);
 if (needsHeritage) {
  setSpeciesHint("Select a non-human parent species first");
 } else if (needsAsi) {
  setSpeciesHint("Assign all remaining species ability score increases");
 } else {
  setSpeciesHint("");
 }
 };

 renderConfig();

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 const sp = typeof speciesRecord === "function" ? speciesRecord(pickedSpecies) : null;
 if (!sp) return;
 const asiRes = reallocateAsi && typeof resolveSpeciesAsiAllocation === "function"
  ? resolveSpeciesAsiAllocation(sp, { halfHumanParent: pickedParent, optionIndex: asiOptionIndex, picks: asiPicks })
  : null;
 if (hasHalfHumanHeritageSpec(sp) && !pickedParent) return;
 if (reallocateAsi && asiRes && !asiRes.complete) return;

 const label = hasHalfHumanHeritageSpec(sp) && pickedParent
  ? ("Changed species to " + sp.name + " (" + pickedParent + ")")
  : ("Changed species to " + sp.name);
 dialog.close();
 update(label, (next, prof) => {
  applySpeciesRespec(prof, next, {
  speciesName: sp.name,
  halfHumanParent: pickedParent,
  halfHumanSize: pickedSize,
  reallocateAsi,
  removePreviousAsi: prevAsiTracked || {},
  newAsi: asiRes ? asiRes.bonuses : null
  });
 });
 });

 dialog.showModal();
}

function openChangeBackgroundModal(trigger = null) {
 if (!app.character?.profile || !app.character?.session || app.character.profile.isStatblock) return;
 if (typeof SW5E_BACKGROUNDS === "undefined" && typeof ensureLazyCatalogs === "function") {
 return ensureLazyCatalogs(["backgrounds"]).then(() => openChangeBackgroundModal(trigger));
 }
 const { profile, session } = app.character;
 const allBgs = (typeof SW5E_BACKGROUNDS !== "undefined" && Array.isArray(SW5E_BACKGROUNDS))
 ? [...SW5E_BACKGROUNDS].sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")))
 : [];
 if (!allBgs.length) return;

 const prevBgName = String(profile.background || "").trim();
 const prevBgFeats = (session.feats || []).filter(f => {
 const src = String(f?.source || "");
 return (prevBgName && normalizeName(src) === normalizeName(prevBgName)) || /background/i.test(src);
 });

 let pickedBg = prevBgName && allBgs.some(b => normalizeName(b.name) === normalizeName(prevBgName))
 ? allBgs.find(b => normalizeName(b.name) === normalizeName(prevBgName)).name
 : allBgs[0].name;
 let replaceBackgroundFeat = prevBgFeats.length > 0;
 let pickedFeat = "";

 const { dialog, form, body, confirm } = createModalFrame("Change background", trigger, { size: "catalog" });
 dialog.id = "changeBackgroundModal";
 confirm.textContent = "Apply background";
 const setBgHint = _attachRespecFooterHint(confirm, "backgroundRespecHint");

 const intro = appendText(body, "p", "Click any background name to preview its feature, proficiencies, and feat options, then click Select. Switching backgrounds updates the background feature and clears old background tool/language picks.");
 intro.className = "muted";

 const bgPickerHost = appendText(body, "div", "");
 bgPickerHost.className = "respecSection";
 appendText(bgPickerHost, "h3", "Background").className = "respecSectionTitle";

 const configHost = appendText(body, "div", "");
 configHost.id = "backgroundRespecConfig";
 configHost.className = "respecConfig";

 const formatBgPreview = name => {
 const bg = typeof backgroundRecord === "function" ? backgroundRecord(name) : null;
 if (!bg) return "";
 const lines = [];
 if (bg.source) lines.push("**" + bg.source + "**");
 if (bg.featureName) lines.push("**Feature — " + bg.featureName + ":** " + (bg.featureText || ""));
 if (bg.skillProficiencies) lines.push("**Skills:** " + bg.skillProficiencies);
 if (bg.toolProficiencies) lines.push("**Tools:** " + bg.toolProficiencies);
 if (bg.languages) lines.push("**Languages:** " + bg.languages);
 const fNames = (bg.featOptions || bg.feats || []).map(x => typeof x === "string" ? x : x.name).filter(Boolean);
 if (fNames.length) lines.push("**Background Feats:** " + fNames.join(", "));
 return lines.join("\n\n");
 };

 const bgPicker = createSearchablePicker({
 options: allBgs.map(b => b.name),
 value: pickedBg,
 placeholder: "Search backgrounds by name or source...",
 getCategory: name => (typeof backgroundRecord === "function" ? backgroundRecord(name)?.source : "") || "",
 getPreview: formatBgPreview,
 selectLabel: "Select",
 selectedLabel: "Selected",
 onSelect: name => {
  if (!name) return;
  if (normalizeName(name) !== normalizeName(pickedBg)) {
  pickedBg = name;
  pickedFeat = "";
  }
  renderConfig();
 }
 });
 bgPicker.element.dataset.picker = "background";
 bgPickerHost.append(bgPicker.element);

 const renderConfig = () => {
 configHost.replaceChildren();
 const bg = typeof backgroundRecord === "function" ? backgroundRecord(pickedBg) : null;
 if (!bg) {
  confirm.disabled = true;
  setBgHint("Select a background first");
  return;
 }
 confirm.disabled = false;
 setBgHint("");

 // Feature & choiceSpecs summary
 const featCard = appendText(configHost, "div", "");
 featCard.className = "respecSection";
 appendText(featCard, "h3", bg.name + (bg.featureName ? " · " + bg.featureName : "")).className = "respecSectionTitle";
 if (bg.featureText) {
  const featWrap = appendText(featCard, "div", "");
  featWrap.className = "muted";
  if (typeof renderFormattedRuleText === "function") {
  renderFormattedRuleText(featWrap, bg.featureText);
  } else {
  appendText(featWrap, "p", bg.featureText);
  }
 }
 const specs = typeof backgroundChoiceSpecs === "function" ? backgroundChoiceSpecs(bg) : [];
 if (specs.length) {
  const specSummary = specs.map(s => String(s.label || s.category).replace(/^.*?—\s*/, "") + " (" + s.count + ")").join(" · ");
  appendText(featCard, "p", "Background proficiency choices to pick after applying: " + specSummary + ".").className = "muted";
 }

 // Background feat prompt
 const bgFeatSec = appendText(configHost, "div", "");
 bgFeatSec.id = "backgroundRespecFeatSection";
 bgFeatSec.className = "respecSection";
 appendText(bgFeatSec, "h3", "Background feat").className = "respecSectionTitle";

 if (prevBgFeats.length) {
  const repRow = appendText(bgFeatSec, "label", "");
  repRow.className = "respecToggleRow";
  const repChk = document.createElement("input");
  repChk.type = "checkbox";
  repChk.id = "respecReplaceBgFeat";
  repChk.checked = replaceBackgroundFeat;
  repChk.addEventListener("change", () => {
  replaceBackgroundFeat = repChk.checked;
  renderConfig();
  });
  repRow.append(repChk, document.createTextNode(" Replace previous background feat (" + prevBgFeats.map(f => f.name).join(", ") + ")"));
 }

 const rawFeatList = (bg.featOptions || bg.feats || [])
  .map(x => typeof x === "string" ? x : x.name)
  .filter(Boolean);
 if (rawFeatList.length) {
  appendText(bgFeatSec, "p", "Optional: pick a starting feat from " + bg.name + " now, or leave unselected to pick later from Setup Audit.").className = "muted";
  const existingNonBg = new Set(
  (session.feats || [])
   .filter(f => !(replaceBackgroundFeat && prevBgFeats.includes(f)))
   .map(f => normalizeName(f.name))
  );
  const featGroup = createChoiceChipGroup({
  options: rawFeatList,
  selected: pickedFeat ? [pickedFeat] : [],
  multi: false,
  getPreview: fn => {
   const fr = typeof featRule === "function" ? featRule(fn) : null;
   if (!fr) return "";
   return (fr.prerequisite ? ("**Prerequisite:** " + fr.prerequisite + "\n\n") : "") + (fr.description || "");
  },
  isDisabled: fn => {
   const fr = typeof featRule === "function" ? featRule(fn) : null;
   if (fr && !fr.repeatable && existingNonBg.has(normalizeName(fr.name))) return "Already owned";
   if (fr && typeof checkFeatPrerequisite === "function") {
   const pr = checkFeatPrerequisite(profile, session, fr);
   if (!pr.met) return pr.reason || fr.prerequisite || "Prerequisite not met";
   }
   return false;
  },
  onToggle: fn => {
   pickedFeat = normalizeName(pickedFeat) === normalizeName(fn) ? "" : fn;
   renderConfig();
  }
  });
  featGroup.element.dataset.picker = "backgroundFeat";
  bgFeatSec.append(featGroup.element);
 }
 };

 renderConfig();

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 const bg = typeof backgroundRecord === "function" ? backgroundRecord(pickedBg) : null;
 if (!bg) return;
 const chosenFeat = pickedFeat;
 dialog.close();
 update("Changed background to " + bg.name, (next, prof) => {
  applyBackgroundRespec(prof, next, {
  backgroundName: bg.name,
  replaceBackgroundFeat,
  newBackgroundFeat: chosenFeat
  });
 });
 });

 dialog.showModal();
}

function openEditClassesModal(trigger = null) {
 if (!app?.character || app.character.profile?.isStatblock) return;
 if (typeof SW5E_CLASSES === "undefined" && typeof ensureLazyCatalogs === "function") {
  return ensureLazyCatalogs(["classes"]).then(() => openEditClassesModal(trigger));
 }
 const { profile, session } = app.character;
 const initialClasses = (typeof characterClasses === "function" ? characterClasses(profile, session) : []).map(c => ({
 name: c.name,
 levels: Math.max(1, Number(c.levels) || 1),
 archetype: c.archetype || "",
 hitDie: Number(c.hitDie || c.record?.hitDie) || 8,
 isStarting: Boolean(c.isStarting)
 }));
 if (!initialClasses.length) return;

 const draftClasses = initialClasses.map(c => ({ ...c }));
 let recalculateHp = true;
 let showAddPicker = false;
 let showSwapSinglePicker = false;

 const allClasses = (typeof SW5E_CLASSES !== "undefined" && Array.isArray(SW5E_CLASSES) ? SW5E_CLASSES : [])
 .slice()
 .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));

 const _formatClassPreview = (clsName) => {
 const rec = typeof classRecord === "function" ? classRecord(clsName) : null;
 if (!rec) return "";
 const lines = [
  "Hit Die: d" + (rec.hitDie || 8),
  rec.savingThrows?.length ? ("Starting Saves: " + rec.savingThrows.join(", ")) : "",
  rec.multiclassPrerequisites?.length && typeof formatMulticlassPrerequisites === "function"
  ? ("Multiclass Prerequisite: " + formatMulticlassPrerequisites(rec))
  : "",
  rec.multiclassProficiencies?.length ? ("Multiclass Proficiencies: " + rec.multiclassProficiencies.join(", ")) : "",
  rec.summary || ""
 ].filter(Boolean);
 return lines.join("\n");
 };

 const _isChanged = () => {
 if (draftClasses.length !== initialClasses.length) return true;
 for (let i = 0; i < draftClasses.length; i++) {
  const a = draftClasses[i];
  const b = initialClasses[i];
  if (normalizeName(a.name) !== normalizeName(b.name) || a.levels !== b.levels || Boolean(a.isStarting) !== Boolean(b.isStarting)) {
  return true;
  }
 }
 return false;
 };

 const _formatHdSummary = (clsList) => {
 const map = new Map();
 for (const c of clsList) {
  const rec = typeof classRecord === "function" ? classRecord(c.name) : null;
  const hd = Number(c.hitDie || rec?.hitDie) || 8;
  map.set(hd, (map.get(hd) || 0) + (Number(c.levels) || 1));
 }
 return [...map.entries()].sort((a, b) => b[0] - a[0]).map(([hd, n]) => n + "d" + hd).join(" + ");
 };

 const { dialog, form, body, confirm } = createModalFrame("Edit Classes & Multiclass", trigger, { size: "reading" });
 dialog.id = "editClassesModal";
 const setClassesHint = _attachRespecFooterHint(confirm, "editClassesHint");
 confirm.textContent = "Apply class changes";

 const contentHost = appendText(body, "div", "");
 contentHost.className = "respecConfig";

 const renderModalBody = () => {
 contentHost.replaceChildren();
 const totalLvl = draftClasses.reduce((s, c) => s + c.levels, 0);

 // 1. Active classes section
 const activeSec = appendText(contentHost, "section", "");
 activeSec.className = "respecSection";
 const activeHead = appendText(activeSec, "div", "");
 activeHead.className = "respecHeaderGroup";
 appendText(activeHead, "h3", "Classes").className = "respecSectionTitle";
 appendText(activeHead, "span", "Total Level " + totalLvl + " / 20").className = "muted";

 const rowsWrap = appendText(activeSec, "div", "");
 rowsWrap.className = "respecClassList";

 for (let i = 0; i < draftClasses.length; i++) {
  const c = draftClasses[i];
  const row = appendText(rowsWrap, "div", "");
  row.className = "respecClassRow";
  row.dataset.className = c.name;

  const info = appendText(row, "div", "");
  info.className = "respecClassInfo";
  const titleLine = appendText(info, "div", "");
  titleLine.className = "respecClassTitleLine";
  appendText(titleLine, "strong", c.name);
  appendText(titleLine, "span", "d" + (c.hitDie || 8)).className = "muted";
  if (c.isStarting) {
  appendText(titleLine, "span", "Starting").className = "respecStartingPill";
  } else {
  appendText(titleLine, "span", "Multiclass").className = "muted";
  }
  if (c.archetype) {
  const unlockLvl = typeof archetypeUnlockLevel === "function" ? archetypeUnlockLevel(c.name) : 3;
  const archMsg = c.levels < unlockLvl ? (c.archetype + " (will clear below L" + unlockLvl + ")") : c.archetype;
  appendText(info, "div", archMsg).className = "muted respecClassSub";
  }

  const controls = appendText(row, "div", "");
  controls.className = "respecClassControls";

  const stepper = appendText(controls, "div", "");
  stepper.className = "respecLevelStepper";
  const decBtn = appendText(stepper, "button", "−");
  decBtn.type = "button";
  decBtn.setAttribute("aria-label", "Decrease " + c.name + " level");
  decBtn.dataset.levelDec = c.name;
  decBtn.disabled = c.levels <= 1;
  decBtn.addEventListener("click", () => {
  if (c.levels > 1) {
   c.levels -= 1;
   renderModalBody();
  }
  });

  const lvlVal = appendText(stepper, "span", "L" + c.levels);
  lvlVal.className = "respecLevelReadout";

  const incBtn = appendText(stepper, "button", "+");
  incBtn.type = "button";
  incBtn.setAttribute("aria-label", "Increase " + c.name + " level");
  incBtn.dataset.levelInc = c.name;
  incBtn.disabled = totalLvl >= 20;
  incBtn.addEventListener("click", () => {
  if (totalLvl < 20) {
   c.levels += 1;
   renderModalBody();
  }
  });

  if (draftClasses.length > 1) {
  if (!c.isStarting) {
   const startBtn = appendText(controls, "button", "Make starting");
   startBtn.type = "button";
   startBtn.dataset.makeStarting = c.name;
   startBtn.addEventListener("click", () => {
   for (const entry of draftClasses) entry.isStarting = false;
   c.isStarting = true;
   const moved = draftClasses.splice(i, 1)[0];
   draftClasses.unshift(moved);
   renderModalBody();
   });
  }
  const remBtn = appendText(controls, "button", "Remove");
  remBtn.type = "button";
  remBtn.className = "danger";
  remBtn.dataset.removeClass = c.name;
  remBtn.addEventListener("click", () => {
   const wasStarting = c.isStarting;
   draftClasses.splice(i, 1);
   if (wasStarting && draftClasses.length) {
   draftClasses[0].isStarting = true;
   }
   renderModalBody();
  });
  } else {
  const swapBtn = appendText(controls, "button", showSwapSinglePicker ? "Cancel swap" : "Swap class");
  swapBtn.type = "button";
  swapBtn.id = "respecSwapSingleClassBtn";
  swapBtn.addEventListener("click", () => {
   showSwapSinglePicker = !showSwapSinglePicker;
   if (showSwapSinglePicker) showAddPicker = false;
   renderModalBody();
  });
  }
 }

 // Inline single-class swap picker (click-to-inspect chips)
 if (draftClasses.length === 1 && showSwapSinglePicker) {
  const swapWrap = appendText(activeSec, "div", "");
  swapWrap.className = "respecSubRow";
  appendText(swapWrap, "p", "Choose a replacement class (existing level " + draftClasses[0].levels + " is preserved; archetype resets if changed).").className = "muted";
  const swapGroup = createChoiceChipGroup({
  options: allClasses.map(c => c.name),
  selected: [draftClasses[0].name],
  multi: false,
  getPreview: _formatClassPreview,
  onToggle: pickedName => {
   const rec = typeof classRecord === "function" ? classRecord(pickedName) : null;
   if (!rec) return;
   if (normalizeName(rec.name) !== normalizeName(draftClasses[0].name)) {
   draftClasses[0] = {
    name: rec.name,
    levels: draftClasses[0].levels,
    archetype: "",
    hitDie: Number(rec.hitDie) || 8,
    isStarting: true
   };
   }
   showSwapSinglePicker = false;
   renderModalBody();
  }
  });
  swapGroup.element.dataset.picker = "swapSingleClass";
  swapWrap.append(swapGroup.element);
 }

 // 2. Add multiclass section
 const ownedNorms = new Set(draftClasses.map(c => normalizeName(c.name)));
 const remainingClasses = allClasses.filter(c => !ownedNorms.has(normalizeName(c.name)));
 if (remainingClasses.length) {
  const addSec = appendText(contentHost, "section", "");
  addSec.className = "respecSection";
  const addHead = appendText(addSec, "div", "");
  addHead.className = "respecHeaderGroup";
  appendText(addHead, "h3", "Multiclass").className = "respecSectionTitle";
  const addToggle = appendText(addHead, "button", showAddPicker ? "Hide class picker" : "+ Add multiclass");
  addToggle.type = "button";
  addToggle.id = "respecAddMulticlassToggle";
  addToggle.disabled = totalLvl >= 20;
  addToggle.addEventListener("click", () => {
  showAddPicker = !showAddPicker;
  if (showAddPicker) showSwapSinglePicker = false;
  renderModalBody();
  });

  if (totalLvl >= 20) {
  appendText(addSec, "p", "Character is at Level 20. Lower a class level above before adding a new multiclass.").className = "muted";
  } else if (showAddPicker) {
  const mcGroup = createChoiceChipGroup({
   options: remainingClasses.map(c => c.name),
   selected: [],
   multi: false,
   getPreview: _formatClassPreview,
   onToggle: pickedName => {
   const rec = typeof classRecord === "function" ? classRecord(pickedName) : null;
   if (!rec || totalLvl >= 20) return;
   draftClasses.push({
    name: rec.name,
    levels: 1,
    archetype: "",
    hitDie: Number(rec.hitDie) || 8,
    isStarting: false
   });
   showAddPicker = false;
   renderModalBody();
   }
  });
  mcGroup.element.dataset.picker = "addMulticlass";
  addSec.append(mcGroup.element);
  }
 }

 // 3. HP Recalculation & Live Build Preview
 const prevSec = appendText(contentHost, "section", "");
 prevSec.className = "respecSection";
 appendText(prevSec, "h3", "Hit Points & Build Preview").className = "respecSectionTitle";

 const hpRow = appendText(prevSec, "label", "");
 hpRow.className = "respecToggleRow";
 const hpChk = document.createElement("input");
 hpChk.type = "checkbox";
 hpChk.id = "respecRecalcHpToggle";
 hpChk.checked = recalculateHp;
 hpChk.addEventListener("change", () => {
  recalculateHp = hpChk.checked;
  renderModalBody();
 });
 hpRow.append(hpChk, document.createTextNode("Recalculate Hit Points from class Hit Dice (max at 1st level, average after)"));

 // Simulate preview on cloned character
 const simProf = structuredClone(profile);
 const simSess = structuredClone(session);
 const simRes = applyClassRespec(simProf, simSess, { classes: draftClasses, recalculateHp });
 const maxHpBefore = typeof hitPointMaximum === "function" ? hitPointMaximum(profile, session) : (Number(profile.hpDice) || 1);
 const maxHpAfter = simRes.ok ? simRes.maxHpAfter : maxHpBefore;
 const prevLevel = Number(profile.level) || 1;
 const hdBefore = _formatHdSummary(initialClasses);
 const hdAfter = _formatHdSummary(draftClasses);
 const startBeforeRec = typeof classRecord === "function" ? classRecord(initialClasses[0]?.name) : null;
 const startAfterRec = typeof classRecord === "function" ? classRecord(draftClasses.find(c => c.isStarting)?.name || draftClasses[0]?.name) : null;
 const savesBefore = (startBeforeRec?.savingThrows || []).join(", ") || "—";
 const savesAfter = (startAfterRec?.savingThrows || []).join(", ") || "—";

 const grid = appendText(prevSec, "div", "");
 grid.className = "respecScoreGrid respecBuildPreviewGrid";
 const addCell = (label, before, after) => {
  const changed = String(before) !== String(after);
  const cell = appendText(grid, "div", "");
  cell.className = "respecScoreCell" + (changed ? " is-changed" : "");
  appendText(cell, "span", label).className = "respecScoreName";
  appendText(cell, "strong", changed ? (before + " → " + after) : String(after)).className = "respecScoreVal";
 };
 addCell("Total Level", "L" + prevLevel, "L" + totalLvl);
 addCell("Max HP", maxHpBefore, maxHpAfter);
 addCell("Hit Dice", hdBefore, hdAfter);
 addCell("Starting Saves", savesBefore, savesAfter);

 // Non-blocking Ch. 6 multiclass prerequisite note when multiclassed
 if (draftClasses.length > 1 && typeof checkClassMulticlassPrerequisite === "function") {
  const unmet = [];
  for (const c of draftClasses) {
  const chk = checkClassMulticlassPrerequisite(profile, session, c.name);
  if (!chk.met) unmet.push(c.name + " (" + chk.unmetText + ")");
  }
  if (unmet.length) {
  appendText(prevSec, "p", "Player's Handbook Ch. 6 note — unmet multiclass prerequisites: " + unmet.join("; ") + ".").className = "muted";
  }
 }

 const changed = _isChanged();
 confirm.disabled = !changed || !simRes.ok;
 if (confirm.disabled) {
  setClassesHint(!changed ? "No class changes to apply" : (simRes.reason || "Invalid class configuration"));
 } else {
  setClassesHint("");
 }
 };

 renderModalBody();

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 if (!_isChanged()) return;
 const snapshotClasses = draftClasses.map(c => ({ ...c }));
 const summary = snapshotClasses.length > 1
  ? snapshotClasses.map(c => c.name + " " + c.levels).join(" / ")
  : (snapshotClasses[0].name + " " + snapshotClasses[0].levels);
 dialog.close();
 update("Updated classes to " + summary, (next, prof) => {
  applyClassRespec(prof, next, { classes: snapshotClasses, recalculateHp });
 });
 });

 dialog.showModal();
}

function openEditSkillsModal(trigger = null) {
 if (!app?.character) return;
 const { profile, session } = app.character;
 const baseTraining = effectiveTraining(profile, { ...session, skillOverrides: {} });
 const draft = { ...(session.skillOverrides || {}) };
 const { dialog, form, body, confirm } = createModalFrame("Edit Skill Proficiencies", trigger, { size: "reading" });
 confirm.textContent = "Save skills";

 appendText(body, "p", "Adjust any skill's proficiency rank (None, ½ Half, P Proficient, E Expertise). Overrides update your Skills tab, passive scores, and math popovers live.").className = "muted";

 const list = appendText(body, "div", "");
 list.className = "profList";

 const skillNames = Object.keys(skills).sort();
 const ranks = [
 [0, "None"],
 [0.5, "½"],
 [1, "P"],
 [2, "E"]
 ];

 const renderRows = () => {
 list.replaceChildren();
 for (const sk of skillNames) {
  const row = appendText(list, "div", "");
  row.className = "profRow skillEditRow";
  const left = appendText(row, "div", "");
  left.className = "skillEditInfo";
  const titleLine = appendText(left, "div", "");
  const linkEl = typeof createRuleLink === "function"
  ? appendText(titleLine, "button", sk)
  : appendText(titleLine, "span", sk);
  if (linkEl.tagName === "BUTTON") {
  linkEl.type = "button";
  linkEl.className = "ruleLink";
  linkEl.addEventListener("click", () => {
   const ruleTxt = (typeof SW5E_SKILL_RULES !== "undefined" && SW5E_SKILL_RULES[sk]) || "";
   showInfo(sk, [["Kind", "Skill"], ["Ability", skills[sk] || ""], ["Source", "Player's Handbook"]], ruleTxt, { push: false, navKey: "skill:" + normalizeName(sk), readOnly: true });
  });
  }
  appendText(titleLine, "small", " (" + skills[sk] + ")").className = "muted";
  const sumTxt = typeof skillSummaryLine === "function" ? skillSummaryLine(sk, { includeAbility: false }) : "";
  if (sumTxt) appendText(left, "span", sumTxt).className = "pickerRowSub";

  const curVal = draft[sk] !== undefined ? draft[sk] : (baseTraining[sk] || 0);
  const grp = appendText(row, "div", "");
  grp.className = "directChips skillRankChips";
  for (const [val, lbl] of ranks) {
  const b = appendText(grp, "button", lbl);
  b.type = "button";
  b.className = "pickerChip";
  b.setAttribute("aria-pressed", String(curVal === val));
  b.setAttribute("aria-label", sk + ": " + (lbl === "None" ? "Not proficient" : lbl === "½" ? "Half proficient" : lbl === "P" ? "Proficient" : "Expertise"));
  b.addEventListener("click", () => {
   if (val === (baseTraining[sk] || 0)) delete draft[sk];
   else draft[sk] = val;
   renderRows();
  });
  }
 }
 };
 renderRows();

 const footer = form.querySelector("footer");
 const resetBtn = appendText(footer, "button", "Reset overrides");
 resetBtn.type = "button";
 resetBtn.className = "danger";
 resetBtn.addEventListener("click", () => {
 for (const k of Object.keys(draft)) delete draft[k];
 renderRows();
 });

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 dialog.close();
 update("Updated skill proficiencies", nextSess => {
  nextSess.skillOverrides = { ...draft };
 });
 });
 dialog.showModal();
}

function parseArchFeatureMeta(rawText, archName) {
 const firstLine = String(rawText || "").replaceAll("\r", "").trim().split("\n")[0] || "";
 const cleanFirst = firstLine.replace(/[*_]/g, "").trim();
 const nums = [];
 if (archName && cleanFirst.toLowerCase().startsWith(archName.toLowerCase() + ":")) {
 const rest = cleanFirst.slice(archName.length + 1);
 for (const m of rest.matchAll(/(\d+)(?:st|nd|rd|th)/gi)) nums.push(Number(m[1]));
 }
 const unlockLevel = nums.length ? nums[0] : 0;
 const badge = nums.length > 1 ? ("Levels " + nums.join(", ")) : nums.length === 1 ? ("Level " + nums[0]) : "";
 return {unlockLevel, badge, body: typeof stripRedundantArchetypeHeader === "function" ? stripRedundantArchetypeHeader(rawText, archName) : String(rawText || "")};
}

function appendOpenFeatureCard(parent, title, badgeText, rulesText, opts = {}) {
 const card = document.createElement("article");
 card.className = "binderFeatureCard" + (opts.extraClass ? " " + opts.extraClass : "");
 const head = document.createElement("div");
 head.className = "binderFeatureHead";
 const titleWrap = document.createElement("div");
 titleWrap.className = "binderFeatureTitleRow";
 appendText(titleWrap, "h4", title).className = "binderFeatureTitle";
 if (badgeText) appendText(titleWrap, "span", badgeText).className = "featureLevel";
 head.append(titleWrap);
 if (opts.actionLabel && typeof opts.onAction === "function") {
 const btn = appendText(head, "button", opts.actionLabel);
 btn.type = "button";
 btn.className = opts.actionClass ? ("binderFeatureActionBtn " + opts.actionClass) : "binderFeatureActionBtn";
 btn.addEventListener("click", ev => opts.onAction(ev.currentTarget));
 }
 card.append(head);
 if (rulesText) {
 const body = document.createElement("div");
 body.className = "binderFeatureBody";
 appendRules(body, rulesText);
 card.append(body);
 }
 parent.append(card);
 return card;
}

function _appendProficiencyLinks(parent, rawText, category, sourceText) {
 const text = String(rawText || "").trim();
 if (!text) return;
 if (typeof isRawProficiencyPlaceholder === "function" && isRawProficiencyPlaceholder(text)) return;
 const makeLink = (label, lookupName) => {
 const btn = document.createElement("button");
 btn.type = "button";
 btn.className = "ruleLink";
 btn.textContent = label;
 btn.dataset.profCategory = category;
 btn.dataset.profName = lookupName || label;
 btn.addEventListener("click", () => {
  if (typeof openBinderProficiencyInfo === "function") {
  openBinderProficiencyInfo(lookupName || label, category, sourceText);
  }
 });
 return btn;
 };
 if (category === "language") {
 const parts = text.split(/(,\s*|\s+and\s+)/i).filter(Boolean);
 const wrap = document.createElement("span");
 wrap.className = "profLinkGroup";
 for (const part of parts) {
  if (/^(,\s*|\s+and\s+)$/i.test(part)) {
  wrap.append(document.createTextNode(part));
  } else {
  const seg = part.trim();
  const prettySeg = seg.charAt(0).toUpperCase() + seg.slice(1);
  if (/^(one|two|three|\d+)\s+(extra\s+)?language/i.test(seg) || /of your choice/i.test(seg)) {
   wrap.append(document.createTextNode(prettySeg));
  } else {
   wrap.append(makeLink(prettySeg, seg));
  }
  }
 }
 parent.append(wrap);
 return;
 }
 const prettyName = text.charAt(0).toUpperCase() + text.slice(1);
 parent.append(makeLink(prettyName, text));
}

function appendProficiencyCard(parent, title, entries, emptyText, opts = {}) {
 const card = appendText(parent, "div", "");
 card.className = "binderCard";
 const head = appendText(card, "div", "");
 head.className = "binderCardHead";
 appendText(head, "h3", title);
 if (opts.actionLabel && typeof opts.onAction === "function") {
 const btn = appendText(head, "button", opts.actionLabel);
 btn.type = "button";
 if (opts.actionId) btn.id = opts.actionId;
 btn.addEventListener("click", ev => opts.onAction(ev.currentTarget));
 }
 if (!entries.length) {
 appendText(card, "p", emptyText).className = "muted";
 return card;
 }
 const list = appendText(card, "div", "");
 list.className = "profList";
 const cat = opts.category || "proficiency";
 for (const item of entries) {
 const row = appendText(list, "div", "");
 row.className = "profRow";
 _appendProficiencyLinks(row, item.name, cat, item.source || "");
 if (item.source) appendText(row, "span", item.source).className = "profSource";
 }
 return card;
}

function renderBinderCharacterPages(profile, session) {
 // 1. Class overview & level-by-level features (single-class and multiclass)
 const clsOverview = getElementById("classOverviewCard");
 const clsFeatures = getElementById("classFeaturesCard");
 const clsEntries = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
 const isMulti = clsEntries.length > 1;
 const cls = classRecord(profile.className);
 if (clsOverview) {
 clsOverview.replaceChildren();
 const head = appendText(clsOverview, "div", "");
 head.className = "binderCardHead";
 if (isMulti) {
  const clsSummary = typeof formatClassSummary === "function" ? formatClassSummary(profile, session) : profile.className;
  appendText(head, "h3", clsSummary + " · Total Level " + profile.level);
  const list = appendText(clsOverview, "div", "");
  list.className = "profList";
  for (const cEntry of clsEntries) {
  const row = appendText(list, "div", "");
  row.className = "profRow";
  const cSpan = appendText(row, "span", "");
  if (typeof createRuleLink === "function") {
   cSpan.append(createRuleLink(cEntry.name, { kind: "class", name: cEntry.name }, { profile, session }), document.createTextNode(" · Level " + cEntry.levels + (cEntry.isStarting ? " (Starting)" : "")));
  } else {
   cSpan.textContent = cEntry.name + " · Level " + cEntry.levels + (cEntry.isStarting ? " (Starting)" : "");
  }
  const detail = [
   "Hit Die: d" + (cEntry.hitDie || 8),
   cEntry.isStarting && cEntry.record?.savingThrows?.length ? "Saves: " + cEntry.record.savingThrows.join(", ") : (!cEntry.isStarting ? "Multiclass" : ""),
   cEntry.archetype ? cEntry.archetype : ""
  ].filter(Boolean).join(" · ");
  appendText(row, "span", detail).className = "profSource";
  }
 } else {
  const h3 = appendText(head, "h3", "");
  if (profile.className && typeof createRuleLink === "function") {
  h3.append(createRuleLink(profile.className, { kind: "class", name: profile.className }, { profile, session }), document.createTextNode(" · Level " + profile.level));
  } else {
  h3.textContent = profile.className + " · Level " + profile.level;
  }
  const meta = [
  "Hit Die: d" + (profile.hitDie || cls?.hitDie || 8),
  cls?.savingThrows?.length ? "Saves: " + cls.savingThrows.join(", ") : "",
  session.approach ? (profile.archetypeFlavor || "Archetype") + ": " + session.approach : ""
  ].filter(Boolean).join(" · ");
  appendText(clsOverview, "p", meta).className = "muted";
 }
 if (!profile.isStatblock && typeof resolveClassArtwork === "function" && typeof createArtworkFigure === "function") {
  const binderClsNames = isMulti ? clsEntries.map(c => c.name) : (profile.className ? [profile.className] : []);
  const artStrip = document.createElement("div");
  artStrip.id = "binderClassArtwork";
  artStrip.className = "swArtStrip swArtStrip--binder";
  const syncClsStrip = () => {
  const anyVis = [...artStrip.children].some(ch => !ch.hidden && ch.childElementCount > 0);
  artStrip.hidden = !anyVis;
  };
  for (const cName of binderClsNames) {
  const cArt = resolveClassArtwork(cName);
  if (!cArt) continue;
  const item = document.createElement("div");
  item.className = "swArtStripItem";
  const fig = createArtworkFigure(cArt, {
   variant: isMulti ? "binderCompact" : "binder",
   caption: isMulti ? cArt.name : "",
   onAllFailed: () => {
   item.hidden = true;
   syncClsStrip();
   }
  });
  if (fig) {
   item.append(fig);
   artStrip.append(item);
  }
  }
  syncClsStrip();
  if (!artStrip.hidden) clsOverview.append(artStrip);
 }
 if (!profile.isStatblock) {
  const headBtns = appendText(head, "div", "");
  headBtns.className = "row wrap binderHeadActions";
  const editClsBtn = appendText(headBtns, "button", "Edit classes");
  editClsBtn.type = "button";
  editClsBtn.id = "editBinderClassesBtn";
  editClsBtn.className = "rowBtn";
  editClsBtn.addEventListener("click", ev => openEditClassesModal(ev.currentTarget));
  const isMaxLvl = (Number(profile.level) || 1) >= 20;
  const lvlBtn = appendText(headBtns, "button", isMaxLvl ? "Edit build" : "Level up / Multiclass");
  lvlBtn.type = "button";
  lvlBtn.id = "binderLevelUpBtn";
  lvlBtn.className = "rowBtn";
  lvlBtn.addEventListener("click", ev => {
  if (typeof openLevelUpShell === "function") openLevelUpShell(ev.currentTarget);
  });
 }
 if (!profile.isStatblock) {
  const startEntry = clsEntries.find(e => e.isStarting) || (cls ? { name: cls.name, record: cls } : null);
  const startToolSpec = (startEntry?.record && typeof startingClassToolChoiceSpec === "function")
  ? startingClassToolChoiceSpec(startEntry.record)
  : null;
  if (startToolSpec) {
  const savedTool = String(session.startingClassToolChoice || "").trim();
  const stRow = appendText(clsOverview, "div", "");
  stRow.className = "choiceRowCard";
  const stInfo = appendText(stRow, "div", "");
  appendText(stInfo, "strong", savedTool ? (startToolSpec.poolLabel + ": " + savedTool) : startToolSpec.poolLabel);
  const stDesc = savedTool
   ? ("Granted by " + startToolSpec.className + " class.")
   : ("Choose 1 " + (startToolSpec.kind === "specialistKit" ? "specialist's kit" : "tool") + " from " + startToolSpec.className + " starting proficiencies.");
  appendText(stInfo, "p", stDesc).className = "muted";
  if (typeof resolveRuleElementChoices === "function") {
   const stBtn = appendText(stRow, "button", savedTool ? "Change" : "Choose");
   stBtn.type = "button";
   stBtn.id = "binderStartingClassToolBtn";
   if (!savedTool) stBtn.className = "needsChoiceBtn";
   stBtn.addEventListener("click", ev => {
   resolveRuleElementChoices(
    { kind: "startingClassTool", name: startToolSpec.className, spec: startToolSpec },
    { trigger: ev.currentTarget, forceEdit: true }
   );
   });
  }
  }
 }
 const consularLvl = typeof classLevelOf === "function" ? classLevelOf(profile, "Consular") : (normalizeName(profile.className) === "consular" ? (profile.level || 1) : 0);
 if (consularLvl >= 3) {
  const curAff = session.forceAffinity || "";
  const affRow = appendText(clsOverview, "div", "");
  affRow.className = "choiceRowCard";
  const affInfo = appendText(affRow, "div", "");
  appendText(affInfo, "strong", curAff ? ("Force Affinity: " + curAff) : "Force Affinity");
  const affDesc = typeof forceAffinitySummary === "function"
  ? forceAffinitySummary(curAff, profile, session)
  : "Choose your 3rd-level Consular Force Affinity.";
  appendText(affInfo, "p", affDesc).className = "muted";
  const affBtn = appendText(affRow, "button", curAff ? "Change" : "Choose");
  affBtn.type = "button";
  if (!curAff) affBtn.className = "needsChoiceBtn";
  affBtn.addEventListener("click", ev => {
  if (typeof openForceAffinityPicker === "function") openForceAffinityPicker(ev.currentTarget);
  });
 }
 const guardianLvl = typeof classLevelOf === "function" ? classLevelOf(profile, "Guardian") : (normalizeName(profile.className) === "guardian" ? (profile.level || 1) : 0);
 if (guardianLvl >= 1) {
  const curCf = session.channelForceChoice || "";
  const gSc = effectiveScores(profile, session);
  const cfCast = typeof castingStats === "function" ? castingStats(profile, session) : {};
  const cfDC = cfCast.forceDC || (8 + (profile.proficiency || 2) + Math.max(modifier(gSc.Wisdom), modifier(gSc.Charisma)));
  const causeDmg = guardianLvl + Math.max(1, modifier(gSc.Charisma));
  const aidHeal = guardianLvl + Math.max(1, modifier(gSc.Wisdom));
  const cfRow = appendText(clsOverview, "div", "");
  cfRow.className = "choiceRowCard";
  const cfInfo = appendText(cfRow, "div", "");
  appendText(cfInfo, "strong", curCf ? ("Channel the Force: " + curCf) : "Channel the Force");
  appendText(cfInfo, "p", curCf === "Cause Harm"
  ? ("Action · 60 ft · Constitution save DC " + cfDC + " for " + causeDmg + " necrotic damage (half on pass).")
  : curCf === "Lend Aid"
   ? ("Bonus action · Touch · Heal " + aidHeal + " HP, or neutralize one poison or disease.")
   : ("Choose your starting 1st-level Guardian Channel the Force effect (Cause Harm: DC " + cfDC + ", " + causeDmg + " necrotic; or Lend Aid: heal " + aidHeal + " HP).")).className = "muted";
  const cfBtn = appendText(cfRow, "button", curCf ? "Change" : "Choose");
  cfBtn.type = "button";
  if (!curCf) cfBtn.className = "needsChoiceBtn";
  cfBtn.addEventListener("click", ev => {
  if (typeof openChannelForcePicker === "function") openChannelForcePicker(ev.currentTarget);
  });
 }
 const capEntry = clsEntries.find(c => c.levels >= 20 && ["berserker", "consular", "fighter", "monk", "scout", "sentinel"].includes(normalizeName(c.name)));
 if (capEntry) {
  const clsKeyOv = normalizeName(capEntry.name);
  const capName = clsKeyOv === "berserker" ? "Primal Champion" : clsKeyOv === "fighter" ? "Master of Combat" : clsKeyOv === "monk" ? "Perfect Self" : clsKeyOv === "scout" ? "Foe Slayer" : clsKeyOv === "sentinel" ? "Center of the Force" : "One with the Force";
  const curCap = session.classChoice || "";
  const capRow = appendText(clsOverview, "div", "");
  capRow.className = "choiceRowCard";
  const capInfo = appendText(capRow, "div", "");
  appendText(capInfo, "strong", curCap ? (capName + ": " + curCap) : capName);
  const capDesc = clsKeyOv === "berserker"
  ? (curCap ? ("+2 " + curCap + " and +2 Constitution (maximum 22); unlimited Rages with no bonus action to enter.") : "Choose Strength or Dexterity (+2 score and maximum, alongside +2 Constitution).")
  : clsKeyOv === "fighter"
   ? (curCap ? ("+2 " + curCap + " and +2 Constitution (maximum 22); 4 attacks per Attack action.") : "Choose Strength or Dexterity (+2 score and maximum, alongside +2 Constitution).")
   : clsKeyOv === "monk"
   ? (curCap ? ("+2 " + curCap + " and +2 Dexterity (maximum 22); regain up to 6 Focus Points on initiative.") : "Choose Wisdom or Charisma (+2 score and maximum, alongside +2 Dexterity).")
   : clsKeyOv === "scout"
    ? (curCap ? ("+2 " + curCap + " and +2 Intelligence (maximum 22); once per turn add Intelligence modifier to an attack or damage roll.") : "Choose Strength or Dexterity (+2 score and maximum, alongside +2 Intelligence).")
    : clsKeyOv === "sentinel"
    ? (curCap ? ("+2 " + curCap + " and +2 Dexterity (maximum 22); once per turn choose the maximum Kinetic Combat die value.") : "Choose Wisdom or Charisma (+2 score and maximum, alongside +2 Dexterity).")
    : (curCap ? ("+4 " + curCap + " (maximum 24).") : "Choose Wisdom or Charisma (+4 score and maximum).");
  appendText(capInfo, "p", capDesc).className = "muted";
  const capBtn = appendText(capRow, "button", curCap ? "Change" : "Choose");
  capBtn.type = "button";
  if (!curCap) capBtn.className = "needsChoiceBtn";
  capBtn.addEventListener("click", ev => {
  if (typeof openClassCapstonePicker === "function") openClassCapstonePicker(ev.currentTarget);
  });
  if (clsKeyOv === "consular") {
  const curSig = session.signaturePower || "";
  const sigRow = appendText(clsOverview, "div", "");
  sigRow.className = "choiceRowCard";
  const sigInfo = appendText(sigRow, "div", "");
  appendText(sigInfo, "strong", curSig ? ("Signature Power: " + curSig) : "Signature Power (3rd-Level)");
  appendText(sigInfo, "p", curSig ? ("Cast " + curSig + " once at 3rd level for 0 Force Points per short or long rest.") : "Choose one known 3rd-level Force power to cast once per short or long rest without expending Force Points.").className = "muted";
  const sigBtn = appendText(sigRow, "button", curSig ? "Change" : "Choose");
  sigBtn.type = "button";
  if (!curSig) sigBtn.className = "needsChoiceBtn";
  sigBtn.addEventListener("click", ev => {
   if (typeof openSignaturePowerPicker === "function") openSignaturePowerPicker(ev.currentTarget);
  });
  }
 }
 }
 if (clsFeatures) {
 clsFeatures.replaceChildren();
 if (isMulti) {
  for (const cEntry of clsEntries) {
  appendText(clsFeatures, "h3", cEntry.name + " Features (L1–L" + cEntry.levels + ")");
  const feats = typeof classFeaturesForClass === "function" ? classFeaturesForClass(cEntry.name, cEntry.levels) : [];
  if (!feats.length) {
   appendText(clsFeatures, "p", "No class features found for " + cEntry.name + ".").className = "muted";
  } else {
   for (const f of feats) {
   appendOpenFeatureCard(clsFeatures, f.name, "Level " + f.level, stripRedundantArchetypeHeader(f.text || "See class rules.", cEntry.name));
   }
  }
  }
 } else {
  appendText(clsFeatures, "h3", "Class Features (L1–L" + profile.level + ")");
  const feats = classFeaturesWithLevels(profile);
  if (!feats.length) {
  appendText(clsFeatures, "p", "No class features found.").className = "muted";
  } else {
  for (const f of feats) {
   appendOpenFeatureCard(clsFeatures, f.name, "Level " + f.level, stripRedundantArchetypeHeader(f.text || "See class rules.", profile.className));
  }
  }
 }
 }

 // 2. Archetype page (per-class level-gated: Unlocked vs Upcoming, and deduplicated custom features)
 const archRoot = getElementById("archetypeContent");
 if (archRoot) {
 archRoot.replaceChildren();
 const archHeadings = new Set();
 const renderClassList = clsEntries.length ? clsEntries : [{
  name: profile.className,
  levels: profile.level || 1,
  archetype: session.approach || "",
  archetypeFlavor: profile.archetypeFlavor || "Archetype",
  archetypeRecord: archetypeRecord(session.approach, profile.className)
 }];
 for (const cEntry of renderClassList) {
  const archName = cEntry.archetype || "";
  const arch = cEntry.archetypeRecord || (archName ? archetypeRecord(archName, cEntry.name) : null);
  if (arch) {
  for (const h of (arch.features || [])) archHeadings.add(normalizeName(h));
  }
  const card = appendText(archRoot, "div", "");
  card.className = "binderCard";
  const archHead = appendText(card, "div", "");
  archHead.className = "binderCardHead";
  const headingText = archName || ((isMulti ? (cEntry.name + " · ") : "") + (cEntry.archetypeFlavor || "Archetype") + " (Not selected)");
  const archH3 = appendText(archHead, "h3", "");
  if (arch && typeof createRuleLink === "function") {
  archH3.append(createRuleLink(arch.name, { kind: "archetype", name: arch.name, className: cEntry.name }, { profile, session }));
  } else {
  archH3.textContent = headingText;
  }
  const unlockReq = typeof archetypeUnlockLevel === "function" ? archetypeUnlockLevel(cEntry.name) : 3;
  if (typeof openArchetypePickerModal === "function") {
  const archBtn = appendText(archHead, "button", archName ? "Change archetype" : "Choose archetype");
  archBtn.type = "button";
  archBtn.dataset.className = cEntry.name;
  if (!archName && cEntry.levels >= unlockReq) archBtn.className = "needsChoiceBtn";
  archBtn.addEventListener("click", ev => openArchetypePickerModal(ev.currentTarget, null, cEntry.name));
  }
  if (arch) {
  appendText(card, "p", (cEntry.archetypeFlavor || "Archetype") + " for " + cEntry.name + " · Level " + cEntry.levels).className = "muted";
  if (!profile.isStatblock && typeof resolveArchetypeArtwork === "function" && typeof createArtworkFigure === "function") {
   const aArt = resolveArchetypeArtwork(arch.name, cEntry.name);
   if (aArt) {
   const aStrip = document.createElement("div");
   if (!archRoot.querySelector("#binderArchetypeArtwork")) aStrip.id = "binderArchetypeArtwork";
   aStrip.className = "swArtStrip swArtStrip--binder";
   aStrip.dataset.archetypeArtwork = arch.name;
   const aItem = document.createElement("div");
   aItem.className = "swArtStripItem";
   const fig = createArtworkFigure(aArt, {
    variant: isMulti ? "binderCompact" : "binder",
    caption: isMulti ? aArt.name : "",
    onAllFailed: () => {
    aItem.hidden = true;
    aStrip.hidden = true;
    }
   });
   if (fig) {
    aItem.append(fig);
    aStrip.append(aItem);
    card.append(aStrip);
   }
   }
  }
  const unlocked = [];
  const upcoming = [];
  for (const heading of (arch.features || [])) {
   const text = typeof archetypeFeatureRule === "function"
   ? archetypeFeatureRule(arch.name, cEntry.name, heading)
   : approachRule(profile, session, heading);
   if (!text) continue;
   const meta = parseArchFeatureMeta(text, arch.name);
   if (meta.unlockLevel > cEntry.levels) upcoming.push({heading, ...meta});
   else unlocked.push({heading, ...meta});
  }
  const choiceSpecs = typeof archetypeFeatureChoiceSpecs === "function" ? archetypeFeatureChoiceSpecs(arch, cEntry.levels, session) : [];
  const specByName = new Map(choiceSpecs.map(s => [normalizeName(s.featureName), s]));
  const allChoiceChildren = new Set();
  const chosenChildren = new Set();
  for (const s of choiceSpecs) {
   for (const o of s.options) allChoiceChildren.add(normalizeName(o));
   const picked = session.archetypeFeatureChoices?.[s.featureName] || [];
   for (const p of picked) chosenChildren.add(normalizeName(p));
  }

  if (!unlocked.length) {
   appendText(card, "p", "No archetype features unlocked yet at " + cEntry.name + " Level " + cEntry.levels + ".").className = "muted";
  } else {
   for (const f of unlocked) {
   const fNorm = normalizeName(f.heading);
   if (allChoiceChildren.has(fNorm) && !chosenChildren.has(fNorm)) continue;
   const spec = specByName.get(fNorm);
   if (spec) {
    const saved = session.archetypeFeatureChoices?.[spec.featureName] || [];
    const badgeText = saved.length ? (f.badge + " · " + saved.join(", ")) : (f.badge + " · Choose " + spec.count);
    appendOpenFeatureCard(card, f.heading, badgeText, f.body, typeof resolveRuleElementChoices === "function" ? {
    actionLabel: saved.length >= (spec.count || 1) ? "Edit choice" : "Choose",
    actionClass: saved.length >= (spec.count || 1) ? "" : "needsChoiceBtn",
    onAction: trig => resolveRuleElementChoices(
     { kind: "archetypeFeature", name: spec.featureName, spec, archName: arch.name },
     { trigger: trig, forceEdit: true }
    )
    } : {});
   } else {
    appendOpenFeatureCard(card, f.heading, f.badge, f.body);
   }
   }
  }
  if (upcoming.length) {
   const upDet = document.createElement("details");
   upDet.className = "binderLockedDetails";
   upDet.dataset.lockedGroup = "upcoming-archetype";
   const upSum = appendText(upDet, "summary", "");
   appendText(upSum, "span", isMulti ? ("Upcoming " + cEntry.name + " Archetype Features") : "Upcoming Archetype Features (Higher Levels)");
   appendText(upSum, "span", String(upcoming.length)).className = "featureLevel";
   const upBody = document.createElement("div");
   upBody.className = "binderLockedBody";
   for (const f of upcoming) {
   appendOpenFeatureCard(upBody, f.heading, f.badge, f.body);
   }
   upDet.append(upBody);
   if (isMulti) {
   card.append(upDet);
   } else {
   const upCard = appendText(archRoot, "div", "");
   upCard.className = "binderCard";
   upCard.append(upDet);
   }
  }
  } else if (archName) {
  appendText(card, "p", "Custom or unrecognized archetype: " + archName).className = "muted";
  } else if (cEntry.levels < unlockReq) {
  appendText(card, "p", (cEntry.archetypeFlavor || "Archetype") + " unlocks at " + cEntry.name + " Level " + unlockReq + " (currently Level " + cEntry.levels + ").").className = "muted";
  } else {
  appendText(card, "p", "No archetype selected for " + cEntry.name + " (Level " + cEntry.levels + ").").className = "muted";
  }
 }

 // Deduplicate Additional & Custom Features against ALL structured Binder tabs (Archetypes, Class Options, Force Affinity, Styles, Masteries, Forms, Maneuvers)
 const isManagedElsewhere = name => {
  const k = normalizeName(name);
  if (archHeadings.has(k)) return true;
  if (/^(force\s*affinity\b.*|ashla|bendu|bogan|force.?empowered casting)$/i.test(k)) return true;
  if (typeof classOptionRule === "function" && classOptionRule(name)) return true;
  if (typeof fightingStyleRule === "function" && fightingStyleRule(name)) return true;
  if (typeof fightingMasteryRule === "function" && fightingMasteryRule(name)) return true;
  if (typeof lightsaberFormRule === "function" && lightsaberFormRule(name)) return true;
  if (typeof maneuverRule === "function" && maneuverRule(name)) return true;
  return false;
 };
 const extras = (profile.customFeatures || []).filter(entry => !isManagedElsewhere(entry.name));
 if (extras.length) {
  const extraCard = appendText(archRoot, "div", "");
  extraCard.className = "binderCard";
  appendText(extraCard, "h3", "Additional & Custom Features");
  for (const entry of extras) {
  appendOpenFeatureCard(extraCard, entry.name, "Custom", entry.content);
  }
 }
 }

 // 3. Species, Background & Proficiencies page
 const bgRoot = getElementById("backgroundContent");
 if (bgRoot) {
 bgRoot.replaceChildren();
 const spRec = typeof speciesRecord === "function" ? speciesRecord(profile.species) : null;
 if (spRec || !profile.isStatblock) {
  const spCard = appendText(bgRoot, "div", "");
  spCard.className = "binderCard";
  const spHead = appendText(spCard, "div", "");
  spHead.className = spRec ? "binderArtHead" : "binderCardHead";
  const spTitleWrap = appendText(spHead, "div", "");
  spTitleWrap.className = "respecHeaderGroup";
  const spH3 = appendText(spTitleWrap, "h3", "");
  if (spRec && typeof createRuleLink === "function") {
  spH3.append(createRuleLink(spRec.name, { kind: "species", name: spRec.name }, { profile, session }), document.createTextNode(spRec.size ? " · " + spRec.size : ""));
  } else {
  spH3.textContent = spRec ? (spRec.name + (spRec.size ? " · " + spRec.size : "")) : "Species";
  }
  if (!profile.isStatblock) {
  const spChangeBtn = appendText(spTitleWrap, "button", spRec ? "Change species" : "Choose species");
  spChangeBtn.type = "button";
  spChangeBtn.id = "changeBinderSpeciesBtn";
  spChangeBtn.setAttribute("aria-haspopup", "dialog");
  spChangeBtn.addEventListener("click", ev => openChangeSpeciesModal(ev.currentTarget));
  }
  if (spRec && !profile.isStatblock && typeof mountSpeciesArtworkAsync === "function") {
  const spArtHost = document.createElement("div");
  spArtHost.id = "binderSpeciesArtwork";
  spArtHost.className = "swArtSlot swArtSlot--binder";
  spArtHost.hidden = true;
  spHead.append(spArtHost);
  const heritageName = typeof resolveSpeciesHeritageName === "function" ? resolveSpeciesHeritageName(profile) : "";
  mountSpeciesArtworkAsync(spArtHost, spRec.name, heritageName, {
   variant: "binder"
  });
  }
  const heritageRec = spRec && typeof resolveSpeciesHeritageRecord === "function" ? resolveSpeciesHeritageRecord(profile) : null;
  if (heritageRec?.parentKey) {
  const hhRow = appendText(spCard, "div", "");
  hhRow.className = "profRow";
  const hhLabel = appendText(hhRow, "span", "Heritage: ");
  if (heritageRec.parentSpecies && typeof createRuleLink === "function") {
   hhLabel.append(createRuleLink(heritageRec.parentSpecies.name, { kind: "species", name: heritageRec.parentSpecies.name }, { profile, session }));
  } else {
   hhLabel.append(document.createTextNode(heritageRec.parentKey));
  }
  if (heritageRec.inheritedTraitLabel) {
   appendText(hhRow, "span", "Inherited: " + heritageRec.inheritedTraitLabel).className = "profSource";
  }
  }
  if (profile.speciesAsi && typeof profile.speciesAsi === "object") {
  const asiParts = Object.entries(profile.speciesAsi)
   .filter(([, v]) => Number.isFinite(Number(v)) && Number(v) > 0)
   .map(([ab, v]) => ab + " +" + Number(v));
  if (asiParts.length) {
   const asiRow = appendText(spCard, "div", "");
   asiRow.className = "profRow";
   appendText(asiRow, "span", "Species Ability Score Increases");
   appendText(asiRow, "span", asiParts.join(", ")).className = "profSource";
  }
  }
  const spTraitSpecs = (spRec && typeof speciesTraitChoiceSpecs === "function") ? speciesTraitChoiceSpecs(spRec, session) : [];
  const spSpecByName = new Map(spTraitSpecs.map(s => [normalizeName(s.traitName), s]));
  const spTraits = (spRec?.traits || []).filter(t => normalizeName(t.name) !== "languages");
  if (spTraits.length) {
  for (const t of spTraits) {
   const tSpec = spSpecByName.get(normalizeName(t.name));
   if (tSpec) {
   const saved = Array.isArray(session.speciesTraitChoices?.[tSpec.traitName]) ? session.speciesTraitChoices[tSpec.traitName].filter(Boolean) : [];
   const badge = saved.length ? ("Species Trait · " + saved.join(", ")) : ("Species Trait · Choose " + tSpec.count);
   appendOpenFeatureCard(spCard, t.name, badge, t.description || "", typeof resolveRuleElementChoices === "function" ? {
    actionLabel: saved.length >= (tSpec.count || 1) ? "Edit choice" : "Choose",
    actionClass: saved.length >= (tSpec.count || 1) ? "" : "needsChoiceBtn",
    onAction: trig => resolveRuleElementChoices(
    { kind: "speciesTrait", name: tSpec.traitName, spec: tSpec },
    { trigger: trig, forceEdit: true }
    )
   } : {});
   } else {
   appendOpenFeatureCard(spCard, t.name, "Species Trait", t.description || "");
   }
  }
  } else if (spRec) {
  appendText(spCard, "p", "No species traits recorded.").className = "muted";
  } else {
  appendText(spCard, "p", "No species selected yet.").className = "muted";
  }
  const spExtraSpecs = spTraitSpecs.filter(s => !spTraits.some(t => normalizeName(t.name) === normalizeName(s.traitName)));
  for (const tSpec of spExtraSpecs) {
  const saved = Array.isArray(session.speciesTraitChoices?.[tSpec.traitName]) ? session.speciesTraitChoices[tSpec.traitName].filter(Boolean) : [];
  const row = appendText(spCard, "div", "");
  row.className = "profRow";
  appendText(row, "span", saved.length ? (tSpec.traitName + ": " + saved.join(", ")) : (tSpec.traitName + " (Choose " + tSpec.count + ")"));
  if (typeof resolveRuleElementChoices === "function") {
   const needsPick = saved.length < (tSpec.count || 1);
   const btn = appendText(row, "button", needsPick ? "Choose" : "Edit choice");
   btn.type = "button";
   if (needsPick) btn.className = "needsChoiceBtn";
   btn.addEventListener("click", ev => {
   resolveRuleElementChoices(
    { kind: "speciesTrait", name: tSpec.traitName, spec: tSpec },
    { trigger: ev.currentTarget, forceEdit: true }
   );
   });
  }
  }
  if (spRec?.choiceSpec && (Number(profile?.level) || 1) >= (Number(spRec.choiceSpec.minLevel) || 1)) {
  const row = appendText(spCard, "div", "");
  row.className = "profRow";
  appendText(row, "span", session.speciesChoice ? (spRec.choiceSpec.label + ": " + session.speciesChoice) : spRec.choiceSpec.label);
  const spBtn = appendText(row, "button", session.speciesChoice ? "Edit choice" : "Choose");
  spBtn.type = "button";
  if (!session.speciesChoice) spBtn.className = "needsChoiceBtn";
  spBtn.addEventListener("click", ev => {
   const fakeRule = { name: spRec.name, choiceSpec: spRec.choiceSpec, attributes: [] };
   openFeatChoiceDialog(fakeRule, ev.currentTarget, picked => {
   update("Updated " + spRec.name + " choice", next => { next.speciesChoice = picked.choice || ""; });
   }, { choice: session.speciesChoice || "" });
  });
  }
 }
 const bgCard = appendText(bgRoot, "div", "");
 bgCard.className = "binderCard";
 const bgHead = appendText(bgCard, "div", "");
 bgHead.className = "binderCardHead";
 const bgH3 = appendText(bgHead, "h3", "");
 if (profile.background && typeof createRuleLink === "function") {
  bgH3.append(createRuleLink(profile.background, { kind: "background", name: profile.background }, { profile, session }));
 } else {
  bgH3.textContent = profile.background || "Background";
 }
 if (!profile.isStatblock) {
  const bgChangeBtn = appendText(bgHead, "button", profile.background ? "Change background" : "Choose background");
  bgChangeBtn.type = "button";
  bgChangeBtn.id = "changeBinderBackgroundBtn";
  bgChangeBtn.setAttribute("aria-haspopup", "dialog");
  bgChangeBtn.addEventListener("click", ev => openChangeBackgroundModal(ev.currentTarget));
 }
 const bgRec = typeof backgroundRecord === "function" ? backgroundRecord(profile.background) : null;
 if (profile.backgroundFeature?.name) {
  appendOpenFeatureCard(bgCard, profile.backgroundFeature.name, "Background Feature", profile.backgroundFeature.text || "");
 } else if (bgRec?.featureName) {
  appendOpenFeatureCard(bgCard, bgRec.featureName, "Background Feature", bgRec.featureText || "");
 } else {
  appendText(bgCard, "p", "No background feature recorded.").className = "muted";
 }
 const bgSpecs = (bgRec && typeof backgroundChoiceSpecs === "function") ? backgroundChoiceSpecs(bgRec) : [];
 for (const bSpec of bgSpecs) {
  const saved = Array.isArray(session.backgroundChoices?.[bSpec.slotKey]) ? session.backgroundChoices[bSpec.slotKey].filter(Boolean) : [];
  const row = appendText(bgCard, "div", "");
  row.className = "choiceRowCard";
  const info = appendText(row, "div", "");
  const shortLbl = String(bSpec.label || "Proficiency").replace(/^.*?—\s*/, "");
  appendText(info, "strong", saved.length ? (shortLbl + ": " + saved.join(", ")) : shortLbl);
  const descTxt = saved.length
  ? (saved.length === bSpec.count
   ? ("Granted by " + bgRec.name + " background.")
   : ("Selected " + saved.length + " of " + bSpec.count + " from " + bgRec.name + " background."))
  : ("Choose " + bSpec.count + " " + bSpec.category + (bSpec.count === 1 ? "" : "s") + " from " + bgRec.name + " background options.");
  appendText(info, "p", descTxt).className = "muted";
  if (typeof resolveRuleElementChoices === "function") {
  const needsBgPick = saved.length < (bSpec.count || 1);
  const btn = appendText(row, "button", needsBgPick ? "Choose" : "Change");
  btn.type = "button";
  if (needsBgPick) btn.className = "needsChoiceBtn";
  btn.addEventListener("click", ev => {
   resolveRuleElementChoices(
   { kind: "backgroundChoice", name: bSpec.slotKey, spec: bSpec },
   { trigger: ev.currentTarget, forceEdit: true }
   );
  });
  }
 }

 const profs = characterProficiencies(profile, session);
 appendProficiencyCard(bgRoot, "Languages", profs.languages, "No languages recorded.", {
  category: "language",
  actionLabel: "Edit languages",
  actionId: "editBinderLanguagesBtn",
  onAction: trig => openEditProficienciesModal("languages", trig)
 });
 appendProficiencyCard(bgRoot, "Tool Proficiencies", profs.tools, "No tool proficiencies recorded.", {
  category: "tool",
  actionLabel: "Edit tools",
  actionId: "editBinderToolsBtn",
  onAction: trig => openEditProficienciesModal("tools", trig)
 });
 appendProficiencyCard(bgRoot, "Weapon & Armor Proficiencies", [...profs.armor, ...profs.weapons], "No weapon or armor proficiencies recorded.", {
  category: "weaponArmor",
  actionLabel: "Edit proficiencies",
  actionId: "editBinderWeaponsArmorBtn",
  onAction: trig => openEditProficienciesModal("weaponsArmor", trig)
 });

 // Skill Proficiencies summary & editor card
 const effTr = typeof effectiveTraining === "function" ? effectiveTraining(profile, session) : {};
 const trainedSkills = Object.entries(effTr)
  .filter(([, r]) => r > 0)
  .sort(([a], [b]) => a.localeCompare(b));
 const skCard = appendText(bgRoot, "div", "");
 skCard.className = "binderCard";
 const skHead = appendText(skCard, "div", "");
 skHead.className = "binderCardHead";
 appendText(skHead, "h3", "Skill Proficiencies");
 const skEditBtn = appendText(skHead, "button", "Edit skills");
 skEditBtn.type = "button";
 skEditBtn.id = "editBinderSkillsBtn";
 skEditBtn.addEventListener("click", ev => openEditSkillsModal(ev.currentTarget));
 if (!trainedSkills.length) {
  appendText(skCard, "p", "No skill proficiencies recorded.").className = "muted";
 } else {
  const skList = appendText(skCard, "div", "");
  skList.className = "profList";
  for (const [skName, rank] of trainedSkills) {
  const row = appendText(skList, "div", "");
  row.className = "profRow";
  const btn = appendText(row, "button", skName);
  btn.type = "button";
  btn.className = "ruleLink";
  btn.addEventListener("click", () => {
   const ruleTxt = (typeof SW5E_SKILL_RULES !== "undefined" && SW5E_SKILL_RULES[skName]) || "";
   showInfo(skName, [["Kind", "Skill"], ["Ability", skills[skName] || ""], ["Source", "Player's Handbook"]], ruleTxt, { push: false, navKey: "skill:" + normalizeName(skName), readOnly: true });
  });
  const rankLabel = rank >= 2 ? "Expertise (E)" : rank >= 1 ? "Proficient (P)" : "Half (½)";
  const isOv = session?.skillOverrides?.[skName] !== undefined;
  appendText(row, "span", rankLabel + (isOv ? " · Edited" : "")).className = "profSource";
  }
 }

 const normChars = typeof normalizeCharacteristics === "function"
  ? normalizeCharacteristics(profile.characteristics)
  : (profile.characteristics || {});
 const ord = typeof CHARACTERISTIC_ORDER !== "undefined" ? CHARACTERISTIC_ORDER : [];
 const lbls = typeof CHARACTERISTIC_LABELS !== "undefined" ? CHARACTERISTIC_LABELS : {};
 const charEntries = Object.entries(normChars)
  .filter(([, v]) => v)
  .sort(([a], [b]) => {
  const ia = ord.indexOf(a);
  const ib = ord.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return a.localeCompare(b);
  });
 const charCard = appendText(bgRoot, "div", "");
 charCard.className = "binderCard";
 const charHead = appendText(charCard, "div", "");
 charHead.className = "binderCardHead";
 appendText(charHead, "h3", "Characteristics & Notes");
 const editProfBtn = appendText(charHead, "button", "Edit profile");
 editProfBtn.type = "button";
 editProfBtn.id = "editBinderProfileBtn";
 editProfBtn.addEventListener("click", ev => openEditProfileModal(ev.currentTarget));
 if (charEntries.length) {
  const dl = appendText(charCard, "dl", "");
  dl.className = "infoFacts";
  for (const [k, v] of charEntries) {
  const pair = appendText(dl, "div", "");
  if (String(v).length > 36 || ["appearance", "personalityTraits", "ideals", "bonds", "flaws", "backstory"].includes(k)) {
   pair.classList.add("is-wide");
  }
  const prettyKey = lbls[k] || humanizeEnum(k).replace(/^\w/, ch => ch.toUpperCase());
  appendText(pair, "dt", prettyKey);
  appendText(pair, "dd", String(v));
  }
 }
 if (profile.notes) {
  const notesWrap = appendText(charCard, "div", "");
  notesWrap.className = "userExportNotes";
  appendRules(notesWrap, "### Notes\n" + profile.notes);
 }
 if (!charEntries.length && !profile.notes) {
  appendText(charCard, "p", "No profile details or notes recorded yet.").className = "muted";
 }
 }
}

function openFanaticTempDialog(trigger) {
 const {profile, session} = app.character;
 if (!characterTraits(profile, session).fanatic || conditionState(session, profile).dead) return;
 const conMod = modifier(effectiveScores(profile, session).Constitution);
 const {dialog, form, body, note, confirm} = createModalFrame("Fanatic temporary HP", trigger);
 confirm.textContent = "Apply temporary HP";
 note("Passive trigger (no action): when a creature you can see within 30 ft drops to 0 HP, roll 1d4 and add your Constitution modifier (" + signed(conMod) + ") for temporary HP (keeps the higher total).");
 const dieField = createDieRollField(body, {
 diceCount: 1,
 dieSides: 4,
 modifier: conMod,
 modifierLabel: "Constitution",
 unit: "temporary HP",
 label: "Fanatic die (1d4)",
 impactPreview: (raw, total) => total ? ("Temporary HP " + (session.temp || 0) + " → " + Math.max(session.temp || 0, total)) : ("Current temporary HP: " + (session.temp || 0)),
 onChange: (raw, total) => { confirm.textContent = total ? ("Apply +" + total + " temporary HP") : "Apply temporary HP"; }
 });
 form.addEventListener("submit", event => {
 event.preventDefault();
 const amount = dieField.getTotal();
 if (!Number.isFinite(amount)) return;
 dialog.close();
 update("Fanatic · " + amount + " temporary HP", next => {
  if (typeof setSessionTempHp === "function") setSessionTempHp(next, amount, { name: "Fanatic", effectName: "Fanatic", durationBound: false });
  else if (amount > next.temp) { next.temp = amount; next.tempSource = "Fanatic"; next.tempHpSource = null; }
 });
 });
 dialog.showModal();
 dieField.input.focus();
}

function speedTileSubtext(spd, c) {
 const tags = [];
 if (c.prone && !c.speedZero) tags.push(spd.standFromProneFeet === 5 ? "Stand 5 ft" : "Crawl");
 if (spd.modes.climb) tags.push("Climb " + spd.modes.climb);
 if (spd.modes.swim) tags.push("Swim " + spd.modes.swim);
 if (spd.modes.fly) tags.push("Fly " + spd.modes.fly);
 if (spd.modes.burrow) tags.push("Burrow " + spd.modes.burrow);
 if (spd.modes.crawl) tags.push("Crawl " + spd.modes.crawl);
 return tags.join(" · ");
}

const SW5E_SIZE_RULES = {
 Tiny: { space: "2½ × 2½ ft", carry: "×0.5 carrying capacity", heavy: "Disadvantage on attacks with Heavy weapons." },
 Small: { space: "5 × 5 ft", carry: "×1 carrying capacity", heavy: "Disadvantage on attacks with Heavy weapons." },
 Medium: { space: "5 × 5 ft", carry: "×1 carrying capacity", heavy: "No penalty with Heavy weapons." },
 Large: { space: "10 × 10 ft", carry: "×2 carrying capacity", heavy: "No penalty with Heavy weapons." },
 Huge: { space: "15 × 15 ft", carry: "×4 carrying capacity", heavy: "No penalty with Heavy weapons." },
 Gargantuan: { space: "20 × 20 ft+", carry: "×8 carrying capacity", heavy: "No penalty with Heavy weapons." }
};

function _senseExplanation(senseStr) {
 const s = String(senseStr || "").toLowerCase();
 if (s.includes("truesight")) return "See in normal & enhanced darkness, see invisible creatures/objects, auto-detect visual illusions, and see true forms.";
 if (s.includes("blindsight")) return "Perceive surroundings within range without relying on sight (ignores darkness, invisibility, and Blinded).";
 if (s.includes("blindsense")) return "Aware of the location of any hidden or invisible creature within range if you are able to hear.";
 if (s.includes("sense invisible")) return "Aware of the location of any invisible creature within range (unless hidden from you, or while blinded or deafened).";
 if (s.includes("tremorsense")) return "Detect and pinpoint vibrations through the same surface within range (cannot detect flying or incorporeal creatures).";
 if (s.includes("darkvision")) return "See in dim light as bright light and in darkness as dim light (shades of gray only).";
 if (s.includes("force-sight") || s.includes("force sight")) return "Perceive living creatures and Force auras through the Force within range.";
 return "Special sensory range granted by your species, features, or active effects.";
}

function sizeFormulaSpec(sz) {
 const info = (typeof SW5E_SIZE_RULES !== "undefined" && SW5E_SIZE_RULES[sz]) || { space: "5 × 5 ft", carry: "×1 normal" };
 const order = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
 const idx = order.indexOf(sz);
 const grappleMax = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : "Gargantuan";
 const carryShort = String(info.carry || "×1").split(" ")[0];
 return {
 rule: "Size → Space · Carry Mult · Grapple Limit",
 equation: sz + " → " + info.space + " · " + carryShort + " carry · Grapple ≤ " + grappleMax
 };
}

function openSizeOverrideModal(trigger) {
 const actor = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor() : (app?.character ? { profile: app.character.profile, session: app.character.session, surface: null } : null);
 if (!actor) return;
 const { profile, session, surface } = actor;
 const allowOverride = !surface || Boolean(surface.hostAdapter?.allowStatOverride);
 const sp = speciesRecord(profile.species);
 const baseSize = (profile.isStatblock && profile.statblock?.size) || sp?.size || profile.size || "Medium";
 const current = session.sizeOverride || baseSize;
 const {dialog, form, body, note, confirm, cancel} = createModalFrame("Creature Size", trigger, { size: "compact" });
 confirm.textContent = allowOverride ? "Apply size" : "Done";
 if (!allowOverride) cancel.hidden = true;
 const infoWrap = appendText(body, "div", "");
 note(allowOverride ? ("Base species size: " + baseSize + ". Set a temporary override for powers or effects like Enlarge/Reduce.") : ("Base species size: " + baseSize + "."));
 let picked = current;
 const chips = appendText(body, "div", "");
 chips.className = "directChips";
 const sizes = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
 const renderChips = () => {
 infoWrap.replaceChildren();
 const info = SW5E_SIZE_RULES[picked] || SW5E_SIZE_RULES.Medium;
 renderFormulaBanner(infoWrap, sizeFormulaSpec(picked));
 renderFactGrid(infoWrap, [
  ["Selected size", picked + (picked !== baseSize ? " (base " + baseSize + ")" : " (species base)")],
  ["Combat space", info.space],
  ["Carrying weight", info.carry],
  ["Heavy weapons", info.heavy],
  ["Grapple / Shove", "Targets up to 1 size larger than you"],
  ["Squeezing", "Can fit through space 1 size smaller (2× movement cost, disadvantage on attacks and Dexterity saves, attacks against you have advantage)"]
 ], { compact: true });
 chips.replaceChildren();
 chips.hidden = !allowOverride;
 if (allowOverride) {
  for (const sz of sizes) {
  const b = appendText(chips, "button", sz + (sz === baseSize ? " (Base)" : ""));
  b.type = "button";
  b.setAttribute("aria-pressed", String(picked === sz));
  b.addEventListener("click", () => { picked = sz; renderChips(); });
  }
 }
 };
 renderChips();
 form.addEventListener("submit", ev => {
 ev.preventDefault();
 dialog.close();
 if (!allowOverride) return;
 const nextVal = picked === baseSize ? "" : picked;
 const applySize = next => { next.sizeOverride = nextVal; };
 if (surface && typeof surface.mutate === "function") {
  surface.mutate(nextVal ? ("Size override: " + nextVal) : "Reset size to " + baseSize, applySize);
 } else {
  update(nextVal ? ("Size override: " + nextVal) : "Reset size to " + baseSize, applySize);
 }
 });
 dialog.showModal();
}

function renderDefensePills(defense, profile, session, opts = {}) {
 if (!defense || !profile || !session) return 0;
 defense.replaceChildren();
 const scores = effectiveScores(profile, session);
 const c = opts.conditions || conditionState(session, profile);
 const armor = opts.armor || armorStats(profile, session);
 const traits = opts.traits || characterTraits(profile, session);
 const effMods = opts.effMods || activeEffectModifiers(profile, session);
 const def = opts.def || defenseProfile(profile, session);
 const sp = speciesRecord(profile.species);
 const sb = (profile.isStatblock && profile.statblock) ? profile.statblock : null;
 const sbSourceObj = sb ? { kind: "statblock", name: sb.name || profile.name || "Statblock", statblockId: sb.id || "", section: "statblock" } : null;
 const _dedupeDefenseList = (p, c) => {
 const nm = s => String(s).toLowerCase().replace(/[();,]/g, " ").replace(/\s+/g, " ").trim();
 const cs = [...new Set((c || []).filter(Boolean))], cn = cs.map(x => { const l = nm(x); return { l, h: l.split(" ")[0] }; });
 const out = [...new Set((p || []).filter(Boolean))].filter(r => { const t = nm(r).split(" "); return !(t.length > 1 && cn.some(x => x.h === t[0] && t.slice(1).every(k => x.l.includes(k)))); });
 for (const x of cs) if (!out.includes(x)) out.push(x);
 return out;
 };
 const allResistances = _dedupeDefenseList(def.resistances, def.conditionalResistances);
 const hasResistance = Boolean(c.petrified || allResistances.length > 0);
 const onDropConc = typeof opts.onDropConcentration === "function"
 ? opts.onDropConcentration
 : (concName => {
  let _onEndNote = "";
  update("Ended concentration on " + concName, (next, prof) => {
   if (typeof endConcentration === "function") {
   const res = endConcentration(next, concName, { reason: "end", profile: prof || profile });
   const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
   if (sums.length) _onEndNote = sums.join(" · ");
   }
  });
  if (_onEndNote && typeof notice !== "undefined") {
   notice = "Ended concentration on " + concName + " — " + _onEndNote;
   if (typeof renderFeedback === "function") renderFeedback();
  }
  });
 const onDropAllConc = typeof opts.onDropAllConcentration === "function"
 ? opts.onDropAllConcentration
 : (() => {
  let _onEndNote = "";
  update("Ended dual concentration", (next, prof) => {
   if (typeof endConcentration === "function") {
   const res = endConcentration(next, "", { reason: "end", profile: prof || profile });
   const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
   if (sums.length) _onEndNote = sums.join(" · ");
   }
  });
  if (_onEndNote && typeof notice !== "undefined") {
   notice = "Ended dual concentration — " + _onEndNote;
   if (typeof renderFeedback === "function") renderFeedback();
  }
  });

 const addDefPill = (text, cls, onClick, ariaLabel) => {
 const el = appendText(defense, "button", text);
 el.type = "button";
 el.className = "defenseFact " + cls;
 if (ariaLabel) el.setAttribute("aria-label", ariaLabel);
 el.addEventListener("click", onClick);
 return el;
 };
 const concList = typeof activeConcentrations === "function" ? activeConcentrations(session) : [session.concentration, session.concentration2].filter(Boolean);
 const isDualConc = concList.length >= 2;
 const dualCombinedLevels = isDualConc ? concList.reduce((sum, name) => {
 const eff = (session.effects || []).find(e => e.fromConcentration && normalizeName(e.name) === normalizeName(name));
 const p = typeof powerRule === "function" ? powerRule(name) : null;
 return sum + Number(eff?.castLevel ?? p?.level ?? 0);
 }, 0) : 0;
 for (const concName of concList) {
 const concPill = addDefPill((isDualConc ? "Dual Conc: " : "Concentrating: ") + concName, "is-concentration", ev => {
  const pwr = typeof powerRule === "function" ? powerRule(concName) : null;
  const conSave = savingThrowTotal(profile, session, "Constitution", c, effMods);
  const concEff = (session.effects || []).find(e => normalizeName(e.name) === normalizeName(concName));
  const concLinkSource = pwr
  ? { kind: "power", name: concName }
  : (concEff?.source || { kind: "power", name: concName });
  const facts = [
  [pwr ? "Power" : "Effect", typeof createRuleLink === "function" ? createRuleLink(concName, concLinkSource, { profile, session }) : concName],
  ["Duration", pwr?.duration || (concEff?.durationSpec && typeof formatDurationSpec === "function" ? formatDurationSpec(concEff.durationSpec) : "") || "Concentration"],
  ...(isDualConc ? [
   ["Other active power", concList.find(n => n !== concName) || ""],
   ["End-of-turn save", "Constitution save DC 10 + complete rounds (Action each round to maintain)"]
  ] : [])
  ];
  const actions = [];
  if (pwr && typeof showPowerInfo === "function") {
  actions.push({ label: "Full power rules", onClick: () => showPowerInfo(pwr) });
  } else if (concEff?.source && typeof openRuleElement === "function" && typeof resolveRuleElement === "function" && resolveRuleElement(concEff.source, profile, session, { skipChain: true })) {
  actions.push({ label: "Full rules", onClick: () => openRuleElement(concEff.source, { profile, session }) });
  }
  actions.push({
  label: isDualConc ? ("Drop " + concName) : "Drop concentration",
  cls: "hpDamage",
  onClick: () => onDropConc(concName)
  });
  if (isDualConc) {
  actions.push({
   label: "Drop both",
   cls: "hpDamage",
   onClick: () => onDropAllConc()
  });
  }
  const dmgBaseDC = isDualConc ? (10 + dualCombinedLevels) : 10;
  const dualEffInfo = isDualConc && typeof resolveCastingEffects === "function" ? resolveCastingEffects(profile, session) : null;
  const dualPopoverText = dualEffInfo?.dualConcentrationNote
  ? ((dualEffInfo.dualConcentrationSource ? dualEffInfo.dualConcentrationSource + ": " : "") + dualEffInfo.dualConcentrationNote)
  : "Spend your Action each round to maintain both powers; end-of-turn Constitution saving throw (DC 10 + complete rounds) or drop one as a free action. Failing a concentration saving throw ends both powers.";
  showMathPopover(ev.currentTarget, isDualConc ? "Dual Concentration" : "Concentration", facts, isDualConc
  ? dualPopoverText
  : "Casting another concentration power, becoming Incapacitated, or failing a Constitution saving throw after taking damage ends concentration.", actions, {
  rule: "max(" + dmgBaseDC + ", floor(Damage / 2))",
  equation: "Constitution save " + signed(conSave.total) + " vs DC max(" + dmgBaseDC + ", floor(Damage / 2))"
  });
 }, "Inspect or drop concentration on " + concName);
 if (concPill && typeof prependUiIcon === "function") {
  prependUiIcon(concPill, "concentration", { className: "swUiIcon--pill" });
 }
 }
 const carryNow = (!opts.skipEncumbrance && typeof carryingStats === "function") ? carryingStats(profile, session) : null;
 const openCarryPopover = trigger => {
 if (!carryNow) return;
 const nextMode = carryNow.mode === "variant" ? "Standard" : "Variant";
 const strScore = scores.Strength || 10;
 const baseCap = strScore * 15;
 const totalMult = baseCap > 0 ? +(carryNow.capacity / baseCap).toFixed(2) : 1;
 const carryFormula = {
  rule: carryNow.mode === "variant"
  ? "STR × 15 × Size/Feature Mult (Variant: ×5 Encumbered · ×10 Heavy · ×30 Max Load)"
  : "STR × 15 × Size Mult × Feature Mult (Max Load ×30)",
  equation: "STR " + strScore + " × 15" + (totalMult !== 1 ? (" × " + totalMult) : ""),
  total: carryNow.capacity + " lb"
 };
 const exemptFact = carryNow.exemptCount > 0 ? (() => {
  const wrap = document.createElement("span");
  wrap.append(document.createTextNode("−" + carryNow.exemptWeight + " lb (" + carryNow.exemptCount + " light item" + (carryNow.exemptCount === 1 ? "" : "s")));
  if (carryNow.exemptSources?.length) {
  wrap.append(document.createTextNode(" · "));
  carryNow.exemptSources.forEach((es, idx) => {
   if (idx > 0) wrap.append(document.createTextNode(", "));
   if (typeof createRuleLink === "function" && es.sourceObj) {
   wrap.append(createRuleLink(es.label, es.sourceObj, { profile, session }));
   } else {
   wrap.append(document.createTextNode(es.label));
   }
  });
  }
  wrap.append(document.createTextNode(")"));
  return wrap;
 })() : "";
 showMathPopover(trigger, "Carrying & Encumbrance", [
  ["Carried weight", carryNow.carried + " lb"],
  ["Weight exemption", exemptFact],
  ["Mode", carryNow.mode === "variant" ? "Variant (5× / 10× / 15× STR)" : "Standard (15× STR)"],
  ["Encumbered at", carryNow.mode === "variant" ? carryNow.encumberedAt + " lb (−10 ft)" : "—"],
  ["Heavily encumbered", carryNow.mode === "variant" ? carryNow.heavilyEncumberedAt + " lb (−20 ft, Disadv. STR/DEX/CON)" : "—"],
  ["Carrying capacity", carryNow.capacity + " lb (over: 5 ft max)"],
  ["Push / Drag / Lift", carryNow.maxLoad + " lb (over: 0 ft)"]
 ], "Store items in Inventory to exclude them from carried weight.", [
  {
  label: "Switch to " + nextMode,
  onClick: () => update("Switched encumbrance mode", next => {
   const curMode = typeof normalizeEncumbranceMode === "function"
   ? normalizeEncumbranceMode(next.encumbranceMode)
   : (next.encumbranceMode === "variant" ? "variant" : "standard");
   next.encumbranceMode = curMode === "variant" ? "standard" : "variant";
  })
  }
 ], carryFormula);
 };
 if (carryNow?.overloaded) {
 addDefPill("Overloaded (" + carryNow.carried + "/" + carryNow.maxLoad + " lb · 0 ft)", "is-vulnerability", ev => openCarryPopover(ev.currentTarget), "View carrying capacity breakdown");
 } else if (carryNow?.overCapacity) {
 addDefPill("Over capacity (" + carryNow.carried + "/" + carryNow.capacity + " lb · 5 ft)", "is-vulnerability", ev => openCarryPopover(ev.currentTarget), "View carrying capacity breakdown");
 } else if (carryNow?.heavilyEncumbered) {
 addDefPill("Heavily encumbered (−20 ft · Disadvantage on Strength, Dexterity, and Constitution)", "is-vulnerability", ev => openCarryPopover(ev.currentTarget), "View carrying capacity breakdown");
 } else if (carryNow?.encumbered) {
 addDefPill("Encumbered (−10 ft)", "is-bonus", ev => openCarryPopover(ev.currentTarget), "View carrying capacity breakdown");
 }
 if (def.vulnerabilities?.length) {
 const vulnIconKey = typeof resolveDamageTypeIconKey === "function"
  ? (def.vulnerabilities.map(resolveDamageTypeIconKey).find(Boolean) || "")
  : "";
 const vulnPill = addDefPill("Vulnerable: " + def.vulnerabilities.join(", "), "is-vulnerability", ev => {
  const defEff = typeof resolveDefenseEffects === "function" ? resolveDefenseEffects(profile, session) : null;
  const facts = def.vulnerabilities.map(v => {
  const srcs = [];
  const seenS = new Set();
  const addSrc = (lbl, srcObj) => {
   const k = normalizeName(lbl);
   if (!k || seenS.has(k)) return;
   seenS.add(k);
   srcs.push({ label: lbl, source: srcObj || lbl });
  };
  if ((sp?.vulnerabilities || []).some(x => x.toLowerCase() === v.toLowerCase())) addSrc(profile.species, { kind: "species", name: profile.species });
  if (sb && (sb.damageVulnerabilities || []).some(x => String(x || "").toLowerCase() === v.toLowerCase())) addSrc(sb.name, sbSourceObj);
  for (const r of (defEff?.vulnerabilities || [])) if (r.damageType?.toLowerCase() === v.toLowerCase()) addSrc(r.source, r.sourceObj || r.source);
  return [v.charAt(0).toUpperCase() + v.slice(1), srcs.length ? (typeof renderSourceLinks === "function" ? renderSourceLinks(srcs, { profile, session }) : srcs.map(s => s.label).join(", ")) : "Species / Active effect"];
  });
  showMathPopover(ev.currentTarget, "Damage Vulnerabilities", facts, "SW5e Player's Handbook Ch. 9: Vulnerability doubles damage taken after flat reductions (such as Absorptive armor) and before active reactions like Parry.");
 }, "View vulnerability sources and rules");
 if (vulnPill && vulnIconKey && typeof prependUiIcon === "function") {
  prependUiIcon(vulnPill, vulnIconKey, { className: "swUiIcon--pill", hostClass: "has-ui-icon" });
 }
 }
 if (hasResistance) {
 const resIconKey = (!c.petrified && typeof resolveDamageTypeIconKey === "function")
  ? (allResistances.map(r => resolveDamageTypeIconKey(String(r).replace(/\s*\([^)]*\)$/, ""))).find(Boolean) || "")
  : "";
 const resPill = addDefPill("Resists: " + (c.petrified ? "all damage" : allResistances.join(", ")), "is-resistance", ev => {
  const defEff = typeof resolveDefenseEffects === "function" ? resolveDefenseEffects(profile, session) : null;
  const list = c.petrified ? ["all damage"] : allResistances;
  const facts = list.map(rName => {
  const baseRName = String(rName).replace(/\s*\([^)]*\)$/, "").toLowerCase();
  const srcs = [];
  const seenS = new Set();
  const addSrc = (lbl, srcObj) => {
   const k = normalizeName(lbl);
   if (!k || seenS.has(k)) return;
   seenS.add(k);
   srcs.push({ label: lbl, source: srcObj || lbl });
  };
  if (c.petrified) addSrc("Petrified", { kind: "condition", name: "Petrified" });
  if (session.rage && (baseRName === "kinetic" || baseRName === "energy" || (profile.dewback || []).includes(baseRName))) addSrc("Rage", { kind: "classFeature", name: "Rage", className: "Berserker" });
  if ((sp?.resistances || []).some(x => x.toLowerCase() === baseRName)) addSrc(profile.species, { kind: "species", name: profile.species });
  if (sb && (sb.damageResistances || []).some(x => String(x || "").toLowerCase() === baseRName)) addSrc(sb.name, sbSourceObj);
  for (const r of (defEff?.resistances || [])) if (r.damageType?.toLowerCase() === baseRName) addSrc(r.source, r.sourceObj || r.source);
  return [rName.charAt(0).toUpperCase() + rName.slice(1), srcs.length ? (typeof renderSourceLinks === "function" ? renderSourceLinks(srcs, { profile, session }) : srcs.map(s => s.label).join(", ")) : "Feature / Active effect"];
  });
  showMathPopover(ev.currentTarget, "Damage Resistances", facts, "SW5e Player's Handbook Ch. 9: Resistance halves damage (rounded down) after flat modifiers like Absorptive or Defense Mastery. Multiple resistances to the same type do not stack.");
 }, "View resistance sources and rules");
 if (resPill && resIconKey && typeof prependUiIcon === "function") {
  prependUiIcon(resPill, resIconKey, { className: "swUiIcon--pill", hostClass: "has-ui-icon" });
 }
 }
 const allImmunities = [...new Set([...(def.immunities || []), ...(def.conditionImmunities || [])])];
 if (allImmunities.length) {
 const immIconKey = allImmunities.map(x =>
  (typeof resolveDamageTypeIconKey === "function" ? resolveDamageTypeIconKey(x) : "") ||
  (typeof resolveConditionIconKey === "function" ? resolveConditionIconKey(x) : "")
 ).find(Boolean) || "";
 const immPill = addDefPill("Immune: " + allImmunities.join(", "), "is-immunity", ev => {
  const defEff = typeof resolveDefenseEffects === "function" ? resolveDefenseEffects(profile, session) : null;
  const facts = allImmunities.map(imName => {
  const srcs = [];
  const seenS = new Set();
  const addSrc = (lbl, srcObj) => {
   const k = normalizeName(lbl);
   if (!k || seenS.has(k)) return;
   seenS.add(k);
   srcs.push({ label: lbl, source: srcObj || lbl });
  };
  if ((sp?.immunities || []).some(x => x.toLowerCase() === imName.toLowerCase())) addSrc(profile.species, { kind: "species", name: profile.species });
  if (sb && (sb.damageImmunities || []).some(x => String(x || "").toLowerCase() === imName.toLowerCase())) addSrc(sb.name, sbSourceObj);
  if (sb && (sb.conditionImmunities || []).some(x => String(x || "").toLowerCase() === imName.toLowerCase())) addSrc(sb.name, sbSourceObj);
  for (const r of (defEff?.immunities || [])) if (r.damageType?.toLowerCase() === imName.toLowerCase()) addSrc(r.source, r.sourceObj || r.source);
  for (const ci of (defEff?.conditionImmunities || [])) if (String(ci.condition || "").toLowerCase() === imName.toLowerCase()) addSrc(ci.source, ci.sourceObj || ci.source);
  const capIm = imName.charAt(0).toUpperCase() + imName.slice(1);
  const isCondIm = typeof SW5E_CONDITIONS !== "undefined" && Boolean(SW5E_CONDITIONS[capIm]);
  const valNode = (() => {
   if (!srcs.length && !isCondIm) return "Species / Feature / Active effect";
   const wrap = document.createElement("span");
   if (srcs.length && typeof renderSourceLinks === "function") {
   wrap.append(renderSourceLinks(srcs, { profile, session }));
   } else if (srcs.length) {
   wrap.append(document.createTextNode(srcs.map(s => s.label).join(", ")));
   }
   if (isCondIm && typeof createRuleLink === "function") {
   if (srcs.length) wrap.append(document.createTextNode(" · "));
   wrap.append(createRuleLink(capIm + " rules", { kind: "condition", name: capIm }, { profile, session }));
   }
   return wrap;
  })();
  return [capIm, valNode];
  });
  showMathPopover(ev.currentTarget, "Immunities", facts, "You take 0 damage from listed damage types and cannot suffer listed conditions.");
 }, "View immunity sources");
 if (immPill && immIconKey && typeof prependUiIcon === "function") {
  prependUiIcon(immPill, immIconKey, { className: "swUiIcon--pill", hostClass: "has-ui-icon" });
 }
 }
 const _defEffNow = typeof resolveDefenseEffects === "function" ? resolveDefenseEffects(profile, session) : null;
 const _activeDRs = [];
 if (traits.medHeavyArmorDmgReduction && armor.armor && (armor.armor.armor === "Medium" || armor.armor.armor === "Heavy") && !armor.armorNonproficient) {
 _activeDRs.push({ label: "Defense Mastery", amount: traits.medHeavyArmorDmgReduction, types: "weapon", minDamage: 1, sourceObj: { kind: "fightingMastery", name: "Defense Mastery" } });
 }
 for (const dr of (_defEffNow?.damageReductions || [])) {
 if (dr.source === "Defense Mastery") continue;
 const amt = String(dr.amount || "").toUpperCase() === "PB" ? (profile.proficiency || 2) : Number(dr.amount);
 if (!Number.isFinite(amt) || amt <= 0) continue;
 const types = (dr.damageTypes && dr.damageTypes.length === 1 && dr.damageTypes[0] === "weapon") ? "weapon" : (dr.damageTypes || ["all"]).join("/");
 _activeDRs.push({ label: dr.source || "Damage Reduction", amount: amt, types, minDamage: Number.isFinite(dr.minDamage) ? dr.minDamage : 0, sourceObj: dr.sourceObj || dr.source });
 }
 if (_activeDRs.length) {
 const wepDrTotal = _activeDRs.filter(d => d.types === "weapon").reduce((s, d) => s + d.amount, 0);
 const drPillText = wepDrTotal > 0 && _activeDRs.every(d => d.types === "weapon")
  ? ("DR: −" + wepDrTotal + " weapon (min 1)")
  : ("Damage reduction (" + _activeDRs.length + ")");
 addDefPill(drPillText, "is-resistance", ev => {
  const facts = _activeDRs.map(d => {
  const desc = "−" + d.amount + " " + d.types + " damage (min " + d.minDamage + ")";
  if (typeof createRuleLink === "function" && d.sourceObj) {
   const wrap = document.createElement("span");
   wrap.append(createRuleLink(d.label, d.sourceObj, { profile, session }), document.createTextNode(" · " + desc));
   return [d.label, wrap];
  }
  return [d.label, desc];
  });
  showMathPopover(ev.currentTarget, "Damage Reduction", facts, "SW5e Player's Handbook Ch. 9: Flat damage reduction applies before damage resistance and vulnerability.");
 }, "View active damage reduction");
 }
 if (def.senses.length) {
 addDefPill("Senses: " + def.senses.join(", "), "is-senses", ev => {
  const defEffSenses = _defEffNow?.senses || [];
  const facts = def.senses.map(sn => {
  const exp = _senseExplanation(sn);
  const lowSn = String(sn || "").toLowerCase();
  const matchSrcs = [];
  const seenS = new Set();
  const addSenseSrc = (lbl, srcObj) => {
   const k = normalizeName(lbl);
   if (!k || seenS.has(k)) return;
   seenS.add(k);
   matchSrcs.push({ label: lbl, source: srcObj || lbl });
  };
  for (const ds of defEffSenses) {
   const dsLbl = ds.kind === "senseInvisible" ? "sense invisible" : (ds.kind === "enhancedDarkvision" ? "see in enhanced darkness" : String(ds.kind || "").toLowerCase());
   if (!dsLbl || !lowSn.startsWith(dsLbl)) continue;
   if (ds.kind === "senseInvisible" && ds.sourceObj?.kind === "class" && normalizeName(ds.source) === "scout") {
   addSenseSrc("Supreme Awareness", { kind: "classFeature", name: "Supreme Awareness", className: "Scout" });
   } else if (ds.kind === "blindsense" && ds.sourceObj?.kind === "class" && normalizeName(ds.source) === "operative") {
   addSenseSrc("Blindsense", { kind: "classFeature", name: "Blindsense", className: "Operative" });
   } else if (ds.source) {
   addSenseSrc(ds.source, ds.sourceObj || ds.source);
   }
  }
  if (!matchSrcs.length && sb && sbSourceObj) {
   addSenseSrc(sb.name, sbSourceObj);
  }
  if (matchSrcs.length && typeof renderSourceLinks === "function") {
   const wrap = document.createElement("span");
   wrap.append(renderSourceLinks(matchSrcs, { profile, session }), document.createTextNode(" · " + exp));
   return [sn, wrap];
  }
  return [sn, exp];
  });
  const passives = typeof opts.getPassiveScores === "function" ? opts.getPassiveScores() : null;
  const pPerc = passives?.perception ?? (sb?.senses?.passivePerception ?? (10 + effectiveModifier(profile, session, "Wisdom", c)));
  const pInv = passives?.investigation ?? (10 + effectiveModifier(profile, session, "Intelligence", c));
  showMathPopover(ev.currentTarget, "Special Senses", facts, "Passive Perception (" + pPerc + ") and Passive Investigation (" + pInv + ") apply within your visible/sensory range.");
 }, "View special senses definitions");
 }
 const _interpDef = (txt, iOpts = null) => (typeof interpolateRuleTokens === "function"
 ? interpolateRuleTokens(txt || "", profile, session, iOpts)
 : String(txt || ""));
 if (def.rollModifiers.length) {
 const liveRollMods = def.rollModifiers.map(m => _interpDef(m));
 addDefPill("Active bonuses: " + liveRollMods.join("; "), "is-bonus", ev => {
  const facts = liveRollMods.map((m, i) => ["Modifier " + (i + 1), m]);
  showMathPopover(ev.currentTarget, "Active Roll Modifiers", facts, "Granted by your currently active effects, powers, maneuvers, or features.");
 }, "View active roll modifiers");
 }
 const zeroHp = typeof resolveZeroHpStoppers === "function" ? resolveZeroHpStoppers(profile, session) : null;
 if (zeroHp?.ready?.length) {
 const zLabel = zeroHp.ready.length === 1
  ? ("0 HP: " + zeroHp.ready[0].name)
  : ("0 HP stoppers (" + zeroHp.ready.length + " ready)");
 addDefPill(zLabel, "is-bonus", ev => {
  const facts = zeroHp.ready.map(s => {
  let status = s.mode === "auto" ? "Auto-triggers at 0 HP" : "Prompts at 0 HP";
  if (s.maxUses != null) status += " (" + s.remaining + "/" + s.maxUses + " left)";
  else if (s.saveDCBase) status += " (DC " + s.currentSaveDC + " " + (s.saveAbility || "Constitution") + " save)";
  else if (s.pointPool) status += " (" + (s.pointCost === "all" ? ("all " + s.availablePoints) : s.pointCost) + " " + s.pointPool + " pts)";
  else if (s.consumeEffect) status += " (ends " + s.consumeEffect + ")";
  const zNote = s.note ? _interpDef(s.note) : "";
  const zText = status + (zNote ? " — " + zNote : "");
  const zSrc = s.sourceObj || s.source;
  if (typeof createRuleLink === "function" && zSrc) {
   const wrap = document.createElement("span");
   const zLabelText = (typeof zSrc === "object" && zSrc.name) ? zSrc.name : (typeof zSrc === "string" ? zSrc : s.name);
   wrap.append(createRuleLink(zLabelText, zSrc, { profile, session }), document.createTextNode(" · " + zText));
   return [s.name, wrap];
  }
  return [s.name, zText];
  });
  showMathPopover(ev.currentTarget, "Reduced-to-0 HP Stoppers", facts, "Automatic stoppers trigger when damage reduces you to 0 HP (not killed outright) and disappear here once spent until restored.");
 }, "View ready reduced-to-0 HP stoppers");
 }
 const _incTraits = _defEffNow?.combatTraits || [];
 const traitOaDisadv = Boolean(_incTraits.some(ct => ct.kind === "oaDisadvantage"));
 const avoidantTraits = _incTraits.filter(ct => ct.kind === "incomingCritReduction");
 const regulatedTraits = _incTraits.filter(ct => ct.kind === "regulatedRerollMaxDamage");
 const anyOaDisadv = Boolean(effMods.oaDisadvantage || traitOaDisadv);
 const heavyCritImmune = Boolean(traits.armorExpertHeavyCritImmune && armor.heavy);
 const noIncAdvTraits = c.noIncomingAdvantageTraits || [];
 const recklessIncomingAdv = Boolean(session.reckless && !c.elusiveActive && !c.noIncomingAdvantageActive);
 const incomingAdvantage = c.incomingAdvantage || recklessIncomingAdv;
 if (incomingAdvantage || c.incomingDisadvantage || c.elusiveActive || c.noIncomingAdvantageActive || anyOaDisadv || c.prone || c.nearbyCritical || heavyCritImmune || avoidantTraits.length || regulatedTraits.length) {
 const line = appendText(defense, "button", "Incoming attacks");
 line.type = "button";
 line.className = "defenseFact " + (incomingAdvantage || c.nearbyCritical ? "is-vulnerability" : "is-resistance");
 displayRollBadge(line, incomingAdvantage, c.incomingDisadvantage, c.elusiveActive || c.noIncomingAdvantageActive || c.prone || anyOaDisadv || heavyCritImmune || avoidantTraits.length > 0 || regulatedTraits.length > 0);
 const advList = [
  ...(recklessIncomingAdv ? ["Reckless Attack"] : []),
  ...(c.incomingAdvantageSources || [])
 ];
 const disadvList = [...(c.incomingDisadvantageSources || [])];
 const lkInc = txt => (typeof _linkTextSources === "function" ? _linkTextSources(txt, profile, session) : txt);
 const elusiveFact = c.elusiveActive ? (() => {
  if (typeof createRuleLink === "function") {
  const wrap = document.createElement("span");
  wrap.append(createRuleLink("Elusive", { kind: "classFeature", name: "Elusive", className: "Operative" }, { profile, session }), document.createTextNode(": No attack roll has advantage against you while you aren't incapacitated."));
  return wrap;
  }
  return "Elusive: No attack roll has advantage against you while you aren't incapacitated.";
 })() : "";
 const mkTraitFact = (trList, fallbackText) => {
  if (!trList.length) return "";
  const wrap = document.createElement("span");
  trList.forEach((tr, idx) => {
  if (idx > 0) wrap.append(document.createTextNode("; "));
  const txt = _interpDef(tr.note || fallbackText);
  if (typeof createRuleLink === "function" && tr.sourceObj) {
   wrap.append(createRuleLink(tr.source || "Property", tr.sourceObj, { profile, session }), document.createTextNode(": " + txt));
  } else {
   wrap.append(document.createTextNode((tr.source ? tr.source + ": " : "") + txt));
  }
  });
  return wrap;
 };
 line.addEventListener("click", ev => showMathPopover(ev.currentTarget, "Incoming attacks", [
  ["Advantage", incomingAdvantage ? lkInc(advList.join(", ") || "Active conditions") : ""],
  ["Elusive", elusiveFact],
  ["No attack advantage", mkTraitFact(noIncAdvTraits, "Creatures can't have advantage on attack rolls against you.")],
  ["Disadvantage", c.incomingDisadvantage ? lkInc(disadvList.join(", ") || "Active defense / visibility effect") : ""],
  ["Opportunity attacks", anyOaDisadv ? "Disadvantage against you" : ""],
  ["Prone", c.prone ? "Advantage within 5 ft. Disadvantage farther away." : ""],
  ["Critical hits", heavyCritImmune ? ("Critical hits against you are treated as normal hits (" + (traits.armorExpertSource || "Heavy Armor Mastery") + ").") : (c.nearbyCritical ? "A hit from within 5 ft is critical." : "")],
  ["Crit range reduction", mkTraitFact(avoidantTraits, "Attackers' critical hit range decreases")],
  ["Max damage reroll", mkTraitFact(regulatedTraits, "Attackers must reroll maximum weapon damage dice")]
 ], ""));
 }
 const _defNotes = typeof resolveContextualNotes === "function" ? resolveContextualNotes(profile, session, "defenses") : [];
 const _seenDefPillLabels = new Set();
 const _seenDefSources = new Set();
 for (const dn of _defNotes) {
 const dnOpts = dn.sourceObj?.choice ? { choice: dn.sourceObj.choice } : null;
 const pLbl = _interpDef(dn.pillLabel || "", dnOpts).trim();
 if (!pLbl) continue;
 const pKey = normalizeName(pLbl);
 if (!pKey || _seenDefPillLabels.has(pKey)) continue;
 _seenDefPillLabels.add(pKey);
 if (dn.source) _seenDefSources.add(normalizeName(dn.source));
 const toneCls = dn.pillTone === "vulnerability" ? "is-vulnerability"
  : dn.pillTone === "resistance" ? "is-resistance"
  : dn.pillTone === "immunity" ? "is-immunity"
  : dn.pillTone === "senses" ? "is-senses"
  : "is-bonus";
 addDefPill(pLbl, toneCls, ev => {
  const dnSrc = (dn.sourceObj?.kind === "class" && dn.title && normalizeName(dn.title) !== normalizeName(dn.source))
  ? { kind: "classFeature", name: dn.title, className: dn.source }
  : (dn.sourceObj || (dn.source ? { kind: dn.sourceKind || "", name: dn.source } : null));
  const srcLabelText = dn.title || dn.source || "Feature";
  const srcNode = (typeof createRuleLink === "function" && dnSrc)
  ? createRuleLink(srcLabelText, dnSrc, { profile, session })
  : srcLabelText;
  const castLbl = Number.isFinite(dn.castLevel) && dn.castLevel > 0
  ? ((typeof formatOrdinalLevel === "function" ? formatOrdinalLevel(dn.castLevel) : String(dn.castLevel)) + " level")
  : "";
  showMathPopover(ev.currentTarget, pLbl, [
  ["Rule", _interpDef(dn.text || "", dnOpts)],
  ["Cast level", castLbl],
  ["Source", srcNode]
  ]);
 }, "Inspect defense rule: " + pLbl);
 }
 const _activeRetaliations = (_defEffNow && Array.isArray(_defEffNow.passiveRetaliations)) ? _defEffNow.passiveRetaliations : [];
 for (const pr of _activeRetaliations) {
 if (pr.sourceObj?.kind !== "activePower") continue;
 const prSrcKey = normalizeName(pr.source || pr.sourceObj?.name || "");
 if (prSrcKey && _seenDefSources.has(prSrcKey)) continue;
 const prPower = typeof powerRule === "function" ? powerRule(pr.source || pr.sourceObj?.name || "") : null;
 const prOpts = prPower ? { power: prPower, alignment: prPower.alignment || "" } : null;
 const prLbl = _interpDef(pr.pillLabel || "", prOpts).trim();
 if (!prLbl) continue;
 const pKey = normalizeName(prLbl);
 if (!pKey || _seenDefPillLabels.has(pKey)) continue;
 _seenDefPillLabels.add(pKey);
 if (prSrcKey) _seenDefSources.add(prSrcKey);
 addDefPill(prLbl, "is-bonus", ev => {
  const srcNode = (typeof createRuleLink === "function" && pr.sourceObj)
  ? createRuleLink(pr.source || pr.sourceObj.name, pr.sourceObj, { profile, session })
  : (pr.source || "Active power");
  const castLbl = Number.isFinite(pr.castLevel) && pr.castLevel > 0
  ? ((typeof formatOrdinalLevel === "function" ? formatOrdinalLevel(pr.castLevel) : String(pr.castLevel)) + " level")
  : "";
  showMathPopover(ev.currentTarget, prLbl, [
  ["Rule", _interpDef(pr.note || "", prOpts)],
  ["Cast level", castLbl],
  ["Source", srcNode]
  ]);
 }, "Inspect defense rule: " + prLbl);
 }
 defense.hidden = !defense.childElementCount;
 return defense.childElementCount;
}

function renderHealthBarOnly(profile, session, opts = {}) {
 const maximum = Number.isFinite(opts.maximum) ? opts.maximum : hitPointMaximum(profile, session);
 const hpManualAdj = Number(session?.statModifiers?.hpMax) || 0;
 const hpAdjusted = typeof hasAdjustedStat === "function" ? hasAdjustedStat(profile, session, "hpMax") : Boolean(hpManualAdj);
 const hpEl = getElementById("hp");
 if (hpEl) hpEl.textContent = session.hp;
 const maxHpEl = getElementById("maximumHP");
 if (maxHpEl) {
 maxHpEl.textContent = maximum + (hpAdjusted ? " *" : "");
 const hpReadoutBtn = maxHpEl.closest("button");
 if (hpReadoutBtn) hpReadoutBtn.classList.toggle("is-adjusted", Boolean(hpAdjusted));
 }
 const tempEl = getElementById("temp");
 if (tempEl) tempEl.textContent = session.temp;
 const tempSrcEl = getElementById("tempSource");
 if (tempSrcEl) tempSrcEl.textContent = session.tempSource;
 const hpRatio = maximum > 0 ? (session.hp / maximum) : 0;
 const hpBarEl = getElementById("hpbar");
 const hpState = hpRatio <= 0.25 ? "low" : (hpRatio <= 0.5 ? "mid" : "ok");
 if (hpBarEl) {
 hpBarEl.style.width = (hpRatio * 100) + "%";
 hpBarEl.classList.toggle("is-mid", hpState === "mid");
 hpBarEl.classList.toggle("is-low", hpState === "low");
 if (hpBarEl.parentElement) hpBarEl.parentElement.dataset.hpState = hpState;
 }
 const dashPanelEl = getElementById("dashboard");
 if (dashPanelEl) dashPanelEl.dataset.hpState = hpState;
 const dashHealthEl = dashPanelEl ? dashPanelEl.querySelector(".dashboardHealth") : document.querySelector(".dashboardHealth");
 if (dashHealthEl) dashHealthEl.dataset.hpState = hpState;
 const tempBarEl = getElementById("tempbar");
 if (tempBarEl) tempBarEl.style.width = (maximum > 0 ? Math.min(100, session.temp / maximum * 100) : 0) + "%";
 const _isEmbeddedBar = typeof getActivePlaySurface === "function" && Boolean(getActivePlaySurface());
 const tempLineEl = dashPanelEl ? dashPanelEl.querySelector(".tempLine") : document.querySelector(".tempLine");
 if (tempLineEl) tempLineEl.hidden = !session.temp;
 const clearTempBtn = getElementById("clearTemp");
 if (clearTempBtn) clearTempBtn.hidden = !(Number(session.temp) > 0);
 const deathEl = getElementById("death");
 if (deathEl) deathEl.classList.toggle("hidden", session.hp > 0);
 if (opts.updateSticky !== false && !_isEmbeddedBar) {
 const stickyHp = document.querySelector("#stickyState .stickyMetric");
 if (stickyHp) {
  stickyHp.textContent = "HP " + session.hp + "/" + maximum + (session.temp ? " (+" + session.temp + ")" : "");
 }
 }
 return maximum;
}

function renderHealth(profile, session, effectCount) {
 const _activeSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
 const _liveActor = () => {
 if (_activeSurf) return { profile: _activeSurf.profile, session: _activeSurf.session, surface: _activeSurf };
 if (typeof app !== "undefined" && app?.character) return { profile: app.character.profile, session: app.character.session, surface: null };
 return { profile, session, surface: null };
 };
 const scores = effectiveScores(profile, session);
 const c = conditionState(session, profile);
 const armor = armorStats(profile, session);
 const traits = characterTraits(profile, session);
 const training = effectiveTraining(profile, session);
 const effMods = activeEffectModifiers(profile, session);
 const def = defenseProfile(profile, session);
 const sp = speciesRecord(profile.species);
 const ac = armor.value;
 const maximum = hitPointMaximum(profile, session);

 const _mcEntries = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
 const formHead = getElementById("formTitle")?.closest?.(".dashboardFormHead") || null;
 if (profile.isStatblock && profile.statblock) {
 const sb = profile.statblock;
 getElementById("formTitle").textContent = "CR " + (sb.cr ?? "0") + " · " + (sb.xp || 0).toLocaleString() + " XP";
 if (formHead) formHead.classList.remove("has-portrait");
 const pcArtSlot = _activeSurf ? formHead?.querySelector("[data-surface-slot='pcSheetPortrait']") : getElementById("pcSheetPortrait");
 if (pcArtSlot) {
  pcArtSlot.replaceChildren();
  pcArtSlot.hidden = true;
  delete pcArtSlot.dataset.portraitKey;
 }
 if (formHead && (!_activeSurf || _activeSurf.hostAdapter?.showPortrait !== false) && typeof resolveStatblockArtwork === "function" && typeof createArtworkFigure === "function") {
  formHead.classList.add("is-statblock");
  let artSlot = _activeSurf ? formHead.querySelector("[data-surface-slot='sbSheetArtwork']") : getElementById("sbSheetArtwork");
  if (!artSlot) {
  artSlot = document.createElement("div");
  if (_activeSurf) artSlot.dataset.surfaceSlot = "sbSheetArtwork";
  else artSlot.id = "sbSheetArtwork";
  artSlot.className = "sbSheetArtwork";
  formHead.append(artSlot);
  }
  const sbArt = resolveStatblockArtwork(sb);
  const artKey = sbArt ? (sbArt.url + "|" + (sbArt.isFallback ? "fb" : "img") + "|" + sbArt.name) : "";
  if (artSlot.dataset.artKey !== artKey) {
  artSlot.replaceChildren();
  artSlot.dataset.artKey = artKey;
  if (sbArt) {
   artSlot.hidden = false;
   const fig = createArtworkFigure(sbArt, {
   variant: "statblockSheet",
   onAllFailed: () => { artSlot.hidden = true; }
   });
   if (fig) artSlot.append(fig);
   else artSlot.hidden = true;
  } else {
   artSlot.hidden = true;
  }
  }
 }
 } else {
 getElementById("formTitle").textContent = _mcEntries.length > 1
  ? (typeof formatClassSummary === "function" ? formatClassSummary(profile, session) : profile.className)
  : (session.approach || profile.className);
 if (formHead) formHead.classList.remove("is-statblock");
 const artSlot = _activeSurf ? formHead?.querySelector("[data-surface-slot='sbSheetArtwork']") : getElementById("sbSheetArtwork");
 if (artSlot) {
  artSlot.replaceChildren();
  artSlot.hidden = true;
  delete artSlot.dataset.artKey;
 }
 if (formHead && (!_activeSurf || _activeSurf.hostAdapter?.showPortrait !== false) && typeof resolveCharacterPortrait === "function" && typeof createPortraitElement === "function") {
  let pcSlot = _activeSurf ? formHead.querySelector("[data-surface-slot='pcSheetPortrait']") : getElementById("pcSheetPortrait");
  if (!pcSlot) {
  pcSlot = document.createElement("div");
  if (_activeSurf) pcSlot.dataset.surfaceSlot = "pcSheetPortrait";
  else pcSlot.id = "pcSheetPortrait";
  pcSlot.className = "pcSheetPortrait";
  formHead.prepend(pcSlot);
  }
  const pData = resolveCharacterPortrait(profile, session);
  if (pData) {
  formHead.classList.add("has-portrait");
  pcSlot.hidden = false;
  const pCfg = pData.portrait || {};
  const pUrlKey = typeof portraitUrlFingerprint === "function" ? portraitUrlFingerprint(pData.url) : pData.url;
  const pKey = [pUrlKey, pData.resolvedSource, pData.isFallback ? "fb" : (pData.isSvgPreset ? "svg" : "img"), pCfg.presetId || "", pCfg.shape, pCfg.zoom, pCfg.focalX, pCfg.focalY].join("|");
  if (pcSlot.dataset.portraitKey !== pKey) {
   pcSlot.replaceChildren();
   pcSlot.dataset.portraitKey = pKey;
   const portraitEl = createPortraitElement(pData, { variant: "header", decorative: true });
   if (_activeSurf && typeof _activeSurf.hostAdapter?.onPortraitClick !== "function") {
   if (portraitEl) pcSlot.append(portraitEl);
   } else {
   const trigBtn = document.createElement("button");
   trigBtn.type = "button";
   if (_activeSurf) trigBtn.dataset.surfaceSlot = "pcSheetPortraitBtn";
   else trigBtn.id = "pcSheetPortraitBtn";
   trigBtn.className = "pcPortraitTrigger";
   trigBtn.setAttribute("aria-haspopup", "dialog");
   trigBtn.setAttribute("aria-label", "Adjust character portrait framing");
   if (portraitEl) trigBtn.append(portraitEl);
   trigBtn.addEventListener("click", ev => {
    if (_activeSurf && typeof _activeSurf.hostAdapter?.onPortraitClick === "function") {
    _activeSurf.hostAdapter.onPortraitClick(ev.currentTarget, { profile: _activeSurf.profile, session: _activeSurf.session, handle: _activeSurf.handle });
    } else if (typeof openPortraitModal === "function") {
    openPortraitModal(ev.currentTarget);
    }
   });
   pcSlot.append(trigBtn);
   }
  }
  if (pData.pendingSpeciesLoad) {
   const loader = typeof loadSpeciesFlavorCatalog === "function"
   ? loadSpeciesFlavorCatalog()
   : (typeof loadLazyScript === "function" ? loadLazyScript("catalogs/species-flavor.js") : null);
   if (loader && typeof loader.then === "function") {
   loader.then(() => {
    if (_activeSurf) _activeSurf.handle?.rerender();
    else if (app.character && !app.character.profile?.isStatblock && typeof render === "function") render();
   }).catch(() => {});
   }
  }
  } else {
  formHead.classList.remove("has-portrait");
  pcSlot.replaceChildren();
  pcSlot.hidden = true;
  delete pcSlot.dataset.portraitKey;
  }
 }
 }
 const roleRoot = getElementById("formRole");
 roleRoot.replaceChildren();
 roleRoot.className = "dashMetaStrip muted";
 if (profile.isStatblock && profile.statblock) {
 const sb = profile.statblock;
 const typeBits = [sb.size, sb.creatureType + (sb.subtype ? " (" + sb.subtype + ")" : ""), sb.alignment].filter(Boolean).join(" · ");
 if (typeBits) appendText(roleRoot, "span", typeBits);
 if (sb.languages && sb.languages.length) appendText(roleRoot, "span", "Languages: " + sb.languages.join(", "));
 } else if (profile.background) {
 appendText(roleRoot, "span", profile.background);
 }
 const profBtn = appendText(roleRoot, "button", "Prof +" + (profile.proficiency || 2));
 profBtn.type = "button";
 profBtn.className = "dashMetaBtn";
 profBtn.setAttribute("aria-label", "Proficiency bonus +" + (profile.proficiency || 2));
 profBtn.addEventListener("click", ev => {
 const lvl = profile.level || 1;
 const prof = profile.proficiency || 2;
 if (profile.isStatblock && profile.statblock) {
  const crStr = String(profile.statblock.cr ?? "0");
  showMathPopover(ev.currentTarget, "Proficiency Bonus", [
  ["Challenge Rating", "CR " + crStr],
  ["Progression", "CR 0–4: +2 · CR 5–8: +3 · CR 9–12: +4 · CR 13–16: +5 · CR 17–20: +6 · CR 21+: +7 to +9"]
  ], "Added to proficient attacks, saving throws, skills, and power save DCs.", [], {
  rule: "Statblock CR Proficiency Bonus",
  equation: "CR " + crStr,
  total: signed(prof)
  });
  return;
 }
 showMathPopover(ev.currentTarget, "Proficiency Bonus", [
  ["Progression", "L1–4: +2 · L5–8: +3 · L9–12: +4 · L13–16: +5 · L17–20: +6"]
 ], "Added to proficient weapon attacks, proficient skills & saving throws, and your power/maneuver save DCs.", [], {
  rule: "floor((Level − 1) / 4) + 2",
  equation: "floor((" + lvl + " − 1) / 4) + 2",
  total: signed(prof)
 });
 });
 const castNow = typeof castingStats === "function" ? castingStats(profile, session) : null;
 const _powAtkDiceCtx = () => {
 const info = typeof resolveActivePowerAttackBonusDice === "function" ? resolveActivePowerAttackBonusDice(profile, session) : { dice: [], breakdown: [] };
 const terms = (info.breakdown || []).map(b => {
  const rawD = String(b.die || b.dice || "").trim().replace(/^[+\u2212-]/, "");
  const sgn = (b.sign === "-" || b.sign === "\u2212") ? "\u2212" : "+";
  return rawD ? { label: b.label || "Bonus die", value: sgn + rawD, signed: true, ...(b.source ? { source: b.source } : {}) } : null;
 }).filter(Boolean);
 const fmt = val => (typeof formatToHitDisplay === "function" && info.dice.length) ? formatToHitDisplay(val, info.dice) : signed(val);
 return { terms, fmt };
 };
 if (castNow?.hasForce) {
 const fAdj = Boolean(castNow.manualForceDC || castNow.manualForceAttack);
 const fLabel = (castNow.lightDC !== castNow.darkDC
  ? ("Force DC " + castNow.lightDC + "/" + castNow.darkDC)
  : ("Force DC " + castNow.forceDC)) + (fAdj ? " *" : "");
 const fBtn = appendText(roleRoot, "button", fLabel);
 fBtn.type = "button";
 fBtn.className = "dashMetaBtn" + (fAdj ? " is-adjusted" : "");
 fBtn.dataset.forceDcBtn = "1";
 fBtn.addEventListener("click", ev => {
  const prof = profile.proficiency || 2;
  const wisM = modifier(scores.Wisdom || 10);
  const chaM = modifier(scores.Charisma || 10);
  const splitForce = castNow.lightDC !== castNow.darkDC;
  const manFDC = Number(castNow.manualForceDC) || 0;
  const manFAtk = Number(castNow.manualForceAttack) || 0;
  const univPref = typeof normalizeUniversalForceAbility === "function"
  ? normalizeUniversalForceAbility(session?.universalForceAbility)
  : "";
  const univCtx = typeof resolveForceCastingContext === "function"
  ? resolveForceCastingContext(profile, session, { alignment: "Universal", casting: castNow })
  : null;
  const univDC = univCtx?.dc ?? (castNow.universalForceDC || Math.max(castNow.lightDC || 0, castNow.darkDC || 0) || castNow.forceDC);
  const univAb = univCtx?.ability || castNow.forceAbility || "Wisdom / Charisma";
  const univAtk = Number.isFinite(univCtx?.attack) ? univCtx.attack : castNow.forceAttack;
  const { terms: fPowDiceTerms, fmt: fmtFAtk } = _powAtkDiceCtx();
  const forceFormulas = splitForce ? [
  {
   label: "Light Side DC",
   rule: "8 + Proficiency + WIS" + (manFDC ? " + Manual" : ""),
   terms: [{ value: "8", raw: true }, { label: "Prof", value: signed(prof), signed: true }, { label: "WIS", value: signed(wisM), signed: true }, ...(manFDC ? [{ label: "Manual", value: signed(manFDC), signed: true }] : [])],
   total: "DC " + castNow.lightDC
  },
  {
   label: "Dark Side DC",
   rule: "8 + Proficiency + CHA" + (manFDC ? " + Manual" : ""),
   terms: [{ value: "8", raw: true }, { label: "Prof", value: signed(prof), signed: true }, { label: "CHA", value: signed(chaM), signed: true }, ...(manFDC ? [{ label: "Manual", value: signed(manFDC), signed: true }] : [])],
   total: "DC " + castNow.darkDC
  },
  {
   label: "Light Power Attack",
   rule: "Proficiency + WIS" + (manFAtk ? " + Manual" : "") + (fPowDiceTerms.length ? " + Bonuses" : ""),
   terms: [{ label: "Prof", value: signed(prof), signed: true }, { label: "WIS", value: signed(wisM), signed: true }, ...(manFAtk ? [{ label: "Manual", value: signed(manFAtk), signed: true }] : []), ...fPowDiceTerms],
   total: fmtFAtk(castNow.lightAttack)
  },
  {
   label: "Dark Power Attack",
   rule: "Proficiency + CHA" + (manFAtk ? " + Manual" : "") + (fPowDiceTerms.length ? " + Bonuses" : ""),
   terms: [{ label: "Prof", value: signed(prof), signed: true }, { label: "CHA", value: signed(chaM), signed: true }, ...(manFAtk ? [{ label: "Manual", value: signed(manFAtk), signed: true }] : []), ...fPowDiceTerms],
   total: fmtFAtk(castNow.darkAttack)
  }
  ] : [
  {
   label: "Save DC",
   rule: "8 + Proficiency + " + (castNow.forceAbility || "Casting Mod").slice(0, 3).toUpperCase() + (manFDC ? " + Manual" : ""),
   terms: [
   { value: "8", raw: true },
   { label: "Prof", value: signed(prof), signed: true },
   { label: (castNow.forceAbility || "WIS").slice(0, 3).toUpperCase(), value: signed(castNow.forceDC - 8 - prof - manFDC), signed: true },
   ...(manFDC ? [{ label: "Manual", value: signed(manFDC), signed: true }] : [])
   ],
   total: "DC " + castNow.forceDC
  },
  {
   label: "Power Attack",
   rule: "Proficiency + " + (castNow.forceAbility || "Casting Mod").slice(0, 3).toUpperCase() + (manFAtk ? " + Manual" : "") + (fPowDiceTerms.length ? " + Bonuses" : ""),
   terms: [
   { label: "Prof", value: signed(prof), signed: true },
   { label: (castNow.forceAbility || "WIS").slice(0, 3).toUpperCase(), value: signed(castNow.forceAttack - prof - manFAtk), signed: true },
   ...(manFAtk ? [{ label: "Manual", value: signed(manFAtk), signed: true }] : []),
   ...fPowDiceTerms
   ],
   total: fmtFAtk(castNow.forceAttack)
  }
  ];
  const fTrig = ev.currentTarget;
  const forceNote = univPref
  ? ("Universal Force powers use " + univPref + " (selected). Light Side uses " + (castNow.lightAbility || "Wisdom") + "; Dark Side uses " + (castNow.darkAbility || "Charisma") + ".")
  : "Universal Force powers use whichever Forcecasting ability modifier is higher.";
  const renderUniversalForceChoice = !profile.isStatblock ? (pop => {
  const wrap = appendText(pop, "div", "");
  wrap.className = "forceAbilityChoiceRow";
  appendText(wrap, "div", "Universal Forcecasting Ability").className = "forceAbilityChoiceLabel";
  const group = appendText(wrap, "div", "");
  group.className = "abilityModeToggle";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Universal Forcecasting Ability");
  for (const [val, key, lbl] of [["", "auto", "Auto (Higher)"], ["Wisdom", "wisdom", "Wisdom"], ["Charisma", "charisma", "Charisma"]]) {
   const b = appendText(group, "button", lbl);
   b.type = "button";
   const isAct = univPref === val;
   b.className = "abilityModeBtn" + (isAct ? " is-active" : "");
   b.setAttribute("aria-pressed", String(isAct));
   b.dataset.universalForceOpt = key;
   b.addEventListener("click", evBtn => {
   evBtn.stopPropagation();
   if (univPref === val) return;
   update("Universal Forcecasting ability set to " + (val || "Auto (Higher)"), next => { next.universalForceAbility = val; });
   const nextTrig = document.querySelector("[data-force-dc-btn]");
   if (nextTrig) {
    closeMathPopover(false);
    nextTrig.click();
    document.querySelector('.mathPopover [data-universal-force-opt="' + key + '"]')?.focus({ preventScroll: true });
   }
   });
  }
  }) : null;
  showMathPopover(fTrig, "Forcecasting", [
  ["Universal DC", (splitForce || univPref) ? ("DC " + univDC + " (" + univAb + (univPref ? ", selected" : ", auto") + ")") : ""],
  ["Universal Attack", (splitForce || univPref) ? (fmtFAtk(univAtk) + " (" + univAb + ")") : ""],
  ["Ability", univAb],
  ["Max power level", castNow.maxForceLevel ? "Level " + castNow.maxForceLevel : "At-will"]
  ], forceNote, [
  { label: fAdj ? "Override *" : "Override", onClick: () => openCastingOverrideDialog("force", fTrig) }
  ], forceFormulas, renderUniversalForceChoice);
 });
 }
 if (castNow?.hasTech) {
 const tAdj = Boolean(castNow.manualTechDC || castNow.manualTechAttack);
 const tBtn = appendText(roleRoot, "button", "Tech DC " + castNow.techDC + (tAdj ? " *" : ""));
 tBtn.type = "button";
 tBtn.className = "dashMetaBtn" + (tAdj ? " is-adjusted" : "");
 tBtn.addEventListener("click", ev => {
  const prof = profile.proficiency || 2;
  const abName = (castNow.techAbility || "Intelligence").slice(0, 3).toUpperCase();
  const manTDC = Number(castNow.manualTechDC) || 0;
  const manTAtk = Number(castNow.manualTechAttack) || 0;
  const castMod = castNow.techDC - 8 - prof - manTDC;
  const { terms: tPowDiceTerms, fmt: fmtTAtk } = _powAtkDiceCtx();
  const tAtkTotal = fmtTAtk(castNow.techAttack);
  const tTrig = ev.currentTarget;
  showMathPopover(tTrig, "Techcasting", [
  ["Ability", castNow.techAbility || "Intelligence"],
  ["Max power level", castNow.maxTechLevel ? "Level " + castNow.maxTechLevel : "At-will"]
  ], "Tech powers use a wristpad (or class-granted tools for Engineers) as a focus and spend Tech Points (short rest).", [
  { label: tAdj ? "Override *" : "Override", onClick: () => openCastingOverrideDialog("tech", tTrig) }
  ], [
  {
   label: "Save DC",
   rule: "8 + Proficiency + " + abName + (manTDC ? " + Manual" : ""),
   terms: [{ value: "8", raw: true }, { label: "Prof", value: signed(prof), signed: true }, { label: abName, value: signed(castMod), signed: true }, ...(manTDC ? [{ label: "Manual", value: signed(manTDC), signed: true }] : [])],
   total: "DC " + castNow.techDC
  },
  {
   label: "Power Attack",
   rule: "Proficiency + " + abName + (manTAtk ? " + Manual" : "") + (tPowDiceTerms.length ? " + Bonuses" : ""),
   terms: [{ label: "Prof", value: signed(prof), signed: true }, { label: abName, value: signed(castNow.techAttack - prof - manTAtk), signed: true }, ...(manTAtk ? [{ label: "Manual", value: signed(manTAtk), signed: true }] : []), ...tPowDiceTerms],
   total: tAtkTotal
  }
  ]);
 });
 }
 const focNow = typeof focusStats === "function" ? focusStats(profile, session) : null;
 if (focNow?.hasFocus) {
 const focAdj = Boolean(focNow.manualFocusDC || focNow.manualFocusAttack);
 const focusBtn = appendText(roleRoot, "button", "Focus DC " + focNow.focusDC + (focAdj ? " *" : ""));
 focusBtn.type = "button";
 focusBtn.className = "dashMetaBtn" + (focAdj ? " is-adjusted" : "");
 focusBtn.addEventListener("click", ev => {
  const prof = focNow.prof;
  const focusAb = focNow.ability;
  const focusMod = focNow.mod;
  const manDC = focNow.manualFocusDC;
  const manAtk = focNow.manualFocusAttack;
  const abShort = focusAb.slice(0, 3).toUpperCase();
  const focusFeatLink = typeof createRuleLink === "function"
  ? createRuleLink("Focus", { kind: "classFeature", name: "Focus", className: "Monk" }, { profile, session })
  : "Focus";
  const focusOvTrait = (typeof resolveDefenseEffects === "function" && !["Wisdom", "Charisma"].includes(focusAb))
  ? (resolveDefenseEffects(profile, session).combatTraits || []).find(ct => ct.kind === "focusAbilityOverride" && ct.sourceObj)
  : null;
  const focusAbVal = (focusOvTrait && typeof createRuleLink === "function")
  ? (() => { const sp = document.createElement("span"); sp.append(document.createTextNode(focusAb + " ("), createRuleLink(focusOvTrait.sourceObj.name || focusOvTrait.source || "Override", focusOvTrait.sourceObj, { profile, session }), document.createTextNode(")")); return sp; })()
  : focusAb;
  const focTrig = ev.currentTarget;
  showMathPopover(focTrig, "Monk Focus", [
  ["Feature", focusFeatLink],
  ["Focus ability", focusAbVal],
  ["Focus Points", (() => { const _fAct = _liveActor(); const fLive = typeof focusStats === "function" ? focusStats(_fAct.profile, _fAct.session) : focNow; return fLive.focusRemaining + " / " + fLive.focusMax + (fLive.manualFocusMax ? " *" : "") + (fLive.tempFocusMaxReduction ? (" (−" + fLive.tempFocusMaxReduction + " max)") : ""); })()],
  ["Recharge", "Short or long rest (30 minutes of meditation)"]
  ], "Used for Monk focus features such as Stunning Strike and focus attacks.", [
  { label: focAdj ? "Override *" : "Override", onClick: () => openCastingOverrideDialog("focus", focTrig) }
  ], [
  {
   label: "Focus Save DC",
   rule: "8 + Proficiency + " + abShort + (manDC ? " + Manual" : ""),
   terms: [
   { value: "8", raw: true },
   { label: "Prof", value: signed(prof), signed: true },
   { label: abShort, value: signed(focusMod), signed: true },
   ...(manDC ? [{ label: "Manual", value: signed(manDC), signed: true }] : [])
   ],
   total: "DC " + focNow.focusDC
  },
  {
   label: "Focus Attack",
   rule: "Proficiency + " + abShort + (manAtk ? " + Manual" : ""),
   terms: [
   { label: "Prof", value: signed(prof), signed: true },
   { label: abShort, value: signed(focusMod), signed: true },
   ...(manAtk ? [{ label: "Manual", value: signed(manAtk), signed: true }] : [])
   ],
   total: signed(focNow.focusAttack)
  }
  ]);
 });
 }
 const supNow = !profile.isStatblock && typeof superiorityStats === "function" ? superiorityStats(profile, session) : null;
 const hasManeuverDomain = Boolean(supNow && (supNow.qty > 0 || supNow.knownCap > 0 || supNow.freeD4Max > 0 || supNow.splashFighterD4Max > 0 || (Array.isArray(session.maneuvers) && session.maneuvers.length > 0)));
 if (hasManeuverDomain) {
 const isSplashOnly = supNow.qty === 0 && supNow.splashFighterD4Max > 0;
 const mAdj = Boolean(supNow.manualManeuverDC);
 const mainDc = isSplashOnly ? supNow.splashFighterDC : supNow.generalDC;
 const mBtn = appendText(roleRoot, "button", "Maneuver DC " + mainDc + (mAdj ? " *" : ""));
 mBtn.type = "button";
 mBtn.className = "dashMetaBtn" + (mAdj ? " is-adjusted" : "");
 mBtn.addEventListener("click", ev => {
  const prof = profile.proficiency || 2;
  const manDC = supNow.manualManeuverDC || 0;
  const mTrig = ev.currentTarget;
  const formulas = isSplashOnly ? [
  {
   label: "Maneuver Save DC",
   rule: "8 + Proficiency + STR/DEX" + (manDC ? " + Manual" : ""),
   terms: [
   { value: "8", raw: true },
   { label: "Prof", value: signed(prof), signed: true },
   { label: "STR/DEX", value: signed(supNow.splashFighterDC - 8 - prof - manDC), signed: true },
   ...(manDC ? [{ label: "Manual", value: signed(manDC), signed: true }] : [])
   ],
   total: "DC " + supNow.splashFighterDC
  }
  ] : [
  {
   label: "Physical Maneuver DC",
   rule: "8 + Proficiency + Best Physical Mod" + (manDC ? " + Manual" : ""),
   terms: [
   { value: "8", raw: true },
   { label: "Prof", value: signed(prof), signed: true },
   { label: "Phys", value: signed(supNow.physicalMod), signed: true },
   ...(manDC ? [{ label: "Manual", value: signed(manDC), signed: true }] : [])
   ],
   total: "DC " + supNow.physicalDC
  },
  {
   label: "Mental Maneuver DC",
   rule: "8 + Proficiency + Best Mental Mod" + (manDC ? " + Manual" : ""),
   terms: [
   { value: "8", raw: true },
   { label: "Prof", value: signed(prof), signed: true },
   { label: "Ment", value: signed(supNow.mentalMod), signed: true },
   ...(manDC ? [{ label: "Manual", value: signed(manDC), signed: true }] : [])
   ],
   total: "DC " + supNow.mentalDC
  },
  {
   label: "General Maneuver DC",
   rule: "8 + Proficiency + Best Ability Mod" + (manDC ? " + Manual" : ""),
   terms: [
   { value: "8", raw: true },
   { label: "Prof", value: signed(prof), signed: true },
   { label: "Best", value: signed(supNow.generalMod), signed: true },
   ...(manDC ? [{ label: "Manual", value: signed(manDC), signed: true }] : [])
   ],
   total: "DC " + supNow.generalDC
  }
  ];
  showMathPopover(mTrig, "Maneuvers & Superiority", [
  ["Superiority Dice", (() => { const _sAct = _liveActor(); const sLive = typeof superiorityStats === "function" ? superiorityStats(_sAct.profile, _sAct.session) : supNow; return sLive.qty > 0 ? (sLive.remaining + " / " + sLive.qty + " " + sLive.size + (sLive.manualSuperiorityMax ? " *" : "")) : (sLive.splashFighterD4Max ? (sLive.splashFighterD4Max + " d4 (Splash)") : "—"); })()],
  ["Maneuvers known", (session.maneuvers || []).length + (supNow.knownCap ? (" / " + supNow.knownCap) : "")]
  ], "Physical maneuvers use Strength, Dexterity, or Constitution; Mental maneuvers use Intelligence, Wisdom, or Charisma; General maneuvers use your highest ability modifier.", [
  { label: mAdj ? "Override *" : "Override", onClick: () => openManeuverOverrideDialog(mTrig) }
  ], formulas);
 });
 }
 if (!profile.isStatblock) {
 const inspBtn = appendText(roleRoot, "button", session.inspiration ? "Inspiration: On" : "Inspiration");
 inspBtn.type = "button";
 inspBtn.className = "dashMetaBtn inspirationBtn";
 inspBtn.setAttribute("aria-pressed", String(Boolean(session.inspiration)));
 inspBtn.addEventListener("click", () => update(
  session.inspiration
  ? "Spent Inspiration"
  : "Gained Inspiration — spend for advantage on 1 attack, save, or check, or pass to an ally",
  next => { next.inspiration = !next.inspiration; }
 ));
 }

 renderHealthBarOnly(profile, session, { maximum, updateSticky: false });

 const hasResistance = c.petrified || def.resistances.length > 0;
 const resBtn = getElementById("damageResisted");
 if (resBtn) {
 resBtn.hidden = !hasResistance;
 if (!hasResistance) resBtn.setAttribute("aria-pressed", "false");
 }
 const corrBtn = getElementById("damageCorroded");
 if (corrBtn) {
 corrBtn.hidden = !c.corroded;
 if (!c.corroded) corrBtn.setAttribute("aria-pressed", "false");
 else corrBtn.textContent = "Weapon (+" + c.corroded + ")";
 }
 const fanaticBtn = getElementById("fanaticTempBtn");
 if (fanaticBtn) {
 fanaticBtn.hidden = !traits.fanatic;
 fanaticBtn.disabled = c.dead;
 }

 renderDefensePills(getElementById("defense"), profile, session, {
 conditions: c,
 armor,
 traits,
 effMods,
 def,
 skipEncumbrance: Boolean(profile.isStatblock),
 getPassiveScores: () => ({ perception: passivePerc, investigation: passiveInv })
 });

 getElementById("shortRest").disabled = c.dead;
 getElementById("longRest").disabled = c.dead;

 const form = getElementById("formData");
 form.replaceChildren();
 const list = appendText(form, "dl", "");
 list.className = "formStats";

 const spd = speedBreakdown(profile, session, c);
 const dexMod = effectiveModifier(profile, session, "Dexterity", c);
 const intMod = effectiveModifier(profile, session, "Intelligence", c);
 const initEff = typeof resolveInitiativeEffects === "function" ? resolveInitiativeEffects(profile, session) : { bonus: 0, advantage: false, proficiency: false, halfProficiency: false, halfProficiencySources: [], abilityAdds: [], abilityOverrides: [], dice: [], notes: [], sources: [] };
 let initAbility = "Dexterity";
 let initOverrideSource = "";
 let effInitMod = dexMod;
 for (const ov of initEff.abilityOverrides || []) {
 const ab = String(ov.ability || "");
 const isForceAb = ab.toLowerCase() === "forcecasting";
 const resolvedAb = isForceAb ? (castingStats(profile, session).forceAbility || "Wisdom") : ab;
 const cand = isForceAb ? Math.max(effectiveModifier(profile, session, "Wisdom", c), effectiveModifier(profile, session, "Charisma", c)) : effectiveModifier(profile, session, resolvedAb, c);
 if (ov.mode === "replace" || cand > effInitMod) {
  effInitMod = cand;
  initAbility = resolvedAb;
  initOverrideSource = ov.source || "Feature";
 }
 }
 const ledByForceInit = (traits.isSentinel && !traits.alert && !initEff.proficiency) ? Math.floor((profile.proficiency || 2) / 2) : 0;
 const halfProfInit = ((traits.isSentinel || initEff.halfProficiency) && !traits.alert && !initEff.proficiency) ? Math.floor((profile.proficiency || 2) / 2) : 0;
 const effInitProf = (traits.alert || initEff.proficiency) ? profile.proficiency : halfProfInit;
 const effInitAbilityAdd = initEff.abilityAdds.reduce((sum, a) => sum + Math.max(Number.isFinite(a.minBonus) ? a.minBonus : -Infinity, modifier(scores[a.ability] || 10)), 0);
 const manualInitMod = Number(session.statModifiers?.initiative) || 0;
 const initBase = (profile.initiativeOverride ??
 (effInitMod + effInitProf + (profile.initiativeBonus || 0))) + (effMods.initiativeFlatBonus || 0) + (initEff.bonus || 0) + effInitAbilityAdd + manualInitMod;
 const initMode = checkMode(profile, session, initAbility, null, armor);
 if (effMods.initiativeAdv) {
 initMode.advantage = dedupeSources([initMode.advantage, "Active power"].filter(Boolean)).join(", ");
 }
 if (initEff.advantage) {
 const srcList = (initEff.advantageSources && initEff.advantageSources.length) ? initEff.advantageSources : ["Feature"];
 initMode.advantage = dedupeSources([initMode.advantage, ...srcList].filter(Boolean)).join(", ");
 }
 const percSkEff = typeof resolveSkillEffects === "function" ? resolveSkillEffects(profile, session, "Perception", "Wisdom", c) : null;
 const invSkEff = typeof resolveSkillEffects === "function" ? resolveSkillEffects(profile, session, "Investigation", "Intelligence", c) : null;
 const percPassiveBonus = percSkEff ? (percSkEff.passiveBonus || 0) : (traits.passiveBonus || 0);
 const invPassiveBonus = invSkEff ? (invSkEff.passiveBonus || 0) : (traits.passiveBonus || 0);
 const manualPercMod = Number(session.statModifiers?.passivePerception) || 0;
 const manualInvMod = Number(session.statModifiers?.passiveInvestigation) || 0;
 const ledByForcePerc = (!training.Perception && (traits.isSentinel || percSkEff?.halfProficiency)) ? Math.floor((profile.proficiency || 2) / 2) : 0;
 const ledByForceInv = (!training.Investigation && (traits.isSentinel || invSkEff?.halfProficiency)) ? Math.floor((profile.proficiency || 2) / 2) : 0;
 const passivePerc = 10 + effectiveModifier(profile, session, "Wisdom", c) + (training.Perception || 0) * profile.proficiency + ledByForcePerc + percPassiveBonus + manualPercMod;
 const passiveInv = 10 + effectiveModifier(profile, session, "Intelligence", c) + (training.Investigation || 0) * profile.proficiency + ledByForceInv + invPassiveBonus + manualInvMod;

 const speedNotes = [
 c.prone ? "Standing up from Prone costs half your speed." : "",
 ...(spd.notes || [])
 ].filter(Boolean).join("\n");

 const acFacts = () => {
 const { profile: p, session: s } = _liveActor();
 const a = armorStats(p, s);
 const armVal = a.armor?.name
  ? (typeof createRuleLink === "function" ? createRuleLink(a.armor.name, { kind: "equipment", name: a.armor.name }, { profile: p, session: s }) : a.armor.name)
  : (a.unarmoredLabel && typeof createRuleLink === "function"
  ? createRuleLink(
   a.unarmoredLabel,
   a.unarmoredDefenseClass ? { kind: "classFeature", name: "Unarmored Defense", className: a.unarmoredDefenseClass } : a.unarmoredLabel,
   { profile: p, session: s }
   )
  : a.unarmoredLabel);
 const shVal = a.shield?.name
  ? (typeof createRuleLink === "function" ? createRuleLink(a.shield.name, { kind: "equipment", name: a.shield.name }, { profile: p, session: s }) : a.shield.name)
  : "";
 const effVal = a.effectSources.length
  ? (typeof _linkTextSources === "function" ? _linkTextSources(a.effectSources.join(", "), p, s) : a.effectSources.join(", "))
  : "";
 const propNotes = [];
 const defNotesNow = typeof resolveContextualNotes === "function" ? resolveContextualNotes(p, s, "defenses") : [];
 for (const cn of defNotesNow) {
  if (cn.sourceKind === "property" || cn.sourceObj?.propertyKind === "armorProperty") {
  propNotes.push((cn.title || cn.source) + ": " + cn.text);
  }
 }
 const defTraitsNow = typeof resolveDefenseEffects === "function" ? (resolveDefenseEffects(p, s).combatTraits || []) : [];
 for (const ct of defTraitsNow) {
  if (ct.sourceObj?.propertyKind === "armorProperty" && ct.note) {
  propNotes.push((ct.source || "Property") + ": " + ct.note);
  }
 }
 const itemAcVal = Array.isArray(a.itemACSources) && a.itemACSources.length
  ? a.itemACSources.map(src => src.label + " (" + signed(src.value) + ")").join(", ")
  : "";
 const shStatusVal = !a.shield ? ""
  : a.lightShieldSuppressed ? ("Suppressed (" + (a.lightShieldSuppressedReason || "Hand full") + ") · +0 AC")
  : a.shieldSizeBlocked ? (a.shieldSizeBlockedReason || "Blocked by size · +0 AC")
  : a.shieldAnchored ? "Anchored · +0 shield AC"
  : "";
 return [
  ["Armor", armVal],
  ["Shield", shVal],
  ["Shield status", shStatusVal],
  ["Item AC bonuses", itemAcVal],
  ["Active effects", effVal],
  ["Armor & shield traits", propNotes.length ? (typeof _linkTextSources === "function" ? _linkTextSources(propNotes.join(" · "), p, s) : propNotes.join(" · ")) : ""],
  ["Export adjustment", p.acBonus ? signed(p.acBonus) : ""],
  ["Export override", p.acOverride]
 ];
 };
 const speedFacts = () => {
 const { profile: p, session: s } = _liveActor();
 const cond = conditionState(s, p);
 const sp2 = speedBreakdown(p, s, cond);
 const baseSpeedOrigin = (p.isStatblock && p.statblock?.name) ? p.statblock.name : (p.species || "Base");
 return [
  ["Walking speed", sp2.live + " ft (base " + sp2.speciesBase + " ft · " + baseSpeedOrigin + ")"],
  ["Climbing speed", sp2.modes.climb ? sp2.modes.climb + " ft" : ""],
  ["Swimming speed", sp2.modes.swim ? sp2.modes.swim + " ft" : ""],
  ["Flying speed", sp2.modes.fly ? sp2.modes.fly + " ft" : ""],
  ["Burrowing speed", sp2.modes.burrow ? sp2.modes.burrow + " ft" : ""],
  ["Crawling speed", sp2.modes.crawl ? sp2.modes.crawl + " ft" : ""],
  ["Unarmored Movement", sp2.unarmoredBonus ? (() => {
  const umTxt = "+" + sp2.unarmoredBonus + " ft" + (((typeof classLevelOf === "function" ? classLevelOf(p, "Monk") : (normalizeName(p.className) === "monk" ? (p.level || 1) : 0)) >= 9) ? " (vertical surfaces & liquids)" : "");
  return typeof createRuleLink === "function" ? createRuleLink(umTxt, { kind: "classFeature", name: "Unarmored Movement", className: "Monk" }, { profile: p, session: s }) : umTxt;
  })() : ""],
  ["Feats", sp2.featSources.length ? (typeof _linkTextSources === "function" ? _linkTextSources(sp2.featSources.join(", "), p, s) : sp2.featSources.join(", ")) : ""],
  ["Active effects", sp2.effectSources.length ? (typeof _linkTextSources === "function" ? _linkTextSources(sp2.effectSources.join(", "), p, s) : sp2.effectSources.join(", ")) : ""],
  ["Gear & trait modifiers", (() => {
  const nonZeroMults = (sp2.primitiveWalkMultiplierSources || []).filter(m => m.multiplier !== 0);
  const flatSources = sp2.primitiveWalkSources || [];
  if (!flatSources.length && !nonZeroMults.length) return "";
  if (typeof createRuleLink === "function" && nonZeroMults.length) {
   const wrap = document.createElement("span");
   let count = 0;
   for (const fs of flatSources) {
   if (count++ > 0) wrap.append(document.createTextNode(", "));
   const linked = typeof _linkTextSources === "function" ? _linkTextSources(fs, p, s) : fs;
   wrap.append(typeof linked === "string" ? document.createTextNode(linked) : linked);
   }
   for (const m of nonZeroMults) {
   if (count++ > 0) wrap.append(document.createTextNode(", "));
   const mText = m.multiplier === 0.5 ? "×½" : ("×" + m.multiplier);
   wrap.append(
    m.sourceObj ? createRuleLink(m.label, m.sourceObj, { profile: p, session: s }) : document.createTextNode(m.label),
    document.createTextNode(" (" + mText + ")")
   );
   }
   return wrap;
  }
  const parts = [...flatSources, ...nonZeroMults.map(m => m.label + " (" + (m.multiplier === 0.5 ? "×½" : ("×" + m.multiplier)) + ")")];
  return typeof _linkTextSources === "function" ? _linkTextSources(parts.join(", "), p, s) : parts.join(", ");
  })()],
  ["Armor strength penalty", sp2.armorPenalty ? "−" + sp2.armorPenalty + " ft" : ""],
  ["Carrying weight", sp2.overloaded ? "Overloaded (0 ft)" : sp2.overCapacity ? "Over capacity (maximum 5 ft)" : sp2.heavilyEncumbered ? "Heavily encumbered (−20 ft, Disadvantage)" : sp2.encumbered ? "Encumbered (−10 ft)" : ""],
  ["Slowed levels", cond.slowed ? (cond.slowed === 4 ? "4 (0 ft, no speed bonuses)" : cond.slowed + " (−" + (sp2.slowedStep ? (cond.slowed * sp2.slowedStep) : [0, 15, 25, 30][cond.slowed]) + " ft)") : ""],
  ["Movement blocked", (() => {
  const condSrcs = (cond.speedZero && cond.speedZeroSources?.length) ? cond.speedZeroSources : [];
  const zeroMults = sp2.primitiveWalkMultiplier === 0 ? (sp2.primitiveWalkMultiplierSources || []).filter(m => m.multiplier === 0) : [];
  if (!condSrcs.length && !zeroMults.length) return "";
  if (typeof createRuleLink === "function" && zeroMults.length) {
   const wrap = document.createElement("span");
   let count = 0;
   for (const cs of condSrcs) {
   if (count++ > 0) wrap.append(document.createTextNode(", "));
   const linked = typeof _linkTextSources === "function" ? _linkTextSources(cs, p, s) : cs;
   wrap.append(typeof linked === "string" ? document.createTextNode(linked) : linked);
   }
   for (const zm of zeroMults) {
   if (count++ > 0) wrap.append(document.createTextNode(", "));
   wrap.append(
    zm.sourceObj ? createRuleLink(zm.label, zm.sourceObj, { profile: p, session: s }) : document.createTextNode(zm.label),
    document.createTextNode(" (0 ft)")
   );
   }
   return wrap;
  }
  const allBlocked = [...condSrcs, ...zeroMults.map(zm => zm.label + " (0 ft)")];
  return typeof _linkTextSources === "function" ? _linkTextSources(allBlocked.join(", "), p, s) : allBlocked.join(", ");
  })()],
  ["Terrain", sp2.notes?.some(n => /ignore difficult terrain/i.test(n)) ? (() => {
  const dtEntries = sp2.notes.filter(n => /ignore difficult terrain/i.test(n));
  if (typeof createRuleLink === "function" && dtEntries.length === 1 && /^Pathfinder:/i.test(dtEntries[0])) {
   const wrap = document.createElement("span");
   wrap.append(createRuleLink("Pathfinder", { kind: "classFeature", name: "Pathfinder", className: "Scout" }, { profile: p, session: s }), document.createTextNode(": ignore difficult terrain"));
   return wrap;
  }
  return typeof _linkTextSources === "function" ? _linkTextSources(dtEntries.join(" · "), p, s) : dtEntries.join(" · ");
  })() : ""],
  ["Travel", (() => {
  const bgTravel = typeof resolveContextualNotes === "function"
   ? resolveContextualNotes(p, s, "defenses").filter(cn => cn.sourceKind === "background")
   : [];
  if (!bgTravel.length) return "";
  if (typeof createRuleLink === "function") {
   const wrap = document.createElement("span");
   bgTravel.forEach((cn, idx) => {
   if (idx > 0) wrap.append(document.createTextNode(" · "));
   wrap.append(
    createRuleLink(cn.source || cn.title, { kind: "background", name: cn.source }, { profile: p, session: s }),
    document.createTextNode(" (" + cn.title + "): " + cn.text)
   );
   });
   return wrap;
  }
  return bgTravel.map(cn => (cn.source ? cn.source + " (" + cn.title + ")" : cn.title) + ": " + cn.text).join(" · ");
  })()]
 ];
 };
 const initFacts = () => {
 const { profile: p, session: s } = _liveActor();
 const lk = txt => (typeof _linkTextSources === "function" ? _linkTextSources(txt, p, s) : txt);
 const nonAlertProfSrcs = (initEff.proficiencySources || []).filter(ps => normalizeName(ps.label) !== "alert");
 return [
  ["Ability override", initOverrideSource ? lk(initOverrideSource + " (" + initAbility + ")") : ""],
  ["Active effects", effMods.initiativeFlatSources?.length ? lk(effMods.initiativeFlatSources.join(", ")) : ""],
  ["Power dice", initEff.dice?.length ? lk(initEff.dice.join(", ")) : ""],
  ["Features", initEff.notes?.length ? lk(initEff.notes.join("; ")) : ""],
  ["Alert", traits.hasAlertFeat ? (typeof createRuleLink === "function" ? createRuleLink("Alert (Proficient)", { kind: "feat", name: "Alert" }, { profile: p, session: s }) : "Proficient") : ""],
  ["Initiative proficiency", nonAlertProfSrcs.length ? (typeof renderSourceLinks === "function" ? renderSourceLinks(nonAlertProfSrcs, { profile: p, session: s }) : nonAlertProfSrcs.map(x => x.label).join(", ")) : ""],
  ["Initiative ½ proficiency", (!traits.alert && !initEff.proficiency && initEff.halfProficiencySources?.length) ? (typeof renderSourceLinks === "function" ? renderSourceLinks(initEff.halfProficiencySources, { profile: p, session: s }) : initEff.halfProficiencySources.map(x => x.label).join(", ")) : ""],
  ["Led by the Force", ledByForceInit && !traits.alert && !initEff.proficiency ? (() => {
  if (typeof createRuleLink === "function") {
   const wrap = document.createElement("span");
   wrap.append(createRuleLink("Led by the Force", { kind: "classFeature", name: "Led by the Force", className: "Sentinel" }, { profile: p, session: s }), document.createTextNode(": ½ proficiency on ability checks"));
   return wrap;
  }
  return "½ proficiency on ability checks";
  })() : ""],
  ["Advantage", lk(initMode.advantage)],
  ["Disadvantage", lk(initMode.disadvantage)]
 ];
 };
 const _ledByForceTrainingVal = (rankVal, halfVal) => {
 if (rankVal) return rankVal === 2 ? "Expertise" : "Proficient";
 if (!halfVal) return "Not proficient";
 if (!traits.isSentinel) return "Half proficiency";
 const { profile: p, session: s } = _liveActor();
 if (typeof createRuleLink === "function") {
  const wrap = document.createElement("span");
  wrap.append(document.createTextNode("Half proficiency ("), createRuleLink("Led by the Force", { kind: "classFeature", name: "Led by the Force", className: "Sentinel" }, { profile: p, session: s }), document.createTextNode(")"));
  return wrap;
 }
 return "Half proficiency (Led by the Force)";
 };
 const percFacts = () => [
 ["Training", _ledByForceTrainingVal(training.Perception, ledByForcePerc)],
 ["Passive bonus", percPassiveBonus ? signed(percPassiveBonus) : ""]
 ];
 const invFacts = () => [
 ["Training", _ledByForceTrainingVal(training.Investigation, ledByForceInv)],
 ["Passive bonus", invPassiveBonus ? signed(invPassiveBonus) : ""]
 ];

 const acFormula = () => {
 const { profile: p, session: s } = _liveActor();
 const a = armorStats(p, s);
 const fp = a.formulaParts || {};
 const terms = [];
 let rule = "10 + DEX";
 if (fp.acOverride !== null && fp.acOverride !== undefined) {
  rule = "Override + Effects + Manual";
  terms.push({ label: "Override", value: String(fp.acOverride) });
 } else if (typeof isStatblockProfile === "function" && isStatblockProfile(p)) {
  const sbSrc = p.statblock.ac?.source || "Statblock Base";
  rule = "Statblock AC" + (p.statblock.ac?.source ? (" (" + p.statblock.ac.source + ")") : "") + (fp.allEffectBonus ? " + Effects" : "") + (fp.manualACMod ? " + Manual" : "");
  terms.push({ label: sbSrc, value: String(fp.base) });
 } else if (a.armor) {
  const hasDex = /Dex modifier/i.test(a.armor.ac || "");
  const activeShRule = (a.shield && fp.shieldBonus > 0) ? " + Shield" : "";
  rule = hasDex
  ? (Number.isFinite(fp.dexLimit) ? ("Armor Base + DEX (max +" + fp.dexLimit + ")" + activeShRule) : ("Armor Base + DEX" + activeShRule))
  : ("Armor Base" + activeShRule);
  terms.push({ label: a.armor.name, value: String(fp.base) });
  if (hasDex) {
  const capNote = Number.isFinite(fp.dexLimit) && fp.dex > fp.dexLimit ? " capped" : "";
  terms.push({ label: "DEX" + capNote, value: signed(fp.armorDex), signed: true });
  }
 } else if (fp.allowUnarmored && fp.unarmoredAbility) {
  const abShort = fp.unarmoredAbility.slice(0, 3).toUpperCase();
  rule = "10 + DEX + " + abShort + ((a.shield && fp.shieldBonus > 0) ? " + Shield" : "");
  terms.push({ label: "Unarmored", value: "10" });
  terms.push({ label: "DEX", value: signed(fp.dex), signed: true });
  terms.push({ label: abShort, value: signed(fp.unarmoredExtra), signed: true });
 } else {
  rule = (a.unarmoredLabel || "10 + DEX") + ((a.shield && fp.shieldBonus > 0) ? " + Shield" : "");
  if (fp.base === 10 + (fp.dex || 0)) {
  terms.push({ label: "Unarmored", value: "10" });
  terms.push({ label: "DEX", value: signed(fp.dex || 0), signed: true });
  } else {
  terms.push({ label: "Base", value: String(fp.base) });
  }
 }
 if (fp.shieldBonus) terms.push({ label: "Shield", value: signed(fp.shieldBonus), signed: true });
 if (fp.exportBonus) terms.push({ label: "Export", value: signed(fp.exportBonus), signed: true });
 if (fp.allEffectBonus) terms.push({ label: (a.effectSources?.length ? a.effectSources.join(", ") : "Active Effects"), value: signed(fp.allEffectBonus), signed: true });
 if (Array.isArray(a.itemACSources) && a.itemACSources.length) {
  for (const src of a.itemACSources) {
  terms.push({ label: src.label, value: signed(src.value), signed: true });
  }
 }
 if (fp.manualACMod) terms.push({ label: "Manual", value: signed(fp.manualACMod), signed: true });
 return { rule, terms, total: String(a.value) };
 };

 const speedFormula = () => {
 const { profile: p, session: s } = _liveActor();
 const cond = conditionState(s, p);
 const sp2 = speedBreakdown(p, s, cond);
 const manualSpd = Number(s.statModifiers?.speed) || 0;
 const terms = [{ label: "Base", value: sp2.speciesBase + " ft" }];
 if (sp2.unarmoredBonus) terms.push({ label: "Unarmored", value: "+" + sp2.unarmoredBonus + " ft" });
 if (sp2.featBonus) terms.push({ label: (sp2.featSources?.length ? sp2.featSources.join(", ") : "Feats"), value: signed(sp2.featBonus) + " ft" });
 if (sp2.effectBonus) terms.push({ label: (sp2.effectSources?.length ? sp2.effectSources.join(", ") : "Active Effects"), value: signed(sp2.effectBonus) + " ft" });
 if (sp2.primitiveWalkBonus) terms.push({ label: (sp2.primitiveWalkSources?.length ? sp2.primitiveWalkSources.join(", ") : "Gear & Traits"), value: signed(sp2.primitiveWalkBonus) + " ft" });
 if (sp2.primitiveWalkMultiplier === 0) {
  const zeroSrcs = (sp2.primitiveWalkMultiplierSources || []).filter(m => m.multiplier === 0);
  const firstSrc = zeroSrcs.length === 1 ? zeroSrcs[0].sourceObj : null;
  terms.push({ label: (zeroSrcs.length ? zeroSrcs.map(m => m.label).join(", ") : "Deployed gear"), value: "0 ft", ...(firstSrc ? { source: firstSrc } : {}) });
 } else if (sp2.primitiveWalkMultiplier != null && sp2.primitiveWalkMultiplier !== 1) {
  const mSrcs = sp2.primitiveWalkMultiplierSources || [];
  const firstSrc = mSrcs.length === 1 ? mSrcs[0].sourceObj : null;
  terms.push({
  label: (mSrcs.length ? mSrcs.map(m => m.label).join(", ") : "Gear & Traits"),
  value: sp2.primitiveWalkMultiplier === 0.5 ? "×½" : ("×" + sp2.primitiveWalkMultiplier),
  ...(firstSrc ? { source: firstSrc } : {})
  });
 }
 if (sp2.armorPenalty) terms.push({ label: "Armor Strength", value: "−" + sp2.armorPenalty + " ft" });
 if (sp2.heavilyEncumbered) terms.push({ label: "Heavily encumbered", value: "−20 ft" });
 else if (sp2.encumbered) terms.push({ label: "Encumbered", value: "−10 ft" });
 if (cond.speedZero) {
  terms.push({ label: (cond.speedZeroSources?.length ? cond.speedZeroSources.join(", ") : "Immobilized"), value: "0 ft" });
 } else if (cond.slowed === 4) {
  terms.push({ label: (cond.restrained ? "Restrained (Slowed 4)" : "Slowed 4"), value: "0 ft" });
 } else if (cond.slowed > 0) {
  const slowPen = sp2.slowedStep ? (cond.slowed * sp2.slowedStep) : [0, 15, 25, 30][cond.slowed];
  terms.push({ label: "Slowed " + cond.slowed, value: "−" + slowPen + " ft" });
 }
 if (manualSpd) terms.push({ label: "Manual", value: signed(manualSpd) + " ft" });
 return {
  rule: (p.isStatblock ? "Statblock Base" : "Species Base") + " + Bonuses − Penalties",
  terms,
  total: sp2.live + " ft"
 };
 };

 const initFormula = () => {
 const { profile: p, session: s } = _liveActor();
 const curManual = Number(s.statModifiers?.initiative) || 0;
 const initTw = typeof resolveImportTweakStatDelta === "function" ? resolveImportTweakStatDelta(p, s, "initiative") : { bonus: 0, override: null, hasActive: false };
 const origInitOv = profile.initiativeOverride !== null && profile.initiativeOverride !== undefined ? profile.initiativeOverride : null;
 const origInitBon = Number(profile.initiativeBonus) || 0;
 const liveInitOv = p.initiativeOverride !== null && p.initiativeOverride !== undefined ? p.initiativeOverride : null;
 const liveInitBon = Number(p.initiativeBonus) || 0;
 const effFlat = (effMods.initiativeFlatBonus || 0) + (initEff.bonus || 0) + effInitAbilityAdd;
 const liveTotal = (liveInitOv !== null ? liveInitOv : (effInitMod + effInitProf + liveInitBon)) + effFlat + curManual;
 const terms = [];
 if (liveInitOv !== null) {
  terms.push({ label: initTw.override !== null ? "Imported override" : "Override", value: signed(liveInitOv), signed: true });
 } else {
  terms.push({ label: initAbility.slice(0, 3).toUpperCase(), value: signed(effInitMod), signed: true });
  if (effInitProf) terms.push({ label: (traits.alert || initEff.proficiency) ? "Prof" : "½ Prof", value: signed(effInitProf), signed: true });
  if (liveInitBon) terms.push({ label: initTw.bonus ? "Imported tweak" : "Export", value: signed(liveInitBon), signed: true });
 }
 if (effFlat) terms.push({ label: (effMods.initiativeFlatSources?.length ? effMods.initiativeFlatSources.join(", ") : "Active Effects"), value: signed(effFlat), signed: true });
 if (curManual) terms.push({ label: "Manual", value: signed(curManual), signed: true });
 const initDiceList = (initEff.dice || []).map(d => String(d).split(" ")[0]).filter(Boolean);
 for (const dStr of (initEff.dice || [])) {
  const m = String(dStr).match(/^([^\s]+)\s*\(([^)]+)\)/);
  const rawD = (m ? m[1] : String(dStr).split(" ")[0]).trim();
  if (!rawD) continue;
  const sgn = rawD.startsWith("-") || rawD.startsWith("\u2212") ? "\u2212" : "+";
  const cleanD = rawD.replace(/^[+\u2212-]/, "");
  terms.push({ label: m ? m[2] : "Bonus die", value: sgn + cleanD, signed: true });
 }
 return {
  rule: "Ability Mod + Proficiency (if any) + Bonuses",
  terms,
  total: (typeof formatToHitDisplay === "function" && initDiceList.length) ? formatToHitDisplay(liveTotal, initDiceList) : signed(liveTotal)
 };
 };

 const passiveFormula = (skillName, abilityName, basePassive, origManual, pBonus, statKey) => () => {
 const { profile: p, session: s } = _liveActor();
 const cond = conditionState(s, p);
 const abMod = effectiveModifier(p, s, abilityName, cond);
 const rank = training[skillName] || 0;
 const curManual = Number(s.statModifiers?.[statKey]) || 0;
 const liveTotal = basePassive - origManual + curManual;
 const terms = [
  { value: "10", raw: true },
  { label: abilityName.slice(0, 3).toUpperCase(), value: signed(abMod), signed: true }
 ];
 if (rank === 2) terms.push({ label: "Expertise", value: signed(2 * p.proficiency), signed: true });
 else if (rank === 1) terms.push({ label: "Prof", value: signed(p.proficiency), signed: true });
 else {
  const tr2 = characterTraits(p, s);
  const skEff2 = typeof resolveSkillEffects === "function" ? resolveSkillEffects(p, s, skillName, abilityName, cond) : null;
  const halfP = (tr2.isSentinel || skEff2?.halfProficiency) ? Math.floor((p.proficiency || 2) / 2) : 0;
  if (halfP) terms.push({ label: "½ Prof", value: signed(halfP), signed: true });
 }
 if (pBonus) terms.push({ label: "Passive Feature", value: signed(pBonus), signed: true });
 if (curManual) terms.push({ label: "Manual", value: signed(curManual), signed: true });
 return {
  rule: "10 + " + abilityName.slice(0, 3).toUpperCase() + " + Training + Bonuses",
  terms,
  total: String(liveTotal)
 };
 };

 const statItems = [
 { label: "AC", value: ac, statKey: "ac", title: "Armor Class", getFacts: acFacts, getFormula: acFormula, note: "" },
 { label: "Speed", value: spd.live + " ft", statKey: "speed", step: 5, unit: " ft", title: "Speed & movement", getFacts: speedFacts, getFormula: speedFormula, note: speedNotes },
 { label: "Initiative", value: (typeof formatToHitDisplay === "function" && initEff.dice?.length) ? formatToHitDisplay(initBase, initEff.dice.map(d => String(d).split(" ")[0]).filter(Boolean)) : signed(initBase), statKey: "initiative", title: "Initiative", getFacts: initFacts, getFormula: initFormula, note: traits.hasAlertFeat ? "Alert: You cannot be surprised while conscious." : "", badgeMode: initMode },
 {
  label: "Size",
  value: (session.sizeOverride || (profile.isStatblock && profile.statblock?.size) || sp?.size || profile.size || "Medium") + (session.sizeOverride ? " *" : ""),
  isSize: true,
  title: "Creature Size"
 },
 { label: "Passive Perception", value: passivePerc, statKey: "passivePerception", title: "Passive Perception", getFacts: percFacts, getFormula: passiveFormula("Perception", "Wisdom", passivePerc, manualPercMod, percPassiveBonus, "passivePerception"), note: "" },
 { label: "Passive Investigation", value: passiveInv, statKey: "passiveInvestigation", title: "Passive Investigation", getFacts: invFacts, getFormula: passiveFormula("Investigation", "Intelligence", passiveInv, manualInvMod, invPassiveBonus, "passiveInvestigation"), note: "" }
 ];

 const speedSub = speedTileSubtext(spd, c);
 for (const item of statItems) {
 const isAdjusted = item.isSize
  ? Boolean(session.sizeOverride)
  : Boolean(
   (item.statKey && (typeof hasAdjustedStat === "function" ? hasAdjustedStat(profile, session, item.statKey) : Number(session?.statModifiers?.[item.statKey]))) ||
   (item.statKey === "ac" && armor.itemACBonus)
  );
 const pair = appendText(list, "div", "");
 if (isAdjusted) pair.className = "is-adjusted";
 const dtEl = appendText(pair, "dt", item.label);
 if (item.statKey === "ac" && typeof prependUiIcon === "function") {
  prependUiIcon(dtEl, "shieldAc", { className: "swUiIcon--stat", hostClass: "has-ui-icon" });
 }
 const description = appendText(pair, "dd", "");
 if (item.statKey || item.isSize) {
  const wrap = appendText(description, "span", "");
  wrap.className = "statRowInline";
  const valBtn = appendText(wrap, "button", String(item.value));
  valBtn.type = "button";
  valBtn.className = "detailName" + (isAdjusted ? " is-adjusted" : "");
  valBtn.setAttribute("aria-label", item.label + " " + item.value + (isAdjusted ? " (adjusted)" : "") + ". Inspect formula or adjust " + item.label + ".");
  if (isAdjusted) {
  const mark = appendText(valBtn, "span", "*");
  mark.className = "adjustedMark";
  mark.setAttribute("aria-hidden", "true");
  }
  if (item.badgeMode) displayRollBadge(valBtn, item.badgeMode.advantage, item.badgeMode.disadvantage);
  valBtn.addEventListener("click", ev => {
  if (item.isSize) return openSizeOverrideModal(ev.currentTarget);
  openStatModifierModal({
   title: item.title,
   statKey: item.statKey,
   step: item.step || 1,
   unit: item.unit || "",
   getFacts: item.getFacts,
   getFormula: item.getFormula,
   noteText: item.note,
   trigger: ev.currentTarget
  });
  });
 } else {
  description.textContent = String(item.value);
 }
 if (item.label === "Speed" && speedSub) {
  appendText(description, "small", speedSub).className = "statSub";
 }
 }

 const abRoot = getElementById("abilityScores");
 if (abRoot) {
 const abDisplayMode = typeof getAbilityDisplayMode === "function" ? getAbilityDisplayMode() : "mod-first";
 const isScoreFirst = abDisplayMode === "score-first";
 abRoot.dataset.displayMode = abDisplayMode;
 const modModeBtn = getElementById("abilityModeModBtn");
 const scoreModeBtn = getElementById("abilityModeScoreBtn");
 for (const btn of [modModeBtn, scoreModeBtn]) {
  if (!btn) continue;
  const btnMode = btn.dataset.abilityMode === "score-first" ? "score-first" : "mod-first";
  const active = btnMode === abDisplayMode;
  btn.setAttribute("aria-pressed", active ? "true" : "false");
  btn.classList.toggle("is-active", active);
  if (!btn.dataset.abilityModeBound) {
  btn.dataset.abilityModeBound = "1";
  btn.addEventListener("click", () => {
   if (typeof setAbilityDisplayMode === "function") setAbilityDisplayMode(btnMode);
  });
  }
 }
 abRoot.replaceChildren();
 for (const ability of abilities) {
  const val = scores[ability];
  const m = modifier(val);
  const manualAdj = (Number(session.statModifiers?.["ability:" + ability]) || 0) + (Number(session.abilityAdjustments?.[ability]) || 0);
  const abAdjusted = typeof hasAdjustedStat === "function" ? hasAdjustedStat(profile, session, "ability:" + ability) : Boolean(manualAdj);
  const abFacts = () => {
  const { profile: p, session: s } = _liveActor();
  const baseVal = (p.baseScores || p.scores || {})[ability] || 10;
  const live = effectiveScores(p, s)[ability];
  const featSrc = (s.feats || [])
   .filter(f => {
   const rule = featRule(f.name);
   const chosen = f.abilityChoice || (rule?.attributes?.length === 1 ? rule.attributes[0] : "");
   return chosen === ability || (rule?.choiceSpec?.kind === "savingThrow" && f.choice === ability);
   })
   .map(f => f.name + " (+1)");
  const adj = (Number(s.statModifiers?.["ability:" + ability]) || 0) + (Number(s.abilityAdjustments?.[ability]) || 0);
  const featVal = featSrc.length && typeof renderSourceLinks === "function"
   ? renderSourceLinks(featSrc.map(fs => { const nm = fs.replace(/\s*\(\+1\)$/, ""); return { label: nm, source: { kind: "feat", name: nm }, suffix: " (+1)" }; }), { profile: p, session: s })
   : featSrc.join(", ");
  let rerollVal = "";
  if (typeof collectCharacterEffects === "function" && typeof formatRerollRuleLabel === "function") {
   const abRerolls = collectCharacterEffects(p, s).filter(ef =>
   ef && ef.type === "rerollRule" &&
   (ef.scope === "d20" || ef.scope === "ability" || (ef.scope === "skill" && Array.isArray(ef.abilities) && ef.abilities.some(a => normalizeName(a) === normalizeName(ability)))) &&
   (!Array.isArray(ef.abilities) || !ef.abilities.length || ef.abilities.some(a => normalizeName(a) === normalizeName(ability)))
   );
   if (abRerolls.length) {
   const wrap = document.createElement("span");
   abRerolls.forEach((rr, idx) => {
    if (idx > 0) wrap.append(document.createTextNode(" · "));
    const src = typeof resolveRerollRuleSource === "function" ? resolveRerollRuleSource(rr, p) : { label: rr.source?.name || "Effect", sourceObj: rr.source };
    const txt = formatRerollRuleLabel(rr, p, s, { scopeWord: ability + " check", stripTraitName: src.strippedTraitName });
    if (typeof createRuleLink === "function" && src.sourceObj) {
    wrap.append(createRuleLink(src.label, src.sourceObj, { profile: p, session: s }), document.createTextNode(": " + txt));
    } else {
    wrap.append(document.createTextNode(src.label + ": " + txt));
    }
   });
   rerollVal = wrap;
   }
  }
  return [
   ["Feat bonuses", featVal],
   ["Roll rules", rerollVal]
  ];
  };
  const abFormula = () => {
  const { profile: p, session: s } = _liveActor();
  const baseVal = (p.baseScores || p.scores || {})[ability] || 10;
  const live = effectiveScores(p, s)[ability];
  const adj = (Number(s.statModifiers?.["ability:" + ability]) || 0) + (Number(s.abilityAdjustments?.[ability]) || 0);
  const abTw = typeof resolveImportTweakStatDelta === "function" ? resolveImportTweakStatDelta(p, s, "ability:" + ability) : { bonus: 0, override: null, hasActive: false };
  const terms = [];
  if (abTw.override !== null && abTw.override !== undefined) {
   terms.push({ label: "Imported override", value: String(abTw.override) });
  } else {
   const featDelta = live - baseVal - adj - (abTw.bonus || 0);
   terms.push({ label: "Base", value: String(baseVal) });
   if (featDelta) terms.push({ label: "Feats", value: signed(featDelta), signed: true });
   if (abTw.bonus) terms.push({ label: "Imported tweak", value: signed(abTw.bonus), signed: true });
  }
  if (adj) terms.push({ label: "Manual", value: signed(adj), signed: true });
  return [
   {
   label: "Score",
   rule: "Base + Feats + Manual",
   terms,
   total: String(live)
   },
   {
   label: "Modifier",
   rule: "floor((Score − 10) / 2)",
   equation: "floor((" + live + " − 10) / 2)",
   total: signed(modifier(live))
   }
  ];
  };
  const abGov = { Strength: "Melee attacks, Athletics, carrying capacity", Dexterity: "AC, initiative, ranged & finesse attacks, Stealth", Constitution: "Hit points, concentration saves, physical endurance", Intelligence: "Techcasting, Investigation, Lore, Nature, Technology", Wisdom: "Forcecasting, Perception, Insight, Medicine, Survival", Charisma: "Forcecasting, Deception, Intimidation, Performance, Persuasion" };
  const rowWrap = appendText(abRoot, "div", ""); rowWrap.className = "abilityRowWrap";
  const rowBtn = appendText(rowWrap, "button", ""); rowBtn.type = "button";
  rowBtn.className = "abilityRow" + (abAdjusted ? " is-adjusted" : "") + (isScoreFirst ? " is-score-first" : "");
  rowBtn.setAttribute("aria-label", (isScoreFirst ? (ability + " score " + val + ", modifier " + signed(m)) : (ability + " " + signed(m) + ", score " + val)) + (abAdjusted ? " (adjusted)" : "") + ". Inspect formula or adjust.");
  const main = appendText(rowBtn, "span", ""); main.className = "abilityRowMain";
  appendText(main, "span", ability).className = "abilityRowName";
  appendText(main, "small", abGov[ability] || "").className = "abilityRowGoverns";
  const readout = appendText(rowBtn, "span", ""); readout.className = "abilityRowReadout";
  const pri = appendText(readout, "strong", isScoreFirst ? String(val) : signed(m));
  pri.className = isScoreFirst ? "abilityRowScore" : "abilityRowMod";
  if (abAdjusted) { const mk = appendText(pri, "span", "*"); mk.className = "adjustedMark"; mk.setAttribute("aria-hidden", "true"); }
  const sec = appendText(readout, "span", isScoreFirst ? ("Mod " + signed(m) + (manualAdj ? " (Score " + signed(manualAdj) + ")" : "")) : ("Score " + val + (manualAdj ? " (" + signed(manualAdj) + ")" : "")));
  sec.className = isScoreFirst ? "abilityRowMod" : "abilityRowScore";
  rowBtn.addEventListener("click", ev => openStatModifierModal({ title: ability + " score", statKey: "ability:" + ability, step: 1, getFacts: abFacts, getFormula: abFormula, trigger: ev.currentTarget }));
 }
 }

 const saves = getElementById("saves");
 saves.replaceChildren();
 for (const ability of abilities) {
 const st = savingThrowTotal(profile, session, ability, c, effMods);
 const bonus = st.total;
 const mode = saveMode(profile, session, ability, armor);
 const saveFacts = () => {
  const { profile: p, session: s } = _liveActor();
  const cond2 = conditionState(s, p);
  const em2 = activeEffectModifiers(p, s);
  const st2 = savingThrowTotal(p, s, ability, cond2, em2);
  const m2 = saveMode(p, s, ability, armorStats(p, s));
  let saveFloorVal = "";
  if (m2.rollFloor > 0) {
  if (m2.rollFloorSource && typeof createRuleLink === "function") {
   const wrap = document.createElement("span");
   wrap.append(document.createTextNode(m2.rollFloor + " ("), createRuleLink(m2.rollFloorSource, m2.rollFloorSource, { profile: p, session: s }), document.createTextNode(")"));
   saveFloorVal = wrap;
  } else {
   saveFloorVal = m2.rollFloorSource ? (m2.rollFloor + " (" + m2.rollFloorSource + ")") : String(m2.rollFloor);
  }
  }
  return [
  ["Ability override", st2.substitutedFrom ? (typeof _linkTextSources === "function" ? _linkTextSources("Uses " + st2.substitutedFrom, p, s) : ("Uses " + st2.substitutedFrom)) : ""],
  ["Modifier rule", st2.rigidNote ? (typeof _linkTextSources === "function" ? _linkTextSources(st2.rigidNote, p, s) : st2.rigidNote) : ""],
  ["Training", st2.saveRank === 2 ? "Expertise" : st2.saveRank === 1 ? "Proficient" : "Not proficient"],
  ["Routine bonus", st2.adaptBonus > 0 ? (() => {
   if (typeof createRuleLink === "function") {
   const wrap = document.createElement("span");
   wrap.append(createRuleLink("Adaptability Routine", { kind: "classOption", name: "Adaptability Routine" }, { profile: p, session: s }), document.createTextNode(" (" + signed(st2.adaptBonus) + ", ½ proficiency)"));
   return wrap;
   }
   return "Adaptability Routine (" + signed(st2.adaptBonus) + ", ½ proficiency)";
  })() : ""],
  ["Item save bonuses", Array.isArray(st2.itemSaveSources) && st2.itemSaveSources.length ? st2.itemSaveSources.map(src => src.label + " (" + signed(src.value) + ")").join(", ") : ""],
  ["Minimum d20 roll", saveFloorVal],
  ["Advantage", typeof _linkTextSources === "function" ? _linkTextSources(m2.advantage, p, s) : m2.advantage],
  ["Disadvantage", typeof _linkTextSources === "function" ? _linkTextSources(m2.disadvantage, p, s) : m2.disadvantage],
  ["Condition", m2.automatic ? "Automatically fails as a natural 1." : (() => {
   const raw = String(m2.conditional || "").trim();
   if (!raw) return "";
   if (typeof document === "undefined" || typeof _linkTextSources !== "function") return raw;
   const sentences = raw.split(/\.\s+(?=[A-Z])/).map(s => s.trim()).filter(Boolean);
   if (sentences.length <= 1) return _linkTextSources(raw, p, s);
   const wrap = document.createElement("span");
   sentences.forEach((sent, idx) => {
   if (idx > 0) wrap.append(document.createTextNode(". "));
   const linked = _linkTextSources(sent, p, s);
   wrap.append(typeof linked === "string" ? document.createTextNode(linked) : linked);
   });
   return wrap;
  })()]
  ];
 };
 const isSaveAdjusted = Boolean(st.manualMod || st.itemSaveBonus || st.importTweakBonus || (st.importTweakOverride !== null && st.importTweakOverride !== undefined));
 const cell = appendText(saves, "div", "");
 cell.className = "stat statRowInline" + (st.saveRank === 2 ? " is-expertise" : st.saveRank === 1 ? " is-proficient" : "") + (isSaveAdjusted ? " is-adjusted" : "");
 const label = appendText(cell, "button", "");
 const mainSpan = appendText(label, "span", ability.slice(0, 3).toUpperCase() + " " + (mode.automatic ? "Fails" : signed(bonus)));
 mainSpan.className = "saveLabelMain";
 if (isSaveAdjusted) {
  const mark = appendText(mainSpan, "span", "*");
  mark.className = "adjustedMark";
  mark.setAttribute("aria-hidden", "true");
 }
 if (st.saveRank) {
  const tag = appendText(mainSpan, "small", st.saveRank === 2 ? "E" : "P");
  tag.className = "saveProfTag" + (st.saveRank === 2 ? " is-exp" : "");
 }
 const saveFormula = () => {
  const { profile: p, session: s } = _liveActor();
  const cond2 = conditionState(s, p);
  const em2 = activeEffectModifiers(p, s);
  const st2 = savingThrowTotal(p, s, ability, cond2, em2);
  const abLabel = (st2.substitutedFrom || ability).slice(0, 3).toUpperCase() + (st2.rigidNote ? " (½)" : "");
  const terms = [];
  if (st2.importTweakOverride !== null && st2.importTweakOverride !== undefined) {
  terms.push({ label: "Imported override", value: signed(st2.importTweakOverride), signed: true });
  } else {
  terms.push({ label: abLabel, value: signed(st2.baseMod), signed: true });
  if (st2.saveRank === 2) terms.push({ label: "Expertise", value: signed(2 * p.proficiency), signed: true });
  else if (st2.saveRank === 1) terms.push({ label: "Prof", value: signed(p.proficiency), signed: true });
  if (st2.adaptBonus) terms.push({ label: "Adaptability Routine", value: signed(st2.adaptBonus), signed: true, source: { kind: "classOption", name: "Adaptability Routine" } });
  if (st2.effectBonus) terms.push({ label: "Effects", value: signed(st2.effectBonus), signed: true });
  if (Array.isArray(st2.itemSaveSources) && st2.itemSaveSources.length) {
   for (const src of st2.itemSaveSources) {
   terms.push({ label: src.label, value: signed(src.value), signed: true });
   }
  }
  if (st2.importTweakBonus) terms.push({ label: "Imported tweak", value: signed(st2.importTweakBonus), signed: true });
  if (typeof isStatblockProfile === "function" && isStatblockProfile(p) && p.statblock.saves && Number.isFinite(p.statblock.saves[ability])) {
   const sbSaveDelta = st2.total - (st2.baseMod + st2.saveRank * (p.proficiency || 2) + (st2.adaptBonus || 0) + (st2.effectBonus || 0) + (st2.manualMod || 0));
   if (sbSaveDelta) terms.push({ label: "Statblock", value: signed(sbSaveDelta), signed: true });
  }
  }
  if (st2.manualMod) terms.push({ label: "Manual", value: signed(st2.manualMod), signed: true });
  return {
  rule: "1d20 + Ability Mod + Training + Bonuses",
  terms,
  total: signed(st2.total)
  };
 };
 label.type = "button";
 label.className = "detailName" + (isSaveAdjusted ? " is-adjusted" : "");
 label.setAttribute("aria-label", ability + " save " + (mode.automatic ? "automatically fails" : signed(bonus)) + (isSaveAdjusted ? " (adjusted)" : "") + ". Roll saving throw, inspect modifiers, or adjust.");
 if (!mode.automatic) displayRollBadge(label, mode.advantage, mode.disadvantage, mode.badgeConditional !== undefined ? mode.badgeConditional : mode.conditional);
 if (!mode.automatic && mode.rollFloor > 0) {
  const sf = appendText(mainSpan, "small", "min " + mode.rollFloor);
  sf.className = "saveFloorPill";
 }
 label.addEventListener("click", ev => {
  if (typeof openSaveRollModal === "function") {
   openSaveRollModal(ability, {
    trigger: ev.currentTarget,
    surfaceCtx: _activeSurf,
    profile,
    session,
    getFacts: saveFacts,
    getFormula: saveFormula
   });
   return;
  }
  openStatModifierModal({
   title: ability + " saving throw",
   statKey: "save:" + ability,
   step: 1,
   getFacts: saveFacts,
   getFormula: saveFormula,
   trigger: ev.currentTarget
  });
 });
 }
 const saveStrip = getElementById("saveSituationalStrip");
 if (saveStrip && typeof resolveBroadSaveModifiers === "function" && typeof renderSituationalStrip === "function") {
 renderSituationalStrip(saveStrip, resolveBroadSaveModifiers(profile, session), profile, session);
 }

 const sticky = !_activeSurf ? getElementById("stickyState") : null;
 if (!sticky) return;
 sticky.replaceChildren();
 appendText(sticky, "span", profile.name).className = "stickyForm";
 const hpLink = appendText(sticky, "a", "HP " + session.hp + "/" + maximum + (session.temp ? " (+" + session.temp + ")" : ""));
 hpLink.href = "#dashboard";
 hpLink.className = "stickyMetric";
 const acLink = appendText(sticky, "a", "AC " + ac);
 acLink.href = "#dashboard";
 appendText(sticky, "a", "Actions").href = "#action-economy";
 appendText(sticky, "a", "Effects " + effectCount).href = "#activeStatus";
}


function renderStatImportTweaksSection(container, statKey, onAfterRemove = null) {
 if (!container) return;
 container.replaceChildren();
 const pNow = app?.character?.profile;
 const sNow = app?.character?.session;
 if (!pNow || !sNow || pNow.isStatblock || !statKey || typeof resolveImportTweakStatDelta !== "function") return;
 const twDelta = resolveImportTweakStatDelta(pNow, sNow, statKey);
 if (!twDelta.hasActive || !twDelta.tweaks.length) return;
 const sec = appendText(container, "div", "");
 sec.className = "statModImportSection";
 appendText(sec, "div", "Imported website modifier" + (twDelta.tweaks.length > 1 ? "s" : "")).className = "statModImportTitle";
 for (const tw of twDelta.tweaks) {
 const row = appendText(sec, "div", "");
 row.className = "statModImportRow";
 row.dataset.importTweakId = tw.id;
 const info = appendText(row, "div", "");
 info.className = "statModImportInfo";
 const line = appendText(info, "div", "");
 line.className = "statModImportLabelLine";
 appendText(line, "strong", tw.label || tw.target || tw.id);
 const tag = appendText(line, "span", tw.status === "kept" ? "Kept" : "Pending");
 tag.className = "statModImportTag" + (tw.status === "kept" ? " is-kept" : " is-pending");
 if (tw.matchSummary) appendText(info, "p", tw.matchSummary).className = "muted statModImportSummary";
 const rmBtn = appendText(row, "button", "Remove");
 rmBtn.type = "button";
 rmBtn.className = "danger";
 rmBtn.dataset.removeImportTweak = tw.id;
 rmBtn.addEventListener("click", () => {
  update("Removed imported tweak: " + (tw.label || tw.target || tw.id), next => {
  if (typeof setImportTweakStatus === "function") setImportTweakStatus(app.character.profile, next, tw.id, "removed");
  });
  if (typeof onAfterRemove === "function") onAfterRemove();
 });
 }
}

function renderStatModifierControls(container, { title, statKey, step = 1, unit = "", getMod = null, onAdjust = null, onReset = null, onAfterChange = null }) {
 const modHeader = appendText(container, "div", "");
 modHeader.className = "statModHeader";
 appendText(modHeader, "span", "Manual modifier").className = "muted";
 const modValue = appendText(modHeader, "b", "0");

 const ctrl = appendText(container, "div", "");
 ctrl.className = "statModControls";
 const bigStep = step * 5;
 const deltas = [-bigStep, -step, step, bigStep];
 const syncControls = () => {
 let totalMod = 0;
 if (typeof getMod === "function") {
  totalMod = Number(getMod()) || 0;
 } else {
  const s = app?.character?.session;
  const curMod = Number(s?.statModifiers?.[statKey]) || 0;
  const legacyAb = statKey && statKey.startsWith("ability:") ? (Number(s?.abilityAdjustments?.[statKey.slice("ability:".length)]) || 0) : 0;
  totalMod = curMod + legacyAb;
 }
 modValue.textContent = (totalMod === 0 ? "0" : signed(totalMod)) + unit;
 resetBtn.disabled = totalMod === 0;
 };
 deltas.forEach(delta => {
 const b = appendText(ctrl, "button", (delta > 0 ? "+" + delta : "−" + Math.abs(delta)) + unit);
 b.type = "button";
 b.addEventListener("click", () => {
  if (typeof onAdjust === "function") {
  onAdjust(delta);
  } else {
  update("Adjusted " + title + " (" + signed(delta) + unit + ")", next => {
   next.statModifiers = next.statModifiers || {};
   next.statModifiers[statKey] = (Number(next.statModifiers[statKey]) || 0) + delta;
   if (next.statModifiers[statKey] === 0) delete next.statModifiers[statKey];
  });
  }
  if (typeof onAfterChange === "function") onAfterChange();
  else syncControls();
 });
 });
 const resetBtn = appendText(ctrl, "button", "Reset");
 resetBtn.type = "button";
 resetBtn.addEventListener("click", () => {
 if (typeof onReset === "function") {
  onReset();
 } else {
  update("Reset " + title + " modifier", next => {
  if (next.statModifiers) delete next.statModifiers[statKey];
  if (statKey && statKey.startsWith("ability:") && next.abilityAdjustments) {
   delete next.abilityAdjustments[statKey.slice("ability:".length)];
  }
  });
 }
 if (typeof onAfterChange === "function") onAfterChange();
 else syncControls();
 });
 return { sync: syncControls };
}

function openStatModifierModal({ title, statKey, step = 1, unit = "", getFacts = null, getFormula = null, noteText = "", trigger = null, getMod = null, onAdjust = null, onReset = null }) {
 const actor = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor() : (app?.character ? { profile: app.character.profile, session: app.character.session, surface: null } : null);
 if (!actor) return;
 const allowOverride = !actor.surface || Boolean(actor.surface.hostAdapter?.allowStatOverride);
 const { dialog, form, body, cancel, confirm } = createModalFrame(title, trigger, { size: "compact" });
 cancel.hidden = true;
 confirm.textContent = "Done";

 const factsWrap = appendText(body, "div", "");
 const importTweaksWrap = appendText(body, "div", "");
 let modCtrl = null;
 const sync = () => {
 factsWrap.replaceChildren();
 if (allowOverride) renderStatImportTweaksSection(importTweaksWrap, statKey, sync);
 if (modCtrl) modCtrl.sync();
 if (getFormula && typeof renderFormulaBanner === "function") {
  renderFormulaBanner(factsWrap, getFormula());
 }
 if (getFacts) {
  renderFactGrid(factsWrap, getFacts(), { compact: true });
 }
 };
 if (allowOverride) {
 modCtrl = renderStatModifierControls(body, { title, statKey, step, unit, getMod, onAdjust, onReset, onAfterChange: sync });
 }

 if (noteText) {
 appendText(body, "p", noteText).className = "muted";
 }

 sync();
 form.addEventListener("submit", e => { e.preventDefault(); dialog.close(); });
 dialog.showModal();
}

function _formatSaveTriggerCostLabel(trig) {
 if (!trig || typeof trig !== "object") return "";
 const cost = trig.cost || null;
 const amt = Math.max(1, Number(cost?.amount) || 1);
 const pool = String(cost?.pointPool || cost?.pool || "").toLowerCase();
 if (pool === "force") return amt + " Force " + (amt === 1 ? "Point" : "Points");
 if (pool === "tech") return amt + " Tech " + (amt === 1 ? "Point" : "Points");
 if (pool === "focus") return amt + " Focus " + (amt === 1 ? "Point" : "Points");
 if (pool === "superiority") return amt + " Superiority " + (amt === 1 ? "Die" : "Dice");
 if (trig.maxUses != null && trig.remainingUses != null) {
  return trig.remainingUses + "/" + trig.maxUses + (trig.requiresReaction ? " · Reaction" : " uses");
 }
 if (trig.requiresReaction) return "Reaction";
 return "";
}

function _applySaveTriggerSpend(next, profile, trig) {
 if (!next || !trig) return;
 next.spent = next.spent || {};
 const cost = trig.cost || null;
 const amt = Math.max(1, Number(cost?.amount) || 1);
 const pool = String(cost?.pointPool || cost?.pool || "").toLowerCase();
 let resId = trig.resourceId || cost?.resourceId || null;
 if (!resId && profile && typeof resolveGrantedActions === "function" && trig.id) {
  const liveGa = resolveGrantedActions(profile, next).find(g => g && g.id === trig.id);
  if (liveGa?.linkedRes?.id) resId = liveGa.linkedRes.id;
 }
 if (!resId && profile && typeof characterResources === "function" && trig.name) {
  const normTrig = typeof normalizeName === "function" ? normalizeName(trig.name) : String(trig.name).toLowerCase();
  const matchedRes = characterResources(profile, next).find(r => r && r.id && (typeof normalizeName === "function" ? normalizeName(r.label) : String(r.label || "").toLowerCase()) === normTrig);
  if (matchedRes?.id) resId = matchedRes.id;
 }
 if (resId) {
  if (resId === "calmAndCollected" || resId === "calm_and_collected") {
   const prevCc = next.spent.calm_and_collected !== undefined ? next.spent.calm_and_collected : (next.spent.calmAndCollected || 0);
   next.spent.calmAndCollected = prevCc + amt;
   next.spent.calm_and_collected = prevCc + amt;
  } else {
   next.spent[resId] = (Number(next.spent[resId]) || 0) + amt;
  }
 } else if (pool === "force" && typeof spendForcePoints === "function") {
  spendForcePoints(next, amt, 0, profile);
 } else if (pool === "tech" && typeof spendTechPoints === "function") {
  spendTechPoints(next, amt, 0, profile);
 } else if (pool === "focus") {
  next.spent.focus = (Number(next.spent.focus) || 0) + amt;
 } else if (pool === "superiority") {
  next.superiorityUsed = (Number(next.superiorityUsed) || 0) + amt;
 }
 if (trig.requiresReaction || trig.zone === "reaction") {
  next.reaction = true;
 }
}

function openSaveRollModal(ability, opts = {}) {
 const activeSurf = opts.surfaceCtx || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);
 const getLiveActor = () => {
  if (activeSurf && activeSurf.profile && activeSurf.session) {
   return { profile: activeSurf.profile, session: activeSurf.session, surface: activeSurf };
  }
  const live = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(opts.profile, opts.session) : null;
  if (live && live.profile && live.session) return live;
  if (opts.profile && opts.session) return { profile: opts.profile, session: opts.session, surface: activeSurf };
  return null;
 };
 const initialActor = getLiveActor();
 if (!initialActor) return;
 const allowOverride = !activeSurf || Boolean(activeSurf.hostAdapter?.allowStatOverride);
 const allowMutation = !activeSurf || activeSurf.hostAdapter?.allowMutation !== false;
 const mutateSurface = (label, fn, meta = null) => {
  if (activeSurf && typeof activeSurf.mutate === "function") {
   return activeSurf.mutate(label, fn, meta);
  }
  if (activeSurf?.hostAdapter && typeof activeSurf.hostAdapter.mutate === "function") {
   return activeSurf.hostAdapter.mutate(label, fn, meta);
  }
  if (typeof update === "function") return update(label, fn, meta);
  return null;
 };
 const canUndoSurface = !activeSurf
  ? typeof undo === "function"
  : typeof activeSurf.hostAdapter?.undo === "function";
 const undoSurface = () => {
  if (activeSurf) {
   return typeof activeSurf.hostAdapter?.undo === "function" ? activeSurf.hostAdapter.undo() : null;
  }
  if (typeof undo === "function") return undo();
  return null;
 };

 const statKey = "save:" + ability;
 const modalTitle = ability + " saving throw";
 const { dialog, form, body, actions } = createModalFrame(modalTitle, opts.trigger || null, { size: "reading" });
 dialog.id = "saveRollDialog";
 dialog.dataset.modalKind = "saveRoll";
 dialog.dataset.saveAbility = ability;
 if (activeSurf && typeof bindDialogPlaySurfaceContext === "function") {
  bindDialogPlaySurfaceContext(dialog, activeSurf);
 }

 const flowState = {
  step: "prepare",
  isConcentration: Boolean(ability === "Constitution" && opts.isConcentration === true),
  spendInspiration: false,
  stagedPreTriggerIds: new Set(),
  committedPreTriggerNames: [],
  committedInspiration: false,
  appliedPostTriggerIds: new Set(),
  outcome: "",
  undoCount: 0,
  undoStack: []
 };

 const mk = (parent, tag, cls, txt = "") => {
  const n = appendText(parent, tag, txt);
  if (cls) n.className = cls;
  return n;
 };

 const resolveRollSummary = (pNow, sNow, ctx) => {
  const arm = typeof armorStats === "function" ? armorStats(pNow, sNow) : null;
  const mode = typeof saveMode === "function" ? saveMode(pNow, sNow, ability, arm) : { advantage: "", disadvantage: "", automatic: false };
  const hasAdv = Boolean(mode.advantage || (flowState.spendInspiration && ctx?.inspiration?.canSpend) || flowState.committedInspiration || (ctx?.saveMods || []).some(m => m.isConcentrationOnly && m.mode === "advantage"));
  const hasDisadv = Boolean(mode.disadvantage);
  if (mode.automatic) return { label: "Automatically fails (natural 1)", tone: "disadvantage" };
  if (hasAdv && hasDisadv) return { label: "Straight roll (Advantage & Disadvantage cancel)", tone: "straight" };
  if (hasAdv) return { label: flowState.spendInspiration || flowState.committedInspiration ? "Advantage (Inspiration)" : "Advantage", tone: "advantage" };
  if (hasDisadv) return { label: "Disadvantage", tone: "disadvantage" };
  return { label: "Normal roll", tone: "straight" };
 };

 const renderTriggerRow = (listEl, trig, pNow, sNow, rowOpts = {}) => {
  const mode = rowOpts.mode || "execute";
  const isStaged = Boolean(rowOpts.isStaged);
  const isApplied = Boolean(rowOpts.isApplied);
  const reactionBlocked = Boolean((trig.requiresReaction || trig.zone === "reaction") && !trig.canReact);
  const resourceBlocked = !trig.canAfford;
  const isBlocked = !isApplied && (!allowMutation || reactionBlocked || resourceBlocked);
  const blockReason = !allowMutation ? "Read-only surface" : (reactionBlocked ? "Reaction already used" : (resourceBlocked ? "No uses or points remaining" : ""));
  const costLabel = _formatSaveTriggerCostLabel(trig);

  const row = mk(listEl, "div", "weaponRiderRow" + (isStaged || isApplied ? " is-included" : "") + (isBlocked ? " is-unavailable" : ""));
  row.dataset.saveTriggerId = trig.id || "";
  row.dataset.saveTriggerKind = rowOpts.kind || "trigger";

  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", trig.name || "Save Trigger");
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = trig.source || { kind: "feature", name: trig.name };
   if (typeof openRuleElement === "function" && openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   if (typeof showInfo === "function") showInfo(trig.name || "Save Trigger", [["Timing", rowOpts.phaseLabel || "Saving throw"]], trig.summary || "");
  });
  if (isApplied) mk(head, "span", "weaponRiderStatePill is-included", "Applied");
  else if (isStaged) mk(head, "span", "weaponRiderStatePill is-included", "Included");
  if (costLabel) mk(head, "span", "weaponRiderCost" + (isBlocked ? " is-empty" : ""), costLabel);
  if (trig.summary) mk(main, "div", "weaponRiderSummary", trig.summary);
  if (isBlocked && blockReason) mk(main, "div", "weaponRiderReason", blockReason);

  const actWrap = mk(row, "div", "weaponRiderActions");
  if (mode === "include") {
   const lbl = isStaged ? "Included" : "Include";
   const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isStaged ? " is-included" : ""), lbl);
   btn.type = "button";
   btn.disabled = isBlocked;
   btn.setAttribute("aria-pressed", String(isStaged));
   btn.setAttribute("aria-label", isBlocked ? (lbl + " " + trig.name + " (" + blockReason + ")") : (lbl + " " + trig.name));
   btn.addEventListener("click", () => {
    if (typeof rowOpts.onToggle === "function") rowOpts.onToggle(trig);
   });
  } else if (isApplied) {
   const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle is-included", "Applied");
   btn.type = "button";
   btn.disabled = true;
   btn.setAttribute("aria-pressed", "true");
   btn.setAttribute("aria-label", trig.name + " already applied");
  } else {
   const lbl = rowOpts.actionLabel || "Use";
   const btn = mk(actWrap, "button", "weaponRiderActionBtn", lbl);
   btn.type = "button";
   btn.disabled = isBlocked;
   btn.setAttribute("aria-label", isBlocked ? (lbl + " " + trig.name + " (" + blockReason + ")") : (lbl + " " + trig.name));
   btn.addEventListener("click", () => {
    if (typeof rowOpts.onExecute === "function") rowOpts.onExecute(trig);
   });
  }
  return row;
 };

 const renderPassiveCueRow = (listEl, item, pNow, sNow, phaseLabel) => {
  const row = mk(listEl, "div", "weaponRiderRow");
  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleText = item.featureName || item.title || item.source?.name || "Modifier";
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", titleText);
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = item.source || { kind: "feature", name: titleText };
   if (typeof openRuleElement === "function" && openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   if (typeof showInfo === "function") showInfo(titleText, [["Context", phaseLabel]], item.condition || item.text || item.pillLabel || "");
  });
  const pillStr = String(item.pillLabel || "").trim();
  const isShortPill = pillStr && pillStr.length <= 28;
  if (isShortPill) mk(head, "span", "weaponRiderCost", pillStr);
  const detail = item.condition || item.text || (!isShortPill ? pillStr : "");
  if (detail) mk(main, "div", "weaponRiderSummary", detail);
  return row;
 };

 const commitPreRoll = (pNow, sNow, ctx) => {
  const staged = (ctx?.preRollTriggers || []).filter(t => flowState.stagedPreTriggerIds.has(t.id) && t.canAfford);
  const spendInsp = Boolean(flowState.spendInspiration && ctx?.inspiration?.canSpend);
  if (allowMutation && (staged.length > 0 || spendInsp)) {
   const bits = [];
   if (spendInsp) bits.push("Inspiration");
   for (const t of staged) bits.push(t.name);
   mutateSurface(modalTitle + " (" + bits.join(", ") + ")", next => {
    if (spendInsp && (typeof canSpendInspiration !== "function" || canSpendInspiration(pNow, next))) {
     next.inspiration = false;
    }
    for (const t of staged) _applySaveTriggerSpend(next, pNow, t);
   });
   flowState.undoCount += 1;
   flowState.undoStack.push({
    kind: "commit",
    prevInspiration: flowState.committedInspiration,
    prevPreTriggerNames: flowState.committedPreTriggerNames.slice()
   });
   if (spendInsp) flowState.committedInspiration = true;
   for (const t of staged) {
    if (t.name && !flowState.committedPreTriggerNames.includes(t.name)) {
     flowState.committedPreTriggerNames.push(t.name);
    }
   }
   flowState.spendInspiration = false;
   flowState.stagedPreTriggerIds.clear();
  }
 };

 const renderStep = () => {
  const actor = getLiveActor();
  if (!actor) return;
  const { profile: pNow, session: sNow } = actor;
  const ctx = typeof resolveSaveModalContext === "function"
   ? resolveSaveModalContext(pNow, sNow, ability, { isConcentration: flowState.isConcentration })
   : null;
  if (!ctx?.inspiration?.canSpend) flowState.spendInspiration = false;

  body.replaceChildren();
  actions.replaceChildren();
  dialog.dataset.saveStep = flowState.step;

  if (typeof createStepBreadcrumbs === "function") {
   const steps = [
    { id: "prepare", label: "Prepare", state: flowState.step === "prepare" ? "current" : "complete" },
    { id: "result", label: "Resolve", state: flowState.step === "result" ? "current" : "upcoming" }
   ];
   body.append(createStepBreadcrumbs(steps, {
    id: "saveRollBreadcrumbs",
    ariaLabel: "Saving throw steps",
    showBack: flowState.step === "result",
    onBack: () => { flowState.step = "prepare"; renderStep(); },
    onSelect: stepId => { flowState.step = stepId; renderStep(); }
   }));
  }

  const rollSummary = resolveRollSummary(pNow, sNow, ctx);
  const formulaSpec = typeof opts.getFormula === "function" ? opts.getFormula() : {
   rule: "1d20 + Ability Mod + Training + Bonuses",
   terms: [{ label: ability.slice(0, 3).toUpperCase(), value: signed(ctx?.baseTotal || 0), signed: true }],
   total: signed(ctx?.baseTotal || 0)
  };

  if (flowState.step === "prepare") {
   const pane = mk(body, "div", "weaponStepPane");
   pane.dataset.saveStepPane = "prepare";

   const formulaHost = mk(pane, "div", "weaponAttackFormula");
   formulaHost.id = "saveRollFormula";
   if (typeof renderFormulaBanner === "function") renderFormulaBanner(formulaHost, formulaSpec);

   const modeBar = mk(pane, "div", "weaponQuickToggles row wrap");
   const modeTag = mk(modeBar, "span", "weaponRollModeTag" + (rollSummary.tone ? (" is-" + rollSummary.tone) : ""), rollSummary.label);
   modeTag.dataset.saveRollMode = rollSummary.tone || "straight";

   if (ability === "Constitution") {
    const concBtn = mk(modeBar, "button", "swPropChip", "Concentration");
    concBtn.type = "button";
    concBtn.dataset.saveConcentrationToggle = "true";
    concBtn.setAttribute("aria-pressed", String(flowState.isConcentration));
    concBtn.addEventListener("click", () => {
     flowState.isConcentration = !flowState.isConcentration;
     renderStep();
    });
   }

   if (allowMutation && ctx?.inspiration?.canSpend) {
    const inspBtn = mk(modeBar, "button", "swPropChip", "Spend Inspiration (Advantage)");
    inspBtn.type = "button";
    inspBtn.dataset.saveSpendInspiration = "true";
    inspBtn.setAttribute("aria-pressed", String(flowState.spendInspiration));
    inspBtn.addEventListener("click", () => {
     flowState.spendInspiration = !flowState.spendInspiration;
     renderStep();
    });
   }

   if (typeof opts.getFacts === "function" && typeof renderFactGrid === "function") {
    const factsWrap = mk(pane, "div", "");
    renderFactGrid(factsWrap, opts.getFacts(), { compact: true });
   }

   const preTriggers = ctx?.preRollTriggers || [];
   if (preTriggers.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "saveRollPreTriggers";
    sec.setAttribute("aria-label", "Pre-roll save triggers");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "preRoll";
    mk(grp, "div", "weaponRiderSubhead", "Pre-Roll Save Triggers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of preTriggers) {
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "include",
      kind: "preRoll",
      phaseLabel: "Pre-roll save trigger",
      isStaged: flowState.stagedPreTriggerIds.has(trig.id),
      onToggle: t => {
       if (flowState.stagedPreTriggerIds.has(t.id)) flowState.stagedPreTriggerIds.delete(t.id);
       else flowState.stagedPreTriggerIds.add(t.id);
       renderStep();
      }
     });
    }
   }

   const cueItems = [...(ctx?.saveMods || []), ...(ctx?.rollFloors || []), ...(ctx?.contextualNotes || [])];
   if (cueItems.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "saveRollModifiers";
    sec.setAttribute("aria-label", "Contextual save modifiers");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "saveMods";
    mk(grp, "div", "weaponRiderSubhead", flowState.isConcentration ? "Save & Concentration Modifiers" : "Situational Save Modifiers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const item of cueItems) renderPassiveCueRow(listEl, item, pNow, sNow, "Saving throw modifier");
   }

   if (allowOverride) {
    const importTweaksWrap = mk(pane, "div", "");
    renderStatImportTweaksSection(importTweaksWrap, statKey, renderStep);
    const modWrap = mk(pane, "div", "");
    const modCtrl = renderStatModifierControls(modWrap, {
     title: modalTitle,
     statKey,
     step: 1,
     getMod: () => {
      const liveNow = getLiveActor();
      return Number(liveNow?.session?.statModifiers?.[statKey]) || 0;
     },
     onAdjust: delta => {
      mutateSurface("Adjusted " + modalTitle + " (" + signed(delta) + ")", next => {
       next.statModifiers = next.statModifiers || {};
       next.statModifiers[statKey] = (Number(next.statModifiers[statKey]) || 0) + delta;
       if (next.statModifiers[statKey] === 0) delete next.statModifiers[statKey];
      });
     },
     onReset: () => {
      mutateSurface("Reset " + modalTitle + " modifier", next => {
       if (next.statModifiers) delete next.statModifiers[statKey];
      });
     },
     onAfterChange: renderStep
    });
    if (modCtrl) modCtrl.sync();
   }

   const cancelBtn = mk(actions, "button", "", "Cancel");
   cancelBtn.type = "button";
   cancelBtn.addEventListener("click", () => dialog.close());

   const rollBtn = mk(actions, "button", "restPrimary", flowState.isConcentration ? "Roll Concentration Save" : "Roll Save");
   rollBtn.type = "submit";
   rollBtn.id = "saveRollCommitBtn";
   return;
  }

  // Step 2: Resolve (Passed / Failed + Post-Roll Triggers + Undo)
  const pane = mk(body, "div", "weaponStepPane");
  pane.dataset.saveStepPane = "result";

  const formulaHost = mk(pane, "div", "weaponAttackFormula");
  formulaHost.id = "saveRollResultFormula";
  if (typeof renderFormulaBanner === "function") renderFormulaBanner(formulaHost, formulaSpec);

  const summaryBar = mk(pane, "div", "weaponQuickToggles row wrap");
  mk(summaryBar, "span", "weaponRollModeTag" + (rollSummary.tone ? (" is-" + rollSummary.tone) : ""), rollSummary.label);
  if (flowState.isConcentration) mk(summaryBar, "span", "actionReqPill", "Concentration");
  for (const name of flowState.committedPreTriggerNames) {
   mk(summaryBar, "span", "weaponRiderStatePill is-included", name);
  }

  const outSection = mk(pane, "div", "weaponOutcomeSection");
  mk(outSection, "span", "weaponModeLabel", "Saving throw result");
  const outGroup = mk(outSection, "div", "weaponOutcomeGroup");
  outGroup.setAttribute("role", "group");
  outGroup.setAttribute("aria-label", "Saving throw result");
  for (const choice of [{ id: "passed", label: "Passed", cls: "weaponOutcomeBtn" }, { id: "failed", label: "Failed", cls: "weaponOutcomeBtn is-miss" }]) {
   const btn = mk(outGroup, "button", choice.cls, choice.label);
   btn.type = "button";
   btn.dataset.saveOutcome = choice.id;
   btn.setAttribute("aria-pressed", String(flowState.outcome === choice.id));
   btn.addEventListener("click", () => {
    flowState.outcome = choice.id;
    renderStep();
   });
  }

  const postWrap = mk(pane, "section", "weaponRiderSection");
  postWrap.id = "saveRollPostTriggers";
  postWrap.setAttribute("aria-label", "Post-roll save triggers");

  if (!flowState.outcome) {
   mk(postWrap, "p", "muted weaponResultHint", "Select Passed or Failed above to surface rerolls, auto-succeeds, and reactions.");
  } else if (flowState.outcome === "passed") {
   mk(postWrap, "p", "muted weaponResultHint", "Saving throw succeeded — no recovery triggers needed.");
  } else {
   const executePostTrigger = trig => {
    if (!allowMutation) return;
    mutateSurface("Used " + trig.name + " (" + modalTitle + ")", next => {
     _applySaveTriggerSpend(next, pNow, trig);
    });
    flowState.appliedPostTriggerIds.add(trig.id);
    flowState.undoCount += 1;
    flowState.undoStack.push({ kind: "postTrigger", id: trig.id });
    renderStep();
   };

   let renderedAny = false;
   const autoList = ctx?.autoSucceedTriggers || [];
   const autoIds = new Set(autoList.map(t => t.id));
   if (autoList.length > 0) {
    renderedAny = true;
    const grp = mk(postWrap, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "autoSucceed";
    mk(grp, "div", "weaponRiderSubhead", "Auto-Succeed & Save Overrides");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of autoList) {
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "execute",
      kind: "autoSucceed",
      phaseLabel: "Auto-succeed save override",
      actionLabel: "Succeed",
      isApplied: flowState.appliedPostTriggerIds.has(trig.id),
      onExecute: executePostTrigger
     });
    }
   }

   const postList = ctx?.postRollTriggers || [];
   const _normKey = s => (typeof normalizeName === "function" ? normalizeName(s || "") : String(s || "").trim().toLowerCase());
   const renderedTrigNames = new Set([...autoList, ...postList].map(t => _normKey(t?.name)).filter(Boolean));
   const rerolls = (ctx?.rerollRules || []).filter(rr => !renderedTrigNames.has(_normKey(rr?.featureName)));
   if (postList.length > 0 || rerolls.length > 0) {
    renderedAny = true;
    const grp = mk(postWrap, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "postRoll";
    mk(grp, "div", "weaponRiderSubhead", "Rerolls & Failed-Save Triggers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of postList) {
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "execute",
      kind: "postRoll",
      phaseLabel: "Failed-save trigger",
      actionLabel: "Use",
      isApplied: flowState.appliedPostTriggerIds.has(trig.id),
      onExecute: executePostTrigger
     });
    }
    for (const rr of rerolls) {
     renderPassiveCueRow(listEl, rr, pNow, sNow, "Save reroll rule");
    }
   }

   const rxList = (ctx?.reactionTriggers || []).filter(t => !autoIds.has(t.id));
   if (rxList.length > 0) {
    renderedAny = true;
    const grp = mk(postWrap, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "reaction";
    mk(grp, "div", "weaponRiderSubhead", "Save Reactions");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of rxList) {
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "execute",
      kind: "reaction",
      phaseLabel: "Save reaction",
      actionLabel: "Use",
      isApplied: flowState.appliedPostTriggerIds.has(trig.id),
      onExecute: executePostTrigger
     });
    }
   }

   if (!renderedAny) {
    mk(postWrap, "p", "muted weaponResultHint", "No failed-save triggers, rerolls, or reactions available for this saving throw.");
   }
  }

  if (canUndoSurface && flowState.undoCount > 0) {
   const undoBtn = mk(actions, "button", "", "Undo");
   undoBtn.type = "button";
   undoBtn.id = "saveRollUndoBtn";
   undoBtn.addEventListener("click", () => {
    undoSurface();
    flowState.undoCount = Math.max(0, flowState.undoCount - 1);
    const popped = flowState.undoStack.pop();
    if (popped?.kind === "postTrigger" && popped.id) {
     flowState.appliedPostTriggerIds.delete(popped.id);
    } else if (popped?.kind === "commit") {
     flowState.committedInspiration = Boolean(popped.prevInspiration);
     flowState.committedPreTriggerNames = Array.isArray(popped.prevPreTriggerNames) ? popped.prevPreTriggerNames : [];
    }
    renderStep();
   });
  }

  const againBtn = mk(actions, "button", "", "Roll again");
  againBtn.type = "button";
  againBtn.id = "saveRollAgainBtn";
  againBtn.addEventListener("click", () => {
   flowState.step = "prepare";
   flowState.outcome = "";
   flowState.stagedPreTriggerIds.clear();
   flowState.committedPreTriggerNames = [];
   flowState.committedInspiration = false;
   flowState.appliedPostTriggerIds.clear();
   flowState.undoCount = 0;
   flowState.undoStack = [];
   renderStep();
  });

  const doneBtn = mk(actions, "button", "restPrimary", "Done");
  doneBtn.type = "button";
  doneBtn.id = "saveRollDoneBtn";
  doneBtn.addEventListener("click", () => dialog.close());
 };

 form.addEventListener("submit", event => {
  event.preventDefault();
  if (flowState.step !== "prepare") {
   dialog.close();
   return;
  }
  const actor = getLiveActor();
  if (!actor) return;
  const ctx = typeof resolveSaveModalContext === "function"
   ? resolveSaveModalContext(actor.profile, actor.session, ability, { isConcentration: flowState.isConcentration })
   : null;
  commitPreRoll(actor.profile, actor.session, ctx);
  flowState.step = "result";
  flowState.outcome = "";
  renderStep();
 });

 renderStep();
 dialog.showModal();
}

function _appendStatModifierRow(body, statKey, label, onAfterChange) {
 const hdr = appendText(body, "div", "");
 hdr.className = "statModHeader";
 appendText(hdr, "span", label).className = "muted";
 const valEl = appendText(hdr, "b", "0");
 const ctrl = appendText(body, "div", "");
 ctrl.className = "statModControls";
 [-5, -1, 1, 5].forEach(delta => {
 const b = appendText(ctrl, "button", delta > 0 ? ("+" + delta) : ("−" + Math.abs(delta)));
 b.type = "button";
 b.addEventListener("click", () => {
  update("Adjusted " + label + " (" + signed(delta) + ")", next => {
  next.statModifiers = next.statModifiers || {};
  next.statModifiers[statKey] = (Number(next.statModifiers[statKey]) || 0) + delta;
  if (next.statModifiers[statKey] === 0) delete next.statModifiers[statKey];
  });
  if (typeof onAfterChange === "function") onAfterChange();
 });
 });
 const rBtn = appendText(ctrl, "button", "Reset");
 rBtn.type = "button";
 rBtn.addEventListener("click", () => {
 update("Reset " + label, next => { if (next.statModifiers) delete next.statModifiers[statKey]; });
 if (typeof onAfterChange === "function") onAfterChange();
 });
 return { valEl, rBtn, statKey };
}

function openCastingOverrideDialog(kind, triggerEl) {
 if (!app?.character) return;
 const isForce = kind === "force";
 const isFocus = kind === "focus";
 const dcKey = isFocus ? "focusDC" : isForce ? "forceDC" : "techDC";
 const atkKey = isFocus ? "focusAttack" : isForce ? "forceAttack" : "techAttack";
 const poolKey = isFocus ? "resourceMax:focus" : isForce ? "resourceMax:forcePoints" : "resourceMax:techPoints";
 const title = isFocus ? "Monk Focus Overrides" : isForce ? "Forcecasting Overrides" : "Techcasting Overrides";
 const { dialog, form, body, confirm } = createModalFrame(title, triggerEl);
 confirm.textContent = "Done";
 const factsWrap = appendText(body, "div", "");
 const rows = [];
 const sync = () => {
 factsWrap.replaceChildren();
 const p = app.character.profile;
 const s = app.character.session;
 for (const r of rows) {
  const v = Number(s.statModifiers?.[r.statKey]) || 0;
  r.valEl.textContent = v === 0 ? "0" : signed(v);
  r.rBtn.disabled = v === 0;
 }
 if (isFocus) {
  const fs = focusStats(p, s);
  renderFactGrid(factsWrap, [
  ["Focus Save DC", "DC " + fs.focusDC],
  ["Focus Attack", signed(fs.focusAttack)],
  ["Focus Ability", fs.ability],
  ["Focus Points Max", fs.focusMax + (fs.manualFocusMax || fs.tempFocusMaxReduction ? (" (Base " + fs.baseFocusMax + (fs.tempFocusMaxReduction ? (", −" + fs.tempFocusMaxReduction + " temp") : "") + ")") : "")]
  ], { compact: true });
  return;
 }
 const cs = castingStats(p, s);
 const facts = isForce
  ? [
   ["Universal Force DC", "DC " + cs.forceDC],
   ["Force Attack", signed(cs.forceAttack)],
   ["Light / Dark DC", "DC " + cs.lightDC + " / DC " + cs.darkDC],
   ["Force Points Max", cs.forceMax ? (cs.forceMax + (cs.manualForceMax ? (" (Base " + cs.baseForceMax + ")") : "")) : "—"]
  ]
  : [
   ["Tech Save DC", "DC " + cs.techDC],
   ["Tech Attack", signed(cs.techAttack)],
   ["Ability", cs.techAbility || "Intelligence"],
   ["Tech Points Max", cs.techMax ? (cs.techMax + (cs.manualTechMax ? (" (Base " + cs.baseTechMax + ")") : "")) : "—"]
  ];
 renderFactGrid(factsWrap, facts, { compact: true });
 };
 rows.push(_appendStatModifierRow(body, dcKey, isFocus ? "Focus Save DC modifier" : isForce ? "Force Save DC modifier" : "Tech Save DC modifier", sync));
 rows.push(_appendStatModifierRow(body, atkKey, isFocus ? "Focus Attack modifier" : isForce ? "Force Attack modifier" : "Tech Attack modifier", sync));
 const initHasPool = isFocus
 ? (focusStats(app.character.profile, app.character.session).baseFocusMax > 0)
 : isForce
  ? (castingStats(app.character.profile, app.character.session).baseForceMax > 0)
  : (castingStats(app.character.profile, app.character.session).baseTechMax > 0);
 if (initHasPool) {
 rows.push(_appendStatModifierRow(body, poolKey, isFocus ? "Focus Points max modifier" : isForce ? "Force Points max modifier" : "Tech Points max modifier", sync));
 }
 sync();
 form.addEventListener("submit", ev => { ev.preventDefault(); dialog.close(); });
 dialog.showModal();
}

function openManeuverOverrideDialog(triggerEl) {
 if (!app?.character) return;
 const { dialog, form, body, confirm } = createModalFrame("Maneuver & Superiority Overrides", triggerEl);
 confirm.textContent = "Done";
 const factsWrap = appendText(body, "div", "");
 const rows = [];
 const sync = () => {
 factsWrap.replaceChildren();
 const p = app.character.profile;
 const s = app.character.session;
 const sup = superiorityStats(p, s);
 for (const r of rows) {
  const v = Number(s.statModifiers?.[r.statKey]) || 0;
  r.valEl.textContent = v === 0 ? "0" : signed(v);
  r.rBtn.disabled = v === 0;
 }
 const isSplashOnly = sup.qty === 0 && sup.splashFighterD4Max > 0;
 const facts = isSplashOnly
  ? [
   ["Maneuver Save DC", "DC " + sup.splashFighterDC],
   ["Splash d4 Pool", String(sup.splashFighterD4Max)]
  ]
  : [
   ["Physical DC", "DC " + sup.physicalDC],
   ["Mental DC", "DC " + sup.mentalDC],
   ["General DC", "DC " + sup.generalDC],
   ["Superiority Dice Max", sup.qty > 0 ? (sup.qty + " " + sup.size + (sup.manualSuperiorityMax ? (" (Base " + sup.baseQty + ")") : "")) : "—"]
  ];
 renderFactGrid(factsWrap, facts, { compact: true });
 };
 rows.push(_appendStatModifierRow(body, "maneuverDC", "Maneuver Save DC modifier", sync));
 if (superiorityStats(app.character.profile, app.character.session).baseQty > 0) {
 rows.push(_appendStatModifierRow(body, "resourceMax:superiority", "Superiority Dice max modifier", sync));
 }
 sync();
 form.addEventListener("submit", ev => { ev.preventDefault(); dialog.close(); });
 dialog.showModal();
}

function openResourceMaxOverrideDialog(resId, triggerEl) {
 if (!app?.character || !resId) return;
 const initialRes = characterResources(app.character.profile, app.character.session).find(r => r.id === resId);
 if (!initialRes || !initialRes.overridable) return;
 const statKey = "resourceMax:" + resId;
 const { dialog, form, body, confirm } = createModalFrame(initialRes.label + " — Max Override", triggerEl);
 confirm.textContent = "Done";
 const bannerWrap = appendText(body, "div", "");
 const factsWrap = appendText(body, "div", "");
 let modRow = null;
 const sync = () => {
 bannerWrap.replaceChildren();
 factsWrap.replaceChildren();
 const p = app.character.profile;
 const s = app.character.session;
 const live = characterResources(p, s).find(r => r.id === resId);
 const v = Number(s.statModifiers?.[statKey]) || 0;
 if (modRow) {
  modRow.valEl.textContent = v === 0 ? "0" : signed(v);
  modRow.rBtn.disabled = v === 0;
 }
 if (!live) return;
 const baseMax = Number(live.baseMax ?? live.max) || 0;
 const effMax = Number(live.max) || 0;
 const fTerms = [{ label: "Base", value: String(baseMax), raw: true }];
 if (v) fTerms.push({ label: "Manual", value: signed(v), signed: true });
 if (typeof renderFormulaBanner === "function") {
  renderFormulaBanner(bannerWrap, {
  rule: "Base Max" + (v ? " + Manual" : ""),
  terms: fTerms,
  total: String(effMax)
  });
 }
 const rechText = live.resetOn === "short" ? "Short or Long Rest"
  : live.resetOn === "long" ? "Long Rest"
  : live.resetOn === "turn" ? "Start of Turn"
  : live.resetOn === "zeroMove" ? "0 ft movement turn"
  : live.resetOn === "trigger" ? "Triggered"
  : (live.resetOn || "Rest");
 renderFactGrid(factsWrap, [
  ["Current", live.value + " / " + effMax],
  ["Base maximum", String(baseMax)],
  ["Effective maximum", String(effMax) + (v ? " *" : "")],
  ["Recharge", rechText]
 ], { compact: true });
 };
 modRow = _appendStatModifierRow(body, statKey, initialRes.label + " max modifier", sync);
 sync();
 form.addEventListener("submit", ev => { ev.preventDefault(); dialog.close(); });
 dialog.showModal();
}


/* ============================================================================
 Shared Actor-Agnostic Portrait Framing & Pan/Zoom Modal (Passes 6U.6a, M7u.10)
 ============================================================================ */
function openPortraitModal(trigger = null, targetOpts = null) {
 if (!app.character || app.character.profile?.isStatblock) return;
 const dlg = getElementById("portraitModal");
 const body = getElementById("portraitModalBody");
 if (!dlg || !body) return;

 const profile = app.character.profile;
 const session = app.character.session;
 const actorType = targetOpts?.actorType === "companion" ? "companion" : "pc";
 const companionId = actorType === "companion" ? String(targetOpts?.companionId || "") : "";
 const companion = actorType === "companion"
 ? (Array.isArray(session.companions) ? session.companions.find(c => c && c.id === companionId) : null)
 : null;
 if (actorType === "companion" && !companion) return;

 const titleEl = getElementById("portraitModalTitle");
 const closeEl = getElementById("closePortraitModal");
 if (titleEl) {
 titleEl.textContent = actorType === "companion"
  ? ("Companion portrait · " + (companion.name || "Companion"))
  : "Character portrait";
 }
 if (closeEl) {
 closeEl.setAttribute("aria-label", actorType === "companion" ? "Close companion portrait dialog" : "Close character portrait dialog");
 }
 dlg.dataset.portraitActor = actorType;
 if (actorType === "companion") dlg.dataset.portraitCompanionId = companionId;
 else delete dlg.dataset.portraitCompanionId;
 dlg._actorType = actorType;

 const rawSourcePortrait = actorType === "companion" ? companion.portrait : session.portrait;
 const baseCfg = typeof normalizePortraitConfig === "function"
 ? normalizePortraitConfig(rawSourcePortrait)
 : { source: "auto", shape: "circle", zoom: 1, focalX: 50, focalY: 20, imageIndex: 0, presetId: "", artworkUrl: "", artworkLabel: "", customDataUrl: "" };
 let draft = { ...baseCfg };
 let uploadStatus = "";
 let uploadError = "";
 let uploadBusy = false;
 let uploadMeta = null;
 let speciesLoadRequested = false;
 let presetCategory = "all";
 let presetQuery = "";

 // Pass M7u.11b: Lazy-loaded "Browse all art" state
 let activeTab = "framing";
 let artLoadState = (typeof SW5E_ARTWORK_INDEX !== "undefined" && Array.isArray(SW5E_ARTWORK_INDEX)) ? "ready" : "idle";
 let artQuery = "";
 let artCategory = "all";
 let artActiveTags = new Set();
 let artPage = 1;
 const ART_PAGE_SIZE = 24;

 dlg.classList.remove("portraitModal--browse");
 dlg.dataset.portraitTab = activeTab;

 const defaultPresetForActor = () => {
 const list = typeof SW5E_PORTRAIT_PRESETS !== "undefined" ? SW5E_PORTRAIT_PRESETS : [];
 if (actorType === "pc") {
  const clsKey = String(profile.className || "").trim().toLowerCase();
  const clsMatch = clsKey ? list.find(p => p.id === "class:" + clsKey) : null;
  if (clsMatch) return clsMatch.id;
 }
 return list[0]?.id || "";
 };

 const resolveActivePortraitData = () => (
 actorType === "companion"
  ? (typeof resolveCompanionArtwork === "function"
   ? resolveCompanionArtwork(companion, { portrait: draft })
   : null)
  : (typeof resolveCharacterPortrait === "function"
   ? resolveCharacterPortrait(profile, session, { portrait: draft })
   : null)
 );

 const loadArtworkIndexIfNeeded = () => {
 if (typeof SW5E_ARTWORK_INDEX !== "undefined" && Array.isArray(SW5E_ARTWORK_INDEX)) {
  artLoadState = "ready";
  return;
 }
 if (artLoadState === "loading") return;
 artLoadState = "loading";
 const loader = typeof ensureArtworkIndexCatalog === "function"
  ? ensureArtworkIndexCatalog()
  : (typeof loadLazyScript === "function" ? loadLazyScript("catalogs/artwork-index.js") : Promise.resolve([]));
 Promise.resolve(loader)
  .then(() => {
  artLoadState = (typeof SW5E_ARTWORK_INDEX !== "undefined" && Array.isArray(SW5E_ARTWORK_INDEX)) ? "ready" : "error";
  if (dlg.open && activeTab === "browse") renderModal();
  })
  .catch(() => {
  artLoadState = "error";
  if (dlg.open && activeTab === "browse") renderModal();
  });
 };

 if (!dlg.open) {
 dlg._trigger = trigger || document.activeElement || null;
 body.scrollTop = 0;
 }

 const _capturePortraitModalFocus = () => {
 const active = typeof document !== "undefined" ? document.activeElement : null;
 const presetGridEl = getElementById("portraitPresetGrid");
 const snap = {
  bodyScrollTop: body.scrollTop || 0,
  presetGridScrollTop: presetGridEl ? (presetGridEl.scrollTop || 0) : 0,
  focus: null
 };
 if (!active || !dlg.contains(active)) return snap;
 if (active.dataset?.portraitTab) snap.focus = { kind: "tab", val: active.dataset.portraitTab };
 else if (active.dataset?.portraitSourceOpt) snap.focus = { kind: "source", val: active.dataset.portraitSourceOpt };
 else if (active.dataset?.portraitPresetCat) snap.focus = { kind: "presetCat", val: active.dataset.portraitPresetCat };
 else if (active.dataset?.portraitPresetId) snap.focus = { kind: "preset", val: active.dataset.portraitPresetId };
 else if (active.dataset?.portraitShapeOpt) snap.focus = { kind: "shape", val: active.dataset.portraitShapeOpt };
 else if (active.id) snap.focus = { kind: "id", val: active.id };
 return snap;
 };

 const _restorePortraitModalFocus = (snap, focusOverride = null) => {
 if (snap && typeof snap.bodyScrollTop === "number") body.scrollTop = snap.bodyScrollTop;
 const presetGridEl = getElementById("portraitPresetGrid");
 if (presetGridEl && snap && typeof snap.presetGridScrollTop === "number") {
  presetGridEl.scrollTop = snap.presetGridScrollTop;
 }
 const targetSpec = focusOverride || snap?.focus;
 if (!targetSpec) return;
 const esc = typeof escapeCssAttrValue === "function"
  ? escapeCssAttrValue
  : (v => String(v || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"'));
 let el = null;
 if (targetSpec.kind === "tab") el = dlg.querySelector('.portraitModeTab[data-portrait-tab="' + esc(targetSpec.val) + '"]');
 else if (targetSpec.kind === "source") el = dlg.querySelector('.portraitPillBtn[data-portrait-source-opt="' + esc(targetSpec.val) + '"]');
 else if (targetSpec.kind === "presetCat") el = dlg.querySelector('.portraitPresetCatBtn[data-portrait-preset-cat="' + esc(targetSpec.val) + '"]');
 else if (targetSpec.kind === "preset") el = dlg.querySelector('.portraitPresetBtn[data-portrait-preset-id="' + esc(targetSpec.val) + '"]');
 else if (targetSpec.kind === "shape") el = dlg.querySelector('.portraitPillBtn[data-portrait-shape-opt="' + esc(targetSpec.val) + '"]');
 else if (targetSpec.kind === "id") el = getElementById(targetSpec.val);
 if (!el && targetSpec.fallbackId) el = getElementById(targetSpec.fallbackId);
 if (el) {
  if (typeof focusVisibleElement === "function") focusVisibleElement(el);
  else if (typeof el.focus === "function") try { el.focus({ preventScroll: true }); } catch {}
 }
 };

 const renderModal = (opts = null) => {
 const focusSnap = opts?.preserveFocus === false ? null : _capturePortraitModalFocus();
 const pData = resolveActivePortraitData();
 if (pData?.pendingSpeciesLoad && !speciesLoadRequested) {
  speciesLoadRequested = true;
  const loader = typeof loadSpeciesFlavorCatalog === "function"
  ? loadSpeciesFlavorCatalog()
  : (typeof loadLazyScript === "function" ? loadLazyScript("catalogs/species-flavor.js") : null);
  if (loader && typeof loader.then === "function") {
  loader.then(() => { if (dlg.open) renderModal(); }).catch(() => {});
  }
 }
 dlg.classList.toggle("portraitModal--browse", activeTab === "browse");
 dlg.dataset.portraitTab = activeTab;
 body.replaceChildren();

 const defCrop = typeof SW5E_PORTRAIT_DEFAULTS !== "undefined"
  ? SW5E_PORTRAIT_DEFAULTS
  : { zoom: 1, focalX: 50, focalY: 20 };

 let zoomInput = null;
 let zoomOut = null;
 let zoomOutBtn = null;
 let zoomInBtn = null;
 let previewWrap = null;
 let cropReadout = null;
 let zoomAccum = draft.zoom;

 const stageHost = document.createElement("div");
 stageHost.className = "portraitStageHost";

 const setDraftZoom = (nextZoom, syncAccum = true) => {
  const clamped = Math.min(2.5, Math.max(1, Number.isFinite(Number(nextZoom)) ? Number(nextZoom) : 1));
  if (syncAccum) zoomAccum = clamped;
  draft.zoom = Math.round(clamped * 100) / 100;
  syncPreviewCrop();
 };

 const syncPreviewCrop = () => {
  const isFallback = previewWrap?.dataset?.portraitFallback === "true";
  const isSvgPreset = previewWrap?.dataset?.portraitSvgPreset === "true";
  if (zoomInput) {
  zoomInput.value = String(draft.zoom);
  zoomInput.disabled = isFallback;
  }
  if (zoomOut) zoomOut.textContent = draft.zoom.toFixed(2) + "×";
  if (zoomOutBtn) zoomOutBtn.disabled = isFallback || draft.zoom <= 1;
  if (zoomInBtn) zoomInBtn.disabled = isFallback || draft.zoom >= 2.5;
  if (cropReadout) {
  cropReadout.textContent = "Zoom " + draft.zoom.toFixed(2) + "× · Focus " + Math.round(draft.focalX) + "%, " + Math.round(draft.focalY) + "%";
  }
  if (previewWrap) {
  previewWrap.dataset.portraitZoom = String(draft.zoom);
  previewWrap.dataset.portraitFocalX = String(draft.focalX);
  previewWrap.dataset.portraitFocalY = String(draft.focalY);
  const img = previewWrap.querySelector(".swPortraitImg");
  if (img && typeof applyPortraitCropStyles === "function") {
   applyPortraitCropStyles(img, draft, isFallback);
  }
  if (!isFallback && !isSvgPreset && typeof computePortraitPanBounds === "function") {
   const rect = previewWrap.getBoundingClientRect();
   const bounds = computePortraitPanBounds(rect.width || 184, rect.height || 184, img?.naturalWidth || 0, img?.naturalHeight || 0, draft.zoom);
   const pannable = Boolean(bounds.canPanX || bounds.canPanY);
   previewWrap.dataset.portraitPannable = pannable ? "true" : "false";
   previewWrap.classList.toggle("is-pan-locked", !pannable);
  } else {
   previewWrap.dataset.portraitPannable = "false";
   previewWrap.classList.remove("is-pan-locked");
  }
  const svgEl = previewWrap.querySelector(".swPortraitSvg");
  if (svgEl) {
   svgEl.style.transform = draft.zoom > 1 ? ("scale(" + draft.zoom + ")") : "scale(1)";
  }
  }
 };

 const buildPreviewStage = (curData) => {
  stageHost.replaceChildren();
  const stage = document.createElement("div");
  stage.className = "portraitPreviewStage";
  previewWrap = curData && typeof createPortraitElement === "function"
  ? createPortraitElement(curData, { variant: "preview", shape: draft.shape, loading: "eager", onLoaded: () => syncPreviewCrop() })
  : null;

  if (previewWrap) {
  previewWrap.id = "portraitModalPreview";
  previewWrap.tabIndex = 0;
  previewWrap.draggable = false;
  previewWrap.setAttribute("draggable", "false");
  previewWrap.setAttribute("role", "group");
  previewWrap.setAttribute("aria-roledescription", "draggable portrait crop");
  previewWrap.setAttribute("aria-label", "Portrait crop framing — drag or use arrow keys to pan, scroll or plus and minus keys to zoom");
  previewWrap.addEventListener("dragstart", ev => ev.preventDefault());
  let dragging = false;
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let origX = draft.focalX;
  let origY = draft.focalY;
  const stopDrag = ev => {
   if (!dragging) return;
   if (ev && activePointerId !== null && ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
   dragging = false;
   const relId = activePointerId;
   activePointerId = null;
   previewWrap.classList.remove("is-dragging");
   if (relId !== null && typeof previewWrap.releasePointerCapture === "function") {
   try { previewWrap.releasePointerCapture(relId); } catch {}
   }
  };
  previewWrap.addEventListener("pointerdown", ev => {
   if (previewWrap.dataset.portraitFallback === "true" || previewWrap.dataset.portraitSvgPreset === "true") return;
   if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === "mouse") return;
   ev.preventDefault();
   dragging = true;
   activePointerId = ev.pointerId !== undefined ? ev.pointerId : null;
   startX = ev.clientX;
   startY = ev.clientY;
   origX = draft.focalX;
   origY = draft.focalY;
   previewWrap.classList.add("is-dragging");
   if (typeof previewWrap.focus === "function") {
   try { previewWrap.focus({ preventScroll: true }); } catch {}
   }
   if (activePointerId !== null && typeof previewWrap.setPointerCapture === "function") {
   try { previewWrap.setPointerCapture(activePointerId); } catch {}
   }
  });
  previewWrap.addEventListener("pointermove", ev => {
   if (!dragging) return;
   if (activePointerId !== null && ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
   if (ev.pointerType === "mouse" && ev.buttons === 0) {
   stopDrag(ev);
   return;
   }
   const rect = previewWrap.getBoundingClientRect();
   const img = previewWrap.querySelector(".swPortraitImg");
   const bounds = typeof computePortraitPanBounds === "function"
   ? computePortraitPanBounds(rect.width || 184, rect.height || 184, img?.naturalWidth || 0, img?.naturalHeight || 0, draft.zoom)
   : null;
   const next = typeof computePortraitDragFocal === "function"
   ? computePortraitDragFocal(origX, origY, ev.clientX - startX, ev.clientY - startY, bounds)
   : {
    focalX: Math.round(Math.min(100, Math.max(0, origX - ((ev.clientX - startX) / Math.max(80, rect.width || 184)) * (100 / Math.max(1, draft.zoom))))),
    focalY: Math.round(Math.min(100, Math.max(0, origY - ((ev.clientY - startY) / Math.max(80, rect.height || 184)) * (100 / Math.max(1, draft.zoom)))))
   };
   draft.focalX = next.focalX;
   draft.focalY = next.focalY;
   syncPreviewCrop();
  });
  previewWrap.addEventListener("pointerup", stopDrag);
  previewWrap.addEventListener("pointercancel", stopDrag);
  previewWrap.addEventListener("lostpointercapture", stopDrag);
  previewWrap.addEventListener("wheel", ev => {
   if (previewWrap.dataset.portraitFallback === "true") return;
   const dz = typeof normalizePortraitWheelZoomDelta === "function"
   ? normalizePortraitWheelZoomDelta(ev)
   : (ev.deltaY === 0 ? 0 : (ev.deltaY < 0 ? 0.1 : -0.1));
   if (ev.ctrlKey || dz !== 0) ev.preventDefault();
   if (dz === 0) return;
   zoomAccum = Math.min(2.5, Math.max(1, zoomAccum + dz));
   setDraftZoom(zoomAccum, false);
  }, { passive: false });
  previewWrap.addEventListener("keydown", ev => {
   if (previewWrap.dataset.portraitFallback === "true") return;
   const step = ev.shiftKey ? 5 : 2;
   if (ev.key === "ArrowLeft") {
   draft.focalX = Math.max(0, Math.round(draft.focalX - step));
   } else if (ev.key === "ArrowRight") {
   draft.focalX = Math.min(100, Math.round(draft.focalX + step));
   } else if (ev.key === "ArrowUp") {
   draft.focalY = Math.max(0, Math.round(draft.focalY - step));
   } else if (ev.key === "ArrowDown") {
   draft.focalY = Math.min(100, Math.round(draft.focalY + step));
   } else if (ev.key === "+" || ev.key === "=") {
   ev.preventDefault();
   setDraftZoom(draft.zoom + 0.1, true);
   return;
   } else if (ev.key === "-" || ev.key === "_") {
   ev.preventDefault();
   setDraftZoom(draft.zoom - 0.1, true);
   return;
   } else if (ev.key === "0" || ev.key === "Home") {
   draft.focalX = defCrop.focalX;
   draft.focalY = defCrop.focalY;
   ev.preventDefault();
   setDraftZoom(defCrop.zoom, true);
   return;
   } else {
   return;
   }
   ev.preventDefault();
   syncPreviewCrop();
  });
  const previewFrame = document.createElement("div");
  previewFrame.className = "portraitPreviewFrame";
  previewFrame.append(previewWrap);
  stage.append(previewFrame);
  }

  const metaCol = document.createElement("div");
  metaCol.className = "portraitPreviewMeta";
  const activeSrcLabel = curData?.resolvedSource === "custom"
  ? "Custom image"
  : curData?.resolvedSource === "artwork"
   ? ((curData.sourceName || "Library art") + " (Library art)")
   : curData?.isSvgPreset
   ? ((curData.sourceName || "Preset") + " (SVG preset)")
   : (curData?.sourceName
    ? (curData.sourceName + " (" + (curData.resolvedSource === "fallback" ? "Fallback icon" : curData.resolvedSource) + ")")
    : "Portrait preview");
  const srcReadout = document.createElement("p");
  srcReadout.className = "portraitSourceReadout";
  srcReadout.id = "portraitSourceReadout";
  srcReadout.textContent = activeSrcLabel;
  const hint = document.createElement("p");
  hint.className = "muted portraitHint";
  hint.textContent = curData?.isSvgPreset
  ? "SVG presets stay centered and tint automatically with your active theme. Use Zoom to scale."
  : "Drag the portrait to reframe, scroll or slide to zoom, or use arrow keys.";
  const cropBar = document.createElement("div");
  cropBar.className = "portraitCropBar";
  cropReadout = document.createElement("output");
  cropReadout.id = "portraitCropReadout";
  cropReadout.className = "portraitCropReadout";
  cropReadout.textContent = "Zoom " + draft.zoom.toFixed(2) + "× · Focus " + Math.round(draft.focalX) + "%, " + Math.round(draft.focalY) + "%";
  const centerBtn = document.createElement("button");
  centerBtn.type = "button";
  centerBtn.id = "portraitCenterBtn";
  centerBtn.className = "portraitCenterBtn";
  centerBtn.textContent = "Center crop";
  centerBtn.addEventListener("click", () => {
  draft.focalX = defCrop.focalX;
  draft.focalY = defCrop.focalY;
  syncPreviewCrop();
  });
  cropBar.append(cropReadout, centerBtn);
  metaCol.append(srcReadout, hint, cropBar);
  stage.append(metaCol);
  stageHost.append(stage);
 };

 buildPreviewStage(pData);
 body.append(stageHost);

 // Mode tabs: Framing & sources | Browse all art (Pass M7u.11b)
 const modeTabs = document.createElement("div");
 modeTabs.className = "portraitModeTabs";
 modeTabs.setAttribute("role", "tablist");
 modeTabs.setAttribute("aria-label", "Portrait editor mode");

 const tabSpecs = [
  { id: "framing", btnId: "portraitTabFraming", panelId: "portraitFramingPanel", label: "Framing & sources" },
  { id: "browse", btnId: "portraitTabBrowse", panelId: "portraitArtBrowserPanel", label: "Browse all art" }
 ];
 const selectModeTab = (nextTab) => {
  if (activeTab === nextTab) return;
  activeTab = nextTab;
  if (activeTab === "browse") loadArtworkIndexIfNeeded();
  renderModal({ focusOverride: { kind: "tab", val: nextTab } });
 };
 for (const spec of tabSpecs) {
  const tBtn = document.createElement("button");
  tBtn.type = "button";
  tBtn.id = spec.btnId;
  const isSelected = activeTab === spec.id;
  tBtn.className = "portraitModeTab" + (isSelected ? " is-selected" : "");
  tBtn.dataset.portraitTab = spec.id;
  tBtn.setAttribute("role", "tab");
  tBtn.setAttribute("aria-selected", String(isSelected));
  tBtn.setAttribute("aria-controls", spec.panelId);
  tBtn.tabIndex = isSelected ? 0 : -1;
  tBtn.textContent = spec.label;
  tBtn.addEventListener("click", () => selectModeTab(spec.id));
  modeTabs.append(tBtn);
 }
 if (typeof wireRovingKeyNav === "function") {
  wireRovingKeyNav(modeTabs, {
  itemSelector: ".portraitModeTab",
  orientation: "horizontal",
  wrap: true,
  onSelect: target => {
   const next = target?.dataset?.portraitTab;
   if (next) selectModeTab(next);
  }
  });
 }
 body.append(modeTabs);

 if (activeTab === "browse") {
  const browsePanel = document.createElement("div");
  browsePanel.id = "portraitArtBrowserPanel";
  browsePanel.className = "portraitArtBrowserPanel";
  browsePanel.setAttribute("role", "tabpanel");
  browsePanel.setAttribute("aria-labelledby", "portraitTabBrowse");

  if (artLoadState === "idle" || artLoadState === "loading") {
  loadArtworkIndexIfNeeded();
  const loadingP = document.createElement("p");
  loadingP.className = "muted portraitArtEmpty";
  loadingP.setAttribute("role", "status");
  loadingP.textContent = "Loading offline artwork library…";
  browsePanel.append(loadingP);
  body.append(browsePanel);
  if (focusSnap || opts?.focusOverride) _restorePortraitModalFocus(focusSnap, opts?.focusOverride);
  return;
  }

  const allArt = (typeof SW5E_ARTWORK_INDEX !== "undefined" && Array.isArray(SW5E_ARTWORK_INDEX))
  ? SW5E_ARTWORK_INDEX
  : [];
  if (artLoadState === "error" || !allArt.length) {
  const errP = document.createElement("p");
  errP.className = "danger portraitUploadError";
  errP.setAttribute("role", "alert");
  errP.textContent = "Could not load the offline artwork library.";
  browsePanel.append(errP);
  body.append(browsePanel);
  if (focusSnap || opts?.focusOverride) _restorePortraitModalFocus(focusSnap, opts?.focusOverride);
  return;
  }

  const artCats = (typeof SW5E_ARTWORK_INDEX_CATEGORIES !== "undefined" && Array.isArray(SW5E_ARTWORK_INDEX_CATEGORIES))
  ? SW5E_ARTWORK_INDEX_CATEGORIES
  : [];
  const curatedTags = (typeof SW5E_ARTWORK_INDEX_CURATED_TAGS !== "undefined" && Array.isArray(SW5E_ARTWORK_INDEX_CURATED_TAGS))
  ? SW5E_ARTWORK_INDEX_CURATED_TAGS
  : [];

  // Search input
  const searchRow = document.createElement("div");
  searchRow.className = "portraitArtSearchRow";
  const artSearchInput = document.createElement("input");
  artSearchInput.type = "search";
  artSearchInput.id = "portraitArtSearch";
  artSearchInput.className = "portraitArtSearch";
  artSearchInput.placeholder = "Search " + allArt.length + " artworks by keyword or tag (e.g. droid, sith, mandalorian)…";
  artSearchInput.setAttribute("aria-label", "Search artwork library by keyword or tag");
  artSearchInput.autocomplete = "off";
  artSearchInput.value = artQuery;
  searchRow.append(artSearchInput);

  // Category pills
  const catWrap = document.createElement("div");
  catWrap.className = "portraitArtFilterSection";
  const catLbl = document.createElement("span");
  catLbl.className = "portraitControlLabel";
  catLbl.textContent = "Category";
  const catRow = document.createElement("div");
  catRow.id = "portraitArtCategories";
  catRow.className = "portraitPillGroup portraitArtCatRow";
  catRow.setAttribute("role", "group");
  catRow.setAttribute("aria-label", "Filter artwork by category");

  const allCatEntries = [{ id: "all", label: "All", count: allArt.length }, ...artCats];
  for (const cat of allCatEntries) {
  const cBtn = document.createElement("button");
  cBtn.type = "button";
  const on = artCategory === cat.id;
  cBtn.className = "portraitPillBtn portraitArtCatBtn" + (on ? " is-selected" : "");
  cBtn.dataset.artCategory = cat.id;
  cBtn.setAttribute("aria-pressed", String(on));
  cBtn.textContent = cat.label + " (" + cat.count + ")";
  cBtn.addEventListener("click", () => {
   artCategory = cat.id;
   artPage = 1;
   for (const sib of catRow.querySelectorAll(".portraitArtCatBtn")) {
   const active = sib.dataset.artCategory === artCategory;
   sib.classList.toggle("is-selected", active);
   sib.setAttribute("aria-pressed", String(active));
   }
   renderBrowseResults();
  });
  catRow.append(cBtn);
  }
  catWrap.append(catLbl, catRow);

  // Curated quick-filter tag chips
  const tagWrap = document.createElement("div");
  tagWrap.className = "portraitArtFilterSection";
  const tagLbl = document.createElement("span");
  tagLbl.className = "portraitControlLabel";
  tagLbl.textContent = "Quick-filter tags";
  const tagRow = document.createElement("div");
  tagRow.id = "portraitArtTagChips";
  tagRow.className = "portraitArtTagRow";
  tagRow.setAttribute("role", "group");
  tagRow.setAttribute("aria-label", "Filter artwork by tag");

  for (const t of curatedTags) {
  const chip = document.createElement("button");
  chip.type = "button";
  const on = artActiveTags.has(t.tag);
  chip.className = "portraitArtTagChip" + (on ? " is-selected" : "");
  chip.dataset.artTag = t.tag;
  chip.setAttribute("aria-pressed", String(on));
  chip.textContent = t.label;
  chip.addEventListener("click", () => {
   if (artActiveTags.has(t.tag)) artActiveTags.delete(t.tag);
   else artActiveTags.add(t.tag);
   artPage = 1;
   const nowOn = artActiveTags.has(t.tag);
   chip.classList.toggle("is-selected", nowOn);
   chip.setAttribute("aria-pressed", String(nowOn));
   renderBrowseResults();
  });
  tagRow.append(chip);
  }
  tagWrap.append(tagLbl, tagRow);

  // Status & Clear filters bar
  const statusBar = document.createElement("div");
  statusBar.id = "portraitArtStatusBar";
  statusBar.className = "portraitArtStatusBar";
  const resultCount = document.createElement("span");
  resultCount.id = "portraitArtResultCount";
  resultCount.className = "muted portraitArtResultCount";
  resultCount.setAttribute("role", "status");
  resultCount.setAttribute("aria-live", "polite");
  const clearFiltersBtn = document.createElement("button");
  clearFiltersBtn.type = "button";
  clearFiltersBtn.id = "portraitArtClearBtn";
  clearFiltersBtn.className = "portraitArtClearBtn";
  clearFiltersBtn.textContent = "Clear filters";
  clearFiltersBtn.addEventListener("click", () => {
  artQuery = "";
  artCategory = "all";
  artActiveTags.clear();
  artPage = 1;
  artSearchInput.value = "";
  for (const sib of catRow.querySelectorAll(".portraitArtCatBtn")) {
   const active = sib.dataset.artCategory === "all";
   sib.classList.toggle("is-selected", active);
   sib.setAttribute("aria-pressed", String(active));
  }
  for (const chip of tagRow.querySelectorAll(".portraitArtTagChip")) {
   chip.classList.remove("is-selected");
   chip.setAttribute("aria-pressed", "false");
  }
  renderBrowseResults();
  if (typeof focusVisibleElement === "function") focusVisibleElement(artSearchInput);
  else artSearchInput.focus({ preventScroll: true });
  });
  statusBar.append(resultCount, clearFiltersBtn);

  // Results grid
  const artGrid = document.createElement("div");
  artGrid.id = "portraitArtGrid";
  artGrid.className = "portraitArtGrid";
  artGrid.setAttribute("role", "group");
  artGrid.setAttribute("aria-label", "Artwork search results");

  // Pagination bar
  const pagBar = document.createElement("div");
  pagBar.id = "portraitArtPagination";
  pagBar.className = "portraitArtPagination";
  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.id = "portraitArtPrevBtn";
  prevBtn.className = "portraitArtPageBtn";
  prevBtn.textContent = "Previous";
  const pageInfo = document.createElement("span");
  pageInfo.id = "portraitArtPageInfo";
  pageInfo.className = "muted portraitArtPageInfo";
  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.id = "portraitArtNextBtn";
  nextBtn.className = "portraitArtPageBtn";
  nextBtn.textContent = "Next";
  pagBar.append(prevBtn, pageInfo, nextBtn);

  const isEntrySelected = entry => (
  entry.mediaType === "svg" && entry.presetId
   ? (draft.source === "preset" && draft.presetId === entry.presetId)
   : (draft.source === "artwork" && draft.artworkUrl === entry.url)
  );

  const syncSelectedCards = () => {
  for (const card of artGrid.querySelectorAll(".portraitArtCard")) {
   const isSvg = card.dataset.artMedia === "svg";
   const sel = isSvg
   ? (draft.source === "preset" && draft.presetId === card.dataset.artPresetId)
   : (draft.source === "artwork" && draft.artworkUrl === card.dataset.artUrl);
   card.classList.toggle("is-selected", sel);
   card.setAttribute("aria-pressed", String(sel));
  }
  };

  const renderBrowseResults = () => {
  const filtered = typeof filterArtworkIndex === "function"
   ? filterArtworkIndex(allArt, { query: artQuery, category: artCategory, tags: artActiveTags })
   : allArt;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / ART_PAGE_SIZE));
  if (artPage > totalPages) artPage = totalPages;
  if (artPage < 1) artPage = 1;
  const startIdx = (artPage - 1) * ART_PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + ART_PAGE_SIZE);

  const hasFilters = Boolean(artQuery.trim() || artCategory !== "all" || artActiveTags.size > 0);
  clearFiltersBtn.hidden = !hasFilters;
  if (!total) {
   resultCount.textContent = "0 matches";
  } else {
   resultCount.textContent = "Showing " + (startIdx + 1) + "–" + (startIdx + pageItems.length) + " of " + total + (total === 1 ? " match" : " matches");
  }

  artGrid.replaceChildren();
  if (!pageItems.length) {
   const emptyP = document.createElement("p");
   emptyP.className = "muted portraitArtEmpty";
   emptyP.textContent = "No matching artworks. Try a different keyword or clear active tag filters.";
   artGrid.append(emptyP);
  } else {
   for (const entry of pageItems) {
   const selected = isEntrySelected(entry);
   const card = document.createElement("button");
   card.type = "button";
   card.className = "portraitArtCard" + (selected ? " is-selected" : "");
   card.dataset.artId = entry.id;
   card.dataset.artUrl = entry.url;
   card.dataset.artCategory = entry.category;
   card.dataset.artMedia = entry.mediaType;
   if (entry.presetId) card.dataset.artPresetId = entry.presetId;
   card.setAttribute("aria-pressed", String(selected));

   const thumb = document.createElement("span");
   thumb.className = "portraitArtThumb" + (entry.mediaType === "svg" ? " portraitArtThumb--svg" : "");
   thumb.setAttribute("aria-hidden", "true");
   if (entry.mediaType === "svg") {
    const svgSpan = document.createElement("span");
    svgSpan.className = "portraitArtThumbSvg";
    if (typeof applySvgMaskIcon === "function") applySvgMaskIcon(svgSpan, entry.url);
    thumb.append(svgSpan);
   } else {
    const img = document.createElement("img");
    img.className = "portraitArtThumbImg";
    img.loading = "lazy";
    img.decoding = "async";
    img.alt = "";
    img.src = entry.url;
    img.addEventListener("error", () => {
    img.hidden = true;
    thumb.classList.add("is-missing");
    });
    thumb.append(img);
   }

   const lbl = document.createElement("span");
   lbl.className = "portraitArtLabel";
   lbl.textContent = entry.label;

   const sub = document.createElement("span");
   sub.className = "muted portraitArtSub";
   sub.textContent = entry.subtitle;

   card.append(thumb, lbl, sub);
   card.addEventListener("click", () => {
    if (entry.mediaType === "svg" && entry.presetId) {
    draft.source = "preset";
    draft.presetId = entry.presetId;
    draft.zoom = 1;
    draft.focalX = 50;
    draft.focalY = 50;
    } else {
    draft.source = "artwork";
    draft.artworkUrl = entry.url;
    draft.artworkLabel = entry.label;
    draft.zoom = defCrop.zoom;
    draft.focalX = defCrop.focalX;
    draft.focalY = defCrop.focalY;
    }
    buildPreviewStage(resolveActivePortraitData());
    syncSelectedCards();
   });
   artGrid.append(card);
   }
  }

  pagBar.hidden = totalPages <= 1;
  prevBtn.disabled = artPage <= 1;
  nextBtn.disabled = artPage >= totalPages;
  pageInfo.textContent = "Page " + artPage + " of " + totalPages;
  };

  artSearchInput.addEventListener("input", () => {
  artQuery = artSearchInput.value;
  artPage = 1;
  renderBrowseResults();
  });
  prevBtn.addEventListener("click", () => {
  if (artPage > 1) {
   artPage -= 1;
   renderBrowseResults();
   artGrid.scrollTop = 0;
   if (prevBtn.disabled) {
   const fallback = !nextBtn.disabled ? nextBtn : artSearchInput;
   if (typeof focusVisibleElement === "function") focusVisibleElement(fallback);
   else fallback.focus({ preventScroll: true });
   }
  }
  });
  nextBtn.addEventListener("click", () => {
  artPage += 1;
  renderBrowseResults();
  artGrid.scrollTop = 0;
  if (nextBtn.disabled) {
   const fallback = !prevBtn.disabled ? prevBtn : artSearchInput;
   if (typeof focusVisibleElement === "function") focusVisibleElement(fallback);
   else fallback.focus({ preventScroll: true });
  }
  });

  renderBrowseResults();
  browsePanel.append(searchRow, catWrap, tagWrap, statusBar, artGrid, pagBar);
  body.append(browsePanel);
  if (focusSnap || opts?.focusOverride) _restorePortraitModalFocus(focusSnap, opts?.focusOverride);
  return;
 }

 // Framing & sources panel
 const framingPanel = document.createElement("div");
 framingPanel.id = "portraitFramingPanel";
 framingPanel.className = "portraitFramingPanel";
 framingPanel.setAttribute("role", "tabpanel");
 framingPanel.setAttribute("aria-labelledby", "portraitTabFraming");

 // Artwork source pills
 const sources = Array.isArray(pData?.availableSources) ? pData.availableSources : [{ key: "auto", label: "Auto", available: true }];
 const srcGroupWrap = document.createElement("div");
 srcGroupWrap.className = "portraitControlGroup";
 const srcHeading = document.createElement("span");
 srcHeading.className = "portraitControlLabel";
 srcHeading.textContent = "Artwork source";
 const srcPills = document.createElement("div");
 srcPills.className = "portraitPillGroup";
 srcPills.setAttribute("role", "group");
 srcPills.setAttribute("aria-label", "Portrait artwork source");
 for (const sOpt of sources) {
  const btn = document.createElement("button");
  btn.type = "button";
  const isSelected = draft.source === sOpt.key;
  btn.className = "portraitPillBtn" + (isSelected ? " is-selected" : "");
  btn.dataset.portraitSourceOpt = sOpt.key;
  btn.setAttribute("aria-pressed", String(isSelected));
  btn.textContent = sOpt.label;
  if (!sOpt.available) {
  btn.disabled = true;
  }
  btn.addEventListener("click", () => {
  draft.source = sOpt.key;
  draft.imageIndex = 0;
  if (sOpt.key === "preset" && !draft.presetId) {
   draft.presetId = defaultPresetForActor();
   draft.zoom = 1;
   draft.focalX = 50;
   draft.focalY = 50;
  }
  if (sOpt.key === "species" && typeof resolveSpeciesArtwork !== "function") {
   const loader = typeof loadSpeciesFlavorCatalog === "function"
   ? loadSpeciesFlavorCatalog()
   : (typeof loadLazyScript === "function" ? loadLazyScript("catalogs/species-flavor.js") : null);
   if (loader && typeof loader.then === "function") {
   loader.then(() => { if (dlg.open) renderModal(); }).catch(() => {});
   }
  }
  renderModal();
  });
  srcPills.append(btn);
 }
 srcGroupWrap.append(srcHeading, srcPills);
 const unavailableSources = sources.filter(s => !s.available).map(s => s.label);
 if (unavailableSources.length) {
  const unavailHint = appendText(srcGroupWrap, "p", "No artwork available: " + unavailableSources.join(", "));
  unavailHint.className = "portraitSourceHint muted";
 }
 framingPanel.append(srcGroupWrap);

 // Faction Crest & Class SVG Presets Picker (Pass 6T.7a.1)
 const allPresets = typeof SW5E_PORTRAIT_PRESETS !== "undefined" ? SW5E_PORTRAIT_PRESETS : [];
 if (allPresets.length) {
  const presetWrap = document.createElement("div");
  presetWrap.id = "portraitPresetSection";
  presetWrap.className = "portraitControlGroup portraitPresetSection";

  const presetHeadRow = document.createElement("div");
  presetHeadRow.className = "portraitPresetHeadRow";
  const presetHeading = document.createElement("span");
  presetHeading.className = "portraitControlLabel";
  presetHeading.textContent = "Faction Crest & Class SVG Presets";
  const presetCountBadge = document.createElement("span");
  presetCountBadge.id = "portraitPresetCount";
  presetCountBadge.className = "muted portraitPresetCount";
  presetHeadRow.append(presetHeading, presetCountBadge);

  const presetToolbar = document.createElement("div");
  presetToolbar.className = "portraitPresetToolbar";

  const catGroup = document.createElement("div");
  catGroup.className = "portraitPillGroup portraitPresetTabs";
  catGroup.setAttribute("role", "group");
  catGroup.setAttribute("aria-label", "SVG preset category");
  const cats = typeof SW5E_PORTRAIT_PRESET_CATEGORIES !== "undefined"
  ? SW5E_PORTRAIT_PRESET_CATEGORIES
  : [
   { id: "all", label: "All" },
   { id: "faction", label: "Factions" },
   { id: "faction-bonus", label: "Bonus Crests" },
   { id: "class", label: "Classes" }
   ];
  for (const cat of cats) {
  const count = cat.id === "all"
   ? allPresets.length
   : allPresets.filter(p => p.category === cat.id).length;
  const cBtn = document.createElement("button");
  cBtn.type = "button";
  const isCatActive = presetCategory === cat.id;
  cBtn.className = "portraitPillBtn portraitPresetCatBtn" + (isCatActive ? " is-selected" : "");
  cBtn.dataset.portraitPresetCat = cat.id;
  cBtn.setAttribute("aria-pressed", String(isCatActive));
  cBtn.textContent = cat.label + " (" + count + ")";
  cBtn.addEventListener("click", () => {
   presetCategory = cat.id;
   for (const sib of catGroup.querySelectorAll(".portraitPresetCatBtn")) {
   const on = sib.dataset.portraitPresetCat === presetCategory;
   sib.classList.toggle("is-selected", on);
   sib.setAttribute("aria-pressed", String(on));
   }
   renderPresetGrid();
  });
  catGroup.append(cBtn);
  }

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.id = "portraitPresetSearch";
  searchInput.className = "portraitPresetSearch";
  searchInput.placeholder = "Filter crests & classes...";
  searchInput.setAttribute("aria-label", "Filter faction crests and class SVG presets");
  searchInput.autocomplete = "off";
  searchInput.value = presetQuery;
  searchInput.addEventListener("input", () => {
  presetQuery = searchInput.value;
  renderPresetGrid();
  });

  presetToolbar.append(catGroup, searchInput);

  const presetGrid = document.createElement("div");
  presetGrid.id = "portraitPresetGrid";
  presetGrid.className = "portraitPresetGrid";
  presetGrid.setAttribute("role", "group");
  presetGrid.setAttribute("aria-label", "Selectable SVG portrait presets");

  const renderPresetGrid = () => {
  presetGrid.replaceChildren();
  const q = presetQuery.trim().toLowerCase();
  const filtered = allPresets.filter(p => {
   if (presetCategory !== "all" && p.category !== presetCategory) return false;
   if (q && !p.label.toLowerCase().includes(q) && !p.id.toLowerCase().includes(q)) return false;
   return true;
  });
  presetCountBadge.textContent = filtered.length + " of " + allPresets.length;
  if (!filtered.length) {
   const emptyP = document.createElement("p");
   emptyP.className = "muted portraitPresetEmpty";
   emptyP.textContent = "No matching crests or class icons.";
   presetGrid.append(emptyP);
   return;
  }
  for (const p of filtered) {
   const isSelected = draft.source === "preset" && draft.presetId === p.id;
   const pBtn = document.createElement("button");
   pBtn.type = "button";
   pBtn.className = "portraitPresetBtn" + (isSelected ? " is-selected" : "");
   pBtn.dataset.portraitPresetId = p.id;
   pBtn.dataset.portraitPresetCategory = p.category;
   pBtn.setAttribute("aria-pressed", String(isSelected));

   const ico = document.createElement("span");
   ico.className = "portraitPresetIcon";
   ico.setAttribute("aria-hidden", "true");
   if (typeof applySvgMaskIcon === "function") applySvgMaskIcon(ico, p.url);

   const lbl = document.createElement("span");
   lbl.className = "portraitPresetLabel";
   lbl.textContent = p.label;

   pBtn.append(ico, lbl);
   pBtn.addEventListener("click", () => {
   draft.source = "preset";
   draft.presetId = p.id;
   draft.zoom = 1;
   draft.focalX = 50;
   draft.focalY = 50;
   renderModal();
   });
   presetGrid.append(pBtn);
  }
  };

  renderPresetGrid();
  presetWrap.append(presetHeadRow, presetToolbar, presetGrid);
  framingPanel.append(presetWrap);
 }

 // Offline custom image upload & clear controls (Pass 6U.6b)
 const uploadWrap = document.createElement("div");
 uploadWrap.className = "portraitControlGroup portraitUploadGroup";
 const uploadHeading = document.createElement("span");
 uploadHeading.className = "portraitControlLabel";
 uploadHeading.textContent = "Custom image";
 const uploadActions = document.createElement("div");
 uploadActions.className = "portraitUploadActions";

 const fileInput = document.createElement("input");
 fileInput.type = "file";
 fileInput.id = "portraitUploadInput";
 fileInput.className = "srOnly";
 fileInput.accept = "image/*";
 fileInput.tabIndex = -1;
 fileInput.setAttribute("aria-hidden", "true");

 const uploadBtn = document.createElement("button");
 uploadBtn.type = "button";
 uploadBtn.id = "portraitUploadBtn";
 uploadBtn.className = "portraitUploadBtn";
 uploadBtn.disabled = uploadBusy;
 uploadBtn.textContent = uploadBusy ? "Optimizing…" : (draft.customDataUrl ? "Replace image" : "Upload image");
 uploadBtn.addEventListener("click", () => {
  if (!uploadBusy) fileInput.click();
 });

 fileInput.addEventListener("change", async ev => {
  const file = ev.target.files?.[0];
  ev.target.value = "";
  if (!file) return;
  uploadBusy = true;
  uploadError = "";
  uploadStatus = "Optimizing image…";
  renderModal();
  try {
  if (typeof compressCustomPortraitFile !== "function") {
   throw new Error("Offline image upload is unavailable.");
  }
  const res = await compressCustomPortraitFile(file);
  const def = typeof SW5E_PORTRAIT_DEFAULTS !== "undefined"
   ? SW5E_PORTRAIT_DEFAULTS
   : { zoom: 1, focalX: 50, focalY: 20 };
  draft.customDataUrl = res.dataUrl;
  draft.source = "custom";
  draft.zoom = def.zoom;
  draft.focalX = def.focalX;
  draft.focalY = def.focalY;
  uploadMeta = {
   width: res.width,
   height: res.height,
   bytes: res.bytes,
   formatLabel: res.mimeType === "image/webp" ? "WebP" : "JPEG"
  };
  uploadStatus = "";
  uploadError = "";
  } catch (err) {
  uploadStatus = "";
  uploadError = err?.message || "Could not process that image file.";
  } finally {
  uploadBusy = false;
  if (dlg.open) renderModal();
  }
 });

 uploadActions.append(fileInput, uploadBtn);
 if (draft.customDataUrl) {
  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.id = "portraitClearCustomBtn";
  clearBtn.className = "portraitClearBtn";
  clearBtn.disabled = uploadBusy;
  clearBtn.textContent = "Remove custom image";
  clearBtn.addEventListener("click", () => {
  const def = typeof SW5E_PORTRAIT_DEFAULTS !== "undefined"
   ? SW5E_PORTRAIT_DEFAULTS
   : { zoom: 1, focalX: 50, focalY: 20 };
  draft.customDataUrl = "";
  if (draft.source === "custom") draft.source = "auto";
  draft.zoom = def.zoom;
  draft.focalX = def.focalX;
  draft.focalY = def.focalY;
  uploadMeta = null;
  uploadError = "";
  uploadStatus = "Custom image removed. Click Save portrait to apply.";
  renderModal({ focusOverride: { kind: "id", val: "portraitUploadBtn" } });
  });
  uploadActions.append(clearBtn);
 }

 const statusLine = document.createElement("p");
 statusLine.id = "portraitUploadStatus";
 statusLine.className = "muted portraitUploadMeta";
 statusLine.setAttribute("role", "status");
 statusLine.setAttribute("aria-live", "polite");
 if (uploadStatus) {
  statusLine.textContent = uploadStatus;
 } else if (draft.customDataUrl) {
  const bytes = uploadMeta?.bytes || (typeof estimatePortraitDataUrlBytes === "function" ? estimatePortraitDataUrlBytes(draft.customDataUrl) : 0);
  const kb = Math.max(1, Math.round(bytes / 1024));
  const detail = uploadMeta
  ? (kb + " KB · " + uploadMeta.width + "×" + uploadMeta.height + " " + uploadMeta.formatLabel)
  : (kb + " KB");
  statusLine.textContent = "Custom image ready (" + detail + ") — stored offline with this " + (actorType === "companion" ? "companion." : "character.");
 } else {
  statusLine.textContent = "Upload a PNG, JPEG, WebP, or GIF. Resized offline to fit local storage.";
 }

 const errLine = document.createElement("p");
 errLine.id = "portraitUploadError";
 errLine.className = "danger portraitUploadError";
 errLine.setAttribute("role", "alert");
 errLine.hidden = !uploadError;
 errLine.textContent = uploadError;

 uploadWrap.append(uploadHeading, uploadActions, statusLine, errLine);
 framingPanel.append(uploadWrap);

 // Frame shape pills
 const shapeGroupWrap = document.createElement("div");
 shapeGroupWrap.className = "portraitControlGroup";
 const shapeHeading = document.createElement("span");
 shapeHeading.className = "portraitControlLabel";
 shapeHeading.textContent = "Frame shape";
 const shapePills = document.createElement("div");
 shapePills.className = "portraitPillGroup";
 shapePills.setAttribute("role", "group");
 shapePills.setAttribute("aria-label", "Portrait frame shape");
 for (const sh of [{ key: "circle", label: "Circle" }, { key: "rounded", label: "Rounded" }]) {
  const btn = document.createElement("button");
  btn.type = "button";
  const isSelected = draft.shape === sh.key;
  btn.className = "portraitPillBtn" + (isSelected ? " is-selected" : "");
  btn.dataset.portraitShapeOpt = sh.key;
  btn.setAttribute("aria-pressed", String(isSelected));
  btn.textContent = sh.label;
  btn.addEventListener("click", () => {
  draft.shape = sh.key;
  renderModal();
  });
  shapePills.append(btn);
 }
 shapeGroupWrap.append(shapeHeading, shapePills);
 framingPanel.append(shapeGroupWrap);

 // Zoom Control (direct drag/keyboard handles focal X/Y framing)
 const slidersWrap = document.createElement("div");
 slidersWrap.className = "portraitSliders";

 const zoomRow = document.createElement("div");
 zoomRow.className = "portraitSliderRow";
 const zoomHead = document.createElement("div");
 zoomHead.className = "portraitSliderHead";
 const zoomLbl = document.createElement("label");
 zoomLbl.setAttribute("for", "portraitZoomRange");
 zoomLbl.textContent = "Zoom";
 zoomOut = document.createElement("output");
 zoomOut.id = "portraitZoomValue";
 zoomOut.className = "portraitSliderVal";
 zoomOut.textContent = draft.zoom.toFixed(2) + "×";
 zoomHead.append(zoomLbl, zoomOut);
 const zoomControls = document.createElement("div");
 zoomControls.className = "portraitZoomControls";
 zoomOutBtn = document.createElement("button");
 zoomOutBtn.type = "button";
 zoomOutBtn.id = "portraitZoomOutBtn";
 zoomOutBtn.className = "portraitZoomStepBtn";
 zoomOutBtn.setAttribute("aria-label", "Zoom out");
 zoomOutBtn.textContent = "−";
 zoomOutBtn.addEventListener("click", () => setDraftZoom(draft.zoom - 0.1, true));
 zoomInput = document.createElement("input");
 zoomInput.type = "range";
 zoomInput.id = "portraitZoomRange";
 zoomInput.min = "1";
 zoomInput.max = "2.5";
 zoomInput.step = "0.05";
 zoomInput.value = String(draft.zoom);
 zoomInput.addEventListener("input", () => setDraftZoom(Number(zoomInput.value), true));
 zoomInBtn = document.createElement("button");
 zoomInBtn.type = "button";
 zoomInBtn.id = "portraitZoomInBtn";
 zoomInBtn.className = "portraitZoomStepBtn";
 zoomInBtn.setAttribute("aria-label", "Zoom in");
 zoomInBtn.textContent = "+";
 zoomInBtn.addEventListener("click", () => setDraftZoom(draft.zoom + 0.1, true));
 zoomControls.append(zoomOutBtn, zoomInput, zoomInBtn);
 zoomRow.append(zoomHead, zoomControls);
 slidersWrap.append(zoomRow);
 framingPanel.append(slidersWrap);

 body.append(framingPanel);
 syncPreviewCrop();
 if (focusSnap || opts?.focusOverride) _restorePortraitModalFocus(focusSnap, opts?.focusOverride);
 };

 const resetBtn = getElementById("portraitResetBtn");
 const saveBtn = getElementById("portraitSaveBtn");
 if (resetBtn) {
 resetBtn.onclick = () => {
  const def = typeof SW5E_PORTRAIT_DEFAULTS !== "undefined"
  ? SW5E_PORTRAIT_DEFAULTS
  : { source: "auto", shape: "circle", zoom: 1, focalX: 50, focalY: 20, imageIndex: 0, presetId: "", artworkUrl: "", artworkLabel: "" };
  draft = { ...def, customDataUrl: draft.customDataUrl || "" };
  renderModal();
 };
 }
 if (saveBtn) {
 saveBtn.onclick = () => {
  const nextCfg = typeof normalizePortraitConfig === "function" ? normalizePortraitConfig(draft) : { ...draft };
  const noun = actorType === "companion" ? "companion portrait" : "character portrait";
  const label = (!baseCfg.customDataUrl && nextCfg.customDataUrl)
  ? ("Upload custom " + (actorType === "companion" ? "companion portrait" : "portrait"))
  : (baseCfg.customDataUrl && !nextCfg.customDataUrl)
   ? ("Remove custom " + (actorType === "companion" ? "companion portrait" : "portrait"))
   : (nextCfg.source === "artwork" && (baseCfg.source !== "artwork" || baseCfg.artworkUrl !== nextCfg.artworkUrl))
   ? ("Set " + (actorType === "companion" ? "companion portrait artwork" : "portrait artwork"))
   : (nextCfg.source === "preset" && (baseCfg.source !== "preset" || baseCfg.presetId !== nextCfg.presetId))
    ? ("Set " + (actorType === "companion" ? "companion portrait preset" : "portrait preset"))
    : ("Update " + noun);
  update(label, s => {
  if (actorType === "companion") {
   const target = Array.isArray(s.companions) ? s.companions.find(c => c && c.id === companionId) : null;
   if (target) target.portrait = nextCfg;
  } else {
   s.portrait = nextCfg;
  }
  });
  dlg.close();
 };
 }

 const wasOpen = dlg.open;
 renderModal({ preserveFocus: false });
 if (!wasOpen) {
 dlg.showModal();
 body.scrollTop = 0;
 }
 getElementById("portraitModalTitle")?.focus();
}

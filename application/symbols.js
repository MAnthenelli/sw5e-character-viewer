// Shared visual conventions from Kincaid's sheet.
const ROLL_BADGE_D20_PATH = "M12 1.5 21.5 7v10L12 22.5 2.5 17V7Z M2.5 7 6 8.5 12 3 18 8.5 21.5 7 M2.5 17 6 15.5 12 21 18 15.5 21.5 17";
function rollBadge(label) {
  const letter = {Advantage: "A", Disadvantage: "D", Conditional: "?", "Roll normal": "="}[label];
  if (!letter) return "";
  return `<span class="rollBadge" data-mode="${letter}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${ROLL_BADGE_D20_PATH}"/></svg><span aria-hidden="true">${letter}</span><span class="srOnly">${label}</span></span>`;
}
function rollMode(advantage, disadvantage, conditional = false) {
  if (advantage && disadvantage) return "Roll normal";
  if (conditional) return "Conditional";
  if (advantage) return "Advantage";
  if (disadvantage) return "Disadvantage";
  return "";
}
function displayRollBadge(node, advantage, disadvantage, conditional) {
  node.insertAdjacentHTML("beforeend", rollBadge(rollMode(advantage, disadvantage, conditional)));
}
const _SVG_NS = "http://www.w3.org/2000/svg";
function makeTurnPipSvg(pipKind) {
  const svg = document.createElementNS(_SVG_NS, "svg");
  svg.setAttribute("class", "turnPipIcon");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  let shape;
  if (pipKind === "bonus" || pipKind === "bonusAttack") {
    shape = document.createElementNS(_SVG_NS, "polygon");
    shape.setAttribute("points", "8,1.5 15,14 1,14");
  } else if (pipKind === "reaction" || pipKind === "specialReaction") {
    shape = document.createElementNS(_SVG_NS, "polygon");
    shape.setAttribute("points", "8,1 15,8 8,15 1,8");
  } else if (pipKind === "objectInteraction" || pipKind === "oi") {
    shape = document.createElementNS(_SVG_NS, "rect");
    shape.setAttribute("x", "2.5");
    shape.setAttribute("y", "2.5");
    shape.setAttribute("width", "11");
    shape.setAttribute("height", "11");
    shape.setAttribute("rx", "2.2");
  } else if (pipKind === "inspiration") {
    shape = document.createElementNS(_SVG_NS, "polygon");
    shape.setAttribute("points", "8,1.2 10.1,5.5 14.8,6.2 11.4,9.5 12.2,14.2 8,12 3.8,14.2 4.6,9.5 1.2,6.2 5.9,5.5");
  } else if (pipKind === "legendary" || pipKind === "lair") {
    shape = document.createElementNS(_SVG_NS, "polygon");
    shape.setAttribute("points", "8,1 10.2,5.8 15,8 10.2,10.2 8,15 5.8,10.2 1,8 5.8,5.8");
  } else {
    shape = document.createElementNS(_SVG_NS, "circle");
    shape.setAttribute("cx", "8");
    shape.setAttribute("cy", "8");
    shape.setAttribute("r", "5.5");
  }
  svg.append(shape);
  return svg;
}
function makeMoveSpeedSvg(mode = "walk") {
  void mode;
  const svg = document.createElementNS(_SVG_NS, "svg");
  svg.setAttribute("class", "moveSpeedIcon");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const left = document.createElementNS(_SVG_NS, "path");
  left.setAttribute("d", "M4.6 1.5c1.2 0 2 1.2 1.8 3-.1 1.1-.6 2.1-1.5 2.1s-1.7-1-1.8-2.2C3 2.7 3.5 1.5 4.6 1.5zm-.1 6c.8 0 1.4.6 1.3 1.4-.1.9-.6 1.4-1.3 1.4s-1.2-.5-1.3-1.4c-.1-.8.5-1.4 1.3-1.4z");
  const right = document.createElementNS(_SVG_NS, "path");
  right.setAttribute("d", "M11.4 5.5c1.2 0 1.9 1.2 1.8 2.9-.1 1.2-.8 2.2-1.7 2.2s-1.5-1-1.6-2.1c-.2-1.8.4-3 1.5-3zm-.1 6c.8 0 1.4.6 1.3 1.4-.1.9-.6 1.5-1.3 1.5s-1.2-.6-1.3-1.5c-.1-.8.5-1.4 1.3-1.4z");
  svg.append(left, right);
  return svg;
}
function makeD20CueSvg() {
  const svg = document.createElementNS(_SVG_NS, "svg");
  svg.setAttribute("class", "rollCueDie");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "12");
  svg.setAttribute("height", "12");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS(_SVG_NS, "path");
  path.setAttribute("d", ROLL_BADGE_D20_PATH);
  svg.append(path);
  return svg;
}

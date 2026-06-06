export function initials(name = "") {
  return name.split(" ").map((n) => n[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}

// Deterministic dark-grey gradient per name (keeps it monochrome but varied).
export function avatarStyle(name = "") {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  const a = 18 + (h % 22); // lightness of dark end
  const b = 42 + (h % 26); // lightness of light end
  const ang = h % 360;
  return { background: `linear-gradient(${ang}deg, hsl(0 0% ${a}%), hsl(0 0% ${b}%))` };
}

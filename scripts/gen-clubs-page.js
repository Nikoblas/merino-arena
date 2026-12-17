const fs = require("fs");
const src = fs.readFileSync("src/app/app/[org]/horses/page.tsx", "utf8");
const out = src
  .replaceAll("Horse", "Club")
  .replaceAll("horse", "club")
  .replaceAll("Caballos", "Clubes")
  .replaceAll("caballo", "club")
  .replace('placeholder="Nombre"', 'placeholder="Nombre del club"');
fs.writeFileSync("src/app/app/[org]/clubs/page.tsx", out);
console.log("ok");

const fs = require("fs");
let errors = [];
["src/pages","src/components"].forEach(d => {
  fs.readdirSync(d).filter(f => f.endsWith(".jsx")).forEach(f => {
    const p = d + "/" + f;
    const c = fs.readFileSync(p, "utf8");
    const fa = [...c.matchAll(/<(Fa|Fi|Md)[A-Z][A-Za-z]+/g)].map(m => m[0]);
    if (fa.length) errors.push(p + ": FA_JSX: " + [...new Set(fa)].join(","));
    if (/from ["'](react-icons)/.test(c)) errors.push(p + ": HAS_react-icons");
    const pi = (c.match(/from ["']@phosphor-icons\/react["'];/g) || []);
    if (pi.length > 1) errors.push(p + ": DUPE_import_x" + pi.length);
  });
});
if (errors.length) errors.forEach(x => console.log(x));
else console.log("CLEAN - no import errors");

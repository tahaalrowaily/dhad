import fs from "fs";
const r = f => fs.readFileSync(new URL("src/" + f, import.meta.url), "utf8");
let h = r("3-shell.html");
h = h.replace("/*CSS*/", () => r("1-base.css") + "\n" + r("2-screens.css"));
h = h.replace("<!--SCREENS-->", () => r("4-screens-a.html") + r("5-screens-b.html") + r("6-screens-c.html") + r("7-screens-d.html"));
h = h.replace("/*JS*/", () => r("8-app.js"));
fs.writeFileSync(new URL("dhad-redesign.html", import.meta.url), h);
console.log("ok", h.length);

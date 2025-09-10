// CLI: Menu logo ASCII dinamis (auto scan folder ./ascii/*.txt)
import fs from "fs";
import path from "path";
import readline from "readline";
import chalk from "chalk";

/* ====== OPSI CEPAT (bisa via ENV) ====== */
const ASCII_DIR = process.env.ASCII_DIR || "./ascii";
const COLOR_HEX = process.env.COLOR_HEX || "#00ff55";
const CENTER    = (process.env.CENTER || "1") !== "0";
const PAD_TOP   = Number(process.env.PAD_TOP || 1);
const PAD_BOT   = Number(process.env.PAD_BOT || 1);
/* ======================================= */

const GREEN = s => chalk.hex(COLOR_HEX)(s);
const stripAnsi = s => s.replace(/\x1b\[[0-9;]*m/g, "");
const clear = () => process.stdout.write("\x1b[2J\x1b[H");
const centerLine = line => {
  if (!CENTER) return GREEN(line);
  const width = process.stdout.columns || 80;
  const len = stripAnsi(line).length;
  const pad = Math.max(0, Math.floor((width - len) / 2));
  return " ".repeat(pad) + GREEN(line);
};

function humanTitle(filenameBase) {
  // contoh: "rialo4" -> "Logo Rialo 4"; "my_logo" -> "My Logo"
  const m = filenameBase.match(/^rialo(\d+)$/i);
  if (m) return `Logo Rialo ${Number(m[1])}`;
  const words = filenameBase.replace(/[_\-]+/g, " ").trim();
  return words
    .split(/\s+/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function sortAscii(files) {
  // urutkan rialo<n> secara numerik, selain itu alfabetis
  return files.sort((a, b) => {
    const an = a.base.match(/^rialo(\d+)$/i);
    const bn = b.base.match(/^rialo(\d+)$/i);
    if (an && bn) return Number(an[1]) - Number(bn[1]);
    if (an && !bn) return -1;
    if (!an && bn) return 1;
    return a.base.localeCompare(b.base);
  });
}

function scanAsciiDir(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = entries
    .filter(e => e.isFile() && /\.txt$/i.test(e.name))
    .map(e => {
      const full = path.join(dir, e.name);
      const base = e.name.replace(/\.txt$/i, "");
      return { full, name: e.name, base, title: humanTitle(base) };
    });
  return sortAscii(files);
}

function loadBanner(fullPath) {
  try {
    return fs.readFileSync(fullPath, "utf8").replace(/\r\n/g, "\n").trimEnd();
  } catch (e) {
    return `Gagal membaca file: ${fullPath}\n${e.message}`;
  }
}

function renderBanner(text) {
  clear();
  console.log("\n".repeat(PAD_TOP));
  for (const line of text.split("\n")) {
    console.log(centerLine(line));
  }
  console.log("\n".repeat(PAD_BOT));
}

function showMenu(items) {
  clear();
  console.log("");
  console.log(centerLine(chalk.bold("Pilih Logo Rialo")));
  if (items.length === 0) {
    console.log(centerLine("Belum ada file .txt di folder ./ascii"));
  } else {
    items.forEach((it, i) => {
      console.log(centerLine(`${i + 1}) ${it.title}`));
    });
  }
  console.log(centerLine("r) Reload daftar"));
  console.log(centerLine("q) Keluar"));
  console.log("");
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = q => new Promise(res => rl.question(q, res));

  let items = scanAsciiDir(ASCII_DIR);
  while (true) {
    showMenu(items);
    const ans = (await ask(GREEN("> Pilih [nomor/r/q]: "))).trim().toLowerCase();

    if (ans === "q") break;
    if (ans === "r") { items = scanAsciiDir(ASCII_DIR); continue; }

    const n = Number(ans);
    if (!Number.isInteger(n) || n < 1 || n > items.length) continue;

    const chosen = items[n - 1];
    const banner = loadBanner(chosen.full);
    renderBanner(banner);

    const back = (await ask(GREEN("> Enter: kembali • r: reload • q: keluar "))).trim().toLowerCase();
    if (back === "q") break;
    if (back === "r") items = scanAsciiDir(ASCII_DIR);
  }

  rl.close();
  clear();
  console.log(centerLine(chalk.bold("Sampai jumpa 👋")));
}

main();

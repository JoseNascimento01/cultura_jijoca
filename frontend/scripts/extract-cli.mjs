import path from "path";
import readline from "readline";
import {
  EXPORTS_DIR,
  extractAllForCity,
  listCitiesByUF,
  resolveCityChoice,
  validateUF
} from "../server/extractor.mjs";
function createLineReader() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: Boolean(process.stdin.isTTY)
  });
  const buffer = [];
  const waiters = [];
  let closed = false;
  rl.on("line", (line) => {
    const waiter = waiters.shift();
    if (waiter) {
      waiter(line);
    } else {
      buffer.push(line);
    }
  });
  rl.on("close", () => {
    closed = true;
    while (waiters.length > 0) {
      const waiter = waiters.shift();
      waiter?.(null);
    }
  });
  const ask = (prompt) => {
    process.stdout.write(prompt);
    if (buffer.length > 0) {
      return Promise.resolve(buffer.shift());
    }
    if (closed) {
      return Promise.resolve("");
    }
    return new Promise((resolve) => {
      waiters.push((val) => resolve(val ?? ""));
    });
  };
  return { ask, close: () => rl.close() };
}
async function main() {
  const reader = createLineReader();
  try {
    console.log("");
    console.log("=== Extrator Mapa Cultural (https://mapacultural.secult.ce.gov.br/) ===");
    console.log("");
    let ufValidated = null;
    while (!ufValidated) {
      const rawUf = await reader.ask(
        "Insira a UF (somente 2 letras, mai\xFAsculo ou min\xFAsculo, ex: CE): "
      );
      if (!rawUf && !process.stdin.isTTY) {
        throw new Error("Entrada encerrada antes de informar a UF.");
      }
      try {
        ufValidated = validateUF(rawUf);
      } catch (err) {
        console.error(`Erro: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    console.log(`
Buscando cidades para ${ufValidated.uf} (${ufValidated.ufNome})...`);
    const { uf, ufNome, cities } = await listCitiesByUF(ufValidated.uf);
    console.log("");
    console.log(`UF selecionada: ${uf} (${ufNome})`);
    console.log("Cidades:");
    for (const c of cities) {
      console.log(`${c.index} - ${c.name}`);
    }
    console.log("");
    let chosenCity = null;
    while (!chosenCity) {
      const rawCity = await reader.ask("Insira o nome da cidade: ");
      if (!rawCity && !process.stdin.isTTY) {
        throw new Error("Entrada encerrada antes de informar a cidade.");
      }
      try {
        chosenCity = resolveCityChoice(cities, rawCity);
      } catch (err) {
        console.error(`Erro: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    console.log("");
    console.log(
      `Iniciando extra\xE7\xE3o completa de todas as 5 categorias para ${chosenCity.name} (${uf})...`
    );
    console.log("");
    const result = await extractAllForCity(uf, ufNome, chosenCity.name, (prog) => {
      console.log(`[${String(prog.percent).padStart(3, " ")}%] ${prog.message}`);
    });
    console.log("");
    console.log("=== Extra\xE7\xE3o finalizada ===");
    console.log(`Cidade: ${result.cidade} (${result.uf} - ${result.ufNome})`);
    console.log(`Total de registros extra\xEDdos: ${result.totalGeral}`);
    console.log("Arquivos criados:");
    for (const arq of result.arquivos) {
      const fullPath = path.join(EXPORTS_DIR, arq.filename);
      console.log(`- ${arq.titulo}: ${arq.total} registros -> ${fullPath}`);
    }
    console.log("");
  } finally {
    reader.close();
  }
}
main().catch((err) => {
  console.error("Falha na execu\xE7\xE3o:", err);
  process.exit(1);
});

import { build } from "esbuild";
import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export async function buildPages(directory, dependencyPath) {
  const source = join(directory, "src");
  const assets = join(directory, "assets");
  await mkdir(assets, { recursive: true });

  const result = await build({
    absWorkingDir: directory,
    entryPoints: { app: join(source, "entry.tsx") },
    bundle: true,
    format: "esm",
    platform: "browser",
    jsx: "automatic",
    minify: true,
    legalComments: "eof",
    target: ["es2020", "safari15"],
    alias: { "@": source },
    nodePaths: dependencyPath ? [dependencyPath] : [],
    outdir: assets,
    entryNames: "[name]",
    write: false,
    logLevel: "silent",
  });
  const names = new Map();
  for (const file of result.outputFiles) {
    const ext = extname(file.path);
    const digest = createHash("sha256").update(file.contents).digest("hex").slice(0, 16);
    const name = "app-" + digest + ext;
    await writeFile(join(assets, name), file.contents);
    names.set(ext, name);
  }
  const script = names.get(".js");
  const style = names.get(".css");
  if (!script || !style) throw new Error("화면 파일을 만들지 못했습니다.");
  await copyFile(join(source, "favicon.svg"), join(assets, "favicon.svg"));
  for (const page of ["host", "gest"]) {
    const title = (page === "host" ? "진행자석 · " : "") + "2026 충남교육청 사서직 두뇌왕";
    const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${title}</title>
  <meta name="theme-color" content="#315b50">
  <link rel="icon" href="../assets/favicon.svg">
  <link rel="stylesheet" href="../assets/${style}">
</head>
<body>
  <div id="app" data-page="${page}"></div>
  <noscript>대회 화면을 열려면 자바스크립트를 켜 주세요.</noscript>
  <script type="module" src="../assets/${script}"></script>
</body>
</html>
`;
    await mkdir(join(directory, page), { recursive: true });
    await writeFile(join(directory, page, "index.html"), html);
  }
  for (const file of await readdir(assets)) {
    if (/^app-[A-Za-z0-9]+\.(js|css)$/.test(file) && file !== script && file !== style) {
      await rm(join(assets, file));
    }
  }
  console.log(`host/index.html · gest/index.html · ${script} · ${style}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await buildPages(dirname(fileURLToPath(import.meta.url)));
}

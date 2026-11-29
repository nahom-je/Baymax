import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const VAULT_PATH = process.env.OBSIDIAN_VAULT_PATH || "C:/Users/hp/Documents/Nahom-Vault";
const BUDGET_FILE = path.join(VAULT_PATH, "13-Brain/Memory/budget.json");

function ensureFile() {
  const dir = path.dirname(BUDGET_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(BUDGET_FILE)) {
    fs.writeFileSync(BUDGET_FILE, JSON.stringify([]));
  }
}

export async function GET() {
  try {
    ensureFile();
    const data = fs.readFileSync(BUDGET_FILE, "utf-8");
    return NextResponse.json(JSON.parse(data));
  } catch (err) {
    console.error("Budget GET error:", err);
    return NextResponse.json({ error: "Failed to read budget" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const entry = await req.json();
    ensureFile();
    const data = JSON.parse(fs.readFileSync(BUDGET_FILE, "utf-8"));
    
    if (!entry.id) entry.id = Date.now();
    
    const upData = [...data, entry];
    fs.writeFileSync(BUDGET_FILE, JSON.stringify(upData, null, 2));
    
    return NextResponse.json({ success: true, entry });
  } catch (err) {
    console.error("Budget POST error:", err);
    return NextResponse.json({ error: "Failed to save budget entry" }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    ensureFile();
    const data = JSON.parse(fs.readFileSync(BUDGET_FILE, "utf-8"));
    const filtered = data.filter(e => e.id !== id);
    fs.writeFileSync(BUDGET_FILE, JSON.stringify(filtered, null, 2));
    
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Budget DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}

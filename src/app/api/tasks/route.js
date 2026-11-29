import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const VAULT_PATH = process.env.OBSIDIAN_VAULT_PATH || "C:/Users/hp/Documents/Nahom-Vault";
const TASKS_PATH = path.join(VAULT_PATH, "13-Brain/Memory/tasks.json");

function getTasks() {
  try {
    if (!fs.existsSync(TASKS_PATH)) return [];
    return JSON.parse(fs.readFileSync(TASKS_PATH, "utf-8"));
  } catch (e) {
    return [];
  }
}

function saveTasks(tasks) {
  try {
    const memDir = path.dirname(TASKS_PATH);
    if (!fs.existsSync(memDir)) {
      fs.mkdirSync(memDir, { recursive: true });
    }
    fs.writeFileSync(TASKS_PATH, JSON.stringify(tasks, null, 2));
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}

export async function GET() {
  return NextResponse.json({ tasks: getTasks() });
}

export async function POST(req) {
  try {
    const body = await req.json();
    const tasks = getTasks();
    const newTask = {
      id: Date.now().toString(),
      text: body.text,
      done: false
    };
    tasks.push(newTask);
    saveTasks(tasks);
    return NextResponse.json({ success: true, task: newTask });
  } catch(e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const body = await req.json();
    const tasks = getTasks();
    const idx = tasks.findIndex(t => t.id === body.id);
    if (idx !== -1) {
      tasks[idx] = { ...tasks[idx], ...body.updates };
      saveTasks(tasks);
      return NextResponse.json({ success: true, task: tasks[idx] });
    }
    return NextResponse.json({ success: false, error: "Task not found" }, { status: 404 });
  } catch(e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const tasks = getTasks();
    const newTasks = tasks.filter(t => t.id !== id);
    saveTasks(newTasks);
    return NextResponse.json({ success: true });
  } catch(e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import type { NoteReactionCounts, NoteReactionKind } from "@/lib/types";

function isReactionKind(v: unknown): v is NoteReactionKind {
  return v === "SPARK" || v === "JOIN" || v === "COFFEE";
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Tepki bırakmak için giriş yapmalısın." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const noteId = typeof body?.noteId === "string" ? body.noteId.trim() : "";
    const kind = body?.kind;

    if (!noteId || !isReactionKind(kind)) {
      return NextResponse.json({ error: "Geçersiz tepki." }, { status: 400 });
    }

    const note = await prisma.campusNote.findUnique({
      where: { id: noteId },
      select: { id: true },
    });
    if (!note) {
      return NextResponse.json({ error: "Not bulunamadı." }, { status: 404 });
    }

    const existing = await prisma.noteReaction.findUnique({
      where: {
        noteId_userId_kind: {
          noteId,
          userId: user.id,
          kind,
        },
      },
    });

    if (existing) {
      await prisma.noteReaction.delete({ where: { id: existing.id } });
    } else {
      await prisma.noteReaction.create({
        data: {
          noteId,
          userId: user.id,
          kind,
        },
      });
    }

    const allReactions = await prisma.noteReaction.findMany({
      where: { noteId },
      select: { userId: true, kind: true },
    });

    const reactionCounts: NoteReactionCounts = { SPARK: 0, JOIN: 0, COFFEE: 0 };
    const myReactions: NoteReactionKind[] = [];

    for (const r of allReactions) {
      if (isReactionKind(r.kind)) {
        reactionCounts[r.kind] += 1;
        if (r.userId === user.id) {
          myReactions.push(r.kind);
        }
      }
    }

    return NextResponse.json({
      ok: true,
      reactionCounts,
      myReactions,
    });
  } catch (err) {
    console.error("[notes/react POST error]", err);
    return NextResponse.json({ error: "Tepki kaydedilemedi." }, { status: 500 });
  }
}

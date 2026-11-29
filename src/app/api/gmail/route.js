import { google } from "googleapis";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { NextResponse } from "next/server";

export async function GET(_request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.accessToken) {
      return NextResponse.json({ error: "Unauthorized. Please connect Google Account in Settings." }, { status: 401 });
    }

    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: session.accessToken });

    const gmail = google.gmail({ version: "v1", auth: oauth2Client });
    
    // Fetch 5 recent unread important emails
    const res = await gmail.users.messages.list({
      userId: "me",
      q: "is:unread category:primary",
      maxResults: 5,
    });

    const messages = res.data.messages || [];
    const fullMessages = await Promise.all(
      messages.map(async (msg) => {
        const m = await gmail.users.messages.get({ userId: "me", id: msg.id, format: "metadata", metadataHeaders: ["Subject", "From"] });
        const headers = m.data.payload.headers;
        const subject = headers.find(h => h.name === "Subject")?.value || "No Subject";
        const from = headers.find(h => h.name === "From")?.value || "Unknown Sender";
        return { id: m.data.id, snippet: m.data.snippet, subject, from };
      })
    );

    return NextResponse.json({ emails: fullMessages });
  } catch (error) {
    console.error("Gmail API Error:", error);
    return NextResponse.json({ error: "Failed to fetch emails" }, { status: 500 });
  }
}

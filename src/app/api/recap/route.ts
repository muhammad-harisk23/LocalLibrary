import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { text, bookTitle, page } = await request.json();

    if (!text || text.trim().length < 10) {
      return NextResponse.json({
        recap: "No enough text content available to generate a recap for this page.",
      });
    }

    // Dynamic import for z-ai-web-dev-sdk (only available in runtime, not build time)
    let recap: string;
    try {
      const ZAI = (await import("z-ai-web-dev-sdk")).default;
      const zai = await ZAI.create();

      // Truncate text to avoid token limits — keep last ~2000 chars which is most relevant
      const truncatedText = text.length > 2000 ? text.slice(-2000) : text;

      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `You are a reading assistant for a PDF reader app called ReadFlow. The user was reading "${bookTitle || "a book"}" and stopped at page ${page || "unknown"}.

Your job: Write a BRIEF, engaging recap (2-3 sentences max) of what they last read, based on the extracted text from that page.

Rules:
- Keep it SHORT (2-3 sentences)
- Be conversational and friendly
- Don't use markdown or formatting
- Focus on the key topic/concept of the page
- If the text is from a code book, mention the topic briefly
- Don't say "Based on the text..." — just directly state what they were reading about
- Write in a way that makes them want to continue reading`,
          },
          {
            role: "user",
            content: `Here is the text from the page where I stopped reading:\n\n${truncatedText}`,
          },
        ],
        max_tokens: 150,
        temperature: 0.7,
      });

      recap = completion.choices[0]?.message?.content || "Unable to generate a recap for this page.";
    } catch {
      recap = "AI recap is currently unavailable. Please try again later.";
    }

    return NextResponse.json({ recap });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate recap";
    console.error("Recap API error:", message);
    return NextResponse.json(
      { recap: "Could not generate a recap right now. Try again later.", error: message },
      { status: 500 }
    );
  }
}

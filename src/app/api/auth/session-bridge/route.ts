import { NextResponse } from "next/server";
import { authBridge } from "@/lib/auth/bridge";

export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function GET() {
  const session = authBridge.consumeSession();
  return NextResponse.json(
    { session: session || null },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const tokenData = body?.session || body;

    if (tokenData?.access_token && tokenData?.refresh_token) {
      authBridge.setSession({
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        user: tokenData.user || null,
      });

      return NextResponse.json(
        { success: true, message: "Session bridged to desktop successfully" },
        {
          headers: {
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    return NextResponse.json(
      { error: "Invalid session payload. Expected access_token and refresh_token." },
      {
        status: 400,
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to process session bridge." },
      {
        status: 500,
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
}

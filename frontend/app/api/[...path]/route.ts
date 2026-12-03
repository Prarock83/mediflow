import { NextRequest } from "next/server";
import { proxyApiRequest, ProxyDestinationError } from "@/lib/backend-proxy";

async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;

  try {
    return await proxyApiRequest(request, path);
  } catch (error) {
    if (error instanceof ProxyDestinationError) {
      return Response.json(
        { status: "error", message: "Invalid API request" },
        { status: 400 }
      );
    }
    throw error;
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const HEAD = handle;

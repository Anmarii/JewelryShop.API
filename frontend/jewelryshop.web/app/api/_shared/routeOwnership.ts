import { NextResponse } from "next/server";

export function rejectReservedCatchAllPath(
  firstPathSegment: string | undefined,
  reservedSegments: readonly string[],
  message: string,
) {
  if (!firstPathSegment || !reservedSegments.includes(firstPathSegment)) {
    return null;
  }

  return NextResponse.json({ message }, { status: 404 });
}

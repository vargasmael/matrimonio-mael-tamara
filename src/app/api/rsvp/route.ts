import { NextResponse } from 'next/server';
import { findGuestById, updateRsvp } from '@/lib/storage';

export const dynamic = 'force-dynamic';

type RsvpBody = {
  id: string;
  status: 'attending' | 'declined';
  attendees?: number;
  dietary?: string;
  message?: string;
  companionName?: string;
};

export async function POST(req: Request) {
  let body: RsvpBody;
  try {
    body = (await req.json()) as RsvpBody;
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  if (!body?.id || !['attending', 'declined'].includes(body.status)) {
    return NextResponse.json({ error: 'id and status required' }, { status: 400 });
  }

  const existing = await findGuestById(body.id);
  if (!existing) {
    return NextResponse.json({ error: 'guest not found' }, { status: 404 });
  }

  const maxAttendees = existing.plusOne ? 2 : 1;
  const requested = Number(body.attendees ?? 1);
  const attendees =
    body.status === 'declined'
      ? 0
      : Math.max(1, Math.min(maxAttendees, Number.isFinite(requested) ? requested : 1));

  const companionName =
    attendees > 1 && typeof body.companionName === 'string'
      ? body.companionName.trim().slice(0, 120) || undefined
      : undefined;

  const guest = await updateRsvp(body.id, {
    status: body.status,
    attendees,
    dietary: body.dietary?.trim() || undefined,
    message: body.message?.trim() || undefined,
    companionName,
  });

  if (!guest) {
    return NextResponse.json({ error: 'guest not found' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, guest });
}
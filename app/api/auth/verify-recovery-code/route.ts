import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { username, code } = await request.json();

    if (!username || !code) {
      return NextResponse.json(
        { error: 'Usuário e código são obrigatórios' },
        { status: 400 }
      );
    }

    const cleanUsername = username.toLowerCase().trim();
    const adminDb = getAdminDb();
    const resetRef = adminDb.collection('passwordResets').doc(cleanUsername);
    const resetSnap = await resetRef.get();

    if (!resetSnap.exists) {
      return NextResponse.json(
        { error: 'Solicitação de recuperação não encontrada.' },
        { status: 404 }
      );
    }

    const data = resetSnap.data();

    if (!data || data.code !== code) {
      return NextResponse.json(
        { error: 'Código inválido.' },
        { status: 400 }
      );
    }

    if (data.used) {
      return NextResponse.json(
        { error: 'Este código já foi utilizado.' },
        { status: 400 }
      );
    }

    if (Date.now() > data.expiresAt) {
      return NextResponse.json(
        { error: 'O código expirou.' },
        { status: 400 }
      );
    }

    // Mark as used
    await resetRef.update({ used: true });

    return NextResponse.json({ 
      success: true,
      uid: data.uid,
      username: cleanUsername
    });
  } catch (error: unknown) {
    console.error('[VERIFY RECOVERY CODE API ERROR]', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno ao verificar código';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

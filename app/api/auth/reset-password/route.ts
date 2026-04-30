import { NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { uid, novaSenha } = await request.json();

    if (!uid || !novaSenha) {
      return NextResponse.json(
        { error: 'UID e novaSenha são obrigatórios' },
        { status: 400 }
      );
    }

    const auth = getAdminAuth();
    
    // Force update password using Admin SDK (Auth)
    await auth.updateUser(uid, {
      password: novaSenha,
    });

    // Also update password in Firestore for consistency with this app's data model
    // Note: This app stores plain passwords in Firestore (not recommended for production)
    const { getAdminDb } = await import('@/lib/firebase-admin');
    const adminDb = getAdminDb();
    const userRef = adminDb.collection('users').doc(uid);
    await userRef.update({
      password: novaSenha,
    });

    console.log(`[ADMIN SDK] Senha atualizada para o usuário: ${uid} (Auth e Firestore)`);

    return NextResponse.json(
      { message: 'Senha atualizada com sucesso' },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error('[ADMIN API ERROR]', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno ao resetar senha';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

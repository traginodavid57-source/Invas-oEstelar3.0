import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase-admin';
import * as admin from 'firebase-admin';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { pilotName, code } = await request.json();

    if (!pilotName) {
      return NextResponse.json(
        { error: 'O nome do piloto é obrigatório' },
        { status: 400 }
      );
    }

    const adminDb = getAdminDb();
    const cleanUsername = pilotName.toLowerCase().trim();
    
    // Check the dedicated recoveryEmails collection first
    const recoveryRef = adminDb.collection('recoveryEmails').doc(cleanUsername);
    const recoverySnap = await recoveryRef.get();

    let recoveryEmail = null;
    let uid = null;

    if (recoverySnap.exists) {
      const data = recoverySnap.data();
      recoveryEmail = data?.email;
      uid = data?.uid;
    } else {
      // Fallback: search in users collection
      const usersRef = adminDb.collection('users');
      const snapshot = await usersRef.where('displayName', '==', pilotName).limit(1).get();
      
      if (!snapshot.empty) {
        const userDoc = snapshot.docs[0];
        const userData = userDoc.data();
        uid = userDoc.id;
        recoveryEmail = userData.email || userData.recoveryEmail;
      }
    }

    if (!recoveryEmail) {
      return NextResponse.json(
        { error: 'Piloto não encontrado ou e-mail de recuperação não configurado' },
        { status: 404 }
      );
    }

    // If a code was provided, save it to the passwordResets collection
    if (code) {
      const resetRef = adminDb.collection('passwordResets').doc(cleanUsername);
      
      await resetRef.set({
        username: cleanUsername,
        uid,
        code,
        expiresAt: Date.now() + (15 * 60 * 1000), // 15 minutes
        used: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
      
      console.log(`[API RECOVERY] Code ${code} saved for ${cleanUsername}`);
    }

    return NextResponse.json({ 
      email: recoveryEmail,
      uid: uid
    });
  } catch (error: unknown) {
    console.error('[GET RECOVERY EMAIL API ERROR]', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno ao buscar e-mail';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

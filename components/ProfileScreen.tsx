"use client";

import { useGameStore } from "@/lib/store";
import { auth } from "@/lib/firebase";
import Button from "@/components/ui/Button";
import { SKINS_CONFIG } from "@/lib/skins";
import { motion, AnimatePresence } from "motion/react";
import AchievementsScreen from "./AchievementsScreen";
// import emailjs from '@emailjs/browser';
import {
  X,
  User,
  Trophy,
  Gamepad2,
  Crosshair,
  PenSquare,
  Copy,
  Check,
  AlertCircle,
  Image as ImageIcon,
  Trash2,
  AlertTriangle,
  Lock,
  Send,
  CloudLightning,
} from "lucide-react";
import { useState, useRef } from "react";

export default function ProfileScreen() {
  const { setScreen, profile, updateProfile, isProfileLoaded, user, logout, triggerGlobalEvent } = useGameStore();
  const [isEditingMode, setIsEditingMode] = useState(false);
  const [editedName, setEditedName] = useState(profile.name);
  const [editedRecoveryEmail, setEditedRecoveryEmail] = useState(profile.recoveryEmail || "");
  const [isEditingRecovery, setIsEditingRecovery] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAvatarSelector, setShowAvatarSelector] = useState(false);
  const [showConversionModal, setShowConversionModal] = useState(false);
  const [conversionUsername, setConversionUsername] = useState("");
  const [conversionPassword, setConversionPassword] = useState("");
  const [conversionRecoveryEmail, setConversionRecoveryEmail] = useState("");
  const [conversionError, setConversionError] = useState("");
  const [isConverting, setIsConverting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [showReauthForDelete, setShowReauthForDelete] = useState(false);
  const [reauthPassword, setReauthPassword] = useState("");
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<"general" | "achievements">("general");

  // v8.0 Promo Code States
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [redeemFeedback, setRedeemFeedback] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const [userInputCode, setUserInputCode] = useState("");
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const avatars = ["👽", "🚀", "👨‍🚀", "🛸", "👾", "🌌", "🤖", "☄️", "🛰️", "🌟", "🌘", "🪐"];

  // Fallback to basic skin if not found
  const currentSkin = SKINS_CONFIG.find(s => s.id === profile.equippedSkin) || SKINS_CONFIG[0];

  const handleInitiateEmailLink = async () => {
    if (!editedRecoveryEmail.trim() || !editedRecoveryEmail.includes('@')) {
      setVerificationError("Por favor, insira um e-mail válido.");
      setIsVerifyingCode(true); // Show the error box
      return;
    }
    
    // Generate a random 6-digit code
    setIsVerifyingCode(true);
    setVerificationError("");
    
    const emailToVerify = editedRecoveryEmail.trim();
    if (!emailToVerify) {
      setVerificationError("O campo de e-mail não pode estar vazio.");
      return;
    }
    
    // Initiate verification via store
    setIsSendingEmail(true);
    setVerificationError("");
    
    try {
      await useGameStore.getState().sendVerificationEmail({ recoveryEmail: emailToVerify });
      setIsVerifyingCode(true);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (emailError) {
      console.error("Verification Error", emailError);
      setVerificationError("Falha ao enviar e-mail. Verifique sua conexão.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleVerifyCode = async () => {
    try {
      const { verifyEmailCode } = useGameStore.getState();
      const success = await verifyEmailCode(userInputCode);
      if (success) {
        setSaveSuccess(true);
        setIsVerifyingCode(false);
        setIsEditingRecovery(false);
        setUserInputCode("");
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        setVerificationError("Código incorreto. Tente novamente.");
      }
    } catch (e) {
      console.error(e);
      setVerificationError("Erro ao verificar código.");
    }
  };

  const handleSaveName = async () => {
    const updates: any = {};
    if (editedName.trim() && editedName.trim() !== profile.name) {
      updates.name = editedName.trim();
    }
    if (editedRecoveryEmail.trim() !== (profile.recoveryEmail || "")) {
      updates.recoveryEmail = editedRecoveryEmail.trim();
    }
    
    if (Object.keys(updates).length > 0) {
      try {
        await updateProfile(updates);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      } catch (e) {
        console.error(e);
      }
    }
    setIsEditingMode(false);
    setIsEditingRecovery(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) {
      setPasswordError("Preencha todos os campos.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }

    try {
      setPasswordError("");
      await useGameStore.getState().changePassword(oldPassword, newPassword);
      setPasswordSuccess(true);
      setOldPassword("");
      setNewPassword("");
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordSuccess(false);
      }, 3000);
    } catch (err: any) {
      console.error(err);
      setPasswordError(err.message || "Erro ao alterar senha.");
    }
  };

  const copyToClipboard = () => {
    if (!user?.uid) return;
    navigator.clipboard.writeText(user.uid);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 800000) { // ~800KB limit for base64 storage
        alert("A imagem é muito grande! Escolha uma menor de 800KB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        updateProfile({ avatar: base64 });
        setShowAvatarSelector(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const isEmoji = (str: string) => {
    return !str.startsWith('data:image');
  };

  const isAnonymous = user?.isAnonymous;

  const handleConvertAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversionUsername || !conversionPassword) {
      setConversionError("Preencha todos os campos.");
      return;
    }
    if (conversionPassword.length < 6) {
      setConversionError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (/\s/.test(conversionUsername)) {
      setConversionError("O nome de usuário não pode conter espaços.");
      return;
    }

    setIsConverting(true);
    setConversionError("");
    try {
      await useGameStore.getState().convertAnonymousAccount(conversionUsername, conversionPassword, conversionRecoveryEmail);
      setShowConversionModal(false);
      alert("Conta vinculada com sucesso! Agora seu progresso está seguro.");
    } catch (err) {
      const firebaseError = err as { code?: string };
      console.error(err);
      if (firebaseError.code === 'auth/email-already-in-use') {
        setConversionError("Este nome de usuário já está em uso.");
      } else {
        setConversionError("Erro ao vincular conta. Tente novamente.");
      }
    } finally {
      setIsConverting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    setDeleteError("");
    try {
      if (!user?.isAnonymous && !reauthPassword) {
        setShowReauthForDelete(true);
        setDeleteError("Por favor, digite sua senha para confirmar a exclusão definitiva.");
        setIsDeleting(false);
        return;
      }

      await useGameStore.getState().deleteAccount(reauthPassword);
      // No need to close modal as store cleans up and redirects
    } catch (err: any) {
      console.error(err);
      if (err.message === "Senha incorreta.") {
        setDeleteError("Senha incorreta. Tente novamente.");
      } else {
        setDeleteError(err.message || "Erro ao excluir conta. Tente novamente.");
      }
      setIsDeleting(false);
    }
  };

  const handleRedeemPromo = async () => {
    if (!promoCodeInput.trim()) {
      setRedeemFeedback({ message: "⚠️ Por favor, digite um código.", type: "error" });
      setTimeout(() => setRedeemFeedback(null), 4000);
      return;
    }
    if (isRedeeming) return;

    setIsRedeeming(true);
    setRedeemFeedback(null);
    try {
      const { redeemGiftCode } = useGameStore.getState();
      const result = await redeemGiftCode(promoCodeInput);
      if (result.success) {
        setRedeemFeedback({ message: result.message, type: "success" });
        setPromoCodeInput("");
      } else {
        setRedeemFeedback({ message: result.message, type: "error" });
      }
    } catch (e: any) {
      setRedeemFeedback({ message: "Erro ao conectar com o servidor.", type: "error" });
    } finally {
      setIsRedeeming(false);
      setTimeout(() => setRedeemFeedback(null), 4000);
    }
  };

  return (
    <div className="w-full h-full flex flex-col p-6 pt-24 overflow-y-auto pb-10">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => setScreen("menu")}
          className="w-12 h-12 glass rounded-full flex items-center justify-center text-white relative z-[150] pointer-events-auto"
        >
          <X className="w-6 h-6" />
        </button>
        <h2 className="text-3xl font-black uppercase tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-[#00d2ff] to-[#c084fc] flex items-center gap-2">
          <User className="w-7 h-7 text-[#00d2ff]" />
          Perfil
        </h2>
      </div>

      {/* Tabs Selector */}
      <div className="flex gap-2 mb-6 p-1 bg-black/40 rounded-2xl border border-white/5 pointer-events-auto">
        <button
          onClick={() => setActiveTab("general")}
          className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${
            activeTab === "general"
              ? "bg-[#00d2ff]/20 text-[#00d2ff] border border-[#00d2ff]/30 shadow-[0_0_15px_rgba(0,210,255,0.2)]"
              : "text-white/40 hover:text-white/60"
          }`}
        >
          Informações
        </button>
        <button
          onClick={() => setActiveTab("achievements")}
          className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${
            activeTab === "achievements"
              ? "bg-yellow-500/20 text-yellow-500 border border-yellow-500/30 shadow-[0_0_15px_rgba(255,215,0,0.2)]"
              : "text-white/40 hover:text-white/60"
          }`}
        >
          🎖️ Medalhas
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "general" ? (
          <motion.div
            key="general-tab"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-8"
          >
            <div className="glass-panel p-8 rounded-[2rem] flex flex-col gap-8 shadow-2xl border border-white/5">
              {/* Name / Avatar Section */}
        <div className="flex flex-col sm:flex-row items-center gap-6 border-b border-white/10 pb-8 relative">
          <div className="flex flex-col items-center gap-3 shrink-0">
            <button 
              onClick={() => setShowAvatarSelector(!showAvatarSelector)}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-black/60 flex items-center justify-center shadow-[0_0_30px_rgba(0,210,255,0.15)] border-2 border-white/10 relative overflow-hidden hover:border-[#c084fc]/50 transition-all group"
            >
               <div className="absolute inset-0 w-full h-full rounded-2xl blur-[20px] opacity-20 pointer-events-none" style={{ backgroundColor: currentSkin.colors.main }} />
               {isEmoji(profile.avatar) ? (
                 <div className="text-5xl z-10 group-hover:scale-110 transition-transform">{profile.avatar}</div>
               ) : (
                 // eslint-disable-next-line @next/next/no-img-element
                 <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover z-10 rounded-2xl" />
               )}
               <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-end justify-center pb-2">
                 <span className="text-[10px] text-white font-black uppercase tracking-widest">Trocar</span>
               </div>
            </button>
            
            <AnimatePresence>
              {showAvatarSelector && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute top-24 left-0 glass p-3 rounded-xl border border-white/20 flex flex-col gap-3 z-[200] shadow-2xl min-w-[180px]"
                >
                  <div className="grid grid-cols-4 gap-2">
                    {avatars.map(av => (
                      <button 
                        key={av} 
                        onClick={() => {
                          updateProfile({ avatar: av });
                          setShowAvatarSelector(false);
                        }}
                        className={`w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors text-xl ${profile.avatar === av ? 'bg-[#c084fc]/20 border border-[#c084fc]/40' : ''}`}
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                  
                  <div className="border-t border-white/10 pt-2">
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 py-2 glass rounded-lg text-[10px] uppercase font-bold tracking-widest text-[#00d2ff] hover:bg-white/5 transition-all"
                    >
                      <ImageIcon className="w-3 h-3" />
                      Escolher da Galeria
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex-1">
            {isEditingMode ? (
              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="bg-black/40 border border-[#00d2ff] rounded-xl px-4 py-2 text-white outline-none focus:shadow-[0_0_10px_rgba(0,210,255,0.3)] w-full"
                  maxLength={15}
                  autoFocus
                />
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    className="py-2 text-xs flex-1"
                    onClick={handleSaveName}
                  >
                    OK
                  </Button>
                  <Button
                    variant="secondary"
                    className="py-2 text-xs flex-1"
                    onClick={() => {
                        setEditedName(profile.name);
                        setIsEditingMode(false);
                    }}
                  >
                    X
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl sm:text-2xl font-bold text-white uppercase tracking-wider pl-1">
                    {profile.name}
                  </h3>
                  <button
                    onClick={() => setIsEditingMode(true)}
                    className="text-[#9aaec2] hover:text-[#00d2ff] transition-colors"
                  >
                    <PenSquare className="w-4 h-4" />
                  </button>
                </div>
                {/* UID Section */}
                <div className="flex items-center gap-2 mt-3 pl-1">
                  <span className="text-[10px] font-mono text-[#00d2ff] opacity-40 truncate max-w-[150px]">
                    ID: {user?.uid || profile.id}
                  </span>
                  <button 
                    onClick={copyToClipboard}
                    className="text-white/20 hover:text-[#00ffaa] transition-colors"
                    title="Copiar ID"
                  >
                    {copied ? <Check className="w-3 h-3 text-[#00ffaa]" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>

                {/* Recovery Email Section */}
                {!isAnonymous && (
                  <div className="mt-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between ml-1">
                      <div className="flex items-center gap-2">
                        <label className="text-[9px] text-[#00d2ff] font-bold uppercase tracking-[0.2em] opacity-60">E-mail de Recuperação</label>
                        {profile.isVerified ? (
                          <span className="text-[8px] bg-[#00ffaa]/20 text-[#00ffaa] px-1.5 py-0.5 rounded-full font-black uppercase tracking-tighter border border-[#00ffaa]/30">Verificado</span>
                        ) : (
                          <span className="text-[8px] bg-red-500/20 text-red-500 px-1.5 py-0.5 rounded-full font-black uppercase tracking-tighter border border-red-500/30">Não Verificado</span>
                        )}
                      </div>
                      {saveSuccess && (
                        <motion.span 
                          initial={{ opacity: 0, x: 5 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="text-[9px] text-[#00ffaa] font-bold uppercase tracking-widest"
                        >
                          ✅ Salvo!
                        </motion.span>
                      )}
                    </div>
                    {isEditingRecovery ? (
                      <div className="flex flex-col gap-2">
                        {isVerifyingCode ? (
                          <div className="flex flex-col gap-2 bg-black/40 p-3 rounded-xl border border-[#00d2ff]/30">
                            <label className="text-[8px] text-[#00d2ff] font-bold uppercase tracking-widest ml-1">Código de 6 dígitos</label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={userInputCode}
                                onChange={(e) => setUserInputCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="000000"
                                className="bg-black/60 border border-[#00ffaa]/50 rounded-xl px-4 py-2 text-white outline-none text-center font-mono text-sm tracking-[0.5em] flex-1"
                              />
                              <button onClick={handleVerifyCode} className="text-[#00ffaa] p-2 bg-white/5 rounded-lg border border-[#00ffaa]/20">
                                <Check className="w-4 h-4" />
                              </button>
                            </div>
                            {verificationError && (
                              <span className="text-[9px] text-red-400 font-bold ml-1">{verificationError}</span>
                            )}
                            <button 
                              onClick={() => {
                                setIsVerifyingCode(false);
                                setUserInputCode("");
                              }}
                              className="text-[8px] text-white/40 hover:text-white uppercase font-bold tracking-widest text-center mt-1"
                            >
                              Voltar / Errei o e-mail
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <input
                              type="email"
                              value={editedRecoveryEmail}
                              onChange={(e) => setEditedRecoveryEmail(e.target.value)}
                              placeholder="seu@email.com"
                              className="bg-black/40 border border-[#c084fc] rounded-xl px-4 py-2 text-white outline-none text-xs flex-1"
                            />
                            <button 
                              onClick={handleInitiateEmailLink} 
                              disabled={isSendingEmail || !editedRecoveryEmail.trim() || !editedRecoveryEmail.includes('@') || !isProfileLoaded}
                              className="text-[#c084fc] px-3 py-2 bg-white/5 rounded-lg border border-[#c084fc]/20 text-[9px] font-black uppercase tracking-widest disabled:opacity-50"
                            >
                              {isSendingEmail ? "Enviando..." : "Vincular"}
                            </button>
                            <button 
                              onClick={() => {
                                setIsEditingRecovery(false);
                                setEditedRecoveryEmail(profile.recoveryEmail || "");
                              }}
                              className="text-white/40 p-2 bg-white/5 rounded-lg"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between bg-black/20 rounded-xl px-4 py-2 border border-white/5">
                        <span className="text-xs text-white/70 font-mono">
                          {profile.recoveryEmail || "Não definido"}
                        </span>
                        <div className="flex items-center gap-2">
                           <button onClick={() => setIsEditingRecovery(true)} className="text-[#9aaec2] hover:text-[#c084fc]">
                             <PenSquare className="w-3 h-3" />
                           </button>
                        </div>
                      </div>
                    )}
                    
                    {/* Change Password Trigger */}
                    <button 
                      onClick={() => setShowPasswordModal(true)}
                      className="mt-2 text-[9px] text-[#c084fc] hover:text-white uppercase font-black tracking-widest text-left ml-1 flex items-center gap-1 transition-colors"
                    >
                      <Lock className="w-3 h-3" />
                      Alterar Senha de Acesso
                    </button>
                  </div>
                )}
              </div>
            )}
            <p className="text-[#00d2ff] text-[10px] sm:text-xs mt-3 uppercase tracking-[0.2em] pl-1 font-black opacity-60">
              {isAnonymous ? "Visitante Espacial" : "Piloto Registrado"}
            </p>
          </div>
        </div>

        {isAnonymous && (
          <div className="bg-gradient-to-r from-[#00d2ff]/10 to-[#c084fc]/10 border border-[#00d2ff]/20 rounded-2xl p-4 flex flex-col gap-3">
             <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-[#00d2ff]" />
                <div className="flex flex-col">
                   <h4 className="text-sm font-bold text-white uppercase tracking-wider">Progresso Não Salvo</h4>
                   <p className="text-[10px] text-[#9aaec2] uppercase tracking-widest">Crie uma conta para não perder suas moedas e recordes.</p>
                </div>
             </div>
             <Button 
               onClick={() => setShowConversionModal(true)}
               variant="primary" 
               className="py-2 text-[10px] font-black tracking-widest"
             >
               Salvar Progresso (Criar Conta)
             </Button>
          </div>
        )}

        {/* Community Button */}
        <div className="bg-[#00d2ff]/5 border border-[#00d2ff]/10 rounded-2xl p-4 flex flex-col gap-3">
           <div className="flex items-center gap-3">
              <Send className="w-5 h-5 text-[#00d2ff]" />
              <div className="flex flex-col">
                 <h4 className="text-sm font-bold text-white uppercase tracking-wider">Comunidade</h4>
                 <p className="text-[10px] text-[#9aaec2] uppercase tracking-widest">Entre no nosso grupo oficial do Telegram.</p>
              </div>
           </div>
           <Button 
             onClick={() => window.open("https://t.me/+ldos5lqiAktkMjEx", "_blank")}
             variant="secondary" 
             className="py-2 text-[10px] font-black tracking-widest border-[#00d2ff]/30 text-[#00d2ff]"
           >
             ENTRAR NO TELEGRAM
           </Button>
        </div>

        {/* v8.0 Promo Code Section */}
        <div className="bg-white/5 rounded-2xl p-4 flex flex-col gap-3 border border-white/5 relative overflow-hidden pointer-events-auto">
           <div className="flex items-center gap-3">
              <Trophy className="w-5 h-5 text-yellow-500" />
              <div className="flex flex-col">
                 <h4 className="text-sm font-bold text-white uppercase tracking-wider">Código de Resgate</h4>
                 <p className="text-[10px] text-[#9aaec2] uppercase tracking-widest font-mono opacity-60">Resgate recompensas da v8.0.</p>
              </div>
           </div>
           <div className="flex gap-2">
              <input 
                type="text" 
                value={promoCodeInput}
                onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                placeholder="EX: BEMVINDO2026"
                className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white outline-none focus:border-yellow-500/50 transition-all font-mono text-xs"
              />
              <button 
                onClick={handleRedeemPromo}
                disabled={isRedeeming || !promoCodeInput.trim()}
                className="px-4 py-2 bg-yellow-500/20 text-yellow-500 border border-yellow-500/30 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-yellow-500/40 transition-all disabled:opacity-50"
              >
                {isRedeeming ? "..." : "RESGATAR"}
              </button>
           </div>
           {redeemFeedback && (
             <motion.p 
               initial={{ opacity: 0, y: 5 }}
               animate={{ opacity: 1, y: 0 }}
               className={`text-[9px] font-bold uppercase tracking-widest text-center mt-1 ${redeemFeedback.type === 'success' ? 'text-[#00ffaa]' : 'text-red-400'}`}
             >
               {redeemFeedback.message}
             </motion.p>
           )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/5 rounded-2xl p-4 flex flex-col items-center justify-center border border-white/5">
            <Trophy className="w-6 h-6 text-yellow-500 mb-2" />
            <span className="text-[#9aaec2] text-[10px] uppercase tracking-wider">
              Recorde
            </span>
            <span className="text-xl font-bold text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">
              {profile.highScore || 0}
            </span>
          </div>
          <div className="bg-white/5 rounded-2xl p-4 flex flex-col items-center justify-center border border-white/5">
            <Gamepad2 className="w-6 h-6 text-[#00d2ff] mb-2" />
            <span className="text-[#9aaec2] text-[10px] uppercase tracking-wider">
              Partidas
            </span>
            <span className="text-xl font-bold text-white drop-shadow-[0_0_8px_rgba(0,210,255,0.5)]">
              {profile.totalGames || 0}
            </span>
          </div>
          <div className="bg-white/5 rounded-2xl p-4 flex flex-col items-center justify-center border border-white/5 col-span-2">
            <Crosshair className="w-6 h-6 text-[#ff4444] mb-2" />
            <span className="text-[#9aaec2] text-[10px] uppercase tracking-wider">
              Inimigos Destruídos
            </span>
            <span className="text-xl font-bold text-white drop-shadow-[0_0_8px_rgba(255,68,68,0.5)]">
              {profile.enemiesDestroyed || 0}
            </span>
          </div>
        </div>

        {/* ADMIN CLIMATE CONTROL */}
        {(auth.currentUser?.uid === "HstD4V9xUPMeG0oAonFzW2fEsqg2" || profile.role === "admin") && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex flex-col gap-3">
             <div className="flex items-center gap-3">
                <CloudLightning className="w-5 h-5 text-red-500" />
                <div className="flex flex-col">
                   <h4 className="text-sm font-bold text-white uppercase tracking-wider">Controle Climático (Admin)</h4>
                   <p className="text-[10px] text-[#9aaec2] uppercase tracking-widest">Dispare eventos globais para todos jogadores.</p>
                </div>
             </div>
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Button 
                   onClick={() => triggerGlobalEvent("solar_storm")}
                   variant="secondary" 
                   className="py-2 text-[10px] font-black tracking-widest border-orange-500/30 text-orange-500"
                >
                   Tempestade Solar
                </Button>
                <Button 
                   onClick={() => triggerGlobalEvent("gravity_anomaly")}
                   variant="secondary" 
                   className="py-2 text-[10px] font-black tracking-widest border-purple-500/30 text-purple-500"
                >
                   Anomalia Grav.
                </Button>
                <Button 
                   onClick={() => triggerGlobalEvent(null)}
                   variant="secondary" 
                   className="py-2 text-[10px] font-black tracking-widest border-red-500/30 text-red-500"
                >
                   Limpar Clima
                </Button>
             </div>
          </div>
        )}

        <Button onClick={() => logout()} variant="secondary" className="mt-4">
          Sair da Conta
        </Button>

        <button 
          onClick={() => setShowDeleteModal(true)}
          className="mt-2 text-[10px] text-red-500/60 hover:text-red-500 uppercase font-black tracking-widest flex items-center justify-center gap-2 transition-colors py-2"
        >
          <Trash2 className="w-3 h-3" />
          Excluir Minha Conta Permanentemente
        </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="achievements-tab"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="glass-panel p-8 rounded-[2rem] border border-white/5"
          >
            <AchievementsScreen />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showConversionModal && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass p-8 rounded-[2rem] border border-white/10 w-full max-w-sm flex flex-col gap-6 relative shadow-[0_0_50px_rgba(0,210,255,0.2)]"
            >
              <button 
                onClick={() => setShowConversionModal(false)}
                className="absolute top-6 right-6 text-white/40 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center text-center">
                 <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#00d2ff] to-[#c084fc] flex items-center justify-center mb-4">
                    <User className="w-7 h-7 text-white" />
                 </div>
                 <h3 className="text-xl font-bold text-white uppercase tracking-wider">Vincular Conta</h3>
                 <p className="text-xs text-[#9aaec2] mt-2">Escolha uma senha para acessar seu perfil em qualquer dispositivo.</p>
              </div>

              <form onSubmit={handleConvertAccount} className="flex flex-col gap-4">
                 <div className="flex flex-col gap-1 text-left">
                    <label className="text-[10px] text-[#00d2ff] font-bold uppercase tracking-widest ml-1">Nome de Usuário</label>
                    <input 
                      type="text" 
                      value={conversionUsername}
                      onChange={(e) => setConversionUsername(e.target.value)}
                      placeholder="Ex: Estelar-01"
                      className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-[#00d2ff]/50 transition-all font-mono text-sm"
                    />
                 </div>
                 <div className="flex flex-col gap-1 text-left">
                    <label className="text-[10px] text-[#c084fc] font-bold uppercase tracking-widest ml-1">Senha de Acesso</label>
                    <input 
                      type="password" 
                      value={conversionPassword}
                      onChange={(e) => setConversionPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-[#c084fc]/50 transition-all font-mono text-sm"
                    />
                 </div>
                 
                 <div className="flex flex-col gap-1 text-left">
                    <label className="text-[10px] text-[#00d2ff] font-bold uppercase tracking-widest ml-1">E-mail de Recuperação (Opcional)</label>
                    <input 
                      type="email" 
                      value={conversionRecoveryEmail}
                      onChange={(e) => setConversionRecoveryEmail(e.target.value)}
                      placeholder="seu@email.com"
                      className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-[#00d2ff]/50 transition-all font-mono text-sm"
                    />
                 </div>

                 {conversionError && (
                   <p className="text-red-400 text-[10px] uppercase font-bold text-center animate-pulse">{conversionError}</p>
                 )}

                 <Button 
                   type="submit" 
                   variant="primary" 
                   disabled={isConverting}
                   className="mt-2 py-4"
                 >
                   {isConverting ? "SINCRONIZANDO..." : "VINCULAR AGORA"}
                 </Button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPasswordModal && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass p-8 rounded-[2rem] border border-white/10 w-full max-w-sm flex flex-col gap-6 relative shadow-[0_0_50px_rgba(192,132,252,0.2)]"
            >
              <button 
                onClick={() => {
                  setShowPasswordModal(false);
                  setPasswordError("");
                  setOldPassword("");
                  setNewPassword("");
                }}
                className="absolute top-6 right-6 text-white/40 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center text-center">
                 <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#c084fc] to-[#9333ea] flex items-center justify-center mb-4">
                    <Lock className="w-7 h-7 text-white" />
                 </div>
                 <h3 className="text-xl font-bold text-white uppercase tracking-wider">Trocar Senha</h3>
                 <p className="text-xs text-[#9aaec2] mt-2">Mantenha sua conta segura trocando sua senha periodicamente.</p>
              </div>

              <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
                 <div className="flex flex-col gap-1 text-left">
                    <label className="text-[10px] text-[#9aaec2] font-bold uppercase tracking-widest ml-1">Senha Atual</label>
                    <input 
                      type="password" 
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder="••••••••"
                      className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-[#c084fc]/50 transition-all font-mono text-sm"
                    />
                 </div>
                 <div className="flex flex-col gap-1 text-left">
                    <label className="text-[10px] text-[#00d2ff] font-bold uppercase tracking-widest ml-1">Nova Senha</label>
                    <input 
                      type="password" 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-[#00d2ff]/50 transition-all font-mono text-sm"
                    />
                 </div>

                 {passwordError && (
                   <p className="text-red-400 text-[10px] uppercase font-bold text-center animate-pulse">{passwordError}</p>
                 )}

                 {passwordSuccess && (
                   <p className="text-[#00ffaa] text-[10px] uppercase font-bold text-center">✅ Senha alterada com sucesso!</p>
                 )}

                 <Button 
                   type="submit" 
                   variant="primary" 
                   disabled={passwordSuccess}
                   className="mt-2 py-4"
                 >
                   {passwordSuccess ? "FINALIZADO" : "CONFIRMAR TROCA"}
                 </Button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass p-8 rounded-[2rem] border border-red-500/20 w-full max-w-sm flex flex-col gap-6 relative shadow-[0_0_50px_rgba(239,68,68,0.2)]"
            >
              <div className="flex flex-col items-center text-center">
                 <div className="w-16 h-16 rounded-2xl bg-red-500/20 flex items-center justify-center mb-4 border border-red-500/30">
                    <AlertTriangle className="w-8 h-8 text-red-500" />
                 </div>
                 <h3 className="text-xl font-black text-white uppercase tracking-wider text-red-500">EXCLUSÃO TOTAL</h3>
                 <p className="text-xs text-[#9aaec2] mt-4 leading-relaxed">
                   Tem certeza? Todas as suas <span className="text-white font-bold">moedas, skins e conquistas</span> serão apagadas para sempre e não podem ser recuperadas.
                 </p>
              </div>

              {deleteError && (
                <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-xl">
                  <p className="text-red-400 text-[10px] uppercase font-bold text-center leading-tight">
                    {deleteError}
                  </p>
                </div>
              )}

              {showReauthForDelete && (
                <div className="flex flex-col gap-2">
                   <label className="text-[10px] text-white/40 uppercase font-black tracking-widest ml-1">Sua Senha Atual</label>
                   <input 
                     type="password" 
                     value={reauthPassword}
                     onChange={(e) => setReauthPassword(e.target.value)}
                     placeholder="••••••••"
                     className="bg-black/40 border border-red-500/30 rounded-xl px-4 py-3 text-white outline-none focus:border-red-500/60 transition-all font-mono text-sm"
                     autoFocus
                   />
                </div>
              )}

              <div className="flex flex-col gap-3">
                 <Button 
                   onClick={handleDeleteAccount}
                   variant="danger" 
                   disabled={isDeleting}
                   className="py-4 font-black tracking-[0.2em]"
                 >
                   {isDeleting ? "PROCESSANDO..." : (showReauthForDelete ? "CONFIRMAR SENHA E EXCLUIR" : "CONFIRMAR EXCLUSÃO")}
                 </Button>
                 <button 
                   onClick={() => {
                     setShowDeleteModal(false);
                     setDeleteError("");
                     setShowReauthForDelete(false);
                     setReauthPassword("");
                   }}
                   disabled={isDeleting}
                   className="py-2 text-[10px] text-white/40 hover:text-white uppercase font-black tracking-widest transition-colors"
                 >
                   CANCELAR
                 </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
